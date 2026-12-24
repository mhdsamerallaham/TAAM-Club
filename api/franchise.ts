import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { verifyAdminRequest } from './staff/_lib/adminAuth.js';
import { getStaffSupabase } from './staff/_lib/supabase.js';
import { readSmtpConfigFromEnv } from './staff/_lib/mailer.js';
import { checkRateLimit } from './staff/_lib/rateLimit.js';
import { handleStoreRequest } from './store/_lib/handler.js';
import {
  applySecurityHeaders,
  getClientIp,
  getQueryParam,
  readJsonBody,
  sendJson,
  type ApiReq,
  type ApiRes,
} from './staff/_lib/http.js';

const FRANCHISE_INBOX = 'info@taamclub.com';
const ALLOWED_STATUSES = new Set(['new', 'contacted', 'in_review', 'approved', 'rejected']);

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '')
    .trim()
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, maxLen);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function verifyTurnstileIfConfigured(token: string, ip: string): Promise<{ ok: boolean; error?: string }> {
  const secret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) {
    return { ok: true };
  }
  if (!token) {
    return { ok: false, error: 'Güvenlik doğrulaması (CAPTCHA) gerekli.' };
  }
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', token);
    if (ip && ip !== 'unknown') {
      form.set('remoteip', ip);
    }
    const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!resp.ok) {
      return { ok: false, error: 'Güvenlik doğrulama servisi yanıt vermedi. Lütfen tekrar deneyin.' };
    }
    const json = (await resp.json()) as { success?: boolean };
    if (!json.success) {
      return { ok: false, error: 'Güvenlik doğrulaması başarısız oldu. Lütfen tekrar deneyin.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Güvenlik doğrulama servisine ulaşılamadı.' };
  }
}

async function handlePublicReservationCreate(req: ApiReq, res: ApiRes) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`reservation:create:${ip}`, 10, 60);
  if (!rl.allowed) {
    return sendJson(res, rl.unavailable ? 503 : 429, {
      ok: false,
      code: rl.unavailable ? 'SERVICE_UNAVAILABLE' : 'RATE_LIMITED',
      message: rl.unavailable
        ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen birkaç saniye sonra tekrar deneyin.'
        : 'Çok fazla rezervasyon denemesi yaptınız. Lütfen 1 dakika sonra tekrar deneyin.',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, code: 'INVALID_BODY', message: 'Geçersiz istek gövdesi.' });
  }

  // Honeypot spam kontrolü
  if (cleanStr(body.honeypot, 100)) {
    return sendJson(res, 400, {
      ok: false,
      code: 'SPAM_DETECTED',
      message: 'İşlem doğrulanamadı. Lütfen sayfayı yenileyip tekrar deneyin.',
    });
  }

  // Sunucu tarafı Cloudflare Turnstile CAPTCHA kontrolü (TURNSTILE_SECRET_KEY tanımlıysa zorunlu)
  const captcha = await verifyTurnstileIfConfigured(cleanStr(body.turnstile_token, 2048), ip);
  if (!captcha.ok) {
    return sendJson(res, 403, {
      ok: false,
      code: 'CAPTCHA_FAILED',
      message: captcha.error || 'Güvenlik doğrulaması başarısız.',
    });
  }

  const fullName = cleanStr(body.full_name, 100);
  const phone = cleanStr(body.phone, 30);
  const email = cleanStr(body.email, 160);
  const guestCount = Number(body.guest_count);
  const reservationDate = cleanStr(body.reservation_date, 20);
  const reservationTime = cleanStr(body.reservation_time, 10);
  const note = cleanStr(body.note, 500);
  const tags = Array.isArray(body.tags)
    ? body.tags.map((t) => cleanStr(t, 40)).filter(Boolean).slice(0, 10)
    : [];
  const source = cleanStr(body.source, 30) || 'web';
  const idempotencyKey = cleanStr(body.idempotency_key, 120) || null;

  if (!Number.isInteger(guestCount) || guestCount < 1 || !reservationDate || !reservationTime) {
    return sendJson(res, 400, {
      ok: false,
      code: 'INVALID_INPUT',
      message: 'Lütfen tarih, saat ve kişi sayısı bilgilerini eksiksiz girin.',
    });
  }

  try {
    const sb = getStaffSupabase();
    const { data, error } = await sb.rpc('create_reservation_safe', {
      p_full_name: fullName,
      p_phone: phone,
      p_email: email,
      p_guest_count: guestCount,
      p_reservation_date: reservationDate,
      p_reservation_time: reservationTime,
      p_note: note,
      p_tags: tags,
      p_source: source,
      p_idempotency_key: idempotencyKey,
    });

    if (error || !data) {
      console.error('[reservation-api] RPC hatası:', error?.message || 'empty');
      return sendJson(res, 500, {
        ok: false,
        code: 'SERVER_ERROR',
        message: 'Sunucu hatası oluştu. Lütfen birkaç saniye sonra tekrar deneyin.',
      });
    }

    // Savunma derinliği: yalnızca müşteriye güvenli alanları geçir
    const payload = data as Record<string, unknown>;
    if (payload.ok && payload.reservation && typeof payload.reservation === 'object') {
      const r = payload.reservation as Record<string, unknown>;
      return sendJson(res, 200, {
        ok: true,
        same_day_warning: Boolean(payload.same_day_warning),
        idempotent: Boolean(payload.idempotent),
        reservation: {
          id: r.id,
          reservation_code: r.reservation_code,
          full_name: r.full_name,
          phone: r.phone,
          guest_count: r.guest_count,
          reservation_date: r.reservation_date,
          reservation_time: r.reservation_time,
          note: r.note,
          tags: r.tags,
          status: r.status,
          created_at: r.created_at,
        },
      });
    }

    return sendJson(res, 200, payload);
  } catch (err) {
    console.error('[reservation-api] Beklenmeyen hata:', err instanceof Error ? err.message : err);
    return sendJson(res, 500, {
      ok: false,
      code: 'SERVER_ERROR',
      message: 'Sunucu hatası oluştu. Lütfen birkaç saniye sonra tekrar deneyin.',
    });
  }
}

async function handlePublicApply(req: ApiReq, res: ApiRes) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`franchise:apply:${ip}`, 5, 600);
  if (!rl.allowed) {
    return sendJson(res, rl.unavailable ? 503 : 429, {
      ok: false,
      error: rl.unavailable
        ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen birkaç dakika sonra tekrar deneyin.'
        : 'Çok fazla başvuru denemesi yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Geçersiz istek gövdesi.' });
  }

  // Honeypot anti-spam check
  if (cleanStr(body.website, 100)) {
    return sendJson(res, 200, { ok: true, id: null });
  }

  const firstName = cleanStr(body.first_name, 80);
  const lastName = cleanStr(body.last_name, 80);
  const phone = cleanStr(body.phone, 30);
  const emailRaw = cleanStr(body.email, 120).toLowerCase();
  const city = cleanStr(body.city, 80);
  const district = cleanStr(body.district, 80);

  if (firstName.length < 2 || lastName.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Lütfen ad ve soyad bilgilerinizi eksiksiz girin.' });
  }

  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return sendJson(res, 400, { ok: false, error: 'Lütfen geçerli bir telefon numarası girin.' });
  }

  if (city.length < 2 || district.length < 2) {
    return sendJson(res, 400, { ok: false, error: 'Lütfen şehir ve ilçe bilgilerinizi girin.' });
  }

  const email = emailRaw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailRaw) ? emailRaw : null;
  if (emailRaw && !email) {
    return sendJson(res, 400, { ok: false, error: 'Lütfen geçerli bir e-posta adresi girin.' });
  }

  const ipHash = crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
  let savedId: string | null = null;
  let dbSaved = false;

  try {
    const sb = getStaffSupabase();
    const { data, error } = await sb
      .from('franchise_applications')
      .insert({
        first_name: firstName,
        last_name: lastName,
        phone,
        email,
        city,
        district,
        status: 'new',
        source_ip_hash: ipHash,
      })
      .select('id')
      .single();

    if (!error && data?.id) {
      savedId = String(data.id);
      dbSaved = true;
    } else if (error) {
      console.error('[franchise] Supabase insert warning:', error.message);
    }
  } catch (err) {
    console.error('[franchise] Supabase error:', err instanceof Error ? err.message : err);
  }

  let mailSent = false;
  try {
    const cfg = readSmtpConfigFromEnv();
    if (cfg) {
      const transporter = nodemailer.createTransport({
        host: cfg.host,
        port: cfg.port,
        secure: cfg.port === 465,
        requireTLS: cfg.port === 587,
        auth: { user: cfg.user, pass: cfg.pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });

      const fullName = `${firstName} ${lastName}`;
      const submittedAt = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });

      const adminText = [
        'TAAM Club — Yeni Franchise Başvurusu',
        '====================================',
        `Ad Soyad : ${fullName}`,
        `Telefon  : ${phone}`,
        `E-posta  : ${email || 'Belirtilmedi'}`,
        `Şehir    : ${city}`,
        `İlçe     : ${district}`,
        `Tarih    : ${submittedAt}`,
        '',
        'Admin Panelinden takip etmek için: https://www.taamclub.com/admin',
      ].join('\n');

      const adminHtml = `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1A1A1A;border:1px solid #EAE6DF;border-radius:12px;overflow:hidden">
          <div style="background:#002664;color:#fff;padding:20px 24px">
            <h2 style="margin:0;font-size:20px">Yeni Franchise Başvurusu — TAAM Club</h2>
            <p style="margin:6px 0 0;font-size:12px;opacity:0.8">${escapeHtml(submittedAt)}</p>
          </div>
          <div style="padding:20px 24px;background:#fff">
            <table style="width:100%;border-collapse:collapse;font-size:14px">
              <tr><td style="padding:8px 0;color:#666;width:120px">Ad Soyad</td><td style="padding:8px 0;font-weight:bold">${escapeHtml(fullName)}</td></tr>
              <tr><td style="padding:8px 0;color:#666">Telefon</td><td style="padding:8px 0"><a href="tel:${escapeHtml(phoneDigits)}" style="color:#002664;font-weight:bold">${escapeHtml(phone)}</a></td></tr>
              <tr><td style="padding:8px 0;color:#666">E-posta</td><td style="padding:8px 0">${email ? escapeHtml(email) : 'Belirtilmedi'}</td></tr>
              <tr><td style="padding:8px 0;color:#666">Şehir / İlçe</td><td style="padding:8px 0;font-weight:bold">${escapeHtml(city)} / ${escapeHtml(district)}</td></tr>
            </table>
            <div style="margin-top:20px;padding-top:14px;border-top:1px solid #EAE6DF">
              <a href="https://www.taamclub.com/admin" style="display:inline-block;background:#002664;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:bold">Admin Panelinde Görüntüle</a>
            </div>
          </div>
        </div>
      `;

      await transporter.sendMail({
        from: `"TAAM Club Franchise" <${cfg.user}>`,
        to: FRANCHISE_INBOX,
        replyTo: email ?? undefined,
        subject: `Yeni Franchise Başvurusu: ${fullName} (${city} / ${district})`,
        text: adminText,
        html: adminHtml,
      });
      mailSent = true;

      if (email) {
        const confirmText = [
          `Merhaba ${fullName},`,
          '',
          'TAAM Club (Taam by Güzide Mertcan) franchise ve iş birliği başvurunuz başarıyla alınmıştır.',
          '',
          `Başvuru Bölgesi: ${city} / ${district}`,
          `İletişim Numaranız: ${phone}`,
          '',
          'Yatırım ve franchise koşulları ön değerlendirme sonrası sizinle paylaşılmaktadır. Ekibimiz en kısa sürede tarafınızla iletişime geçecektir.',
          '',
          'Saygılarımızla,',
          'TAAM Club Franchise Ekibi',
          'info@taamclub.com | 0539 389 15 37',
          'https://www.taamclub.com/franchise',
        ].join('\n');

        await transporter.sendMail({
          from: `"TAAM Club" <${cfg.user}>`,
          to: email,
          replyTo: FRANCHISE_INBOX,
          subject: 'TAAM Club Franchise Başvurunuz Alındı',
          text: confirmText,
        });
      }
    }
  } catch (err) {
    console.error('[franchise] Mail send error:', err instanceof Error ? err.message : err);
  }

  if (!dbSaved && !mailSent) {
    return sendJson(res, 503, {
      ok: false,
      error: 'Başvurunuz şu an iletilemedi. Lütfen 0539 389 15 37 veya info@taamclub.com üzerinden ulaşın.',
    });
  }

  return sendJson(res, 200, { ok: true, id: savedId, mailSent, dbSaved });
}

export default async function handler(req: ApiReq, res: ApiRes) {
  applySecurityHeaders(res);

  if (getQueryParam(req, '__route') === 'store' || (req.url || '').startsWith('/api/store')) {
    return handleStoreRequest(req, res);
  }

  if (req.method === 'POST') {
    const action = getQueryParam(req, 'action');
    if (action === 'reservation-create') {
      return handlePublicReservationCreate(req, res);
    }
    return handlePublicApply(req, res);
  }

  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return sendJson(res, 401, { ok: false, error: 'Yetkisiz erişim. Lütfen yönetici hesabıyla giriş yapın.' });
  }

  const sb = getStaffSupabase();

  if (req.method === 'GET') {
    const { data, error } = await sb
      .from('franchise_applications')
      .select('id, first_name, last_name, phone, email, city, district, status, admin_notes, created_at, updated_at')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      return sendJson(res, 500, {
        ok: false,
        error: 'Franchise başvuruları yüklenemedi. 011_franchise_applications.sql migration dosyasının çalıştırıldığından emin olun.',
      });
    }

    return sendJson(res, 200, { ok: true, items: data ?? [] });
  }

  if (req.method === 'PATCH') {
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Geçersiz istek.' });
    }

    const id = String(body.id ?? '').trim();
    if (!id) {
      return sendJson(res, 400, { ok: false, error: 'Başvuru ID gerekli.' });
    }

    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.status === 'string') {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return sendJson(res, 400, { ok: false, error: 'Geçersiz durum değeri.' });
      }
      patch.status = body.status;
    }

    if (typeof body.admin_notes === 'string') {
      patch.admin_notes = body.admin_notes.trim().slice(0, 2000);
    }

    const { data, error } = await sb
      .from('franchise_applications')
      .update(patch)
      .eq('id', id)
      .select('id, first_name, last_name, phone, email, city, district, status, admin_notes, created_at, updated_at')
      .single();

    if (error) {
      return sendJson(res, 500, { ok: false, error: 'Başvuru güncellenemedi.' });
    }

    return sendJson(res, 200, { ok: true, item: data });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id').trim();
    if (!id) {
      return sendJson(res, 400, { ok: false, error: 'Silinecek başvuru ID gerekli.' });
    }

    const { error } = await sb.from('franchise_applications').delete().eq('id', id);
    if (error) {
      return sendJson(res, 500, { ok: false, error: 'Başvuru silinemedi.' });
    }

    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}

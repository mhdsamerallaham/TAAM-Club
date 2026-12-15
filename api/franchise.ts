import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { requireAdmin } from './staff/_lib/adminAuth.js';
import { getSupabaseAdmin } from './staff/_lib/supabase.js';
import { readSmtpConfigFromEnv } from './staff/_lib/mailer.js';
import { checkRateLimit } from './staff/_lib/rateLimit.js';
import { applySecurityHeaders, getClientIp, readJsonBody, sendJson } from './staff/_lib/http.js';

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

async function handlePublicApply(req: VercelRequest, res: VercelResponse) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`franchise:apply:${ip}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return sendJson(res, 429, {
      ok: false,
      error: 'Çok fazla başvuru denemesi yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.',
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody<Record<string, unknown>>(req);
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
    const sb = getSupabaseAdmin();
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applySecurityHeaders(res);

  if (req.method === 'POST') {
    return handlePublicApply(req, res);
  }

  const admin = await requireAdmin(req);
  if (!admin) {
    return sendJson(res, 401, { ok: false, error: 'Yetkisiz erişim. Lütfen yönetici hesabıyla giriş yapın.' });
  }

  const sb = getSupabaseAdmin();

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
      body = await readJsonBody<Record<string, unknown>>(req);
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
    const id = String(req.query.id ?? '').trim();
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

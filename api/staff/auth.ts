import { z } from 'zod';
import {
  type ApiReq,
  type ApiRes,
  getClientIp,
  getQueryParam,
  getUserAgent,
  readJsonBody,
  sendJson,
} from './_lib/http.js';
import { getStaffSupabase } from './_lib/supabase.js';
import {
  generateSecureToken,
  hashPassword,
  isStrongPassword,
  normalizeTrPhone,
  sha256Hex,
  verifyPassword,
} from './_lib/crypto.js';
import {
  clearCookie,
  ensureCsrfCookie,
  setSignedHttpOnlyCookie,
  STAFF_SESSION_COOKIE,
  verifyCsrf,
} from './_lib/cookies.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { getAuthenticatedEmployee, getLatestConsentDocuments } from './_lib/authHelpers.js';
import { requestPasswordResetOtp, verifyOtpAndResetPassword } from './_lib/passwordResetService.js';
import { writeAuditLog } from './_lib/audit.js';

const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 gün
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad soyad en az 2 karakter olmalıdır.').max(120),
  phone: z.string().trim().min(10),
  email: z.string().trim().email('Geçerli bir e-posta adresi girin.').max(160),
  password: z.string().min(8, 'Şifre en az 8 karakter olmalıdır.').max(128),
  acceptedConsents: z
    .array(
      z.object({
        document_type: z.enum(['kvkk_aydinlatma', 'personel_sozlesme']),
        version: z.string().min(1),
      }),
    )
    .min(2, 'KVKK Aydınlatma Metni ve Sözleşme onaylanmalıdır.'),
});

const loginSchema = z.object({
  phone: z.string().trim().min(10),
  password: z.string().min(1).max(128),
});

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const action = getQueryParam(req, 'action');
  const method = (req.method || 'GET').toUpperCase();
  const ip = getClientIp(req);
  const ua = getUserAgent(req);

  try {
    // ── GET ?action=consents (Kayıt ekranı için en güncel KVKK/sözleşme taslakları + CSRF) ─
    if (method === 'GET' && action === 'consents') {
      const csrfToken = ensureCsrfCookie(req, res);
      const documents = await getLatestConsentDocuments();
      sendJson(res, 200, { csrfToken, documents });
      return;
    }

    // ── GET ?action=me (Mevcut personel oturumu) ─────────────────────────────
    if (method === 'GET' && action === 'me') {
      const csrfToken = ensureCsrfCookie(req, res);
      const auth = await getAuthenticatedEmployee(req);
      if (!auth) {
        sendJson(res, 200, { authenticated: false, csrfToken });
        return;
      }
      sendJson(res, 200, {
        authenticated: true,
        csrfToken,
        employee: auth.employee,
        needsEmailUpdate: auth.needsEmailUpdate,
        pendingConsents: auth.pendingConsents,
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
      return;
    }

    if (!verifyCsrf(req)) {
      sendJson(res, 403, { error: 'Güvenlik doğrulaması başarısız. Sayfayı yenileyip tekrar deneyin.' });
      return;
    }

    const body = await readJsonBody(req);
    const db = getStaffSupabase();

    // ── POST ?action=register ────────────────────────────────────────────────
    if (action === 'register') {
      const rl = await checkRateLimit(`register:${ip}`, 10, 3600);
      if (!rl.allowed) {
        sendJson(res, rl.unavailable ? 503 : 429, {
          error: rl.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla kayıt denemesi. Lütfen daha sonra tekrar deneyin.',
        });
        return;
      }

      const parsed = registerSchema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: parsed.error.issues[0]?.message || 'Geçersiz kayıt bilgileri.' });
        return;
      }

      const phone = normalizeTrPhone(parsed.data.phone);
      if (!phone) {
        sendJson(res, 400, { error: 'Geçerli bir Türkiye cep telefonu numarası girin (05XX XXX XX XX).' });
        return;
      }

      const email = parsed.data.email.toLowerCase();
      const latestDocs = await getLatestConsentDocuments();
      for (const doc of latestDocs) {
        const ok = parsed.data.acceptedConsents.some(
          (a) => a.document_type === doc.document_type && a.version === doc.version,
        );
        if (!ok) {
          sendJson(res, 400, {
            error: 'Güncel KVKK Aydınlatma Metni ve Personel Takip Sözleşmesi onaylanmadan kayıt yapılamaz.',
          });
          return;
        }
      }

      const { data: existingPhone } = await db
        .from('staff_employees')
        .select('id')
        .eq('phone', phone)
        .maybeSingle();
      if (existingPhone) {
        sendJson(res, 409, { error: 'Bu bilgilerle kayıt tamamlanamadı. Zaten hesabınız varsa giriş yapın.' });
        return;
      }

      const { data: existingEmail } = await db
        .from('staff_employees')
        .select('id')
        .eq('email', email)
        .maybeSingle();
      if (existingEmail) {
        sendJson(res, 409, { error: 'Bu bilgilerle kayıt tamamlanamadı. Farklı bir e-posta deneyin.' });
        return;
      }

      const passwordHash = hashPassword(parsed.data.password);
      const { data: created, error: createErr } = await db
        .from('staff_employees')
        .insert({
          full_name: parsed.data.fullName,
          phone,
          email,
          password_hash: passwordHash,
          status: 'pending',
          must_change_password: false,
        })
        .select('id, full_name, status')
        .single();

      if (createErr || !created) {
        sendJson(res, 500, { error: 'Kayıt oluşturulamadı. Lütfen tekrar deneyin.' });
        return;
      }

      // KVKK & Sözleşme onay kayıtları (kullanıcı, doküman, sürüm, zaman, IP, user-agent)
      await db.from('staff_consents').insert(
        latestDocs.map((doc) => ({
          employee_id: created.id,
          document_type: doc.document_type,
          version: doc.version,
          ip,
          user_agent: ua,
        })),
      );

      // Oturum oluştur (pending personel sadece "Yönetici onayı bekleniyor" ekranını görür)
      const rawSession = generateSecureToken(32);
      const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
      await db.from('staff_sessions').insert({
        employee_id: created.id,
        token_hash: sha256Hex(rawSession),
        expires_at: expiresAt,
        ip,
        user_agent: ua,
      });

      setSignedHttpOnlyCookie(res, STAFF_SESSION_COOKIE, rawSession, SESSION_MAX_AGE_SEC);
      await writeAuditLog({
        actorType: 'employee',
        actorId: created.id,
        action: 'employee_registered',
        targetId: created.id,
      });

      sendJson(res, 201, {
        ok: true,
        message: 'Kaydınız alındı. Yönetici onayından sonra giriş-çıkış yapabilirsiniz.',
      });
      return;
    }

    // ── POST ?action=login ───────────────────────────────────────────────────
    if (action === 'login') {
      const rlIp = await checkRateLimit(`login-ip:${ip}`, 20, 900);
      if (!rlIp.allowed) {
        sendJson(res, rlIp.unavailable ? 503 : 429, {
          error: rlIp.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.',
        });
        return;
      }

      const parsed = loginSchema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Telefon numarası veya şifre hatalı.' });
        return;
      }

      const phone = normalizeTrPhone(parsed.data.phone);
      if (!phone) {
        sendJson(res, 401, { error: 'Telefon numarası veya şifre hatalı.' });
        return;
      }

      const rlPhone = await checkRateLimit(`login-phone:${sha256Hex(phone)}`, 10, 900);
      if (!rlPhone.allowed) {
        sendJson(res, rlPhone.unavailable ? 503 : 429, {
          error: rlPhone.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla hatalı deneme. Lütfen daha sonra tekrar deneyin.',
        });
        return;
      }

      const { data: emp } = await db
        .from('staff_employees')
        .select('id, password_hash, status, failed_login_attempts, locked_until')
        .eq('phone', phone)
        .maybeSingle();

      if (!emp || emp.status === 'inactive') {
        sendJson(res, 401, { error: 'Telefon numarası veya şifre hatalı.' });
        return;
      }

      if (emp.locked_until && new Date(emp.locked_until) > new Date()) {
        sendJson(res, 423, {
          error: 'Hesap çok fazla hatalı deneme nedeniyle geçici olarak kilitlendi. Lütfen biraz sonra tekrar deneyin.',
        });
        return;
      }

      const valid = verifyPassword(parsed.data.password, emp.password_hash);
      if (!valid) {
        const nextAttempts = Number(emp.failed_login_attempts || 0) + 1;
        const lockedUntil =
          nextAttempts >= MAX_LOGIN_ATTEMPTS
            ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString()
            : null;
        await db
          .from('staff_employees')
          .update({ failed_login_attempts: nextAttempts, locked_until: lockedUntil })
          .eq('id', emp.id);
        sendJson(res, 401, { error: 'Telefon numarası veya şifre hatalı.' });
        return;
      }

      await db
        .from('staff_employees')
        .update({ failed_login_attempts: 0, locked_until: null })
        .eq('id', emp.id);

      const rawSession = generateSecureToken(32);
      const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString();
      await db.from('staff_sessions').insert({
        employee_id: emp.id,
        token_hash: sha256Hex(rawSession),
        expires_at: expiresAt,
        ip,
        user_agent: ua,
      });

      setSignedHttpOnlyCookie(res, STAFF_SESSION_COOKIE, rawSession, SESSION_MAX_AGE_SEC);
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=logout ──────────────────────────────────────────────────
    if (action === 'logout') {
      const auth = await getAuthenticatedEmployee(req);
      if (auth) {
        await db
          .from('staff_sessions')
          .update({ revoked_at: new Date().toISOString() })
          .eq('id', auth.sessionId);
      }
      clearCookie(res, STAFF_SESSION_COOKIE);
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=forgot-password (E-posta OTP) ───────────────────────────
    if (action === 'forgot-password') {
      const rlIp = await checkRateLimit(`otp-req-ip:${ip}`, 8, 900);
      if (!rlIp.allowed) {
        sendJson(res, rlIp.unavailable ? 503 : 429, {
          error: rlIp.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla kod talebi. Lütfen 15 dakika sonra tekrar deneyin.',
        });
        return;
      }

      const phone = normalizeTrPhone(String(body.phone || ''));
      if (!phone) {
        sendJson(res, 400, { error: 'Geçerli bir telefon numarası girin.' });
        return;
      }

      const rlPhone = await checkRateLimit(`otp-req-phone:${sha256Hex(phone)}`, 4, 900);
      if (!rlPhone.allowed) {
        sendJson(res, rlPhone.unavailable ? 503 : 429, {
          error: rlPhone.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Bu numara için çok fazla kod istendi. Lütfen biraz bekleyin.',
        });
        return;
      }

      const result = await requestPasswordResetOtp(phone);
      if (result.smtpUnavailable) {
        sendJson(res, 503, {
          error:
            'Şu anda doğrulama e-postası gönderilemiyor. Lütfen yöneticinizden şifre sıfırlama talep edin.',
        });
        return;
      }

      // Bilgi sızdırmayan genel yanıt
      sendJson(res, 200, {
        ok: true,
        message:
          'Bu telefon numarasıyla kayıtlı ve e-postası tanımlı bir hesap varsa 6 haneli doğrulama kodu e-posta adresinize gönderildi.',
      });
      return;
    }

    // ── POST ?action=reset-password (OTP doğrula + yeni şifre) ───────────────
    if (action === 'reset-password') {
      const rlIp = await checkRateLimit(`otp-ver-ip:${ip}`, 15, 900);
      if (!rlIp.allowed) {
        sendJson(res, rlIp.unavailable ? 503 : 429, {
          error: rlIp.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla deneme. Lütfen daha sonra tekrar deneyin.',
        });
        return;
      }

      const phone = normalizeTrPhone(String(body.phone || ''));
      const otpCode = String(body.otpCode || '').trim();
      const newPassword = String(body.newPassword || '');

      if (!phone) {
        sendJson(res, 400, { error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' });
        return;
      }

      const rlPhone = await checkRateLimit(`otp-ver-phone:${sha256Hex(phone)}`, 8, 900);
      if (!rlPhone.allowed) {
        sendJson(res, rlPhone.unavailable ? 503 : 429, {
          error: rlPhone.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Bu telefon numarası için çok fazla doğrulama denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.',
        });
        return;
      }

      const result = await verifyOtpAndResetPassword({
        normalizedPhone: phone,
        otpCode,
        newPassword,
      });

      if (!result.ok) {
        sendJson(res, 400, { error: result.error });
        return;
      }

      clearCookie(res, STAFF_SESSION_COOKIE);
      sendJson(res, 200, {
        ok: true,
        message: 'Şifreniz güncellendi ve tüm eski oturumlarınız kapatıldı. Yeni şifrenizle giriş yapabilirsiniz.',
      });
      return;
    }

    // ── Oturum gerektiren işlemler ───────────────────────────────────────────
    const auth = await getAuthenticatedEmployee(req);
    if (!auth) {
      sendJson(res, 401, { error: 'Oturum gerekli.' });
      return;
    }

    // ── POST ?action=change-password (İlk giriş zorunlu veya isteğe bağlı) ──
    if (action === 'change-password') {
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!isStrongPassword(newPassword)) {
        sendJson(res, 400, { error: 'Yeni şifre en az 8 karakter olmalıdır.' });
        return;
      }

      const { data: empRow } = await db
        .from('staff_employees')
        .select('password_hash')
        .eq('id', auth.employee.id)
        .single();

      if (!empRow || !verifyPassword(currentPassword, empRow.password_hash)) {
        sendJson(res, 400, { error: 'Mevcut şifre hatalı.' });
        return;
      }

      const nowIso = new Date().toISOString();
      await db
        .from('staff_employees')
        .update({ password_hash: hashPassword(newPassword), must_change_password: false })
        .eq('id', auth.employee.id);

      // Tüm eski oturumları iptal et ve mevcut oturumu yenile
      await db
        .from('staff_sessions')
        .update({ revoked_at: nowIso })
        .eq('employee_id', auth.employee.id)
        .is('revoked_at', null);

      const newSessionToken = generateSecureToken(32);
      await db.from('staff_sessions').insert({
        employee_id: auth.employee.id,
        token_hash: sha256Hex(newSessionToken),
        expires_at: new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000).toISOString(),
        ip,
        user_agent: ua,
      });
      setSignedHttpOnlyCookie(res, STAFF_SESSION_COOKIE, newSessionToken, SESSION_MAX_AGE_SEC);

      await writeAuditLog({
        actorType: 'employee',
        actorId: auth.employee.id,
        action: 'password_changed',
        targetId: auth.employee.id,
      });

      sendJson(res, 200, { ok: true, message: 'Şifreniz başarıyla güncellendi.' });
      return;
    }

    // ── POST ?action=update-email (E-postası boş mevcut personel için zorunlu) ─
    if (action === 'update-email') {
      const emailParsed = z.string().trim().email('Geçerli bir e-posta adresi girin.').max(160).safeParse(body.email);
      if (!emailParsed.success) {
        sendJson(res, 400, { error: emailParsed.error.issues[0]?.message || 'Geçersiz e-posta.' });
        return;
      }
      const email = emailParsed.data.toLowerCase();

      const { data: conflict } = await db
        .from('staff_employees')
        .select('id')
        .eq('email', email)
        .neq('id', auth.employee.id)
        .maybeSingle();

      if (conflict) {
        sendJson(res, 409, { error: 'Bu e-posta adresi kullanılamıyor.' });
        return;
      }

      await db.from('staff_employees').update({ email }).eq('id', auth.employee.id);
      await writeAuditLog({
        actorType: 'employee',
        actorId: auth.employee.id,
        action: 'employee_email_updated',
        targetId: auth.employee.id,
      });

      sendJson(res, 200, { ok: true, email });
      return;
    }

    // ── POST ?action=delete-account (Mevcut şifre onayı + tek transaction) ──
    if (action === 'delete-account') {
      const password = String(body.password || '');
      const confirmed = body.confirmed === true;
      if (!confirmed) {
        sendJson(res, 400, { error: 'Hesap silme işlemini onaylamanız gerekir.' });
        return;
      }

      const { data: empRow } = await db
        .from('staff_employees')
        .select('password_hash')
        .eq('id', auth.employee.id)
        .single();

      if (!empRow || !verifyPassword(password, empRow.password_hash)) {
        sendJson(res, 400, { error: 'Mevcut şifreniz hatalı. Hesap silinemedi.' });
        return;
      }

      const retentionMode =
        (process.env.ATTENDANCE_RETENTION_MODE || 'anonymize').toLowerCase() === 'delete'
          ? 'delete'
          : 'anonymize';

      const { error: delErr } = await db.rpc('staff_delete_employee_account', {
        p_employee_id: auth.employee.id,
        p_retention_mode: retentionMode,
      });

      if (delErr) {
        sendJson(res, 500, { error: 'Hesap silme sırasında bir hata oluştu.' });
        return;
      }

      await writeAuditLog({
        actorType: 'employee',
        actorId: 'deleted_self',
        action: 'employee_account_deleted',
        details: { retention_mode: retentionMode },
      });

      clearCookie(res, STAFF_SESSION_COOKIE);
      sendJson(res, 200, { ok: true, message: 'Hesabınız ve kişisel verileriniz kalıcı olarak silindi.' });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz işlem.' });
  } catch (err) {
    console.error('[staff-auth] Beklenmeyen hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Sunucu hatası oluştu.' });
  }
}

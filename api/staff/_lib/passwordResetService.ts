import { getStaffSupabase } from './supabase.js';
import { generateOtp6, hashOtp, hashPassword, isStrongPassword } from './crypto.js';
import { defaultResetCodeSender, type ResetCodeSender } from './mailer.js';
import { writeAuditLog } from './audit.js';

export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_LOCK_MINUTES = 15;

export interface RequestResetResult {
  sent: boolean;
  smtpUnavailable?: boolean;
}

/**
 * Telefon numarasına bağlı personelin kayıtlı e-postasına 6 haneli tek kullanımlık
 * şifre sıfırlama OTP'si üretir ve gönderir.
 * Çağıran endpoint bilgi sızdırmamak için her durumda aynı genel mesajı döner
 * (yalnızca SMTP hiç ayarlı değilse/ulaşılamıyorsa genel hata + yönetici yedeği uyarısı).
 */
export async function requestPasswordResetOtp(
  normalizedPhone: string,
  sender: ResetCodeSender = defaultResetCodeSender,
): Promise<RequestResetResult> {
  const db = getStaffSupabase();

  const { data: employee } = await db
    .from('staff_employees')
    .select('id, full_name, email, status')
    .eq('phone', normalizedPhone)
    .maybeSingle();

  if (!employee || !employee.email || employee.status === 'inactive') {
    // Bilgi sızdırmamak için sessizce tamamla
    return { sent: false };
  }

  const code = generateOtp6();
  const codeHash = hashOtp(employee.id, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60_000).toISOString();

  // Eski kullanılmamış OTP'leri geçersiz kıl
  await db
    .from('staff_password_resets')
    .update({ used_at: new Date().toISOString() })
    .eq('employee_id', employee.id)
    .is('used_at', null);

  const { error: insertErr } = await db.from('staff_password_resets').insert({
    employee_id: employee.id,
    code_hash: codeHash,
    expires_at: expiresAt,
    attempts: 0,
  });

  if (insertErr) {
    throw new Error('OTP_SAVE_FAILED');
  }

  try {
    await sender.sendResetCode({
      toEmail: employee.email,
      fullName: employee.full_name,
      code,
      expiresMinutes: OTP_TTL_MINUTES,
    });
  } catch (err) {
    console.error('[staff-otp] E-posta gönderim hatası:', err instanceof Error ? err.message : 'SMTP_ERROR');
    return { sent: false, smtpUnavailable: true };
  }

  await writeAuditLog({
    actorType: 'employee',
    actorId: employee.id,
    action: 'password_reset_otp_requested',
    targetId: employee.id,
  });

  return { sent: true };
}

export interface VerifyResetResult {
  ok: boolean;
  error?: string;
}

/**
 * 6 haneli OTP'yi doğrular, yeni şifreyi belirler ve personelin TÜM eski oturumlarını iptal eder.
 */
export async function verifyOtpAndResetPassword(params: {
  normalizedPhone: string;
  otpCode: string;
  newPassword: string;
}): Promise<VerifyResetResult> {
  if (!isStrongPassword(params.newPassword)) {
    return { ok: false, error: 'Yeni şifre en az 8 karakter olmalıdır.' };
  }
  if (!/^\d{6}$/.test(params.otpCode)) {
    return { ok: false, error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' };
  }

  const db = getStaffSupabase();
  const { data: employee } = await db
    .from('staff_employees')
    .select('id, status')
    .eq('phone', params.normalizedPhone)
    .maybeSingle();

  if (!employee || employee.status === 'inactive') {
    return { ok: false, error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' };
  }

  const { data: otpRow } = await db
    .from('staff_password_resets')
    .select('*')
    .eq('employee_id', employee.id)
    .is('used_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otpRow) {
    return { ok: false, error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' };
  }

  const now = new Date();
  if (otpRow.locked_until && new Date(otpRow.locked_until) > now) {
    return {
      ok: false,
      error: 'Çok fazla hatalı deneme yapıldı. Lütfen daha sonra yeni kod isteyin veya yöneticinizden sıfırlama talep edin.',
    };
  }

  if (new Date(otpRow.expires_at) < now) {
    return { ok: false, error: 'Doğrulama kodunun süresi dolmuş. Lütfen yeni kod isteyin.' };
  }

  const candidateHash = hashOtp(employee.id, params.otpCode);
  if (candidateHash !== otpRow.code_hash) {
    const nextAttempts = Number(otpRow.attempts || 0) + 1;
    const lockedUntil =
      nextAttempts >= OTP_MAX_ATTEMPTS
        ? new Date(Date.now() + OTP_LOCK_MINUTES * 60_000).toISOString()
        : null;

    await db
      .from('staff_password_resets')
      .update({ attempts: nextAttempts, locked_until: lockedUntil })
      .eq('id', otpRow.id);

    return { ok: false, error: 'Doğrulama kodu geçersiz veya süresi dolmuş.' };
  }

  // Başarılı: OTP'yi tüket, şifreyi güncelle, TÜM eski oturumları iptal et
  const nowIso = now.toISOString();
  const newHash = hashPassword(params.newPassword);

  await db
    .from('staff_password_resets')
    .update({ used_at: nowIso })
    .eq('id', otpRow.id);

  await db
    .from('staff_employees')
    .update({
      password_hash: newHash,
      must_change_password: false,
      failed_login_attempts: 0,
      locked_until: null,
    })
    .eq('id', employee.id);

  await db
    .from('staff_sessions')
    .update({ revoked_at: nowIso })
    .eq('employee_id', employee.id)
    .is('revoked_at', null);

  await writeAuditLog({
    actorType: 'employee',
    actorId: employee.id,
    action: 'password_reset_via_otp',
    targetId: employee.id,
  });

  return { ok: true };
}

import nodemailer from 'nodemailer';

/**
 * Soyut şifre sıfırlama kodu gönderici arayüzü.
 * İleride farklı e-posta sağlayıcısına geçmek gerektiğinde sadece bu arayüzün
 * implementasyonu değiştirilir.
 */
export interface ResetCodeSender {
  sendResetCode(params: {
    toEmail: string;
    fullName: string;
    code: string;
    expiresMinutes: number;
  }): Promise<void>;
}

export interface SmtpConfig {
  host: string;
  port: 465 | 587;
  user: string;
  pass: string;
  from: string;
}

export function readSmtpConfigFromEnv(): SmtpConfig | null {
  const host = (process.env.SMTP_HOST || '').trim();
  const portRaw = Number(process.env.SMTP_PORT || '');
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const from = (process.env.SMTP_FROM || user).trim();

  if (!host || !user || !pass || !from) {
    return null;
  }

  // Port 25 güvenlik gereği kesinlikle reddedilir; yalnızca 465 (SSL) veya 587 (STARTTLS)
  if (portRaw !== 465 && portRaw !== 587) {
    throw new Error('SMTP_PORT_INVALID: Yalnızca 465 (SSL) veya 587 (STARTTLS) desteklenir.');
  }

  return { host, port: portRaw, user, pass, from };
}

export class SmtpResetCodeSender implements ResetCodeSender {
  async sendResetCode(params: {
    toEmail: string;
    fullName: string;
    code: string;
    expiresMinutes: number;
  }): Promise<void> {
    const cfg = readSmtpConfigFromEnv();
    if (!cfg) {
      throw new Error('SMTP_NOT_CONFIGURED');
    }

    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465, // 465 = SSL, 587 = STARTTLS
      requireTLS: cfg.port === 587,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    const textBody = [
      `Merhaba ${params.fullName},`,
      '',
      'TAAM Club Personel Mesai Takip sistemi için şifre sıfırlama doğrulama kodunuz:',
      '',
      `Kod: ${params.code}`,
      '',
      `Bu kod ${params.expiresMinutes} dakika süreyle geçerlidir ve tek kullanımlıktır.`,
      'Eğer bu talebi siz oluşturmadıysanız bu e-postayı dikkate almayınız.',
      '',
      'TAAM Club',
    ].join('\n');

    await transporter.sendMail({
      from: cfg.from,
      to: params.toEmail,
      subject: 'TAAM Club — Şifre Sıfırlama Doğrulama Kodu',
      text: textBody,
    });
  }
}

export const defaultResetCodeSender: ResetCodeSender = new SmtpResetCodeSender();

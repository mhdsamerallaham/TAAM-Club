import crypto from 'node:crypto';

export type PaymentMode = 'mock' | 'sandbox' | 'live';

export interface CreatePaymentInput {
  orderNo: string;
  amount: number;
  currency: string;
  customerPhone: string;
  customerName: string;
  description: string;
}

export interface CreatePaymentResult {
  ok: boolean;
  provider: 'pawapay';
  mode: PaymentMode;
  paymentRef: string;
  status: 'pending' | 'paid' | 'failed';
  redirectUrl?: string;
  message: string;
}

export interface PaymentProvider {
  readonly name: 'pawapay';
  getMode(): PaymentMode;
  isConfigured(): boolean;
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean;
  testConnection(): Promise<{ ok: boolean; mode: PaymentMode; message: string }>;
}

/**
 * PawaPay (https://www.pawapay.io/) Payment Adapter.
 * - API token (PAWAPAY_API_TOKEN) tanımlı değilse otomatik güvenli Mock/Test modunda çalışır.
 * - Token tanımlandığında Sandbox (https://api.sandbox.pawapay.io) veya Live (https://api.pawapay.io)
 *   Deposits API'si ile native fetch üzerinden iletişim kurar.
 */
export class PawaPayAdapter implements PaymentProvider {
  readonly name = 'pawapay' as const;

  getMode(): PaymentMode {
    const token = (process.env.PAWAPAY_API_TOKEN || '').trim();
    if (!token) return 'mock';
    return (process.env.PAWAPAY_ENV || 'sandbox').toLowerCase() === 'production' ? 'live' : 'sandbox';
  }

  isConfigured(): boolean {
    return Boolean((process.env.PAWAPAY_API_TOKEN || '').trim());
  }

  private getBaseUrl(): string {
    return this.getMode() === 'live'
      ? 'https://api.pawapay.io'
      : 'https://api.sandbox.pawapay.io';
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const mode = this.getMode();
    const depositId = crypto.randomUUID();

    if (mode === 'mock') {
      return {
        ok: true,
        provider: 'pawapay',
        mode: 'mock',
        paymentRef: `PAWA-TEST-${depositId.slice(0, 8).toUpperCase()}`,
        status: 'paid',
        message: 'PawaPay test/mock modu: Ödeme simülasyonu başarıyla onaylandı.',
      };
    }

    const token = (process.env.PAWAPAY_API_TOKEN || '').trim();
    const payload = {
      depositId,
      amount: input.amount.toFixed(2),
      currency: input.currency,
      payer: {
        type: 'MSISDN',
        address: { value: input.customerPhone.replace(/\D/g, '') },
      },
      statementDescription: input.description.slice(0, 22),
      metadata: [{ fieldName: 'orderNo', fieldValue: input.orderNo }],
    };

    try {
      const resp = await fetch(`${this.getBaseUrl()}/deposits`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        return {
          ok: false,
          provider: 'pawapay',
          mode,
          paymentRef: depositId,
          status: 'failed',
          message: `PawaPay API hatası (HTTP ${resp.status}).`,
        };
      }

      return {
        ok: true,
        provider: 'pawapay',
        mode,
        paymentRef: depositId,
        status: 'pending',
        message: 'PawaPay ödeme talebi oluşturuldu, onay bekleniyor.',
      };
    } catch {
      return {
        ok: false,
        provider: 'pawapay',
        mode,
        paymentRef: depositId,
        status: 'failed',
        message: 'PawaPay sunucusuna erişilemedi.',
      };
    }
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
    const secret = (process.env.PAWAPAY_WEBHOOK_SECRET || '').trim();
    if (!secret) return this.getMode() === 'mock';
    if (!signatureHeader) return false;
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signatureHeader.trim(), 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  async testConnection(): Promise<{ ok: boolean; mode: PaymentMode; message: string }> {
    const mode = this.getMode();
    if (mode === 'mock') {
      return {
        ok: true,
        mode: 'mock',
        message: 'PAWAPAY_API_TOKEN tanımlı değil — Test/Mock ödeme adaptörü hazır ve çalışıyor.',
      };
    }

    try {
      const token = (process.env.PAWAPAY_API_TOKEN || '').trim();
      const resp = await fetch(`${this.getBaseUrl()}/active-conf`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return {
        ok: resp.ok,
        mode,
        message: resp.ok
          ? `PawaPay (${mode}) bağlantısı başarılı.`
          : `PawaPay (${mode}) yanıt kodu: HTTP ${resp.status}`,
      };
    } catch {
      return { ok: false, mode, message: `PawaPay (${mode}) bağlantı testi başarısız.` };
    }
  }
}

export const defaultPaymentProvider: PaymentProvider = new PawaPayAdapter();

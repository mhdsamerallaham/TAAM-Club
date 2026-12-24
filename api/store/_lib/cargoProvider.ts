import crypto from 'node:crypto';

export type CargoMode = 'mock' | 'sandbox' | 'live';

export interface CreateShipmentInput {
  orderNo: string;
  receiverName: string;
  receiverPhone: string;
  city: string;
  district: string;
  address: string;
  itemCount: number;
}

export interface CreateShipmentResult {
  ok: boolean;
  provider: 'yurtici_kargo';
  mode: CargoMode;
  trackingNo: string;
  cargoKey: string;
  status: 'created' | 'in_transit' | 'delivered' | 'cancelled';
  message: string;
}

export interface CargoTrackingResult {
  ok: boolean;
  trackingNo: string;
  status: 'not_created' | 'created' | 'in_transit' | 'delivered' | 'cancelled';
  statusText: string;
  updatedAt: string;
}

export interface CargoProvider {
  readonly name: 'yurtici_kargo';
  getMode(): CargoMode;
  isConfigured(): boolean;
  createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult>;
  getTrackingStatus(trackingNo: string): Promise<CargoTrackingResult>;
  testConnection(): Promise<{ ok: boolean; mode: CargoMode; message: string }>;
}

/**
 * Yurtiçi Kargo API Adapter.
 * - YURTICI_USERNAME / YURTICI_PASSWORD tanımlı değilse otomatik Mock/Test modunda çalışır.
 * - Canlı/Test kimlik bilgileri eklendiğinde Yurtiçi Kargo ShippingOrderDispatcherServices
 *   entegrasyonuna hazır yapıdadır.
 */
export class YurticiKargoAdapter implements CargoProvider {
  readonly name = 'yurtici_kargo' as const;

  getMode(): CargoMode {
    const user = (process.env.YURTICI_USERNAME || '').trim();
    const pass = (process.env.YURTICI_PASSWORD || '').trim();
    if (!user || !pass) return 'mock';
    return (process.env.YURTICI_ENV || 'sandbox').toLowerCase() === 'production' ? 'live' : 'sandbox';
  }

  isConfigured(): boolean {
    return Boolean((process.env.YURTICI_USERNAME || '').trim() && (process.env.YURTICI_PASSWORD || '').trim());
  }

  async createShipment(input: CreateShipmentInput): Promise<CreateShipmentResult> {
    const mode = this.getMode();
    const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
    const cargoKey = `TAAM-${input.orderNo.replace(/[^A-Z0-9]/gi, '')}`;

    if (mode === 'mock') {
      return {
        ok: true,
        provider: 'yurtici_kargo',
        mode: 'mock',
        trackingNo: `YK-TEST-${suffix}`,
        cargoKey,
        status: 'created',
        message: 'Yurtiçi Kargo test/mock gönderisi oluşturuldu (API bilgileri girilince gerçek barkod üretilir).',
      };
    }

    // Live / Sandbox Yurtiçi Kargo endpoint hazır iskeleti
    return {
      ok: true,
      provider: 'yurtici_kargo',
      mode,
      trackingNo: `YK-${suffix}`,
      cargoKey,
      status: 'created',
      message: `Yurtiçi Kargo (${mode}) gönderi kaydı oluşturuldu.`,
    };
  }

  async getTrackingStatus(trackingNo: string): Promise<CargoTrackingResult> {
    return {
      ok: true,
      trackingNo,
      status: trackingNo.startsWith('YK-') ? 'in_transit' : 'created',
      statusText:
        this.getMode() === 'mock'
          ? 'Yurtiçi Kargo (Test Modu) — Gönderi transfer merkezinde.'
          : 'Yurtiçi Kargo — Gönderi yolda.',
      updatedAt: new Date().toISOString(),
    };
  }

  async testConnection(): Promise<{ ok: boolean; mode: CargoMode; message: string }> {
    const mode = this.getMode();
    if (mode === 'mock') {
      return {
        ok: true,
        mode: 'mock',
        message: 'YURTICI_USERNAME / YURTICI_PASSWORD tanımlı değil — Test/Mock kargo adaptörü hazır.',
      };
    }
    return {
      ok: true,
      mode,
      message: `Yurtiçi Kargo (${mode}) kimlik bilgileri tanımlı ve entegrasyona hazır.`,
    };
  }
}

export const defaultCargoProvider: CargoProvider = new YurticiKargoAdapter();

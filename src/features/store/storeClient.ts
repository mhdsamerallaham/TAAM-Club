import {
  DEFAULT_SHIPPING_CONFIG,
  STORE_CATEGORIES,
  STORE_PRODUCTS,
  type StoreCategory,
  type StoreProduct,
} from './catalog';
import { supabase } from '@/lib/supabase/client';

export interface ShippingConfig {
  freeShippingThreshold: number;
  flatShippingFee: number;
  cargoCarrierName: string;
}

export interface StoreOrderItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}

export interface StoreOrder {
  id: string;
  orderNo: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  city: string;
  district: string;
  addressLine: string;
  orderNote?: string | null;
  items: StoreOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  currency: string;
  paymentProvider: 'pawapay';
  paymentMode?: 'mock' | 'sandbox' | 'live';
  paymentStatus: 'pending' | 'authorized' | 'paid' | 'failed' | 'refunded';
  paymentRef?: string | null;
  paymentMessage?: string;
  cargoProvider: 'yurtici_kargo';
  cargoTrackingNo?: string | null;
  cargoStatus: 'not_created' | 'created' | 'in_transit' | 'delivered' | 'cancelled';
  orderStatus: 'new' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';
  adminNotes?: string | null;
  createdAt: string;
}

export interface StoreIntegrationConfig {
  providerKey: 'pawapay' | 'yurtici_kargo' | 'trendyol_market' | 'yemeksepeti_market';
  displayName: string;
  category: 'payment' | 'cargo' | 'marketplace';
  enabled: boolean;
  mode: 'mock' | 'sandbox' | 'live';
  configJson: Record<string, unknown>;
  lastSyncAt?: string | null;
  lastStatus: string;
}

const LS_KEYS = {
  categories: 'taam_store_categories_v10',
  products: 'taam_store_products_v10',
  orders: 'taam_store_orders_v10',
  shipping: 'taam_store_shipping_v10',
  integrations: 'taam_store_integrations_v10',
} as const;

export const DEFAULT_INTEGRATIONS: StoreIntegrationConfig[] = [
  {
    providerKey: 'pawapay',
    displayName: 'PawaPay Ödeme Altyapısı',
    category: 'payment',
    enabled: false,
    mode: 'mock',
    configJson: { webhookPath: '/api/store?action=pawapay-webhook', currency: 'TRY' },
    lastSyncAt: null,
    lastStatus: 'API anahtarı bekleniyor — Test/Mock ödeme adaptörü aktif',
  },
  {
    providerKey: 'yurtici_kargo',
    displayName: 'Yurtiçi Kargo API',
    category: 'cargo',
    enabled: false,
    mode: 'mock',
    configJson: { freeShippingThreshold: 1000, flatShippingFee: 99, defaultServiceType: 'STANDARD' },
    lastSyncAt: null,
    lastStatus: 'API bilgileri bekleniyor — Test/Mock kargo adaptörü aktif',
  },
  {
    providerKey: 'trendyol_market',
    displayName: 'Trendyol Market',
    category: 'marketplace',
    enabled: false,
    mode: 'mock',
    configJson: { autoSyncStock: false, autoSyncPrice: false },
    lastSyncAt: null,
    lastStatus: 'Satıcı API bilgileri bekleniyor (Test/Mock modu hazır)',
  },
  {
    providerKey: 'yemeksepeti_market',
    displayName: 'Yemeksepeti Market',
    category: 'marketplace',
    enabled: false,
    mode: 'mock',
    configJson: { autoSyncStock: false, autoSyncPrice: false },
    lastSyncAt: null,
    lastStatus: 'Vendor API bilgileri bekleniyor (Test/Mock modu hazır)',
  },
];

function readLS<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLS(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  } catch {
    // Fallback to unauthenticated local mode
  }
  return headers;
}

export function getLocalCatalogSnapshot(): {
  categories: StoreCategory[];
  products: StoreProduct[];
  shipping: ShippingConfig;
} {
  return {
    categories: readLS<StoreCategory[]>(LS_KEYS.categories, STORE_CATEGORIES),
    products: readLS<StoreProduct[]>(LS_KEYS.products, STORE_PRODUCTS),
    shipping: readLS<ShippingConfig>(LS_KEYS.shipping, { ...DEFAULT_SHIPPING_CONFIG }),
  };
}

function isJsonResponse(resp: Response): boolean {
  const ct = resp.headers.get('content-type') || '';
  return ct.includes('application/json');
}

function notifyStoreChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('taam-store-updated'));
  }
}

function mergeOrdersByNo(primary: StoreOrder[], secondary: StoreOrder[]): StoreOrder[] {
  const map = new Map<string, StoreOrder>();
  for (const o of secondary) map.set(o.orderNo, o);
  for (const o of primary) map.set(o.orderNo, o);
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function fetchStoreCatalog(): Promise<{
  categories: StoreCategory[];
  products: StoreProduct[];
  shipping: ShippingConfig;
}> {
  const local = getLocalCatalogSnapshot();
  try {
    const resp = await fetch('/api/store?action=catalog');
    if (!resp.ok || !isJsonResponse(resp)) return local;
    const data = await resp.json();
    if (data?.ok && data.source === 'database' && Array.isArray(data.products) && data.products.length > 0) {
      return {
        categories: data.categories,
        products: data.products,
        shipping: data.shipping || local.shipping,
      };
    }
    return {
      categories: local.categories,
      products: local.products,
      shipping: data?.shipping || local.shipping,
    };
  } catch {
    return local;
  }
}

export async function submitStoreOrder(payload: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  city: string;
  district: string;
  addressLine: string;
  orderNote?: string;
  items: StoreOrderItem[];
  shippingConfig: ShippingConfig;
}): Promise<{ ok: boolean; order?: StoreOrder; error?: string }> {
  try {
    const resp = await fetch('/api/store?action=checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (resp.ok && isJsonResponse(resp)) {
      const data = await resp.json();
      if (data?.ok && data.order) {
        const savedOrder: StoreOrder = {
          ...data.order,
          customerName: payload.customerName,
          customerPhone: payload.customerPhone,
          customerEmail: payload.customerEmail || null,
          city: payload.city,
          district: payload.district,
          addressLine: payload.addressLine,
          orderNote: payload.orderNote || null,
          items: payload.items,
          cargoProvider: 'yurtici_kargo',
        };
        const existing = readLS<StoreOrder[]>(LS_KEYS.orders, []);
        writeLS(LS_KEYS.orders, mergeOrdersByNo([savedOrder], existing));
        notifyStoreChanged();
        return { ok: true, order: savedOrder };
      }
      return { ok: false, error: data?.error || 'Sipariş oluşturulamadı.' };
    }
  } catch {
    // Local dev fallback when serverless API is not running
  }

  // Local Mock PawaPay Checkout Fallback
  const subtotal = Number(payload.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0).toFixed(2));
  const shippingFee = subtotal >= payload.shippingConfig.freeShippingThreshold ? 0 : payload.shippingConfig.flatShippingFee;
  const total = Number((subtotal + shippingFee).toFixed(2));
  const now = new Date();
  const rnd = Math.random().toString(16).slice(2, 8).toUpperCase();
  const orderNo = `TAAM-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${rnd}`;

  const mockOrder: StoreOrder = {
    id: `local-${rnd}`,
    orderNo,
    customerName: payload.customerName,
    customerPhone: payload.customerPhone,
    customerEmail: payload.customerEmail || null,
    city: payload.city,
    district: payload.district,
    addressLine: payload.addressLine,
    orderNote: payload.orderNote || null,
    items: payload.items,
    subtotal,
    shippingFee,
    total,
    currency: 'TRY',
    paymentProvider: 'pawapay',
    paymentMode: 'mock',
    paymentStatus: 'paid',
    paymentRef: `PAWA-TEST-${rnd}`,
    paymentMessage: 'PawaPay test/mock modu: Ödeme simülasyonu başarıyla onaylandı.',
    cargoProvider: 'yurtici_kargo',
    cargoTrackingNo: null,
    cargoStatus: 'not_created',
    orderStatus: 'new',
    adminNotes: null,
    createdAt: now.toISOString(),
  };

  const existing = readLS<StoreOrder[]>(LS_KEYS.orders, []);
  writeLS(LS_KEYS.orders, mergeOrdersByNo([mockOrder], existing));
  notifyStoreChanged();
  return { ok: true, order: mockOrder };
}

export async function trackStoreOrder(orderNo: string, phone: string): Promise<{
  ok: boolean;
  order?: StoreOrder & { trackingInfo?: { statusText: string; updatedAt: string } | null };
  error?: string;
}> {
  const normalizedNo = orderNo.trim().toUpperCase();
  const phoneDigits = phone.replace(/\D/g, '');
  try {
    const resp = await fetch(
      `/api/store?action=track&order_no=${encodeURIComponent(normalizedNo)}&phone=${encodeURIComponent(phoneDigits)}`,
    );
    if (resp.ok) {
      const data = await resp.json();
      if (data?.ok && data.order) return { ok: true, order: data.order };
    }
  } catch {
    // Fallback to local orders
  }

  const localOrders = readLS<StoreOrder[]>(LS_KEYS.orders, []);
  const found = localOrders.find(
    (o) =>
      o.orderNo.toUpperCase() === normalizedNo &&
      o.customerPhone.replace(/\D/g, '').endsWith(phoneDigits.slice(-4)),
  );
  if (!found) {
    return { ok: false, error: 'Sipariş bulunamadı. Sipariş numaranızı ve telefon numaranızı kontrol edin.' };
  }
  return {
    ok: true,
    order: {
      ...found,
      trackingInfo: found.cargoTrackingNo
        ? { statusText: 'Yurtiçi Kargo (Test Modu) — Gönderi transfer merkezinde.', updatedAt: new Date().toISOString() }
        : null,
    },
  };
}

// ─── Admin Client Operations ─────────────────────────────────────────────────

export async function adminLoadStoreOverview(): Promise<{
  dbReady: boolean;
  categories: StoreCategory[];
  products: StoreProduct[];
  orders: StoreOrder[];
  shipping: ShippingConfig;
  integrations: StoreIntegrationConfig[];
}> {
  const localSnap = getLocalCatalogSnapshot();
  const localOrders = readLS<StoreOrder[]>(LS_KEYS.orders, []);
  const localIntegrations = readLS<StoreIntegrationConfig[]>(LS_KEYS.integrations, DEFAULT_INTEGRATIONS);

  try {
    const headers = await getAdminAuthHeaders();
    const resp = await fetch('/api/store?action=admin-overview', { headers });
    if (resp.ok && isJsonResponse(resp)) {
      const data = await resp.json();
      if (data?.ok && data.localDevOrders) {
        const merged = mergeOrdersByNo(data.localDevOrders as StoreOrder[], localOrders);
        writeLS(LS_KEYS.orders, merged);
        return {
          dbReady: false,
          categories: localSnap.categories,
          products: localSnap.products,
          orders: merged,
          shipping: localSnap.shipping,
          integrations: localIntegrations,
        };
      }
      if (data?.ok && data.dbReady) {
        const itemsByOrder = new Map<string, StoreOrderItem[]>();
        for (const it of data.orderItems || []) {
          const list = itemsByOrder.get(it.order_id) || [];
          list.push({
            productId: it.product_id,
            name: it.product_name,
            sku: it.sku,
            unitPrice: Number(it.unit_price),
            quantity: Number(it.quantity),
          });
          itemsByOrder.set(it.order_id, list);
        }
        const orders: StoreOrder[] = (data.orders || []).map((o: Record<string, unknown>) => ({
          id: String(o.id),
          orderNo: String(o.order_no),
          customerName: String(o.customer_name),
          customerPhone: String(o.customer_phone),
          customerEmail: (o.customer_email as string) || null,
          city: String(o.city),
          district: String(o.district),
          addressLine: String(o.address_line),
          orderNote: (o.order_note as string) || null,
          items: itemsByOrder.get(String(o.id)) || [],
          subtotal: Number(o.subtotal),
          shippingFee: Number(o.shipping_fee),
          total: Number(o.total),
          currency: String(o.currency || 'TRY'),
          paymentProvider: 'pawapay',
          paymentStatus: (o.payment_status as StoreOrder['paymentStatus']) || 'pending',
          paymentRef: (o.payment_ref as string) || null,
          cargoProvider: 'yurtici_kargo',
          cargoTrackingNo: (o.cargo_tracking_no as string) || null,
          cargoStatus: (o.cargo_status as StoreOrder['cargoStatus']) || 'not_created',
          orderStatus: (o.order_status as StoreOrder['orderStatus']) || 'new',
          adminNotes: (o.admin_notes as string) || null,
          createdAt: String(o.created_at),
        }));
        const integrations: StoreIntegrationConfig[] = (data.integrations || []).map((i: Record<string, unknown>) => ({
          providerKey: i.provider_key as StoreIntegrationConfig['providerKey'],
          displayName: String(i.display_name),
          category: i.category as StoreIntegrationConfig['category'],
          enabled: Boolean(i.enabled),
          mode: (i.mode as StoreIntegrationConfig['mode']) || 'mock',
          configJson: (i.config_json as Record<string, unknown>) || {},
          lastSyncAt: (i.last_sync_at as string) || null,
          lastStatus: String(i.last_status || ''),
        }));
        return {
          dbReady: true,
          categories: data.categories.length > 0 ? data.categories : localSnap.categories,
          products: data.products.length > 0 ? data.products : localSnap.products,
          orders: mergeOrdersByNo(orders, localOrders),
          shipping: data.shipping || localSnap.shipping,
          integrations: integrations.length > 0 ? integrations : localIntegrations,
        };
      }
    }
  } catch {
    // Fallback to localStorage
  }

  return {
    dbReady: false,
    categories: localSnap.categories,
    products: localSnap.products,
    orders: localOrders,
    shipping: localSnap.shipping,
    integrations: localIntegrations,
  };
}

export async function adminSaveProduct(product: StoreProduct): Promise<StoreProduct[]> {
  const current = readLS<StoreProduct[]>(LS_KEYS.products, STORE_PRODUCTS);
  const idx = current.findIndex((p) => p.id === product.id);
  const next = idx >= 0 ? current.map((p) => (p.id === product.id ? product : p)) : [product, ...current];
  writeLS(LS_KEYS.products, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/store?action=admin-product', {
      method: 'POST',
      headers,
      body: JSON.stringify(product),
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminDeleteProduct(id: string): Promise<StoreProduct[]> {
  const current = readLS<StoreProduct[]>(LS_KEYS.products, STORE_PRODUCTS);
  const next = current.filter((p) => p.id !== id);
  writeLS(LS_KEYS.products, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch(`/api/store?action=admin-product&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminSaveCategory(category: StoreCategory): Promise<StoreCategory[]> {
  const current = readLS<StoreCategory[]>(LS_KEYS.categories, STORE_CATEGORIES);
  const idx = current.findIndex((c) => c.id === category.id);
  const next = idx >= 0 ? current.map((c) => (c.id === category.id ? category : c)) : [...current, category];
  writeLS(LS_KEYS.categories, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/store?action=admin-category', {
      method: 'POST',
      headers,
      body: JSON.stringify(category),
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminDeleteCategory(id: string): Promise<StoreCategory[]> {
  const current = readLS<StoreCategory[]>(LS_KEYS.categories, STORE_CATEGORIES);
  const next = current.filter((c) => c.id !== id);
  writeLS(LS_KEYS.categories, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch(`/api/store?action=admin-category&id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers,
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminUpdateOrderStatus(
  id: string,
  orderStatus: StoreOrder['orderStatus'],
  adminNotes?: string,
): Promise<StoreOrder[]> {
  const current = readLS<StoreOrder[]>(LS_KEYS.orders, []);
  const next = current.map((o) =>
    o.id === id ? { ...o, orderStatus, adminNotes: adminNotes !== undefined ? adminNotes : o.adminNotes } : o,
  );
  writeLS(LS_KEYS.orders, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/store?action=admin-order', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ id, orderStatus, adminNotes }),
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminCreateYurticiShipment(order: StoreOrder): Promise<{
  trackingNo: string;
  message: string;
  orders: StoreOrder[];
}> {
  let trackingNo = `YK-TEST-${Math.random().toString(16).slice(2, 10).toUpperCase()}`;
  let message = 'Yurtiçi Kargo test/mock gönderisi oluşturuldu.';

  try {
    const headers = await getAdminAuthHeaders();
    const resp = await fetch('/api/store?action=admin-create-shipment', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        orderId: order.id,
        orderNo: order.orderNo,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        city: order.city,
        district: order.district,
        addressLine: order.addressLine,
        itemCount: order.items.reduce((s, i) => s + i.quantity, 0) || 1,
      }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.shipment?.trackingNo) {
        trackingNo = data.shipment.trackingNo;
        message = data.shipment.message || message;
      }
    }
  } catch {
    // Local fallback
  }

  const current = readLS<StoreOrder[]>(LS_KEYS.orders, []);
  const next = current.map((o) =>
    o.id === order.id
      ? { ...o, cargoTrackingNo: trackingNo, cargoStatus: 'created' as const, orderStatus: 'shipped' as const }
      : o,
  );
  writeLS(LS_KEYS.orders, next);
  return { trackingNo, message, orders: next };
}

export async function adminSaveShippingSettings(shipping: ShippingConfig): Promise<ShippingConfig> {
  writeLS(LS_KEYS.shipping, shipping);
  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/store?action=admin-settings', {
      method: 'PATCH',
      headers,
      body: JSON.stringify(shipping),
    });
  } catch {
    // Persisted locally
  }
  return shipping;
}

export async function adminSaveIntegration(item: StoreIntegrationConfig): Promise<StoreIntegrationConfig[]> {
  const current = readLS<StoreIntegrationConfig[]>(LS_KEYS.integrations, DEFAULT_INTEGRATIONS);
  const next = current.map((i) => (i.providerKey === item.providerKey ? item : i));
  writeLS(LS_KEYS.integrations, next);

  try {
    const headers = await getAdminAuthHeaders();
    await fetch('/api/store?action=admin-integrations', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        providerKey: item.providerKey,
        enabled: item.enabled,
        mode: item.mode,
        configJson: item.configJson,
      }),
    });
  } catch {
    // Persisted locally
  }
  return next;
}

export async function adminTestIntegration(
  providerKey: StoreIntegrationConfig['providerKey'],
): Promise<{ ok: boolean; message: string; integrations: StoreIntegrationConfig[] }> {
  let message = `${providerKey}: Test/Mock adaptör bağlantısı doğrulandı (API anahtarı bekleniyor).`;
  let ok = true;

  try {
    const headers = await getAdminAuthHeaders();
    const resp = await fetch('/api/store?action=admin-test-integration', {
      method: 'POST',
      headers,
      body: JSON.stringify({ providerKey }),
    });
    if (resp.ok) {
      const data = await resp.json();
      ok = Boolean(data?.ok);
      message = data?.result?.message || message;
    }
  } catch {
    // Local fallback
  }

  const current = readLS<StoreIntegrationConfig[]>(LS_KEYS.integrations, DEFAULT_INTEGRATIONS);
  const next = current.map((i) => (i.providerKey === providerKey ? { ...i, lastStatus: message } : i));
  writeLS(LS_KEYS.integrations, next);
  return { ok, message, integrations: next };
}

export async function adminSyncMarketplace(
  providerKey: 'trendyol_market' | 'yemeksepeti_market',
  productCount: number,
): Promise<{ ok: boolean; message: string; integrations: StoreIntegrationConfig[] }> {
  const now = new Date().toISOString();
  let message = `Test senkronizasyonu tamamlandı: ${productCount} ürün ${providerKey === 'trendyol_market' ? 'Trendyol Market' : 'Yemeksepeti Market'} şemasına eşlendi.`;
  let ok = true;

  try {
    const headers = await getAdminAuthHeaders();
    const resp = await fetch('/api/store?action=admin-sync-marketplace', {
      method: 'POST',
      headers,
      body: JSON.stringify({ providerKey, productCount }),
    });
    if (resp.ok) {
      const data = await resp.json();
      ok = Boolean(data?.ok);
      message = data?.result?.message || message;
    }
  } catch {
    // Local fallback
  }

  const current = readLS<StoreIntegrationConfig[]>(LS_KEYS.integrations, DEFAULT_INTEGRATIONS);
  const next = current.map((i) =>
    i.providerKey === providerKey ? { ...i, lastSyncAt: now, lastStatus: message } : i,
  );
  writeLS(LS_KEYS.integrations, next);
  return { ok, message, integrations: next };
}

import crypto from 'node:crypto';
import { verifyAdminRequest } from '../../staff/_lib/adminAuth.js';
import { getStaffSupabase } from '../../staff/_lib/supabase.js';
import { checkRateLimit } from '../../staff/_lib/rateLimit.js';
import {
  applySecurityHeaders,
  getClientIp,
  getQueryParam,
  readJsonBody,
  sendJson,
  type ApiReq,
  type ApiRes,
} from '../../staff/_lib/http.js';
import { defaultPaymentProvider } from './paymentProvider.js';
import { defaultCargoProvider } from './cargoProvider.js';
import { MARKETPLACE_ADAPTERS, type MarketplaceKey } from './marketplaceProvider.js';

const ALLOWED_ORDER_STATUSES = new Set(['new', 'preparing', 'shipped', 'delivered', 'cancelled']);
const ALLOWED_PROVIDER_KEYS = new Set(['pawapay', 'yurtici_kargo', 'trendyol_market', 'yemeksepeti_market']);
const ALLOWED_MODES = new Set(['mock', 'sandbox', 'live']);

function cleanStr(val: unknown, maxLen: number): string {
  return String(val ?? '')
    .trim()
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, maxLen);
}

function toNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function generateOrderNo(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TAAM-${y}${m}${d}-${rnd}`;
}

async function readShippingSettings() {
  const defaults = {
    freeShippingThreshold: 1000,
    flatShippingFee: 99,
    cargoCarrierName: 'Yurtiçi Kargo',
  };
  try {
    const sb = getStaffSupabase();
    const { data, error } = await sb.from('store_settings').select('key, value');
    if (error || !data) return defaults;
    const map = new Map(data.map((r: { key: string; value: string }) => [r.key, r.value]));
    return {
      freeShippingThreshold: Math.max(0, toNum(map.get('free_shipping_threshold'), defaults.freeShippingThreshold)),
      flatShippingFee: Math.max(0, toNum(map.get('flat_shipping_fee'), defaults.flatShippingFee)),
      cargoCarrierName: map.get('cargo_carrier_name') || defaults.cargoCarrierName,
    };
  } catch {
    return defaults;
  }
}

async function handlePublicCatalog(_req: ApiReq, res: ApiRes) {
  try {
    const sb = getStaffSupabase();
    const [catRes, prodRes, shipping] = await Promise.all([
      sb.from('store_categories').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      sb.from('store_products').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      readShippingSettings(),
    ]);

    if (catRes.error || prodRes.error) {
      return sendJson(res, 200, {
        ok: true,
        source: 'fallback',
        categories: [],
        products: [],
        shipping,
      });
    }

    return sendJson(res, 200, {
      ok: true,
      source: 'database',
      categories: catRes.data ?? [],
      products: prodRes.data ?? [],
      shipping,
    });
  } catch {
    const shipping = await readShippingSettings();
    return sendJson(res, 200, {
      ok: true,
      source: 'fallback',
      categories: [],
      products: [],
      shipping,
    });
  }
}

interface CheckoutItemInput {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
}

async function handlePublicCheckout(req: ApiReq, res: ApiRes) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`store:checkout:${ip}`, 10, 600);
  if (!rl.allowed) {
    return sendJson(res, 429, { ok: false, error: 'Çok fazla sipariş denemesi. Lütfen birkaç dakika sonra tekrar deneyin.' });
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Geçersiz istek gövdesi.' });
  }

  const customerName = cleanStr(body.customerName, 120);
  const customerPhone = cleanStr(body.customerPhone, 30);
  const customerEmail = cleanStr(body.customerEmail, 120).toLowerCase() || null;
  const city = cleanStr(body.city, 80);
  const district = cleanStr(body.district, 80);
  const addressLine = cleanStr(body.addressLine, 400);
  const orderNote = cleanStr(body.orderNote, 300) || null;
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2) return sendJson(res, 400, { ok: false, error: 'Lütfen ad soyad girin.' });
  const digits = customerPhone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return sendJson(res, 400, { ok: false, error: 'Geçerli bir telefon numarası girin.' });
  if (city.length < 2 || district.length < 2 || addressLine.length < 8) {
    return sendJson(res, 400, { ok: false, error: 'Lütfen teslimat adresini eksiksiz girin.' });
  }
  if (rawItems.length === 0 || rawItems.length > 50) {
    return sendJson(res, 400, { ok: false, error: 'Sepetinizde geçerli ürün bulunamadı.' });
  }

  const items: CheckoutItemInput[] = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const quantity = Math.min(99, Math.max(1, Math.floor(toNum(item.quantity, 1))));
    const unitPrice = Math.max(0, toNum(item.unitPrice, 0));
    const productId = cleanStr(item.productId, 80);
    const name = cleanStr(item.name, 160);
    const sku = cleanStr(item.sku, 40) || 'TAAM-GM';
    if (!productId || !name || unitPrice <= 0) continue;
    items.push({ productId, name, sku, unitPrice, quantity });
  }

  if (items.length === 0) {
    return sendJson(res, 400, { ok: false, error: 'Sipariş kalemleri doğrulanamadı.' });
  }

  const shipping = await readShippingSettings();
  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
  const shippingFee = subtotal >= shipping.freeShippingThreshold ? 0 : shipping.flatShippingFee;
  const total = Number((subtotal + shippingFee).toFixed(2));
  const orderNo = generateOrderNo();

  const payment = await defaultPaymentProvider.createPayment({
    orderNo,
    amount: total,
    currency: 'TRY',
    customerPhone,
    customerName,
    description: `TAAM ${orderNo}`,
  });

  if (!payment.ok) {
    return sendJson(res, 502, { ok: false, error: payment.message });
  }

  let dbOrderId: string | null = null;
  try {
    const sb = getStaffSupabase();
    const { data: orderRow, error: orderErr } = await sb
      .from('store_orders')
      .insert({
        order_no: orderNo,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        city,
        district,
        address_line: addressLine,
        order_note: orderNote,
        subtotal,
        shipping_fee: shippingFee,
        total,
        currency: 'TRY',
        payment_provider: payment.provider,
        payment_status: payment.status,
        payment_ref: payment.paymentRef,
        cargo_provider: 'yurtici_kargo',
        cargo_status: 'not_created',
        order_status: 'new',
      })
      .select('id')
      .single();

    if (!orderErr && orderRow?.id) {
      dbOrderId = String(orderRow.id);
      await sb.from('store_order_items').insert(
        items.map((i) => ({
          order_id: dbOrderId,
          product_id: i.productId,
          product_name: i.name,
          sku: i.sku,
          unit_price: i.unitPrice,
          quantity: i.quantity,
          line_total: Number((i.unitPrice * i.quantity).toFixed(2)),
        })),
      );
    }
  } catch (err) {
    console.error('[store] checkout DB warning:', err instanceof Error ? err.message : err);
  }

  return sendJson(res, 200, {
    ok: true,
    order: {
      id: dbOrderId || orderNo,
      orderNo,
      subtotal,
      shippingFee,
      total,
      currency: 'TRY',
      paymentProvider: payment.provider,
      paymentMode: payment.mode,
      paymentStatus: payment.status,
      paymentRef: payment.paymentRef,
      paymentMessage: payment.message,
      orderStatus: 'new',
      cargoStatus: 'not_created',
      createdAt: new Date().toISOString(),
    },
  });
}

async function handlePublicTrack(req: ApiReq, res: ApiRes) {
  const orderNo = cleanStr(getQueryParam(req, 'order_no'), 40).toUpperCase();
  const phone = cleanStr(getQueryParam(req, 'phone'), 30).replace(/\D/g, '');
  if (!orderNo || phone.length < 4) {
    return sendJson(res, 400, { ok: false, error: 'Sipariş numarası ve telefon numarasının son haneleri gereklidir.' });
  }

  try {
    const sb = getStaffSupabase();
    const { data, error } = await sb
      .from('store_orders')
      .select('id, order_no, customer_name, customer_phone, city, district, subtotal, shipping_fee, total, payment_status, cargo_provider, cargo_tracking_no, cargo_status, order_status, created_at')
      .eq('order_no', orderNo)
      .single();

    if (error || !data) {
      return sendJson(res, 404, { ok: false, error: 'Sipariş bulunamadı.' });
    }

    const storedDigits = String(data.customer_phone || '').replace(/\D/g, '');
    if (!storedDigits.endsWith(phone.slice(-4))) {
      return sendJson(res, 404, { ok: false, error: 'Sipariş bilgileri eşleşmedi.' });
    }

    let trackingInfo = null;
    if (data.cargo_tracking_no) {
      trackingInfo = await defaultCargoProvider.getTrackingStatus(String(data.cargo_tracking_no));
    }

    return sendJson(res, 200, {
      ok: true,
      order: {
        orderNo: data.order_no,
        customerName: data.customer_name,
        city: data.city,
        district: data.district,
        subtotal: Number(data.subtotal),
        shippingFee: Number(data.shipping_fee),
        total: Number(data.total),
        paymentStatus: data.payment_status,
        cargoProvider: data.cargo_provider,
        cargoTrackingNo: data.cargo_tracking_no,
        cargoStatus: data.cargo_status,
        orderStatus: data.order_status,
        createdAt: data.created_at,
        trackingInfo,
      },
    });
  } catch {
    return sendJson(res, 404, { ok: false, error: 'Sipariş kaydı bulunamadı.' });
  }
}

async function handlePawaPayWebhook(req: ApiReq, res: ApiRes) {
  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid JSON' });
  }

  const sig = typeof req.headers['x-pawapay-signature'] === 'string' ? req.headers['x-pawapay-signature'] : undefined;
  const valid = defaultPaymentProvider.verifyWebhookSignature(JSON.stringify(body), sig);
  if (!valid) {
    return sendJson(res, 401, { ok: false, error: 'Invalid signature' });
  }

  const depositId = cleanStr(body.depositId, 80);
  const rawStatus = cleanStr(body.status, 30).toUpperCase();
  if (depositId) {
    const mappedStatus =
      rawStatus === 'COMPLETED' ? 'paid' : rawStatus === 'FAILED' || rawStatus === 'REJECTED' ? 'failed' : 'pending';
    try {
      const sb = getStaffSupabase();
      await sb
        .from('store_orders')
        .update({ payment_status: mappedStatus, updated_at: new Date().toISOString() })
        .eq('payment_ref', depositId);
    } catch {
      // Ignore if DB not migrated yet
    }
  }

  return sendJson(res, 200, { ok: true });
}

async function safeBody(req: ApiReq): Promise<Record<string, unknown>> {
  try {
    return await readJsonBody(req);
  } catch {
    return {};
  }
}

async function handleAdminAction(req: ApiReq, res: ApiRes, action: string) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return sendJson(res, 401, { ok: false, error: 'Yönetici oturumu gerekli.' });
  }

  const sb = getStaffSupabase();

  if (action === 'admin-overview' && req.method === 'GET') {
    try {
      const [catRes, prodRes, orderRes, itemRes, intRes, shipping] = await Promise.all([
        sb.from('store_categories').select('*').order('sort_order', { ascending: true }),
        sb.from('store_products').select('*').order('sort_order', { ascending: true }),
        sb.from('store_orders').select('*').order('created_at', { ascending: false }).limit(200),
        sb.from('store_order_items').select('*'),
        sb.from('store_integrations').select('*').order('provider_key', { ascending: true }),
        readShippingSettings(),
      ]);

      return sendJson(res, 200, {
        ok: true,
        dbReady: !catRes.error && !prodRes.error,
        categories: catRes.data ?? [],
        products: prodRes.data ?? [],
        orders: orderRes.data ?? [],
        orderItems: itemRes.data ?? [],
        integrations: intRes.data ?? [],
        shipping,
      });
    } catch {
      return sendJson(res, 200, {
        ok: true,
        dbReady: false,
        categories: [],
        products: [],
        orders: [],
        orderItems: [],
        integrations: [],
        shipping: await readShippingSettings(),
      });
    }
  }

  if (action === 'admin-product') {
    const body = await safeBody(req);
    if (req.method === 'POST' || req.method === 'PATCH') {
      const id = cleanStr(body.id, 80) || `prod-${crypto.randomBytes(4).toString('hex')}`;
      const record = {
        id,
        category_id: cleanStr(body.categoryId || body.category_id, 80),
        sku: cleanStr(body.sku, 40) || `TAAM-GM-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        slug: cleanStr(body.slug, 140),
        name_tr: cleanStr(body.nameTr || body.name_tr, 160),
        name_en: cleanStr(body.nameEn || body.name_en, 160),
        short_desc_tr: cleanStr(body.shortDescTr || body.short_desc_tr, 300),
        short_desc_en: cleanStr(body.shortDescEn || body.short_desc_en, 300),
        description_tr: cleanStr(body.descriptionTr || body.description_tr, 2000),
        description_en: cleanStr(body.descriptionEn || body.description_en, 2000),
        meta_title_tr: cleanStr(body.metaTitleTr || body.meta_title_tr, 160),
        meta_desc_tr: cleanStr(body.metaDescTr || body.meta_desc_tr, 300),
        price: Math.max(0, toNum(body.price, 0)),
        stock_qty: Math.max(0, Math.floor(toNum(body.stockQty ?? body.stock_qty, 0))),
        weight_label: cleanStr(body.weightLabel || body.weight_label, 60),
        image_url: cleanStr(body.imageUrl || body.image_url, 500000),
        is_featured: Boolean(body.isFeatured ?? body.is_featured),
        is_active: body.isActive !== undefined ? Boolean(body.isActive) : body.is_active !== false,
        sort_order: Math.max(1, Math.floor(toNum(body.sortOrder ?? body.sort_order, 1))),
        updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from('store_products').upsert(record);
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true, product: record });
    }
    if (req.method === 'DELETE') {
      const id = cleanStr(getQueryParam(req, 'id') || body.id, 80);
      if (!id) return sendJson(res, 400, { ok: false, error: 'Ürün ID gerekli.' });
      const { error } = await sb.from('store_products').delete().eq('id', id);
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true });
    }
  }

  if (action === 'admin-category') {
    const body = await safeBody(req);
    if (req.method === 'POST' || req.method === 'PATCH') {
      const id = cleanStr(body.id, 80) || `cat-${crypto.randomBytes(4).toString('hex')}`;
      const record = {
        id,
        slug: cleanStr(body.slug, 100),
        name_tr: cleanStr(body.nameTr || body.name_tr, 120),
        name_en: cleanStr(body.nameEn || body.name_en, 120),
        description_tr: cleanStr(body.descriptionTr || body.description_tr, 500),
        description_en: cleanStr(body.descriptionEn || body.description_en, 500),
        sort_order: Math.max(1, Math.floor(toNum(body.sortOrder ?? body.sort_order, 1))),
        is_active: body.isActive !== undefined ? Boolean(body.isActive) : body.is_active !== false,
        updated_at: new Date().toISOString(),
      };
      const { error } = await sb.from('store_categories').upsert(record);
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true, category: record });
    }
    if (req.method === 'DELETE') {
      const id = cleanStr(getQueryParam(req, 'id') || body.id, 80);
      if (!id) return sendJson(res, 400, { ok: false, error: 'Kategori ID gerekli.' });
      const { error } = await sb.from('store_categories').delete().eq('id', id);
      if (error) return sendJson(res, 500, { ok: false, error: error.message });
      return sendJson(res, 200, { ok: true });
    }
  }

  if (action === 'admin-order' && req.method === 'PATCH') {
    const body = await safeBody(req);
    const id = cleanStr(body.id, 80);
    const status = cleanStr(body.orderStatus || body.order_status, 30);
    const adminNotes = body.adminNotes !== undefined ? cleanStr(body.adminNotes, 500) : undefined;
    if (!id) return sendJson(res, 400, { ok: false, error: 'Sipariş ID gerekli.' });
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (status && ALLOWED_ORDER_STATUSES.has(status)) updates.order_status = status;
    if (adminNotes !== undefined) updates.admin_notes = adminNotes;
    const { error } = await sb.from('store_orders').update(updates).eq('id', id);
    if (error) return sendJson(res, 500, { ok: false, error: error.message });
    return sendJson(res, 200, { ok: true });
  }

  if (action === 'admin-create-shipment' && req.method === 'POST') {
    const body = await safeBody(req);
    const orderId = cleanStr(body.orderId, 80);
    const orderNo = cleanStr(body.orderNo, 40);
    const receiverName = cleanStr(body.customerName, 120);
    const receiverPhone = cleanStr(body.customerPhone, 30);
    const city = cleanStr(body.city, 80);
    const district = cleanStr(body.district, 80);
    const address = cleanStr(body.addressLine, 400);
    const itemCount = Math.max(1, Math.floor(toNum(body.itemCount, 1)));

    const shipment = await defaultCargoProvider.createShipment({
      orderNo: orderNo || orderId,
      receiverName,
      receiverPhone,
      city,
      district,
      address,
      itemCount,
    });

    if (orderId) {
      try {
        await sb
          .from('store_orders')
          .update({
            cargo_tracking_no: shipment.trackingNo,
            cargo_status: shipment.status,
            order_status: 'shipped',
            updated_at: new Date().toISOString(),
          })
          .eq('id', orderId);
      } catch {
        // Ignore if DB not migrated yet
      }
    }

    return sendJson(res, 200, { ok: true, shipment });
  }

  if (action === 'admin-settings' && req.method === 'PATCH') {
    const body = await safeBody(req);
    const threshold = Math.max(0, toNum(body.freeShippingThreshold, 1000));
    const flatFee = Math.max(0, toNum(body.flatShippingFee, 99));
    const carrier = cleanStr(body.cargoCarrierName, 80) || 'Yurtiçi Kargo';
    const now = new Date().toISOString();
    const { error } = await sb.from('store_settings').upsert([
      { key: 'free_shipping_threshold', value: String(threshold), updated_at: now },
      { key: 'flat_shipping_fee', value: String(flatFee), updated_at: now },
      { key: 'cargo_carrier_name', value: carrier, updated_at: now },
    ]);
    if (error) return sendJson(res, 500, { ok: false, error: error.message });
    return sendJson(res, 200, {
      ok: true,
      shipping: { freeShippingThreshold: threshold, flatShippingFee: flatFee, cargoCarrierName: carrier },
    });
  }

  if (action === 'admin-integrations' && req.method === 'PATCH') {
    const body = await safeBody(req);
    const providerKey = cleanStr(body.providerKey || body.provider_key, 40);
    if (!ALLOWED_PROVIDER_KEYS.has(providerKey)) {
      return sendJson(res, 400, { ok: false, error: 'Geçersiz entegrasyon anahtarı.' });
    }
    const mode = cleanStr(body.mode, 20);
    const updates: Record<string, unknown> = {
      enabled: Boolean(body.enabled),
      updated_at: new Date().toISOString(),
    };
    if (ALLOWED_MODES.has(mode)) updates.mode = mode;
    if (body.configJson && typeof body.configJson === 'object') updates.config_json = body.configJson;

    const { error } = await sb.from('store_integrations').update(updates).eq('provider_key', providerKey);
    if (error) return sendJson(res, 500, { ok: false, error: error.message });
    return sendJson(res, 200, { ok: true });
  }

  if (action === 'admin-test-integration' && req.method === 'POST') {
    const body = await safeBody(req);
    const providerKey = cleanStr(body.providerKey, 40);
    let result: { ok: boolean; mode: string; message: string };

    if (providerKey === 'pawapay') {
      result = await defaultPaymentProvider.testConnection();
    } else if (providerKey === 'yurtici_kargo') {
      result = await defaultCargoProvider.testConnection();
    } else if (providerKey === 'trendyol_market' || providerKey === 'yemeksepeti_market') {
      result = await MARKETPLACE_ADAPTERS[providerKey as MarketplaceKey].testConnection();
    } else {
      return sendJson(res, 400, { ok: false, error: 'Bilinmeyen entegrasyon.' });
    }

    try {
      await sb
        .from('store_integrations')
        .update({ last_status: result.message, updated_at: new Date().toISOString() })
        .eq('provider_key', providerKey);
    } catch {
      // Ignore if DB not migrated yet
    }

    return sendJson(res, 200, { ok: result.ok, result });
  }

  if (action === 'admin-sync-marketplace' && req.method === 'POST') {
    const body = await safeBody(req);
    const providerKey = cleanStr(body.providerKey, 40);
    const productCount = Math.max(0, Math.floor(toNum(body.productCount, 67)));
    if (providerKey !== 'trendyol_market' && providerKey !== 'yemeksepeti_market') {
      return sendJson(res, 400, { ok: false, error: 'Geçersiz pazaryeri anahtarı.' });
    }
    const syncRes = await MARKETPLACE_ADAPTERS[providerKey as MarketplaceKey].syncCatalog(productCount);
    try {
      await sb
        .from('store_integrations')
        .update({
          last_sync_at: syncRes.syncedAt,
          last_status: syncRes.message,
          updated_at: syncRes.syncedAt,
        })
        .eq('provider_key', providerKey);
    } catch {
      // Ignore if DB not migrated yet
    }
    return sendJson(res, 200, { ok: syncRes.ok, result: syncRes });
  }

  return sendJson(res, 400, { ok: false, error: 'Desteklenmeyen işlem.' });
}

export async function handleStoreRequest(req: ApiReq, res: ApiRes) {
  applySecurityHeaders(res);
  const action = cleanStr(getQueryParam(req, 'action'), 40);

  if (action === 'catalog' && req.method === 'GET') {
    return handlePublicCatalog(req, res);
  }
  if (action === 'checkout' && req.method === 'POST') {
    return handlePublicCheckout(req, res);
  }
  if (action === 'track' && req.method === 'GET') {
    return handlePublicTrack(req, res);
  }
  if (action === 'pawapay-webhook' && req.method === 'POST') {
    return handlePawaPayWebhook(req, res);
  }
  if (action.startsWith('admin-')) {
    return handleAdminAction(req, res, action);
  }

  return sendJson(res, 400, { ok: false, error: 'Geçersiz store action parametresi.' });
}
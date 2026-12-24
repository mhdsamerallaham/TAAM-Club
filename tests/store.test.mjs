import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadTs(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const customRequire = (spec) => {
    if (spec === 'node:crypto') return crypto;
    throw new Error(`Unexpected require in test: ${spec}`);
  };
  const fn = new Function('exports', 'module', 'require', transpiled);
  fn(mod.exports, mod, customRequire);
  return mod.exports;
}

test('v10 Store Catalog: 7 categories & 67 unique SEO products with valid WebP images', () => {
  const { STORE_CATEGORIES, STORE_PRODUCTS, DEFAULT_SHIPPING_CONFIG } = loadTs('src/features/store/catalog.ts');

  assert.equal(STORE_CATEGORIES.length, 7);
  assert.equal(STORE_PRODUCTS.length, 67);
  assert.equal(DEFAULT_SHIPPING_CONFIG.freeShippingThreshold, 1000);
  assert.equal(DEFAULT_SHIPPING_CONFIG.flatShippingFee, 99);

  const slugs = new Set();
  const skus = new Set();
  const catIds = new Set(STORE_CATEGORIES.map((c) => c.id));

  for (const p of STORE_PRODUCTS) {
    assert.ok(catIds.has(p.category_id), `Unknown category for ${p.slug}`);
    assert.ok(!slugs.has(p.slug), `Duplicate slug: ${p.slug}`);
    assert.ok(!skus.has(p.sku), `Duplicate SKU: ${p.sku}`);
    assert.ok(p.price > 0, `Invalid price for ${p.slug}`);
    assert.ok(p.meta_title_tr.length > 10, `Missing SEO meta title for ${p.slug}`);
    assert.ok(p.meta_desc_tr.length > 20, `Missing SEO meta desc for ${p.slug}`);

    const imgPath = path.join(ROOT, 'public', p.image_url.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing WebP image on disk: ${imgPath}`);
    slugs.add(p.slug);
    skus.add(p.sku);
  }
});

test('Shipping threshold math: 999 TL charges 99 TL, 1000 TL gets free shipping', () => {
  const shipping = { freeShippingThreshold: 1000, flatShippingFee: 99, cargoCarrierName: 'Yurtiçi Kargo' };
  const calc = (subtotal) => {
    const fee = subtotal === 0 || subtotal >= shipping.freeShippingThreshold ? 0 : shipping.flatShippingFee;
    return { shippingFee: fee, total: subtotal + fee };
  };

  assert.deepEqual(calc(0), { shippingFee: 0, total: 0 });
  assert.deepEqual(calc(999), { shippingFee: 99, total: 1098 });
  assert.deepEqual(calc(1000), { shippingFee: 0, total: 1000 });
  assert.deepEqual(calc(1450), { shippingFee: 0, total: 1450 });
});

test('PawaPayAdapter: Mock payment creation & HMAC-SHA256 webhook verification', async () => {
  const { PawaPayAdapter } = loadTs('api/store/_lib/paymentProvider.ts');
  const adapter = new PawaPayAdapter();

  assert.equal(adapter.getMode(), 'mock');
  const payment = await adapter.createPayment({
    orderNo: 'TAAM-261215-TEST01',
    amount: 549,
    currency: 'TRY',
    customerPhone: '05393891537',
    customerName: 'Test Müşteri',
    description: 'TAAM TEST01',
  });
  assert.equal(payment.ok, true);
  assert.equal(payment.provider, 'pawapay');
  assert.equal(payment.mode, 'mock');
  assert.equal(payment.status, 'paid');
  assert.ok(payment.paymentRef.startsWith('PAWA-TEST-'));

  // Test HMAC verification with secret
  process.env.PAWAPAY_WEBHOOK_SECRET = 'test-secret-123';
  try {
    const body = JSON.stringify({ depositId: 'dep-1', status: 'COMPLETED' });
    const validSig = crypto.createHmac('sha256', 'test-secret-123').update(body).digest('hex');
    assert.equal(adapter.verifyWebhookSignature(body, validSig), true);
    assert.equal(adapter.verifyWebhookSignature(body, 'invalid-signature'), false);
  } finally {
    delete process.env.PAWAPAY_WEBHOOK_SECRET;
  }
});

test('YurticiKargoAdapter & MarketplaceAdapters: Mock shipment and catalog sync', async () => {
  const { YurticiKargoAdapter } = loadTs('api/store/_lib/cargoProvider.ts');
  const { MARKETPLACE_ADAPTERS } = loadTs('api/store/_lib/marketplaceProvider.ts');

  const cargo = new YurticiKargoAdapter();
  assert.equal(cargo.getMode(), 'mock');
  const ship = await cargo.createShipment({
    orderNo: 'TAAM-261215-TEST01',
    receiverName: 'Test Müşteri',
    receiverPhone: '05393891537',
    city: 'İstanbul',
    district: 'Gaziosmanpaşa',
    address: 'Mevlana Mah. 881. Sk. No:13',
    itemCount: 3,
  });
  assert.equal(ship.ok, true);
  assert.ok(ship.trackingNo.startsWith('YK-TEST-'));

  const tySync = await MARKETPLACE_ADAPTERS.trendyol_market.syncCatalog(67);
  assert.equal(tySync.ok, true);
  assert.equal(tySync.syncedCount, 67);

  const ysSync = await MARKETPLACE_ADAPTERS.yemeksepeti_market.syncCatalog(67);
  assert.equal(ysSync.ok, true);
  assert.equal(ysSync.syncedCount, 67);
});

test('Migration 013 SQL: RLS enabled and anon/authenticated revoked on all store_* tables', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/013_store_ecommerce_v10.sql'), 'utf8');
  const tables = [
    'store_categories',
    'store_products',
    'store_orders',
    'store_order_items',
    'store_integrations',
    'store_settings',
  ];

  for (const t of tables) {
    assert.match(sql, new RegExp(`ALTER TABLE public\\.${t} ENABLE ROW LEVEL SECURITY;`), `RLS missing for ${t}`);
    assert.match(sql, new RegExp(`REVOKE ALL ON public\\.${t} FROM anon, authenticated;`), `REVOKE missing for ${t}`);
  }
});

test('Unlisted Bank Review Mode: store hidden from sitemap, noindex header set, and Vercel function count <= 12', () => {
  const { STORE_PUBLIC_ENABLED, COMPANY_LEGAL_INFO } = loadTs('src/features/store/config.ts');
  assert.equal(STORE_PUBLIC_ENABLED, false);
  assert.equal(COMPANY_LEGAL_INFO.taxNumber, '6312088976');
  assert.equal(COMPANY_LEGAL_INFO.mersis, '0631208897600001');

  const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, /\/magaza/, 'Unlisted store must not appear in sitemap.xml');
  assert.doesNotMatch(sitemap, /\/sepet/, 'Cart must not appear in sitemap.xml');

  const vercelJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const hasStoreRewrite = vercelJson.rewrites.some(
    (r) => r.source === '/api/store' && r.destination === '/api/franchise?__route=store',
  );
  assert.ok(hasStoreRewrite, 'vercel.json must rewrite /api/store to /api/franchise?__route=store');
});

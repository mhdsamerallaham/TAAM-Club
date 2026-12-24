-- 012_store_ecommerce_v10.sql
-- TAAM Club v10 Gastro-Market & E-Ticaret Modülü (SADECE EKLEMELİ / ADDITIVE)
-- Mevcut tablolara dokunmaz. Tüm yeni tablolar store_ önekli ve RLS korumalıdır.

CREATE TABLE IF NOT EXISTS public.store_categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_tr TEXT,
  description_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES public.store_categories(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  name_tr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  short_desc_tr TEXT,
  short_desc_en TEXT,
  description_tr TEXT,
  description_en TEXT,
  meta_title_tr TEXT,
  meta_desc_tr TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10, 2),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  weight_label TEXT,
  image_url TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  address_line TEXT NOT NULL,
  order_note TEXT,
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  shipping_fee NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  currency TEXT NOT NULL DEFAULT 'TRY',
  payment_provider TEXT NOT NULL DEFAULT 'pawapay',
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'authorized', 'paid', 'failed', 'refunded')),
  payment_ref TEXT,
  cargo_provider TEXT NOT NULL DEFAULT 'yurtici_kargo',
  cargo_tracking_no TEXT,
  cargo_status TEXT NOT NULL DEFAULT 'not_created' CHECK (cargo_status IN ('not_created', 'created', 'in_transit', 'delivered', 'cancelled')),
  order_status TEXT NOT NULL DEFAULT 'new' CHECK (order_status IN ('new', 'preparing', 'shipped', 'delivered', 'cancelled')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.store_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10, 2) NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS public.store_integrations (
  provider_key TEXT PRIMARY KEY CHECK (provider_key IN ('pawapay', 'yurtici_kargo', 'trendyol_market', 'yemeksepeti_market')),
  display_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('payment', 'cargo', 'marketplace')),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mode TEXT NOT NULL DEFAULT 'mock' CHECK (mode IN ('mock', 'sandbox', 'live')),
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_sync_at TIMESTAMPTZ,
  last_status TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Varsayılan kargo ayarları ve 4 entegrasyon kaydı
INSERT INTO public.store_settings (key, value) VALUES
  ('free_shipping_threshold', '1000'),
  ('flat_shipping_fee', '99'),
  ('cargo_carrier_name', 'Yurtiçi Kargo')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.store_integrations (provider_key, display_name, category, enabled, mode, config_json, last_status) VALUES
  ('pawapay', 'PawaPay Ödeme Altyapısı', 'payment', FALSE, 'mock', '{"webhookPath":"/api/store?action=pawapay-webhook","currency":"TRY"}'::jsonb, 'API anahtarı bekleniyor (Test/Mock modu aktif)'),
  ('yurtici_kargo', 'Yurtiçi Kargo API', 'cargo', FALSE, 'mock', '{"freeShippingThreshold":1000,"flatShippingFee":99,"defaultServiceType":"STANDARD"}'::jsonb, 'API bilgileri bekleniyor (Test/Mock modu aktif)'),
  ('trendyol_market', 'Trendyol Market', 'marketplace', FALSE, 'mock', '{"autoSyncStock":false,"autoSyncPrice":false}'::jsonb, 'Satıcı API bilgileri bekleniyor'),
  ('yemeksepeti_market', 'Yemeksepeti Market', 'marketplace', FALSE, 'mock', '{"autoSyncStock":false,"autoSyncPrice":false}'::jsonb, 'Vendor API bilgileri bekleniyor')
ON CONFLICT (provider_key) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_store_products_category ON public.store_products (category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_store_orders_status ON public.store_orders (order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_order_items_order ON public.store_order_items (order_id);

-- RLS & Güvenlik
ALTER TABLE public.store_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Siparişler, entegrasyonlar ve ayarlar yalnızca sunucu tarafı service_role ile erişilir
REVOKE ALL ON public.store_categories FROM anon, authenticated;
REVOKE ALL ON public.store_products FROM anon, authenticated;
REVOKE ALL ON public.store_orders FROM anon, authenticated;
REVOKE ALL ON public.store_order_items FROM anon, authenticated;
REVOKE ALL ON public.store_integrations FROM anon, authenticated;
REVOKE ALL ON public.store_settings FROM anon, authenticated;
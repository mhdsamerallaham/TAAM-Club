import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Package,
  ShoppingBag,
  Tag,
  Truck,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Upload,
  Search,
  CheckCircle2,
  Phone,
  RefreshCw,
} from 'lucide-react';
import type { StoreCategory, StoreProduct } from './catalog';
import {
  adminCreateYurticiShipment,
  adminDeleteCategory,
  adminDeleteProduct,
  adminLoadStoreOverview,
  adminSaveCategory,
  adminSaveProduct,
  adminSaveShippingSettings,
  adminUpdateOrderStatus,
  type ShippingConfig,
  type StoreOrder,
} from './storeClient';
import { useCartStore } from './useCartStore';

type SubTab = 'orders' | 'products' | 'categories';

const ORDER_STATUS_META: Record<StoreOrder['orderStatus'], { label: string; cls: string }> = {
  new: { label: 'Yeni Sipariş', cls: 'bg-blue-100 text-blue-800' },
  preparing: { label: 'Hazırlanıyor', cls: 'bg-amber-100 text-amber-800' },
  shipped: { label: 'Kargoda', cls: 'bg-indigo-100 text-indigo-800' },
  delivered: { label: 'Teslim Edildi', cls: 'bg-emerald-100 text-emerald-800' },
  cancelled: { label: 'İptal', cls: 'bg-red-100 text-red-800' },
};

function slugifyTr(input: string): string {
  return input
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminStoreTab() {
  const setCartShippingConfig = useCartStore((s) => s.setShippingConfig);
  const [subTab, setSubTab] = useState<SubTab>('orders');
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState(false);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [shipping, setShipping] = useState<ShippingConfig>({
    freeShippingThreshold: 1000,
    flatShippingFee: 99,
    cargoCarrierName: 'Yurtiçi Kargo',
  });
  const [toast, setToast] = useState<string | null>(null);

  // Filters
  const [productQuery, setProductQuery] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('all');

  // Product Editor
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category Editor
  const [editingCategory, setEditingCategory] = useState<StoreCategory | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const reload = async () => {
    setLoading(true);
    const data = await adminLoadStoreOverview();
    setDbReady(data.dbReady);
    setCategories(data.categories);
    setProducts(data.products);
    setOrders(data.orders);
    setShipping(data.shipping);
    setCartShippingConfig(data.shipping);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    const sync = async () => {
      const data = await adminLoadStoreOverview();
      if (!active) return;
      setDbReady(data.dbReady);
      setCategories(data.categories);
      setProducts(data.products);
      setOrders(data.orders);
      setShipping(data.shipping);
      setCartShippingConfig(data.shipping);
      setLoading(false);
    };

    void sync();

    const onRefresh = () => {
      void sync();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void sync();
    };

    window.addEventListener('storage', onRefresh);
    window.addEventListener('taam-store-updated', onRefresh);
    window.addEventListener('focus', onRefresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.removeEventListener('storage', onRefresh);
      window.removeEventListener('taam-store-updated', onRefresh);
      window.removeEventListener('focus', onRefresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [setCartShippingConfig]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (productCatFilter !== 'all' && p.category_id !== productCatFilter) return false;
      if (!q) return true;
      return (
        p.name_tr.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
      );
    });
  }, [products, productQuery, productCatFilter]);

  function handleImageUpload(file: File) {
    if (!editingProduct) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('Sadece JPG, PNG veya WebP yükleyebilirsiniz.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          const ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/webp', 0.82);
        setEditingProduct((prev) => (prev ? { ...prev, image_url: dataUrl } : prev));
        notify('Fotoğraf optimize edilip eklendi.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct) return;
    const finalProd: StoreProduct = {
      ...editingProduct,
      slug: editingProduct.slug.trim() || slugifyTr(editingProduct.name_tr),
      meta_title_tr: editingProduct.meta_title_tr.trim() || `${editingProduct.name_tr} | TAAM Gastro-Market`,
      meta_desc_tr: editingProduct.meta_desc_tr.trim() || editingProduct.short_desc_tr,
    };
    const next = await adminSaveProduct(finalProd);
    setProducts(next);
    setEditingProduct(null);
    notify('Ürün kaydedildi.');
  }

  async function handleDeleteProduct(id: string) {
    if (!window.confirm('Bu ürünü silmek istediğinize emin misiniz?')) return;
    const next = await adminDeleteProduct(id);
    setProducts(next);
    notify('Ürün silindi.');
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!editingCategory) return;
    const finalCat: StoreCategory = {
      ...editingCategory,
      slug: editingCategory.slug.trim() || slugifyTr(editingCategory.name_tr),
    };
    const next = await adminSaveCategory(finalCat);
    setCategories(next);
    setEditingCategory(null);
    notify('Kategori kaydedildi.');
  }

  async function handleDeleteCategory(id: string) {
    const used = products.some((p) => p.category_id === id);
    if (used) {
      notify('Bu kategoriye bağlı ürünler var. Önce ürünleri başka kategoriye taşıyın.');
      return;
    }
    if (!window.confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return;
    const next = await adminDeleteCategory(id);
    setCategories(next);
    notify('Kategori silindi.');
  }

  async function handleSaveShipping(e: React.FormEvent) {
    e.preventDefault();
    const saved = await adminSaveShippingSettings(shipping);
    setShipping(saved);
    setCartShippingConfig(saved);
    notify('Kargo ücret ve ücretsiz kargo limiti güncellendi.');
  }

  async function handleOrderStatusChange(orderId: string, status: StoreOrder['orderStatus']) {
    const next = await adminUpdateOrderStatus(orderId, status);
    setOrders(next);
    notify('Sipariş durumu güncellendi.');
  }

  async function handleCreateShipment(order: StoreOrder) {
    const res = await adminCreateYurticiShipment(order);
    setOrders(res.orders);
    notify(`Yurtiçi Kargo gönderisi oluşturuldu: ${res.trackingNo}`);
  }

  if (loading) {
    return <div className="p-8 text-sm text-taam-gray font-accent">Mağaza verileri yükleniyor...</div>;
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-taam-blue text-white text-xs font-bold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Info + Sub-Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('orders')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'orders' ? 'bg-taam-blue text-white' : 'bg-white text-taam-charcoal border border-taam-tile'
            }`}
          >
            <Package size={14} />
            Siparişler ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('products')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'products' ? 'bg-taam-blue text-white' : 'bg-white text-taam-charcoal border border-taam-tile'
            }`}
          >
            <ShoppingBag size={14} />
            Satış Ürünleri ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categories')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              subTab === 'categories' ? 'bg-taam-blue text-white' : 'bg-white text-taam-charcoal border border-taam-tile'
            }`}
          >
            <Tag size={14} />
            Kategoriler & Kargo ({categories.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
              dbReady ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {dbReady ? 'Supabase Bağlı' : 'Yerel Test Modu (Migration Bekleniyor)'}
          </span>
          <button
            type="button"
            onClick={reload}
            className="p-2 rounded-xl bg-white border border-taam-tile text-taam-charcoal hover:text-taam-blue"
            title="Yenile"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* ─── SUBTAB 1: ORDERS ───────────────────────────────────────────── */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-taam-tile p-10 text-center">
              <Package className="w-10 h-10 text-taam-gray/40 mx-auto mb-3" />
              <p className="font-bold text-taam-charcoal">Henüz mağaza siparişi yok</p>
              <p className="text-xs text-taam-gray mt-1">
                `/magaza` sayfasından sepete ürün ekleyip test siparişi oluşturduğunuzda burada anında görünür.
              </p>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm text-taam-blue">{order.orderNo}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${ORDER_STATUS_META[order.orderStatus].cls}`}>
                        {ORDER_STATUS_META[order.orderStatus].label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                        PawaPay: {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-taam-gray mt-1">
                      {new Date(order.createdAt).toLocaleString('tr-TR')} • {order.customerName} ({order.city} / {order.district})
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-extrabold text-lg text-taam-red">{order.total.toLocaleString('tr-TR')} TL</p>
                    <p className="text-[11px] text-taam-gray">
                      Kargo: {order.shippingFee === 0 ? 'Ücretsiz' : `${order.shippingFee} TL`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-taam-off-white p-3.5 rounded-xl">
                  <div>
                    <p className="font-bold text-taam-charcoal mb-1">Teslimat Adresi</p>
                    <p className="text-taam-gray">{order.addressLine}</p>
                    <a
                      href={`tel:${order.customerPhone}`}
                      className="inline-flex items-center gap-1 mt-1.5 font-bold text-taam-blue hover:underline"
                    >
                      <Phone size={12} /> {order.customerPhone}
                    </a>
                  </div>
                  <div>
                    <p className="font-bold text-taam-charcoal mb-1">Sipariş Kalemleri</p>
                    <ul className="space-y-0.5 text-taam-gray">
                      {order.items.map((it, idx) => (
                        <li key={`${it.productId}-${idx}`}>
                          {it.quantity}x {it.name} ({it.unitPrice} TL)
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-taam-tile">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-taam-gray">Durum:</label>
                    <select
                      value={order.orderStatus}
                      onChange={(e) => handleOrderStatusChange(order.id, e.target.value as StoreOrder['orderStatus'])}
                      className="px-3 py-1.5 rounded-lg border border-taam-tile text-xs font-bold text-taam-charcoal bg-white"
                    >
                      <option value="new">Yeni Sipariş</option>
                      <option value="preparing">Hazırlanıyor</option>
                      <option value="shipped">Kargoya Verildi</option>
                      <option value="delivered">Teslim Edildi</option>
                      <option value="cancelled">İptal Edildi</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    {order.cargoTrackingNo ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 text-xs font-mono font-bold">
                        <Truck size={14} /> Yurtiçi Takip: {order.cargoTrackingNo}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCreateShipment(order)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-taam-blue text-white text-xs font-bold hover:bg-taam-red transition-colors"
                      >
                        <Truck size={14} /> Yurtiçi Kargo Gönderi Oluştur
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── SUBTAB 2: PRODUCTS CRUD ────────────────────────────────────── */}
      {subTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="flex flex-1 gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-taam-gray absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={productQuery}
                  onChange={(e) => setProductQuery(e.target.value)}
                  placeholder="Ürün adı veya SKU ara..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-taam-tile bg-white text-xs"
                />
              </div>
              <select
                value={productCatFilter}
                onChange={(e) => setProductCatFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-taam-tile bg-white text-xs font-semibold"
              >
                <option value="all">Tüm Kategoriler</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_tr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setEditingProduct({
                  id: `sprod-${Date.now()}`,
                  sku: `TAAM-GM-${String(products.length + 1).padStart(3, '0')}`,
                  slug: '',
                  category_id: categories[0]?.id || 'scat-olive-oil',
                  name_tr: '',
                  name_en: '',
                  short_desc_tr: '',
                  short_desc_en: '',
                  description_tr: '',
                  description_en: '',
                  meta_title_tr: '',
                  meta_desc_tr: '',
                  price: 250,
                  weight_label: '500 ml',
                  stock_qty: 20,
                  image_url: '/images/store/erken-hasat-soguk-sikim-zeytinyagi-500ml.webp',
                  is_featured: false,
                  is_active: true,
                  sort_order: products.length + 1,
                })
              }
              className="btn-taam btn-taam-primary text-xs px-4 py-2.5 inline-flex items-center gap-1.5"
            >
              <Plus size={14} /> Yeni Satış Ürünü Ekle
            </button>
          </div>

          {/* Product Form */}
          {editingProduct && (
            <form onSubmit={handleSaveProduct} className="bg-white rounded-2xl border-2 border-taam-blue p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-taam-blue">
                  {products.some((p) => p.id === editingProduct.id) ? 'Ürünü Düzenle' : 'Yeni Satış Ürünü'}
                </h3>
                <button type="button" onClick={() => setEditingProduct(null)} className="text-taam-gray hover:text-taam-red">
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="admin-label">Ürün Adı (TR) *</label>
                  <input
                    required
                    value={editingProduct.name_tr}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name_tr: e.target.value })}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label className="admin-label">Ürün Adı (EN) *</label>
                  <input
                    required
                    value={editingProduct.name_en}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name_en: e.target.value })}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label className="admin-label">Kategori *</label>
                  <select
                    value={editingProduct.category_id}
                    onChange={(e) => setEditingProduct({ ...editingProduct, category_id: e.target.value })}
                    className="admin-input"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_tr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="admin-label">Fiyat (TL) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({ ...editingProduct, price: Number(e.target.value) })}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label className="admin-label">Stok Adedi *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingProduct.stock_qty}
                    onChange={(e) => setEditingProduct({ ...editingProduct, stock_qty: Number(e.target.value) })}
                    className="admin-input"
                  />
                </div>
                <div>
                  <label className="admin-label">SKU & Gramaj</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={editingProduct.sku}
                      onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                      className="admin-input font-mono"
                      placeholder="SKU"
                    />
                    <input
                      value={editingProduct.weight_label}
                      onChange={(e) => setEditingProduct({ ...editingProduct, weight_label: e.target.value })}
                      className="admin-input"
                      placeholder="500 ml"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="admin-label">Kısa Açıklama (TR)</label>
                  <input
                    value={editingProduct.short_desc_tr}
                    onChange={(e) => setEditingProduct({ ...editingProduct, short_desc_tr: e.target.value })}
                    className="admin-input"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="admin-label">Detaylı SEO Açıklaması (TR)</label>
                  <textarea
                    rows={3}
                    value={editingProduct.description_tr}
                    onChange={(e) => setEditingProduct({ ...editingProduct, description_tr: e.target.value })}
                    className="admin-input"
                  />
                </div>

                {/* Photo Upload */}
                <div className="md:col-span-3 flex flex-wrap items-center gap-4 p-3 rounded-xl bg-taam-off-white border border-taam-tile">
                  <img
                    src={editingProduct.image_url}
                    alt={editingProduct.name_tr}
                    className="w-20 h-20 rounded-xl object-cover bg-white border border-taam-tile"
                  />
                  <div className="flex-1 min-w-[200px] space-y-2">
                    <input
                      type="text"
                      value={editingProduct.image_url}
                      onChange={(e) => setEditingProduct({ ...editingProduct, image_url: e.target.value })}
                      placeholder="/images/store/... veya görsel URL"
                      className="admin-input text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImageUpload(f);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-taam-blue text-white text-xs font-bold"
                      >
                        <Upload size={13} /> Cihazdan Fotoğraf Yükle
                      </button>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold ml-3">
                        <input
                          type="checkbox"
                          checked={editingProduct.is_featured}
                          onChange={(e) => setEditingProduct({ ...editingProduct, is_featured: e.target.checked })}
                        />
                        Öne Çıkan
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold ml-2">
                        <input
                          type="checkbox"
                          checked={editingProduct.is_active}
                          onChange={(e) => setEditingProduct({ ...editingProduct, is_active: e.target.checked })}
                        />
                        Aktif
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 rounded-xl border border-taam-tile text-xs font-bold"
                >
                  İptal
                </button>
                <button type="submit" className="btn-taam btn-taam-primary text-xs px-5 py-2 inline-flex items-center gap-1.5">
                  <Save size={14} /> Kaydet
                </button>
              </div>
            </form>
          )}

          {/* Product Table */}
          <div className="bg-white rounded-2xl border border-taam-tile overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-taam-off-white border-b border-taam-tile text-taam-gray uppercase">
                <tr>
                  <th className="py-3 px-4">Ürün</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Fiyat</th>
                  <th className="py-3 px-3">Stok</th>
                  <th className="py-3 px-3">Durum</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-taam-tile">
                {filteredProducts.map((p) => {
                  const cat = categories.find((c) => c.id === p.category_id);
                  return (
                    <tr key={p.id} className="hover:bg-taam-off-white/60">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <img src={p.image_url} alt={p.name_tr} className="w-10 h-10 rounded-lg object-cover shrink-0" loading="lazy" />
                          <div>
                            <p className="font-bold text-taam-charcoal">{p.name_tr}</p>
                            <p className="text-[11px] text-taam-gray font-mono">
                              {p.sku} • {p.weight_label}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-taam-gray">{cat?.name_tr || '-'}</td>
                      <td className="py-2.5 px-3 font-bold text-taam-blue">{p.price.toLocaleString('tr-TR')} TL</td>
                      <td className="py-2.5 px-3 font-semibold">{p.stock_qty}</td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {p.is_active ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(p)}
                          className="p-1.5 text-taam-blue hover:bg-taam-blue/10 rounded-lg mr-1"
                          title="Düzenle"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 text-taam-red hover:bg-red-50 rounded-lg"
                          title="Sil"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── SUBTAB 3: CATEGORIES & SHIPPING SETTINGS ───────────────────── */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Categories List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-taam-charcoal">Mağaza Kategorileri ({categories.length})</h3>
              <button
                type="button"
                onClick={() =>
                  setEditingCategory({
                    id: `scat-${Date.now()}`,
                    slug: '',
                    name_tr: '',
                    name_en: '',
                    description_tr: '',
                    description_en: '',
                    sort_order: categories.length + 1,
                    is_active: true,
                  })
                }
                className="btn-taam btn-taam-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Yeni Kategori
              </button>
            </div>

            {editingCategory && (
              <form onSubmit={handleSaveCategory} className="bg-white rounded-2xl border-2 border-taam-blue p-4 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="admin-label">Kategori Adı (TR) *</label>
                    <input
                      required
                      value={editingCategory.name_tr}
                      onChange={(e) => setEditingCategory({ ...editingCategory, name_tr: e.target.value })}
                      className="admin-input"
                    />
                  </div>
                  <div>
                    <label className="admin-label">Kategori Adı (EN) *</label>
                    <input
                      required
                      value={editingCategory.name_en}
                      onChange={(e) => setEditingCategory({ ...editingCategory, name_en: e.target.value })}
                      className="admin-input"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="admin-label">SEO Açıklaması (TR)</label>
                    <input
                      value={editingCategory.description_tr}
                      onChange={(e) => setEditingCategory({ ...editingCategory, description_tr: e.target.value })}
                      className="admin-input"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(null)}
                    className="px-3 py-1.5 rounded-lg border border-taam-tile font-bold"
                  >
                    İptal
                  </button>
                  <button type="submit" className="btn-taam btn-taam-primary px-4 py-1.5">
                    Kaydet
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white rounded-2xl border border-taam-tile divide-y divide-taam-tile">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category_id === cat.id).length;
                return (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-taam-charcoal">
                        {cat.name_tr} <span className="text-xs font-normal text-taam-gray">({count} ürün)</span>
                      </p>
                      <p className="text-xs text-taam-gray font-mono">/magaza/kategori/{cat.slug}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingCategory(cat)}
                        className="p-1.5 text-taam-blue hover:bg-taam-blue/10 rounded-lg"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 text-taam-red hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shipping Settings Card */}
          <form onSubmit={handleSaveShipping} className="lg:col-span-5 bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
            <div className="flex items-center gap-2 text-taam-blue">
              <Truck size={18} />
              <h3 className="font-bold text-sm">Kargo Ücreti & Ücretsiz Kargo Ayarları</h3>
            </div>
            <p className="text-xs text-taam-gray">
              Sepette ve ödeme adımında geçerli olan kargo kurallarını buradan anında değiştirebilirsiniz.
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="admin-label">Kargo Firması</label>
                <input
                  value={shipping.cargoCarrierName}
                  onChange={(e) => setShipping({ ...shipping, cargoCarrierName: e.target.value })}
                  className="admin-input"
                />
              </div>
              <div>
                <label className="admin-label">Ücretsiz Kargo Alt Limiti (TL)</label>
                <input
                  type="number"
                  min={0}
                  value={shipping.freeShippingThreshold}
                  onChange={(e) => setShipping({ ...shipping, freeShippingThreshold: Number(e.target.value) })}
                  className="admin-input"
                />
              </div>
              <div>
                <label className="admin-label">Sabit Kargo Ücreti (Limit Altı — TL)</label>
                <input
                  type="number"
                  min={0}
                  value={shipping.flatShippingFee}
                  onChange={(e) => setShipping({ ...shipping, flatShippingFee: Number(e.target.value) })}
                  className="admin-input"
                />
              </div>
            </div>
            <button type="submit" className="btn-taam btn-taam-primary w-full py-2.5 text-xs font-bold flex items-center justify-center gap-1.5">
              <Save size={14} /> Kargo Ayarlarını Kaydet
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

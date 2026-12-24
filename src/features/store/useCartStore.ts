import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { DEFAULT_SHIPPING_CONFIG, STORE_PRODUCTS, type StoreProduct } from './catalog';
import type { ShippingConfig } from './storeClient';

export interface CartItem {
  productId: string;
  slug: string;
  sku: string;
  nameTr: string;
  nameEn: string;
  weightLabel: string;
  unitPrice: number;
  imageUrl: string;
  quantity: number;
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  remainingForFreeShipping: number;
  freeShippingProgressPct: number;
  isFreeShipping: boolean;
}

export function calculateCartTotals(items: CartItem[], shipping: ShippingConfig): CartTotals {
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Number(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0).toFixed(2));
  const threshold = Math.max(0, shipping.freeShippingThreshold);
  const flatFee = Math.max(0, shipping.flatShippingFee);
  const isFreeShipping = subtotal === 0 || subtotal >= threshold;
  const shippingFee = subtotal === 0 ? 0 : isFreeShipping ? 0 : flatFee;
  const total = Number((subtotal + shippingFee).toFixed(2));
  const remainingForFreeShipping = subtotal >= threshold ? 0 : Number((threshold - subtotal).toFixed(2));
  const freeShippingProgressPct =
    threshold === 0 ? 100 : Math.min(100, Math.round((subtotal / threshold) * 100));

  return {
    itemCount,
    subtotal,
    shippingFee,
    total,
    remainingForFreeShipping,
    freeShippingProgressPct,
    isFreeShipping,
  };
}

const CART_COOKIE_NAME = 'taam_cart_v1';
const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 gün

function readCartCookie(): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${CART_COOKIE_NAME}=`));
    if (!match) return null;
    const decoded = decodeURIComponent(match.slice(CART_COOKIE_NAME.length + 1));
    const pairs = JSON.parse(decoded) as [string, number][];
    if (!Array.isArray(pairs) || pairs.length === 0) return null;

    const productMap = new Map(STORE_PRODUCTS.map((p) => [p.id, p]));
    const items: CartItem[] = [];
    for (const [id, qty] of pairs) {
      const p = productMap.get(id);
      if (!p || !Number.isFinite(qty) || qty <= 0) continue;
      items.push({
        productId: p.id,
        slug: p.slug,
        sku: p.sku,
        nameTr: p.name_tr,
        nameEn: p.name_en,
        weightLabel: p.weight_label,
        unitPrice: p.price,
        imageUrl: p.image_url,
        quantity: Math.min(99, Math.floor(qty)),
      });
    }
    if (items.length === 0) return null;
    return JSON.stringify({
      state: { items, shippingConfig: { ...DEFAULT_SHIPPING_CONFIG } },
      version: 0,
    });
  } catch {
    return null;
  }
}

function writeCartCookie(serialized: string): void {
  if (typeof document === 'undefined') return;
  try {
    const parsed = JSON.parse(serialized) as { state?: { items?: CartItem[] } };
    const items = parsed?.state?.items ?? [];
    if (items.length === 0) {
      document.cookie = `${CART_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
      return;
    }
    const compact: [string, number][] = items.slice(0, 30).map((i) => [i.productId, i.quantity]);
    const secureFlag = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CART_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(compact))}; path=/; max-age=${CART_COOKIE_MAX_AGE}; SameSite=Lax${secureFlag}`;
  } catch {
    // Ignore cookie errors
  }
}

const resilientCartStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      const fromLs = window.localStorage.getItem(name);
      if (fromLs) return fromLs;
    } catch {
      // Fallback below
    }
    try {
      const fromSs = window.sessionStorage.getItem(name);
      if (fromSs) return fromSs;
    } catch {
      // Fallback below
    }
    return readCartCookie();
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota / privacy errors
    }
    try {
      window.sessionStorage.setItem(name, value);
    } catch {
      // Ignore quota / privacy errors
    }
    writeCartCookie(value);
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore
    }
    try {
      window.sessionStorage.removeItem(name);
    } catch {
      // Ignore
    }
    if (typeof document !== 'undefined') {
      document.cookie = `${CART_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    }
  },
};

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  shippingConfig: ShippingConfig;
  addItem: (product: StoreProduct, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, quantity: number) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  setShippingConfig: (config: ShippingConfig) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      shippingConfig: { ...DEFAULT_SHIPPING_CONFIG },
      addItem: (product, quantity = 1) =>
        set((state) => {
          const qty = Math.max(1, Math.min(99, quantity));
          const existing = state.items.find((i) => i.productId === product.id);
          const items = existing
            ? state.items.map((i) =>
                i.productId === product.id ? { ...i, quantity: Math.min(99, i.quantity + qty) } : i,
              )
            : [
                ...state.items,
                {
                  productId: product.id,
                  slug: product.slug,
                  sku: product.sku,
                  nameTr: product.name_tr,
                  nameEn: product.name_en,
                  weightLabel: product.weight_label,
                  unitPrice: product.price,
                  imageUrl: product.image_url,
                  quantity: qty,
                },
              ];
          return { items, isOpen: true };
        }),
      removeItem: (productId) =>
        set((state) => ({
          items: state.items.filter((i) => i.productId !== productId),
        })),
      updateQty: (productId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.productId !== productId) };
          }
          return {
            items: state.items.map((i) =>
              i.productId === productId ? { ...i, quantity: Math.min(99, quantity) } : i,
            ),
          };
        }),
      clearCart: () => set({ items: [] }),
      openDrawer: () => set({ isOpen: true }),
      closeDrawer: () => set({ isOpen: false }),
      setShippingConfig: (shippingConfig) => set({ shippingConfig }),
    }),
    {
      name: 'taam-store-cart-v10',
      version: 0,
      storage: createJSONStorage(() => resilientCartStorage),
      partialize: (state) => ({
        items: state.items,
        shippingConfig: state.shippingConfig,
      }),
    },
  ),
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_SHIPPING_CONFIG, type StoreProduct } from './catalog';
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
      partialize: (state) => ({
        items: state.items,
        shippingConfig: state.shippingConfig,
      }),
    },
  ),
);

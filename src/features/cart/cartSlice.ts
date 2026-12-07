import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '@/app/store';
import type { IProduct } from '@/types/product';

export interface ICartItem {
  productId: number;
  quantity: number;
  // Snapshot so the cart renders without refetching every product.
  title: string;
  /** Absent in carts stored before slugs reached the routes. */
  slug?: string;
  /** Euro cents, as the catalog prices it. */
  price: number;
  image?: string;
  /**
   * Units the catalog had when the toy was last seen; the cart's plus button stops there. Absent
   * in carts stored before the limit, which stay unlimited until the toy is seen again.
   */
  available?: number;
}

export interface ICartState {
  items: ICartItem[];
}

const STORAGE_KEY = 'toys.cart';

const loadCart = (): ICartState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ICartState) : { items: [] };
  } catch {
    return { items: [] };
  }
};

export const persistCart = (state: ICartState): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage unavailable (private mode etc.) — cart lives in memory only
  }
};

/** The quantity capped at what the catalog has, when that is known. */
const capped = (quantity: number, available?: number): number =>
  available === undefined ? quantity : Math.min(quantity, available);

const cartSlice = createSlice({
  name: 'cart',
  initialState: loadCart,
  reducers: {
    addItem(state, action: PayloadAction<IProduct>) {
      const p = action.payload;
      const existing = state.items.find((i) => i.productId === p.id);
      if (existing) {
        existing.available = p.availableQuantity;
        existing.quantity = capped(existing.quantity + 1, p.availableQuantity);
        return;
      }
      state.items.push({
        productId: p.id,
        quantity: 1,
        title: p.title,
        slug: p.slug,
        price: p.priceEuroCents ?? 0,
        image: p.imageUrls?.[0],
        available: p.availableQuantity,
      });
    },
    setQuantity(state, action: PayloadAction<{ productId: number; quantity: number }>) {
      const { productId, quantity } = action.payload;
      const item = state.items.find((i) => i.productId === productId);
      if (!item) return;
      if (quantity <= 0) {
        state.items = state.items.filter((i) => i.productId !== productId);
      } else {
        // A raise stops at the stock; lowering always works, even in a cart left over it.
        item.quantity =
          quantity > item.quantity
            ? Math.max(item.quantity, capped(quantity, item.available))
            : quantity;
      }
    },
    /** The catalog's current stock for a toy in the cart, so every stepper stops at the same unit. */
    setAvailable(state, action: PayloadAction<{ productId: number; available?: number }>) {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (item) item.available = action.payload.available;
    },
    removeItem(state, action: PayloadAction<number>) {
      state.items = state.items.filter((i) => i.productId !== action.payload);
    },
    clearCart(state) {
      state.items = [];
    },
    /** The customer accepts the catalog's current price for one toy. */
    setPrice(state, action: PayloadAction<{ productId: number; price: number }>) {
      const item = state.items.find((i) => i.productId === action.payload.productId);
      if (item) item.price = action.payload.price;
    },
  },
});

export const { addItem, setQuantity, setAvailable, setPrice, removeItem, clearCart } =
  cartSlice.actions;
export const cartReducer = cartSlice.reducer;

export const selectCartItems = (s: RootState): ICartItem[] => s.cart.items;
export const selectCartCount = (s: RootState): number =>
  s.cart.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartTotal = (s: RootState): number =>
  s.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

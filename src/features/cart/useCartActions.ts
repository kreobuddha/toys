import { useMemo } from 'react';
import { productItem, trackEcommerce, type ITrackedItem } from '@/analytics/analytics';
import { useAppDispatch } from '@/app/hooks';
import { addItem, removeItem, setQuantity, type ICartItem } from '@/features/cart/cartSlice';
import type { IProduct } from '@/types/product';

/** Where a cart change was made, as the analytics brief's `source` names it. */
export type CartSource = 'shop' | 'product' | 'article' | 'cart' | 'checkout';

export interface ICartActions {
  add: (product: IProduct) => void;
  /** A new quantity for a toy already in the cart; the stock cap applies as in the cart slice. */
  change: (item: ICartItem, quantity: number) => void;
  remove: (item: ICartItem) => void;
}

const trackedLine = (item: ICartItem, quantity: number): ITrackedItem => ({
  id: item.productId,
  title: item.title,
  price: item.price,
  quantity,
});

/**
 * Cart changes that also tell analytics what changed: a raise is an add_to_cart of the added
 * units, a cut or a removal a remove_from_cart of the units taken out.
 */
export const useCartActions = (source: CartSource): ICartActions => {
  const dispatch = useAppDispatch();

  return useMemo(
    (): ICartActions => ({
      add: (product) => {
        if ((product.availableQuantity ?? 0) <= 0) return;
        dispatch(addItem(product));
        trackEcommerce('add_to_cart', [{ ...productItem(product), quantity: 1 }], { source });
      },
      change: (item, quantity) => {
        const next =
          quantity <= 0
            ? 0
            : quantity > item.quantity && item.available !== undefined
              ? Math.max(item.quantity, Math.min(quantity, item.available))
              : quantity;
        dispatch(setQuantity({ productId: item.productId, quantity }));
        const delta = next - item.quantity;
        if (delta === 0) return;
        trackEcommerce(
          delta > 0 ? 'add_to_cart' : 'remove_from_cart',
          [trackedLine(item, Math.abs(delta))],
          { source }
        );
      },
      remove: (item) => {
        dispatch(removeItem(item.productId));
        trackEcommerce('remove_from_cart', [trackedLine(item, item.quantity)], { source });
      },
    }),
    [dispatch, source]
  );
};

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { selectCartItems, setAvailable, type ICartItem } from '@/features/cart/cartSlice';
import type { IProduct } from '@/types/product';

/**
 * The cart's line for a toy on screen. Seeing the toy refreshes the stock the line remembers, so
 * the cart's stepper stops where the catalog's does.
 */
export const useCartItem = (product?: IProduct): ICartItem | undefined => {
  const dispatch = useAppDispatch();
  const cartItem = useAppSelector(selectCartItems).find((item) => item.productId === product?.id);
  const stale = cartItem !== undefined && cartItem.available !== product?.availableQuantity;

  useEffect(() => {
    if (stale && product)
      dispatch(setAvailable({ productId: product.id, available: product.availableQuantity }));
  }, [stale, product, dispatch]);

  return cartItem;
};

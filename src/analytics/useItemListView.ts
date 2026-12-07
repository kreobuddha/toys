import { useEffect, useRef } from 'react';
import type { IProduct } from '@/types/product';
import { productItem, trackEcommerce } from './analytics';

/** view_item_list for every set of toys a list shows: the first page, and each one after it. */
export const useItemListView = (
  listId: string,
  products: IProduct[] | undefined,
  offset = 0
): void => {
  const shown = useRef<IProduct[]>(undefined);
  useEffect(() => {
    if (!products?.length || shown.current === products) return;
    shown.current = products;
    trackEcommerce(
      'view_item_list',
      products.map((product, index) => productItem(product, offset + index)),
      { item_list_id: listId }
    );
  }, [listId, products, offset]);
};

import { useEffect, useRef } from 'react';
import { trackEvent, trackSiteError } from '@/analytics/analytics';
import { useItemListView } from '@/analytics/useItemListView';
import { AGE_RANGE_SLUGS, CONDITION_SLUGS, SORT_SLUGS } from '@/constants/productAttributes';
import type { IListProductsResponse, ProductSort } from '@/types/product';
import { PER_PAGE, type ShopParams } from './useShopParams';

interface ICatalogTrackingInput {
  params: ShopParams;
  data?: IListProductsResponse;
  isFetching: boolean;
  isError: boolean;
}

export interface ICatalogTracking {
  /** Call before resetting the filters; `placement` says which reset button it was. */
  reset: (placement: 'filters' | 'empty_state') => void;
  sort: (sort: ProductSort | null) => void;
}

/** GA caps a parameter value at 100 characters. */
const MAX_VALUE = 100;

const joined = (values: string[]): string | undefined =>
  values.length > 0 ? values.join(',').slice(0, MAX_VALUE) : undefined;

/** The filters in force, one parameter per group, as the shop URL spells their values. */
const describe = (params: ShopParams): Record<string, string | undefined> => ({
  category: joined(params.categories),
  brand: joined(params.brands),
  age: joined(params.ageRanges.map((range) => AGE_RANGE_SLUGS[range])),
  condition: joined(params.conditions.map((condition) => CONDITION_SLUGS[condition])),
  price:
    params.minPrice !== undefined || params.maxPrice !== undefined
      ? `${(params.minPrice ?? 0) / 100}-${params.maxPrice !== undefined ? params.maxPrice / 100 : ''}`
      : undefined,
});

/**
 * The catalog's analytics: each page of toys shown, and each change of the filters once its
 * results are in, so the event carries how many toys it left.
 */
export const useCatalogTracking = ({
  params,
  data,
  isFetching,
  isError,
}: ICatalogTrackingInput): ICatalogTracking => {
  useItemListView('shop', data?.products, (params.page - 1) * PER_PAGE);

  const settled = useRef<Record<string, string | undefined>>(undefined);
  const resetting = useRef(false);
  const filters = describe(params);
  const filtersKey = JSON.stringify(filters);

  useEffect(() => {
    if (!data || isFetching) return;
    const current = JSON.parse(filtersKey) as Record<string, string | undefined>;
    const before = settled.current;
    settled.current = current;
    const wasReset = resetting.current;
    resetting.current = false;
    // The first results set the baseline: a shared link with filters is not a filter change.
    if (!before || wasReset) return;
    const changed = Object.keys(current).filter((group) => current[group] !== before[group]);
    if (changed.length === 0) return;
    const resultCount = data.total ?? 0;
    trackEvent('filter_apply', {
      filter_type: changed.join(','),
      ...current,
      result_count: resultCount,
    });
    if (resultCount === 0) trackEvent('filter_no_results', { ...current, result_count: 0 });
  }, [data, isFetching, filtersKey]);

  useEffect(() => {
    if (isError) trackSiteError('list_products', 'request_failed');
  }, [isError]);

  return {
    reset: (placement) => {
      resetting.current = true;
      trackEvent('filter_reset', { source_page: 'shop', placement });
    },
    sort: (sort) => {
      trackEvent('sort_change', { sort_order: sort ? SORT_SLUGS[sort] : 'default' });
    },
  };
};

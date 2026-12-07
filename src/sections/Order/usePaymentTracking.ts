import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { skipToken } from '@reduxjs/toolkit/query/react';
import { trackEcommerce, trackEvent } from '@/analytics/analytics';
import type { PaymentStatus } from '@/types/order';
import { useGetOrderPaymentStatusQuery } from '@sections/Order/api/ordersApi';
import { loadLastOrder, saveLastOrder } from '@sections/Order/lastOrder';

/** The payment webhook may lag the redirect: the status is asked again for up to half a minute. */
const POLL_MS = 3000;
const POLL_FOR_MS = 30_000;

/**
 * Reports how the payment of the order just placed ended, once the backend confirms it: a paid
 * order is a purchase, a failed or expired one `payment_not_completed`. A status still pending
 * counts as nothing, except on the cancel page, where the customer has left Stripe on purpose.
 * Each order is reported once; the saved order remembers it.
 */
export const usePaymentTracking = (page: 'success' | 'cancel'): void => {
  const [searchParams] = useSearchParams();
  const order = loadLastOrder(searchParams.get('order') ?? undefined);
  const orderId = order && !order.reported ? order.orderId : undefined;
  const [polling, setPolling] = useState(page === 'success');
  useEffect(() => {
    const timer = window.setTimeout(() => setPolling(false), POLL_FOR_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const { data } = useGetOrderPaymentStatusQuery(orderId ?? skipToken, {
    pollingInterval: polling && orderId ? POLL_MS : 0,
  });
  const status: PaymentStatus | undefined = data?.status;

  useEffect(() => {
    const saved = loadLastOrder(orderId);
    if (!orderId || !status || !saved || saved.reported) return;
    const report = (reported: string): void => saveLastOrder({ ...saved, reported });

    if (status === 'PAYMENT_STATUS_PAID') {
      trackEcommerce('purchase', saved.items ?? [], {
        transaction_id: orderId,
        shipping: saved.shipping !== undefined ? saved.shipping / 100 : undefined,
      });
      report('paid');
    } else if (status === 'PAYMENT_STATUS_FAILED' || status === 'PAYMENT_STATUS_EXPIRED') {
      trackEvent('payment_not_completed', {
        status: status === 'PAYMENT_STATUS_FAILED' ? 'failed' : 'expired',
      });
      report('failed');
    } else if (status === 'PAYMENT_STATUS_PENDING' && page === 'cancel') {
      trackEvent('payment_not_completed', { status: 'cancelled' });
      report('cancelled');
    }
  }, [orderId, status, page]);
};

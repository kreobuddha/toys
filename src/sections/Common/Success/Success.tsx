import { useEffect, type ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { trackPurchase } from '@/analytics/analytics';
import { useAppDispatch } from '@/app/hooks';
import { useLinks } from '@/app/useLinks';
import { clearCart } from '@/features/cart/cartSlice';
import PaymentResult from '@components/PaymentResult/PaymentResult';
import { loadLastOrder, saveLastOrder } from '@sections/Order/lastOrder';

/**
 * Where the payment provider sends the customer after a successful payment. The cart lives only
 * in the browser, so arriving here is what empties it; opening the page by hand empties it too,
 * which the team accepted.
 */
const Success = (): ReactElement => {
  const { t } = useTranslation('commonSection');
  const links = useLinks();
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  // The provider may name the order; otherwise the one saved before leaving for payment.
  const lastOrder = loadLastOrder(searchParams.get('order') ?? undefined);
  const orderId = searchParams.get('order') ?? lastOrder?.orderId;
  const email = lastOrder?.email;

  useEffect(() => {
    dispatch(clearCart());
  }, [dispatch]);

  // The order counts as a purchase once: the items leave the saved order with the event.
  useEffect(() => {
    const order = loadLastOrder(searchParams.get('order') ?? undefined);
    if (!order?.items?.length) return;
    trackPurchase(order.orderId, order.items);
    saveLastOrder({ orderId: order.orderId, email: order.email });
  }, [searchParams]);

  const text = !orderId
    ? t('success.paidTextNoOrder')
    : email
      ? t('success.paidText', { order: orderId, email })
      : t('success.paidTextNoEmail', { order: orderId });

  return (
    <PaymentResult
      variant="paid"
      title={t('success.paidTitle')}
      text={text}
      action={{ to: links.shop, label: t('success.continue') }}
    />
  );
};

export default Success;

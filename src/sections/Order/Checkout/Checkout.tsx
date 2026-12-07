import './Checkout.scss';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { skipToken } from '@reduxjs/toolkit/query/react';
import {
  cartItems,
  trackEcommerce,
  trackEvent,
  trackEventBeforeLeaving,
  type ITrackedItem,
} from '@/analytics/analytics';
import { useFormTracking } from '@/analytics/useFormTracking';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { CURRENCY } from '@/constants/productAttributes';
import { useLinks } from '@/app/useLinks';
import { selectCartItems, selectCartTotal, setPrice } from '@/features/cart/cartSlice';
import { useCartActions } from '@/features/cart/useCartActions';
import { useErrorMessage, useValidationMessage } from '@/i18n/errorLabels';
import type { IAddress } from '@/types/address';
import type { ICreateOrderRequest, IPreviewCartRequest } from '@/types/order';
import { errorReasonOf, fieldViolationsOf } from '@/utils/apiError';
import { isNlPostcode, normalizePostcode } from '@/utils/nlAddress';
import AddressForm from '@components/AddressForm/AddressForm';
import { parseHouseNumber, toAddress } from '@components/AddressForm/addressFormValues';
import { useDebouncedValue } from '@components/AddressForm/useDebouncedValue';
import Button from '@components/Button/Button';
import Input from '@components/Input/Input';
import {
  useCreateOrderMutation,
  useGetDeliveryOptionsQuery,
  usePreviewCartQuery,
} from '@sections/Order/api/ordersApi';
import { saveLastOrder } from '@sections/Order/lastOrder';
import { problemOf } from './cartProblems';
import { CHECKOUT_DEFAULTS, type CheckoutFormValues } from './checkoutForm';
import {
  REFERENCE_ADDRESS,
  needsAddress,
  toDeliveryChoices,
  toOrderDelivery,
} from './deliveryOptions';
import CartNotice from './components/CartNotice/CartNotice';
import DeliveryOptionList from './components/DeliveryOptionList/DeliveryOptionList';
import OrderSummary from './components/OrderSummary/OrderSummary';
import PickupPointPicker from './components/PickupPointPicker/PickupPointPicker';

/** The delivery method as analytics names it: `postnl_pickup_point`, `customer_pickup`... */
const shippingTier = (type: string): string =>
  type.replace('DELIVERY_OPTION_TYPE_', '').toLowerCase();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ADDRESS_CHECK_DELAY_MS = 400;

/** Rejected fields the form can point at; anything else reads as a general failure. */
const FORM_FIELDS = ['name', 'email', 'phone'] as const;

const Checkout = (): ReactElement => {
  const { t } = useTranslation(['orderSection', 'translation']);
  const validationMessage = useValidationMessage();
  const errorMessage = useErrorMessage();
  const links = useLinks();
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const subtotal = useAppSelector(selectCartTotal);
  const [createOrder] = useCreateOrderMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const cart = useCartActions('checkout');

  // Counted once per visit to the page, with the cart it was opened with.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    trackEcommerce('begin_checkout', cartItems(items));
  }, [items]);

  const previewRequest = useMemo(
    (): IPreviewCartRequest => ({
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        knownUnitPriceEuroCents: item.price,
      })),
    }),
    [items]
  );
  const { data: preview } = usePreviewCartQuery(items.length > 0 ? previewRequest : skipToken);
  const previews = preview?.items ?? [];
  const problems = items.flatMap((item) => {
    const problem = problemOf(previews.find((p) => p.productId === item.productId));
    return problem ? [problem] : [];
  });

  // shouldUnregister drops the fields of a hidden block, so their rules stop applying.
  const form = useForm<CheckoutFormValues>({
    defaultValues: CHECKOUT_DEFAULTS,
    shouldUnregister: true,
  });
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = form;
  const [delivery = '', postcode = '', houseNumber = ''] = useWatch({
    control,
    name: ['delivery', 'postcode', 'houseNumber'],
  });
  const formTracking = useFormTracking(form, 'checkout');

  // Only the customer's changes count, not the method the form starts with.
  const shownDelivery = useRef<string>(undefined);
  useEffect(() => {
    const before = shownDelivery.current;
    shownDelivery.current = delivery;
    if (before !== undefined && delivery && delivery !== before) {
      trackEvent('delivery_select', { shipping_tier: shippingTier(delivery) });
    }
  }, [delivery]);

  // Prices for the shop's own address first, then for the customer's once it is complete.
  const reference = useGetDeliveryOptionsQuery({ address: REFERENCE_ADDRESS });
  const house = parseHouseNumber(houseNumber);
  const addressKey =
    needsAddress(delivery) && isNlPostcode(postcode) && house
      ? `${normalizePostcode(postcode)}|${house.number}|${house.addition ?? ''}`
      : '';
  const debouncedKey = useDebouncedValue(addressKey, ADDRESS_CHECK_DELAY_MS);
  const addressRequest = useMemo((): Partial<IAddress> | undefined => {
    if (!debouncedKey) return undefined;
    const [postalCode, number, addition] = debouncedKey.split('|');
    return { postalCode, houseNumber: number, houseNumberAddition: addition || undefined };
  }, [debouncedKey]);
  const forAddress = useGetDeliveryOptionsQuery(
    addressRequest ? { address: addressRequest } : skipToken
  );

  const choices = toDeliveryChoices(reference.data?.options, forAddress.currentData?.options);
  const chosen = choices.find((choice) => choice.type === delivery);
  // Without a delivery price the total is not the amount the customer would pay.
  const unpriced = chosen !== undefined && chosen.price === undefined;
  const blocked = problems.length > 0 || unpriced;

  // What blocks payment without being a field: the cart's changes and missing delivery prices.
  const problemsKey = [...new Set(problems)].sort().join(',');
  const pricesMissing = unpriced && !reference.isFetching;
  const { error: reportError } = formTracking;
  useEffect(() => {
    if (problemsKey) reportError('cart', problemsKey);
  }, [problemsKey, reportError]);
  useEffect(() => {
    if (pricesMissing) reportError('delivery', 'prices_unavailable');
  }, [pricesMissing, reportError]);

  const onSubmit = async (values: CheckoutFormValues): Promise<void> => {
    setSubmitError(null);
    if (!values.delivery) return;
    const address = needsAddress(values.delivery) ? toAddress(values) : undefined;
    if (needsAddress(values.delivery) && !address) return;
    if (values.delivery === 'DELIVERY_OPTION_TYPE_POSTNL_PICKUP_POINT' && !values.pickupPoint) {
      form.setError('pickupPoint', { message: t('checkout.errors.pickupRequired') });
      return;
    }
    const ordered: ITrackedItem[] = cartItems(items);
    const tier = shippingTier(values.delivery);
    trackEcommerce('add_shipping_info', ordered, { shipping_tier: tier });
    const order: ICreateOrderRequest = {
      items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
      name: values.name,
      email: values.email,
      phone: values.phone || undefined,
      delivery: toOrderDelivery(values.delivery, address, values.pickupPoint, values.deliveryNotes),
    };
    try {
      const { orderId, checkoutUrl } = await createOrder(order).unwrap();
      saveLastOrder({ orderId, email: values.email, items: ordered, shipping: chosen?.price });
      await trackEventBeforeLeaving('payment_start', {
        currency: CURRENCY,
        value: (subtotal + (chosen?.price ?? 0)) / 100,
      });
      // Stripe Checkout is hosted off-site, so a full navigation is intended.
      window.location.assign(checkoutUrl);
    } catch (error) {
      const violations = fieldViolationsOf(error);
      const named = FORM_FIELDS.filter((field) => violations[field]);
      for (const field of named) {
        form.setError(field, { message: validationMessage(violations[field]) });
      }
      const reason = errorReasonOf(error);
      const failure = reason ? errorMessage(reason) : t('checkout.submitError');
      setSubmitError(named.length > 0 ? null : failure);
      if (named.length === 0) reportError('form', reason ?? 'submit_failed');
    }
  };

  if (items.length === 0) {
    return (
      <section className="container checkout">
        <h1 className="checkout__title">{t('checkout.title')}</h1>
        <p className="checkout__empty">{t('checkout.empty')}</p>
        <Link to={links.shop}>{t('checkout.goToShop')}</Link>
      </section>
    );
  }

  const showDetails =
    needsAddress(delivery) || delivery === 'DELIVERY_OPTION_TYPE_POSTNL_PICKUP_POINT';

  return (
    <div className="checkout-page">
      <section className="container checkout">
        <h1 className="checkout__title">{t('checkout.title')}</h1>
        <CartNotice problems={problems} />
        <div className="checkout__layout">
          <FormProvider {...form}>
            <form
              className="checkout__form"
              onSubmit={handleSubmit(onSubmit)}
              onFocus={formTracking.onFocus}
              noValidate
            >
              <div className="checkout__card">
                <fieldset className="checkout__fieldset">
                  <legend className="checkout__legend">{t('checkout.contact')}</legend>
                  <Input
                    reserveError
                    id="name"
                    label={t('checkout.name')}
                    autoComplete="name"
                    error={errors.name?.message}
                    {...register('name', { required: t('checkout.errors.nameRequired') })}
                  />
                  <Input
                    reserveError
                    id="email"
                    type="email"
                    label={t('checkout.email')}
                    autoComplete="email"
                    hint={t('checkout.emailHint')}
                    error={errors.email?.message}
                    {...register('email', {
                      required: t('checkout.errors.emailRequired'),
                      pattern: { value: EMAIL_PATTERN, message: t('checkout.errors.emailInvalid') },
                    })}
                  />
                  <Input
                    reserveError
                    id="phone"
                    type="tel"
                    label={t('checkout.phone')}
                    autoComplete="tel"
                    error={errors.phone?.message}
                    {...register('phone')}
                  />
                </fieldset>
                <DeliveryOptionList choices={choices} />
                {unpriced && !reference.isFetching && (
                  <div className="checkout__delivery-error" role="alert">
                    <p className="checkout__error">{t('checkout.deliveryPricesError')}</p>
                    <Button variant="secondary" size="sm" onClick={() => void reference.refetch()}>
                      {t('checkout.retry')}
                    </Button>
                  </div>
                )}
              </div>

              {showDetails && (
                <div className="checkout__card checkout__card--details">
                  <h2 className="checkout__legend">{t('checkout.details')}</h2>
                  {needsAddress(delivery) ? (
                    <AddressForm
                      title={t('checkout.address')}
                      notesLabel={t('checkout.deliveryNotes')}
                      notesPlaceholder={t('checkout.deliveryNotesPlaceholder')}
                    />
                  ) : (
                    <PickupPointPicker />
                  )}
                </div>
              )}

              {submitError && <p className="checkout__error">{submitError}</p>}

              <div className="checkout__submit">
                <Button type="submit" disabled={blocked} loading={isSubmitting}>
                  {isSubmitting ? t('checkout.paying') : t('checkout.pay')}
                </Button>
              </div>
            </form>
          </FormProvider>

          <OrderSummary
            items={items}
            previews={previews}
            subtotal={subtotal}
            deliveryCost={chosen?.price}
            onRemove={(productId) => {
              const item = items.find((line) => line.productId === productId);
              if (item) cart.remove(item);
            }}
            onSetQuantity={(productId, quantity) => {
              const item = items.find((line) => line.productId === productId);
              if (item) cart.change(item, quantity);
            }}
            onAcceptPrice={(productId, price) => dispatch(setPrice({ productId, price }))}
          />
        </div>
      </section>
    </div>
  );
};

export default Checkout;

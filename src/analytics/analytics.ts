import { getRuntimeConfig } from '@/app/runtimeConfig';
import { CURRENCY } from '@/constants/productAttributes';
import type { ICartItem } from '@/features/cart/cartSlice';
import type { IProduct } from '@/types/product';
import { onConsentChange, type IConsent } from './consent';
import { googleConsent, loadGoogleTag, loadMetaPixel } from './tags';

// Shop events for Google Analytics and the Meta pixel. A tag runs only once the visitor allows
// its category in the cookie banner: Analytics for Google, Advertisement for Meta. Events from
// before the answer wait for it and are dropped if the answer is no.

/** A toy as the events describe it; prices in euro cents, as the catalog sends them. */
export interface ITrackedItem {
  id: number;
  title: string;
  price?: number;
  quantity?: number;
}

export const productItem = (product: IProduct): ITrackedItem => ({
  id: product.id,
  title: product.title,
  price: product.priceEuroCents,
});

export const cartItems = (items: ICartItem[]): ITrackedItem[] =>
  items.map((item) => ({
    id: item.productId,
    title: item.title,
    price: item.price,
    quantity: item.quantity,
  }));

type Send = (tags: ITags) => void;

interface ITags {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
}

const MAX_WAITING = 20;

const tags: ITags = {};
let consent: IConsent | undefined;
const waiting: Send[] = [];

const euros = (cents = 0): number => cents / 100;

const valueOf = (items: ITrackedItem[]): number =>
  euros(items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0));

const googleItems = (items: ITrackedItem[]): Record<string, unknown>[] =>
  items.map((item) => ({
    item_id: String(item.id),
    item_name: item.title,
    price: euros(item.price),
    quantity: item.quantity ?? 1,
  }));

const metaContents = (items: ITrackedItem[]): Record<string, unknown> => ({
  content_ids: items.map((item) => String(item.id)),
  contents: items.map((item) => ({ id: String(item.id), quantity: item.quantity ?? 1 })),
  content_type: 'product',
  currency: CURRENCY,
  value: valueOf(items),
});

const send = (event: Send): void => {
  if (tags.gtag || tags.fbq) event(tags);
  else if (!consent && waiting.length < MAX_WAITING) waiting.push(event);
};

const applyConsent = (next: IConsent): void => {
  consent = next;
  const { googleTagId, metaPixelId } = getRuntimeConfig();
  const signals = googleConsent(next.analytics, next.advertisement);

  if (tags.gtag) tags.gtag('consent', 'update', signals);
  else if (googleTagId && next.analytics) tags.gtag = loadGoogleTag(googleTagId, signals);

  if (tags.fbq) tags.fbq('consent', next.advertisement ? 'grant' : 'revoke');
  else if (metaPixelId && next.advertisement) tags.fbq = loadMetaPixel(metaPixelId);

  const ready = waiting.splice(0);
  if (tags.gtag || tags.fbq) ready.forEach((event) => event(tags));
};

/** Waits for the visitor's cookie answer and starts the tags it allows. Called once at startup. */
export const initAnalytics = (): void => {
  const { googleTagId, metaPixelId } = getRuntimeConfig();
  if (googleTagId || metaPixelId) onConsentChange(applyConsent);
};

/** A route change. Analytics sees it on its own; the pixel counts only its first page. */
export const trackPageView = (): void => {
  send(({ fbq }) => fbq?.('track', 'PageView'));
};

export const trackViewItem = (item: ITrackedItem): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', 'view_item', {
      currency: CURRENCY,
      value: valueOf([item]),
      items: googleItems([item]),
    });
    fbq?.('track', 'ViewContent', metaContents([item]));
  });
};

export const trackAddToCart = (item: ITrackedItem): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', 'add_to_cart', {
      currency: CURRENCY,
      value: valueOf([item]),
      items: googleItems([item]),
    });
    fbq?.('track', 'AddToCart', metaContents([item]));
  });
};

export const trackBeginCheckout = (items: ITrackedItem[]): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', 'begin_checkout', {
      currency: CURRENCY,
      value: valueOf(items),
      items: googleItems(items),
    });
    fbq?.('track', 'InitiateCheckout', { ...metaContents(items), num_items: items.length });
  });
};

/** A paid order; the order id keeps a reloaded success page from counting it twice. */
export const trackPurchase = (orderId: string, items: ITrackedItem[]): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', 'purchase', {
      transaction_id: orderId,
      currency: CURRENCY,
      value: valueOf(items),
      items: googleItems(items),
    });
    fbq?.('track', 'Purchase', metaContents(items), { eventID: orderId });
  });
};

/** A toy offered through the Sell to Us form. */
export const trackSellOffer = (): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', 'generate_lead', { lead_source: 'sell_to_us' });
    fbq?.('track', 'Lead', { content_name: 'sell_to_us' });
  });
};

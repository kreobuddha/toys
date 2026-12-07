import { getRuntimeConfig } from '@/app/runtimeConfig';
import { CURRENCY } from '@/constants/productAttributes';
import type { ICartItem } from '@/features/cart/cartSlice';
import type { IProduct } from '@/types/product';
import { onConsentChange, type IConsent } from './consent';
import { configureGoogle, googleConsent, loadGoogleTag, loadMetaPixel } from './tags';

// Site events for Google Analytics, Google Ads and the Meta pixel, named as the analytics brief
// names them (GA4's recommended e-commerce events where one fits). A tag runs only once the visitor
// allows its category in the cookie banner: Analytics for Google Analytics, Advertisement for
// Google Ads and Meta. Events from before the answer wait for it and are dropped if the answer is
// no. Meta gets only the events it has a standard name for.

/** A toy as the events describe it; prices in euro cents, as the catalog sends them. */
export interface ITrackedItem {
  id: number;
  title: string;
  price?: number;
  quantity?: number;
  /** Position in the list it was shown in, from 0. */
  index?: number;
}

export type EcommerceEvent =
  | 'view_item_list'
  | 'select_item'
  | 'view_item'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'add_shipping_info'
  | 'purchase';

type Params = Record<string, string | number | boolean | undefined>;

type Send = (tags: ITags) => void;

interface ITags {
  gtag?: (...args: unknown[]) => void;
  fbq?: (...args: unknown[]) => void;
}

const META_EVENTS: Partial<Record<string, string>> = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
  generate_lead: 'Lead',
};

const MAX_WAITING = 30;

const tags: ITags = {};
let consent: IConsent | undefined;
const waiting: Send[] = [];
/** Google Analytics and Ads ids the Google tag already sends to. */
const googleProducts = new Set<string>();

export const productItem = (product: IProduct, index?: number): ITrackedItem => ({
  id: product.id,
  title: product.title,
  price: product.priceEuroCents,
  index,
});

export const cartItems = (items: ICartItem[]): ITrackedItem[] =>
  items.map((item) => ({
    id: item.productId,
    title: item.title,
    price: item.price,
    quantity: item.quantity,
  }));

const euros = (cents = 0): number => cents / 100;

const valueOf = (items: ITrackedItem[]): number =>
  euros(items.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1), 0));

const googleItems = (items: ITrackedItem[], listId?: string): Record<string, unknown>[] =>
  items.map((item) => ({
    item_id: String(item.id),
    item_name: item.title,
    price: euros(item.price),
    quantity: item.quantity ?? 1,
    index: item.index,
    item_list_id: listId,
  }));

const metaContents = (items: ITrackedItem[]): Record<string, unknown> => ({
  content_ids: items.map((item) => String(item.id)),
  contents: items.map((item) => ({ id: String(item.id), quantity: item.quantity ?? 1 })),
  content_type: 'product',
  currency: CURRENCY,
  value: valueOf(items),
  num_items: items.reduce((sum, item) => sum + (item.quantity ?? 1), 0),
});

const send = (event: Send): void => {
  if (tags.gtag || tags.fbq) event(tags);
  else if (!consent && waiting.length < MAX_WAITING) waiting.push(event);
};

const applyConsent = (next: IConsent): void => {
  consent = next;
  const { googleTagId, googleAdsId, metaPixelId } = getRuntimeConfig();
  const signals = googleConsent(next.analytics, next.advertisement);

  // One Google tag serves both products; each joins it once its own category is allowed.
  const google = [next.analytics ? googleTagId : '', next.advertisement ? googleAdsId : ''].filter(
    (id) => id && !googleProducts.has(id)
  );
  if (tags.gtag) tags.gtag('consent', 'update', signals);
  else if (google.length > 0) tags.gtag = loadGoogleTag(google[0], signals);
  for (const id of google) {
    if (tags.gtag) configureGoogle(tags.gtag, id);
    googleProducts.add(id);
  }

  if (tags.fbq) tags.fbq('consent', next.advertisement ? 'grant' : 'revoke');
  else if (metaPixelId && next.advertisement) tags.fbq = loadMetaPixel(metaPixelId);

  const ready = waiting.splice(0);
  if (tags.gtag || tags.fbq) ready.forEach((event) => event(tags));
};

/** Waits for the visitor's cookie answer and starts the tags it allows. Called once at startup. */
export const initAnalytics = (): void => {
  const { googleTagId, googleAdsId, metaPixelId } = getRuntimeConfig();
  if (googleTagId || googleAdsId || metaPixelId) onConsentChange(applyConsent);
};

/** Which page an event comes from, by the route under the locale: `shop`, `product`, `home`... */
export const pageType = (pathname = window.location.pathname): string => {
  const [section = '', slug] = pathname.split('/').filter(Boolean).slice(1);
  if (section === 'shop' && slug) return 'product';
  if (section === 'journal' && slug) return 'article';
  if (section === 'sell-to-us' && slug) return 'sell_to_us_success';
  return section ? section.replaceAll('-', '_') : 'home';
};

/**
 * A page opened, the first one included. Sent by hand rather than by Analytics' history tracking
 * (turned off in the data stream), so the shop's filters, which only change the query, are not
 * counted as pages.
 */
let lastPage = '';

export const trackPageView = (): void => {
  const { href, pathname } = window.location;
  // React's development double mount must not count the page twice.
  if (href === lastPage) return;
  lastPage = href;
  send(({ gtag, fbq }) => {
    gtag?.('event', 'page_view', {
      page_location: href,
      page_path: pathname,
      page_title: document.title,
      page_type: pageType(pathname),
    });
    fbq?.('track', 'PageView');
  });
};

/** Any event the brief names; Meta hears of it when it has a name for it. */
export const trackEvent = (name: string, params: Params = {}): void => {
  send(({ gtag, fbq }) => {
    gtag?.('event', name, params);
    const meta = META_EVENTS[name];
    if (meta) fbq?.('track', meta, params);
  });
};

/** A GA4 e-commerce event: the toys, their value in euros and whatever else the event takes. */
export const trackEcommerce = (
  name: EcommerceEvent,
  items: ITrackedItem[],
  params: Params = {}
): void => {
  const listId = typeof params.item_list_id === 'string' ? params.item_list_id : undefined;
  send(({ gtag, fbq }) => {
    gtag?.('event', name, {
      currency: CURRENCY,
      value: valueOf(items),
      items: googleItems(items, listId),
      ...params,
    });
    const meta = META_EVENTS[name];
    if (!meta) return;
    // The order id lets Meta drop a purchase counted twice.
    const options = name === 'purchase' ? { eventID: params.transaction_id } : undefined;
    fbq?.('track', meta, metaContents(items), options);
  });
};

const LEAVE_TIMEOUT_MS = 1000;

/**
 * An event sent right before the browser leaves for another site: resolves once Google has it, or
 * after a second at most, so a slow network never holds the customer back.
 */
export const trackEventBeforeLeaving = (name: string, params: Params = {}): Promise<void> =>
  new Promise((resolve) => {
    if (!tags.gtag) {
      resolve();
      return;
    }
    window.setTimeout(resolve, LEAVE_TIMEOUT_MS);
    if (tags.gtag) {
      tags.gtag('event', name, {
        ...params,
        transport_type: 'beacon',
        event_callback: resolve,
        event_timeout: LEAVE_TIMEOUT_MS,
      });
    }
  });

/** An internal call to action: where it was and where it leads. */
export const trackCta = (placement: string, destination: string): void => {
  trackEvent('cta_click', { source_page: pageType(), placement, destination });
};

/** An error the visitor saw on a page, as opposed to one in a form. */
export const trackSiteError = (operation: string, errorCode: string | number): void => {
  trackEvent('site_error', { page_type: pageType(), operation, error_code: String(errorCode) });
};

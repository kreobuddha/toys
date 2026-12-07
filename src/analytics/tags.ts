// The Google tag (Analytics and Ads) and the Meta pixel, loaded on demand: neither script is on
// the page until the visitor allows its cookies.

type Gtag = (...args: unknown[]) => void;

interface IFbq {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: IFbq;
  loaded: boolean;
  version: string;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    fbq?: IFbq;
    _fbq?: IFbq;
  }
}

const addScript = (src: string): void => {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
};

/** Google's consent signals, from the two CookieYes categories the site uses. */
export const googleConsent = (
  analytics: boolean,
  advertisement: boolean
): Record<string, string> => {
  const state = (granted: boolean): string => (granted ? 'granted' : 'denied');
  return {
    analytics_storage: state(analytics),
    ad_storage: state(advertisement),
    ad_user_data: state(advertisement),
    ad_personalization: state(advertisement),
  };
};

/**
 * Starts the Google tag. Calls queue in `dataLayer` until gtag.js arrives; `id` is the tag the
 * script is fetched for, the products to send to are added with `configureGoogle`.
 */
export const loadGoogleTag = (id: string, consent: Record<string, string>): Gtag => {
  window.dataLayer = window.dataLayer ?? [];
  // gtag.js reads the `arguments` object, not an array, so this has to be a classic function.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  // Google's advice: everything denied by default, then the visitor's answer as an update.
  window.gtag('consent', 'default', googleConsent(false, false));
  window.gtag('consent', 'update', consent);
  window.gtag('js', new Date());
  addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
  return window.gtag;
};

/**
 * Adds a Google product to the tag: Analytics (`G-…`) or Ads (`AW-…`). Events sent after it go to
 * every product added. Page views are sent by the app (trackPageView), so none of its own.
 */
export const configureGoogle = (gtag: Gtag, id: string): void => {
  gtag('config', id, { send_page_view: false });
};

/** Starts the Meta pixel: Meta's own loader, written out. Page views come from trackPageView. */
export const loadMetaPixel = (id: string): IFbq => {
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as IFbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;
  addScript('https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', id);
  return fbq;
};

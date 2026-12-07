// What the visitor allowed in the CookieYes banner (index.html loads it). CookieYes keeps the
// answer and tells the page about it through window API and document events.

export interface IConsent {
  analytics: boolean;
  advertisement: boolean;
}

interface ICkyConsent {
  categories?: Partial<Record<'analytics' | 'advertisement', boolean>>;
}

declare global {
  interface Window {
    getCkyConsent?: () => ICkyConsent | undefined;
  }
}

/** The current answer, or undefined while the banner script has not loaded its settings. */
const readConsent = (): IConsent | undefined => {
  const categories = window.getCkyConsent?.()?.categories;
  if (!categories) return undefined;
  return {
    analytics: categories.analytics === true,
    advertisement: categories.advertisement === true,
  };
};

/**
 * Calls back with the visitor's answer as soon as it is known and again on every change. Nothing
 * is allowed until CookieYes says so, and with the banner blocked nothing ever is.
 */
export const onConsentChange = (callback: (consent: IConsent) => void): void => {
  const notify = (): void => {
    const consent = readConsent();
    if (consent) callback(consent);
  };
  document.addEventListener('cookieyes_banner_load', notify);
  document.addEventListener('cookieyes_consent_update', notify);
  notify();
};

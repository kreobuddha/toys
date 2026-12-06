// The CookieYes banner script (index.html) puts its API on window once it has loaded.
declare global {
  interface Window {
    revisitCkyConsent?: () => void;
  }
}

/** Reopens the CookieYes preference centre; a no-op while the banner script is missing or blocked. */
export const openCookiePreferences = (): void => {
  window.revisitCkyConsent?.();
};

/**
 * Settings read when the app starts rather than when it is built. In Docker, nginx renders
 * `/config.json` from the container's environment; in development `public/config.json` serves.
 */
export interface IRuntimeConfig {
  /** The shop is not open yet: the catalog shows the launch announcement instead. */
  prelaunch: boolean;
  /** Shows the home page reviews, which are placeholders: only for a test or preview server. */
  reviews: boolean;
  /** Google tag id (`G-…`) for Analytics; empty sends nothing to Google. */
  googleTagId: string;
  /** Google Ads tag id (`AW-…`) for conversions and remarketing; empty sends nothing to Ads. */
  googleAdsId: string;
  /** Meta pixel id; empty sends nothing to Meta. */
  metaPixelId: string;
}

const DEFAULTS: IRuntimeConfig = {
  prelaunch: false,
  reviews: false,
  googleTagId: '',
  googleAdsId: '',
  metaPixelId: '',
};

let config: IRuntimeConfig = DEFAULTS;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** Loads the config once before the first render; a missing file keeps the defaults. */
export const loadRuntimeConfig = async (): Promise<void> => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}config.json`, { cache: 'no-store' });
    if (!response.ok) return;
    const body = (await response.json()) as Partial<IRuntimeConfig>;
    config = {
      prelaunch: body.prelaunch === true,
      reviews: body.reviews === true,
      googleTagId: text(body.googleTagId),
      googleAdsId: text(body.googleAdsId),
      metaPixelId: text(body.metaPixelId),
    };
  } catch {
    // Unreachable or malformed: the shop runs with the defaults.
  }
};

export const getRuntimeConfig = (): IRuntimeConfig => config;

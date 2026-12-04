import { getRuntimeConfig } from './runtimeConfig';

/**
 * Blocks that wait on content rather than on code. They show under `npm run dev` and on a server
 * that asks for them; the production image leaves them out.
 */
export const isFeatureOn = (feature: 'reviews'): boolean =>
  import.meta.env.DEV || getRuntimeConfig()[feature];

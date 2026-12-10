import type { ReactElement } from 'react';
import { useRouteError } from 'react-router-dom';
import SiteUnavailable from '@components/SiteUnavailable/SiteUnavailable';

// A page's code or styles failed to download: the connection dropped, or a release replaced the
// files the open tab still asks for. Chrome, Firefox and Safari word it differently; Vite adds its
// own message for styles.
const LOAD_FAILURE =
  /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;

const isLoadFailure = (error: unknown): boolean =>
  error instanceof Error && LOAD_FAILURE.test(error.message);

/**
 * The routes' error screen: the same "couldn't load" screen with its Try again, instead of the
 * router's developer page. A fresh load fetches the current files, so it also recovers a tab left
 * open across a release.
 */
const RouteError = (): ReactElement => {
  const error = useRouteError();
  // The router has already logged the error itself.
  return <SiteUnavailable operation="page" errorCode={isLoadFailure(error) ? 'load' : 'render'} />;
};

export default RouteError;

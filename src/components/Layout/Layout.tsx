import './Layout.scss';
import { Suspense, useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import { Outlet, useLocation, useMatches, useNavigationType } from 'react-router-dom';
import clsx from 'clsx';
import Header from '@components/Header/Header';
import Footer from '@components/Footer/Footer';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '@/app/hooks';
import { selectApiUnavailable } from '@/features/apiStatus/apiStatusSlice';
import SiteUnavailable from '@components/SiteUnavailable/SiteUnavailable';
import BackgroundShapes from '@components/BackgroundShapes/BackgroundShapes';
import type { IRouteHandle } from '@/app/routes';
import { trackPageView } from '@/analytics/analytics';

const ANCHOR_WAIT_MS = 3000;

/** Scrolls to the element with the id as soon as it exists; returns a cleanup that stops waiting. */
const scrollToAnchor = (id: string): (() => void) => {
  const started = performance.now();
  let frame = 0;
  const attempt = (): void => {
    const target = document.getElementById(decodeURIComponent(id));
    if (target) target.scrollIntoView();
    else if (performance.now() - started < ANCHOR_WAIT_MS) frame = requestAnimationFrame(attempt);
  };
  attempt();
  return () => cancelAnimationFrame(frame);
};

const Layout = (): ReactElement => {
  const { t } = useTranslation();
  const unavailable = useAppSelector(selectApiUnavailable);
  const { pathname, search, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef({ pathname, search });
  // A new page opens at its top, and so does a link to the page already open (a footer link
  // clicked at the bottom of its own page). Back and forward keep the browser's own position, and
  // a change of the query alone (the shop's filters) does not move the page.
  // A link with an anchor (the Buyback Policy's Sell your toys) opens at that anchor instead,
  // once the lazily loaded page has rendered it, also when the site is opened by such a link.
  useEffect(() => {
    const before = previous.current;
    previous.current = { pathname, search };
    // The page the site was opened on has the location key `default`.
    if (key === 'default' && hash) return scrollToAnchor(hash.slice(1));
    if (navigationType === 'POP') return;
    if (hash) return scrollToAnchor(hash.slice(1));
    if (pathname !== before.pathname || search === before.search) window.scrollTo(0, 0);
  }, [key, pathname, search, hash, navigationType]);
  // Every new path is a page, the first one too; filters only change the query. A layout effect,
  // so the page view goes out before the events the page's own effects send.
  useLayoutEffect(() => {
    trackPageView();
  }, [pathname]);
  const handles = useMatches().map((match) => match.handle as IRouteHandle | undefined);
  const backgroundSeed = handles
    .map((handle) => handle?.backgroundSeed)
    .findLast((seed) => seed !== undefined);
  const compact = handles.some((handle) => handle?.compact);
  if (unavailable) return <SiteUnavailable />;

  return (
    <div className={clsx('layout', compact && 'layout--compact')}>
      <Header />
      {/* The page and the footer share one background, so the toys fall on under the footer. */}
      <div className="layout__body">
        {backgroundSeed !== undefined && <BackgroundShapes seed={backgroundSeed} />}
        <main className="layout__main">
          <Suspense fallback={<p className="layout__loading">{t('common.loading')}</p>}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default Layout;

import './Layout.scss';
import { Suspense, useEffect, useRef, type ReactElement } from 'react';
import { Outlet, useLocation, useMatches, useNavigationType } from 'react-router-dom';
import Header from '@components/Header/Header';
import Footer from '@components/Footer/Footer';
import { useTranslation } from 'react-i18next';
import { useAppSelector } from '@/app/hooks';
import { selectApiUnavailable } from '@/features/apiStatus/apiStatusSlice';
import SiteUnavailable from '@components/SiteUnavailable/SiteUnavailable';
import BackgroundShapes from '@components/BackgroundShapes/BackgroundShapes';
import type { IRouteHandle } from '@/app/routes';
import { trackPageView } from '@/analytics/analytics';

const Layout = (): ReactElement => {
  const { t } = useTranslation();
  const unavailable = useAppSelector(selectApiUnavailable);
  const { pathname, search, key } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef({ pathname, search });
  // A new page opens at its top, and so does a link to the page already open (a footer link
  // clicked at the bottom of its own page). Back and forward keep the browser's own position, and
  // a change of the query alone (the shop's filters) does not move the page.
  useEffect(() => {
    const before = previous.current;
    previous.current = { pathname, search };
    if (navigationType === 'POP') return;
    if (pathname !== before.pathname || search === before.search) window.scrollTo(0, 0);
  }, [key, pathname, search, navigationType]);
  // The pixel counts the first page itself; later ones are new paths. Filters only change the query.
  const firstPath = useRef(pathname);
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = '';
    trackPageView();
  }, [pathname]);
  const backgroundSeed = useMatches()
    .map((match) => (match.handle as IRouteHandle | undefined)?.backgroundSeed)
    .findLast((seed) => seed !== undefined);
  if (unavailable) return <SiteUnavailable />;

  return (
    <div className="layout">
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

import './SiteUnavailable.scss';
import { useEffect, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { trackSiteError } from '@/analytics/analytics';
import Button from '@components/Button/Button';
// In the bundle rather than fetched: the screen is shown when the server may be out of reach.
import girlBalloon from '@/assets/girl-balloon.svg?raw';

const ILLUSTRATION = `data:image/svg+xml,${encodeURIComponent(girlBalloon)}`;

interface ISiteUnavailableProps {
  /** What failed, for the `site_error` event: the backend by default. */
  operation?: string;
  errorCode?: string;
}

/** Shown instead of the whole site when the backend or a part of the site cannot be loaded. */
const SiteUnavailable = ({
  operation = 'api',
  errorCode = 'unavailable',
}: ISiteUnavailableProps): ReactElement => {
  const { t } = useTranslation();

  useEffect(() => {
    trackSiteError(operation, errorCode);
  }, [operation, errorCode]);

  return (
    <main className="container site-unavailable">
      <div className="site-unavailable__card">
        <span className="site-unavailable__tape" aria-hidden />
        <div className="site-unavailable__message">
          <p className="site-unavailable__eyebrow">{t('unavailable.eyebrow')}</p>
          <h1 className="site-unavailable__title">{t('unavailable.title')}</h1>
          <p className="site-unavailable__text">{t('unavailable.text')}</p>
          <div className="site-unavailable__retry">
            {/* A fresh load retries every request and the runtime config in one go. */}
            <Button onClick={() => window.location.reload()}>{t('unavailable.retry')}</Button>
            <p className="site-unavailable__hint">{t('unavailable.hint')}</p>
          </div>
        </div>
        <img
          src={ILLUSTRATION}
          alt=""
          width={480}
          height={480}
          className="site-unavailable__image"
        />
      </div>
    </main>
  );
};

export default SiteUnavailable;

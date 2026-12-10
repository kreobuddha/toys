import './HomeHero.scss';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { trackCta } from '@/analytics/analytics';
import { useLinks } from '@/app/useLinks';
import ButtonLink from '@components/ButtonLink/ButtonLink';

const HomeHero = (): ReactElement => {
  const { t } = useTranslation('commonSection');
  const links = useLinks();

  // The hero keeps the full scale on a compact page.
  return (
    <section className="home-hero full-scale">
      <img src="/illustrations/hero-shape.svg" alt="" className="home-hero__shape" />
      <img src="/photos/hero.png" alt="" className="home-hero__photo" />
      <div className="container home-hero__inner">
        <div className="home-hero__text">
          <p className="home-hero__eyebrow">{t('home.heroEyebrow')}</p>
          <h1 className="home-hero__title">{t('home.heroTitle')}</h1>
          <p className="home-hero__lead">{t('home.heroText')}</p>
        </div>
        <div className="home-hero__actions">
          <ButtonLink to={links.shop} onClick={() => trackCta('home_hero', 'shop')}>
            {t('home.heroShop')}
          </ButtonLink>
          <ButtonLink to={links.sellToUs} onClick={() => trackCta('home_hero', 'sell_to_us')}>
            {t('home.heroSell')}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
};

export default HomeHero;

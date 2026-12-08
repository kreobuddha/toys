import './SellSteps.scss';
import { Fragment, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '@/analytics/analytics';

/** Drawings in `public/illustrations/`, one per step. */
const ILLUSTRATIONS = ['sell-pickup', 'sell-care', 'sell-paid'] as const;

interface SellStepsProps {
  detailsHref: string;
}

/** How selling works: three cards on a taped sheet, with arrows between them. */
const SellSteps = ({ detailsHref }: SellStepsProps): ReactElement => {
  const { t } = useTranslation('commonSection');
  const steps = t('sellToUs.how', { returnObjects: true });

  return (
    <section className="sell-steps">
      <h2 className="sell-steps__title">{t('sellToUs.howTitle')}</h2>
      <ol className="sell-steps__list">
        {steps.map((step, index) => (
          <Fragment key={step.title}>
            {index > 0 && (
              <li className="sell-steps__arrow" aria-hidden>
                <img src="/illustrations/sell-arrow.svg" alt="" />
              </li>
            )}
            <li className="sell-steps__step">
              <img
                src={`/illustrations/${ILLUSTRATIONS[index]}.svg`}
                alt=""
                className="sell-steps__image"
              />
              <div className="sell-steps__text">
                <h3 className="sell-steps__step-title">{step.title}</h3>
                {step.note && <p className="sell-steps__note">{step.note}</p>}
              </div>
            </li>
          </Fragment>
        ))}
      </ol>
      <Link
        to={detailsHref}
        className="sell-steps__details"
        onClick={() =>
          trackEvent('buyback_policy_click', { source_page: 'sell_to_us', placement: 'handover' })
        }
      >
        {t('sellToUs.howDetails')}
        <img src="/icons/arrow-right.svg" alt="" className="sell-steps__details-icon" />
      </Link>
    </section>
  );
};

export default SellSteps;

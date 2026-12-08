import './SellToUs.scss';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { trackEvent } from '@/analytics/analytics';
import { useLinks } from '@/app/useLinks';
import { CONTACT_EMAIL } from '@/constants/contacts';
import Faq from '@components/Faq/Faq';
import SellForm from './components/SellForm/SellForm';
import SellSteps from './components/SellSteps/SellSteps';

const FAQ_ID = 'faq';

const SellToUs = (): ReactElement => {
  const { t } = useTranslation(['commonSection', 'translation']);
  const links = useLinks();
  const faq = t('sellToUs.faq', { returnObjects: true });

  return (
    <section className="container sell-to-us">
      <h1 className="sell-to-us__title">{t('sellToUs.title')}</h1>
      <SellSteps detailsHref={links.buyback} />
      <SellForm />
      <section className="sell-to-us__faq" id={FAQ_ID}>
        <h2 className="sell-to-us__heading">{t('sellToUs.faqTitle')}</h2>
        <div className="sell-to-us__faq-intro">
          <h3 className="sell-to-us__faq-heading">{t('sellToUs.faqHeading')}</h3>
          <p className="sell-to-us__faq-lead">{t('sellToUs.faqLead')}</p>
        </div>
        <Faq
          items={faq}
          onExpand={(index) => trackEvent('faq_expand', { faq_id: `sell_${index + 1}` })}
        />
        <p className="sell-to-us__contact">
          {t('sellToUs.questions')}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="sell-to-us__contact-link">
            {t('sellToUs.contact')}
          </a>
          <img src="/icons/arrow-right.svg" alt="" className="sell-to-us__contact-icon" />
        </p>
      </section>
    </section>
  );
};

export default SellToUs;

import '../Legal/Legal.scss';
import './BuybackPolicy.scss';
import type { CSSProperties, ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { trackCta, trackEvent } from '@/analytics/analytics';
import { SELL_FORM_ANCHOR } from '@/app/routes';
import { useLinks } from '@/app/useLinks';
import ButtonLink from '@components/ButtonLink/ButtonLink';
import LegalBlock, { type ILegalBlock } from '../Legal/components/LegalBlock/LegalBlock';
import BuybackPrices from './components/BuybackPrices/BuybackPrices';
import { SELECTED_BRANDS } from './buybackPrices';

/** The policy's own blocks on top of the legal pages' ones. */
type IBuybackBlock =
  | ILegalBlock
  | { callout: string }
  | { cards: { title: string; text: string }[] }
  | { brands: true }
  | { pricing: true };

interface IBuybackSection {
  /** The anchor the contents link to. */
  id: string;
  title: string;
  blocks: IBuybackBlock[];
}

const renderBlock = (block: IBuybackBlock, key: number, brandsLabel: string): ReactElement => {
  if (typeof block === 'object' && 'callout' in block) {
    return (
      <p key={key} className="buyback__callout">
        {block.callout}
      </p>
    );
  }
  if (typeof block === 'object' && 'cards' in block) {
    return (
      <div key={key} className="buyback__cards">
        {block.cards.map((card) => (
          <div key={card.title} className="buyback__card">
            <h3 className="buyback__card-title">{card.title}</h3>
            <p className="buyback__card-text">{card.text}</p>
          </div>
        ))}
      </div>
    );
  }
  if (typeof block === 'object' && 'brands' in block) {
    return (
      <details
        key={key}
        className="buyback__brands"
        onToggle={(event) => {
          if (event.currentTarget.open) trackEvent('buyback_brands_expand');
        }}
      >
        <summary className="buyback__brands-summary">
          {brandsLabel}
          <img src="/icons/chevron-down.svg" alt="" className="buyback__brands-chevron" />
        </summary>
        <ul className="buyback__brands-list">
          {SELECTED_BRANDS.map((brand) => (
            <li key={brand}>{brand}</li>
          ))}
        </ul>
      </details>
    );
  }
  if (typeof block === 'object' && 'pricing' in block) return <BuybackPrices key={key} />;
  return <LegalBlock key={key} block={block} />;
};

/**
 * What we buy and for how much: the page every buyback link leads to. Laid out as the footer's
 * text pages, with contents at the top and the Sell to Us form as the way out.
 */
const BuybackPolicy = (): ReactElement => {
  const { t } = useTranslation('legalSection');
  const links = useLinks();
  const sections = t('buyback.sections', { returnObjects: true }) as IBuybackSection[];
  const brandsLabel = t('buyback.brands', { count: SELECTED_BRANDS.length });

  return (
    <div className="legal-page">
      <div className="container legal">
        <article className="legal__document">
          <h1 className="legal__title">{t('buyback.title')}</h1>
          <div className="legal__card">
            <nav className="buyback__toc" aria-labelledby="buyback-toc-title">
              <h2 id="buyback-toc-title" className="buyback__toc-title">
                {t('buyback.tocTitle')}
              </h2>
              <ul
                className="buyback__toc-list"
                style={{ '--rows': Math.ceil(sections.length / 2) } as CSSProperties}
              >
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      onClick={() =>
                        trackEvent('buyback_section_click', { section_id: section.id })
                      }
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {sections.map((section) => (
              <section key={section.id} id={section.id} className="legal__section buyback__section">
                <h2 className="legal__heading">{section.title}</h2>
                {section.blocks.map((block, index) => renderBlock(block, index, brandsLabel))}
              </section>
            ))}

            <div className="buyback__cta">
              <h2 className="buyback__cta-title">{t('buyback.cta.title')}</h2>
              <ButtonLink
                to={`${links.sellToUs}#${SELL_FORM_ANCHOR}`}
                onClick={() => trackCta('bottom_cta', 'sell_to_us_form')}
              >
                {t('buyback.cta.action')}
                <img src="/icons/arrow-right-white.svg" alt="" width={24} height={24} />
              </ButtonLink>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};

export default BuybackPolicy;

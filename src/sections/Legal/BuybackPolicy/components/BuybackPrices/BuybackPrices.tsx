import './BuybackPrices.scss';
import { Fragment, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { trackEvent } from '@/analytics/analytics';
import { useLocale } from '@/i18n/LocaleContext';
import { PRICE_GROUPS, type BrandGroup } from '../../buybackPrices';

const GROUPS: readonly BrandGroup[] = ['selected', 'other'];

/** One table for both brand groups: the switch above it swaps the prices, selected brands first. */
const BuybackPrices = (): ReactElement => {
  const { t } = useTranslation('legalSection');
  const locale = useLocale();
  const [group, setGroup] = useState<BrandGroup>('selected');
  const toys = t('buyback.pricing.toys', { returnObjects: true }) as Record<string, string>;
  const euros = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  });

  const select = (next: BrandGroup): void => {
    if (next === group) return;
    setGroup(next);
    trackEvent('buyback_brand_group_change', { brand_group: next });
  };

  const priceCells = (prices: readonly [number, number]): ReactElement => (
    <>
      {prices.map((value, index) => (
        <td key={index} className="buyback-prices__price">
          {euros.format(value)}
        </td>
      ))}
    </>
  );

  return (
    <div className="buyback-prices">
      <p className="buyback-prices__draft">{t('buyback.pricing.draftNote')}</p>
      <div
        className="buyback-prices__tabs"
        role="group"
        aria-label={t('buyback.pricing.groupLabel')}
      >
        {GROUPS.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={group === value}
            className={clsx(
              'buyback-prices__tab',
              group === value && 'buyback-prices__tab--active'
            )}
            onClick={() => select(value)}
          >
            {t(`buyback.pricing.${value}`)}
          </button>
        ))}
      </div>
      <p id="buyback-prices-note" className="buyback-prices__note" aria-live="polite">
        {t('buyback.pricing.note', { group: t(`buyback.pricing.${group}`) })}
      </p>
      <div className="buyback-prices__scroll">
        <table
          className="buyback-prices__table"
          aria-label={t('buyback.pricing.tableLabel')}
          aria-describedby="buyback-prices-note"
        >
          <thead>
            <tr>
              <th scope="col">{t('buyback.pricing.type')}</th>
              <th scope="col">{t('buyback.pricing.excellent')}</th>
              <th scope="col">{t('buyback.pricing.good')}</th>
            </tr>
          </thead>
          <tbody>
            {PRICE_GROUPS.map((row) =>
              row.items ? (
                <Fragment key={row.id}>
                  <tr className="buyback-prices__group">
                    <th scope="colgroup" colSpan={3}>
                      {toys[row.id]}
                    </th>
                  </tr>
                  {row.items.map((item) => (
                    <tr key={item.id} className="buyback-prices__item">
                      <td>{toys[item.id]}</td>
                      {priceCells(item.prices[group])}
                    </tr>
                  ))}
                </Fragment>
              ) : (
                <tr key={row.id} className="buyback-prices__standalone">
                  <th scope="row">{toys[row.id]}</th>
                  {row.prices && priceCells(row.prices[group])}
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default BuybackPrices;

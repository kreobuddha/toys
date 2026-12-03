import type { ReactElement } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLinks } from '@/app/useLinks';
import PaymentResult from '@components/PaymentResult/PaymentResult';

/** What the sell form hands over with the navigation; absent when the page is opened directly. */
export interface ISellSuccessState {
  offerId: string;
  email: string;
}

/** The sell request was accepted. */
const SellSuccess = (): ReactElement => {
  const { t } = useTranslation('commonSection');
  const links = useLinks();
  const state = useLocation().state as ISellSuccessState | null;

  return (
    <PaymentResult
      variant="paid"
      title={t('sellSuccess.title')}
      text={
        state
          ? t('sellSuccess.text', { request: state.offerId, email: state.email })
          : t('sellSuccess.textNoRequest')
      }
      action={{ to: links.sellToUs, label: t('sellSuccess.continue') }}
    />
  );
};

export default SellSuccess;

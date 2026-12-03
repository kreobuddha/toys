import {
  ADDRESS_DEFAULTS,
  type IAddressFormValues,
} from '@components/AddressForm/addressFormValues';
import type { DeliveryType } from './deliveryOptions';

export interface CheckoutFormValues extends IAddressFormValues {
  name: string;
  email: string;
  phone: string;
  /** Empty until the customer picks a method. */
  delivery: DeliveryType | '';
  /** Postcode typed into the pickup point search. */
  pickupPostcode: string;
  /** Location code of the chosen PostNL pickup point. */
  pickupPoint: string;
}

export const CHECKOUT_DEFAULTS: CheckoutFormValues = {
  name: '',
  email: '',
  phone: '',
  // The design opens with The Keepers delivery chosen.
  delivery: 'DELIVERY_OPTION_TYPE_LOCAL_DELIVERY',
  ...ADDRESS_DEFAULTS,
  pickupPostcode: '',
  pickupPoint: '',
};

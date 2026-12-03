import type { IAddress } from '@/types/address';
import { normalizePostcode } from '@/utils/nlAddress';

/** The fields AddressForm renders; a form that uses it includes them in its own values. */
export interface IAddressFormValues {
  postcode: string;
  /** The number with an optional letter or addition: "12", "12A", "12-2". */
  houseNumber: string;
  street: string;
  city: string;
  /** Apartment, floor or instructions. */
  deliveryNotes: string;
}

export const ADDRESS_DEFAULTS: IAddressFormValues = {
  postcode: '',
  houseNumber: '',
  street: '',
  city: '',
  deliveryNotes: '',
};

// A number from 1 to 99999, then an optional letter or addition after a space or a dash.
const HOUSE_NUMBER_PATTERN = /^([1-9]\d{0,4})(?:\s*[-\s/]?\s*([\p{L}\d]{1,6}))?$/u;

/** "12-2" → { number: "12", addition: "2" }; undefined when it is not a house number. */
export const parseHouseNumber = (
  value: string
): { number: string; addition?: string } | undefined => {
  const match = HOUSE_NUMBER_PATTERN.exec(value.trim());
  if (!match) return undefined;
  const [, number, addition] = match;
  return addition ? { number, addition: addition.toUpperCase() } : { number };
};

/** The address as the contract carries it; the field rules have checked the formats already. */
export const toAddress = (values: IAddressFormValues): IAddress | undefined => {
  const house = parseHouseNumber(values.houseNumber);
  if (!house) return undefined;
  return {
    postalCode: normalizePostcode(values.postcode),
    houseNumber: house.number,
    houseNumberAddition: house.addition,
    street: values.street.trim(),
    city: values.city.trim(),
  };
};

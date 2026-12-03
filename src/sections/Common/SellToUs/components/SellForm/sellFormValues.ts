import {
  ADDRESS_DEFAULTS,
  type IAddressFormValues,
} from '@components/AddressForm/addressFormValues';
import type { IPhoto } from './usePhotoUploads';

/** The delivery value for collection from the seller; other values are pickup point ids. */
export const HOME_COLLECTION = 'home';

export interface SellFormValues extends IAddressFormValues {
  name: string;
  email: string;
  phone: string;
  /** Empty until the options have loaded. */
  delivery: string;
  toys: { description: string }[];
}

export const SELL_DEFAULTS: SellFormValues = {
  ...ADDRESS_DEFAULTS,
  name: '',
  email: '',
  phone: '',
  delivery: '',
  toys: [{ description: '' }],
};

/**
 * The contract has one description and one list of photos per offer, so several toys are numbered
 * within the text together with the photos that show them.
 */
export const toOfferDescription = (
  descriptions: readonly string[],
  photosByToy: readonly (readonly IPhoto[])[]
): string => {
  if (descriptions.length === 1) return descriptions[0].trim();
  let seen = 0;
  return descriptions
    .map((description, index) => {
      const count = photosByToy[index].length;
      const range = count === 1 ? `photo ${seen + 1}` : `photos ${seen + 1}–${seen + count}`;
      seen += count;
      return `Toy ${index + 1}${count > 0 ? ` (${range})` : ''}: ${description.trim()}`;
    })
    .join('\n\n');
};

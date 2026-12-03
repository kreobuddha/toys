import type { IAddress } from '@/types/address';
import type { DeliveryOptionType, IDeliveryOption, IOrderDelivery } from '@/types/order';

export type DeliveryType = Exclude<DeliveryOptionType, 'DELIVERY_OPTION_TYPE_UNSPECIFIED'>;

/**
 * The methods the design offers, in its order. The backend also knows CUSTOMER_PICKUP, which the
 * design does not have; prices come from GetAvailableDeliveryOptions.
 */
const OFFERED_METHODS: readonly DeliveryType[] = [
  'DELIVERY_OPTION_TYPE_LOCAL_DELIVERY',
  'DELIVERY_OPTION_TYPE_POSTNL_PICKUP_POINT',
  'DELIVERY_OPTION_TYPE_POSTNL_HOME',
];

export interface IDeliveryChoice {
  type: DeliveryType;
  /** Euro cents; absent until the backend has priced the method. */
  price?: number;
}

/**
 * The shop's own address. The backend prices delivery only for an address, and the checkout shows
 * prices before the customer has typed theirs.
 */
export const REFERENCE_ADDRESS: Partial<IAddress> = { postalCode: '1065GS', houseNumber: '136' };

/** Methods delivering to the customer's own address. */
export const needsAddress = (type: DeliveryType | ''): boolean =>
  type === 'DELIVERY_OPTION_TYPE_LOCAL_DELIVERY' || type === 'DELIVERY_OPTION_TYPE_POSTNL_HOME';

/** The methods with the backend's prices; the customer's own address wins over the reference. */
export const toDeliveryChoices = (
  reference: IDeliveryOption[] = [],
  forAddress: IDeliveryOption[] = []
): IDeliveryChoice[] => {
  // A missing price is protobuf's zero: free delivery.
  const prices = new Map(
    [...reference, ...forAddress].map((option) => [option.type, option.priceEuroCents ?? 0])
  );
  return OFFERED_METHODS.map((type) => ({ type, price: prices.get(type) }));
};

/** The chosen method as the order carries it: the contract uses one member per method. */
export const toOrderDelivery = (
  type: DeliveryType,
  address?: IAddress,
  locationCode?: string,
  deliveryNotes?: string
): IOrderDelivery => {
  const toDoor = address && { address, deliveryNotes: deliveryNotes?.trim() || undefined };
  switch (type) {
    case 'DELIVERY_OPTION_TYPE_LOCAL_DELIVERY':
      return toDoor ? { localDelivery: toDoor } : {};
    case 'DELIVERY_OPTION_TYPE_POSTNL_HOME':
      return toDoor ? { postnlHomeDelivery: toDoor } : {};
    case 'DELIVERY_OPTION_TYPE_POSTNL_PICKUP_POINT':
      return locationCode ? { postnlPickupPointDelivery: { locationCode } } : {};
    case 'DELIVERY_OPTION_TYPE_CUSTOMER_PICKUP':
    default:
      return { customerPickup: {} };
  }
};

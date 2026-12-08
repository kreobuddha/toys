// The Buyback Policy's price table. Prices are the example ones from the policy draft
// (buyback-policy-v3), in euros: replace them with the agreed prices before publishing.

/** The brands that get the higher prices; names stay as the brands write them. */
export const SELECTED_BRANDS = [
  'BRIO',
  'Djeco',
  'Done by Deer',
  'Goki',
  'Grimm’s',
  'Janod',
  'Kid’s Concept',
  'Label Label',
  'Le Toy Van',
  'Little Dutch',
  'Lovevery',
  'PlanToys',
  'Raduga Grez',
  'Sebra',
  'Tender Leaf',
  'Trixie',
  'Vertbaudet',
] as const;

export type BrandGroup = 'selected' | 'other';

/** Prices for a toy in excellent and in good condition. */
type IPrice = readonly [excellent: number, good: number];

/** A row of the table: a toy type with its prices, or a category heading over its types. */
export interface IPriceGroup {
  /** Key of the label in `legalSection.json` → `buyback.pricing.toys`. */
  id: string;
  prices?: Record<BrandGroup, IPrice>;
  items?: { id: string; prices: Record<BrandGroup, IPrice> }[];
}

const price = (
  selectedExcellent: number,
  selectedGood: number,
  otherExcellent: number,
  otherGood: number
): Record<BrandGroup, IPrice> => ({
  selected: [selectedExcellent, selectedGood],
  other: [otherExcellent, otherGood],
});

/** The shop's play categories in the catalog's order, with the types priced apart inside them. */
export const PRICE_GROUPS: readonly IPriceGroup[] = [
  {
    id: 'sensory-exploration',
    items: [
      { id: 'small-sensory-toys', prices: price(4, 3, 2, 1) },
      { id: 'activity-toys', prices: price(7, 5, 4, 3) },
      { id: 'play-gyms', prices: price(15, 10, 8, 5) },
    ],
  },
  { id: 'reaching-grasping', prices: price(4, 3, 2, 1) },
  {
    id: 'sound-music',
    items: [
      { id: 'rattles-sound-toys', prices: price(4, 3, 2, 1) },
      { id: 'musical-instruments', prices: price(6, 4, 3, 2) },
      { id: 'musical-activity-toys', prices: price(9, 6, 5, 3) },
    ],
  },
  { id: 'put-in-take-out', prices: price(7, 5, 4, 3) },
  {
    id: 'push-pull-rolling',
    items: [
      { id: 'small-rolling-toys', prices: price(5, 3, 2, 1) },
      { id: 'trains-vehicle-sets', prices: price(9, 6, 5, 3) },
      { id: 'activity-walkers', prices: price(15, 10, 8, 5) },
    ],
  },
  {
    id: 'puzzles-sorting',
    items: [
      { id: 'simple-puzzles', prices: price(4, 3, 2, 1) },
      { id: 'complex-puzzles', prices: price(6, 4, 3, 2) },
      { id: 'sorting-matching-toys', prices: price(7, 5, 4, 3) },
    ],
  },
  {
    id: 'mazes-boards',
    items: [
      { id: 'bead-mazes', prices: price(5, 3, 3, 2) },
      { id: 'activity-boards', prices: price(12, 8, 7, 4) },
    ],
  },
  {
    id: 'stacking-building',
    items: [
      { id: 'stacking-toys', prices: price(6, 4, 3, 2) },
      { id: 'nesting-toys', prices: price(5, 3, 3, 2) },
      { id: 'small-building-sets', prices: price(8, 6, 5, 3) },
      { id: 'large-building-sets', prices: price(15, 10, 9, 6) },
    ],
  },
  { id: 'threading-lacing', prices: price(5, 3, 3, 2) },
  {
    id: 'stories-pretend-play',
    items: [
      { id: 'small-pretend-play-toys', prices: price(4, 3, 2, 1) },
      { id: 'pretend-play-sets', prices: price(10, 7, 5, 3) },
      { id: 'pretend-play-equipment', prices: price(15, 10, 8, 5) },
    ],
  },
  { id: 'balance-coordination', prices: price(7, 5, 4, 3) },
  { id: 'first-games', prices: price(5, 3, 3, 2) },
  { id: 'letters-numbers', prices: price(5, 3, 3, 2) },
];

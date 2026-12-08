// Toy drawings in `public/toys/`: each toy has a colour drawing in `color/` and a one-colour
// silhouette in `silhouette/` under the same name. The falling background has its own set of
// shapes in `background/`.

export const TOYS = [
  'abc-blocks',
  'balance-board',
  'blocks',
  'cups',
  'domino',
  'drum',
  'elephant',
  'house-and-car',
  'lacing',
  'puzzle-piece',
  'pyramid',
  'rattle',
  'shape-puzzle',
  'soft-book',
  'sorter',
  'teapot',
  'teether',
  'top',
] as const;

export type ToyName = (typeof TOYS)[number];

export const toyColorUrl = (toy: ToyName): string => `/toys/color/${toy}.svg`;

export const toySilhouetteUrl = (toy: ToyName): string => `/toys/silhouette/${toy}.svg`;

/** Height of each drawing inside its 320px frame. */
const DRAWING_HEIGHTS: Record<ToyName, number> = {
  'abc-blocks': 208,
  'balance-board': 151,
  blocks: 240,
  cups: 217,
  domino: 238,
  drum: 156,
  elephant: 141,
  'house-and-car': 168,
  lacing: 84,
  'puzzle-piece': 240,
  pyramid: 240,
  rattle: 240,
  'shape-puzzle': 221,
  'soft-book': 165,
  sorter: 170,
  teapot: 168,
  teether: 240,
  top: 240,
};

/** Taller drawings are shrunk to this height, so tall toys look about as big as flat ones. */
const MAX_DRAWING_HEIGHT = 180;

/** How much to shrink a toy's drawing so the set looks even: 1 for the flat ones like the elephant. */
export const toyScale = (toy: ToyName): number =>
  Math.min(1, MAX_DRAWING_HEIGHT / DRAWING_HEIGHTS[toy]);

export const BACKGROUND_TOYS = [
  'blocks',
  'car',
  'elephant',
  'house',
  'pear',
  'pot',
  'puzzle-piece',
  'pyramid',
  'teapot',
  'tomato',
] as const;

export type BackgroundToyName = (typeof BACKGROUND_TOYS)[number];

export const backgroundToyUrl = (toy: BackgroundToyName): string => `/toys/background/${toy}.svg`;

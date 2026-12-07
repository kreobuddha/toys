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

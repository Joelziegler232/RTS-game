/** Dibujos del juego. Se generan con scripts/build-sprites.mjs. */
export const BUILDING_SPRITES = {
  ayuntamiento: '/sprites/ayuntamiento.webp',
  house: '/sprites/casa.webp',
  lumber: '/sprites/aserradero.webp',
  mill: '/sprites/molino.webp',
  gold_mine: '/sprites/mina-oro.webp',
  stone_mine: '/sprites/mina-piedra.webp',
  barracks: '/sprites/cuartel.webp',
  mercado: '/sprites/mercado.webp',
  shipyard: '/sprites/puerto.webp',
} as const;

export const UNIT_SPRITES = {
  villager: '/sprites/aldeana.webp',
  soldier: '/sprites/soldado.webp',
} as const;

export const TERRAIN_SPRITES = {
  grass: '/sprites/pasto.webp',
  sand: '/sprites/arena.webp',
  rock: '/sprites/roca.webp',
  water: '/sprites/agua.webp',
} as const;

export const OBJECT_SPRITES = {
  tree: '/sprites/arbol.webp',
  palm: '/sprites/palmera.webp',
  gold: '/sprites/oro.webp',
  stone: '/sprites/piedra.webp',
  berry: '/sprites/bayas.webp',
} as const;

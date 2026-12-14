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

/** Terreno que se pinta debajo de cada casilla; lo que no figura es pasto. */
export const TILE_TERRAIN: Record<string, keyof typeof TERRAIN_SPRITES> = {
  water: 'water', sand: 'sand', palm: 'sand', gold: 'sand', mountain: 'rock',
};

/** Tamaño de los objetos del mapa, en casillas. */
export const OBJECT_SIZE: Record<string, number> = { tree: 1.5, palm: 1.6, gold: 0.95, stone: 0.95, berry: 0.8 };

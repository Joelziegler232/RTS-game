import { BUILDING_SPRITES, OBJECT_SPRITES, TERRAIN_SPRITES, UNIT_SPRITES } from '@/app/edificios/utils/sprites';

type Item = [src: string, left: number, bottom: number, width: number];

// Posición en porcentaje de la escena; ancho en píxeles de escritorio.
const ITEMS: Item[] = [
  [OBJECT_SPRITES.tree, 2, 84, 70], [OBJECT_SPRITES.tree, 7, 80, 84], [OBJECT_SPRITES.tree, 12, 85, 74],
  [OBJECT_SPRITES.tree, 84, 85, 74], [OBJECT_SPRITES.tree, 90, 80, 84], [OBJECT_SPRITES.tree, 95, 84, 76],
  [OBJECT_SPRITES.stone, 22, 82, 64], [OBJECT_SPRITES.tree, 29, 85, 70], [OBJECT_SPRITES.tree, 70, 84, 78],
  [BUILDING_SPRITES.mill, 10, 54, 150], [BUILDING_SPRITES.ayuntamiento, 80, 50, 190],
  [BUILDING_SPRITES.house, 2, 38, 120], [OBJECT_SPRITES.berry, 20, 44, 44],
  [BUILDING_SPRITES.gold_mine, 94, 36, 140], [OBJECT_SPRITES.tree, 76, 40, 70],
  [UNIT_SPRITES.villager, 15, 34, 36], [UNIT_SPRITES.soldier, 78, 30, 38], [UNIT_SPRITES.soldier, 82, 27, 38], [UNIT_SPRITES.soldier, 86, 30, 38],
  [BUILDING_SPRITES.lumber, 11, 10, 160], [BUILDING_SPRITES.barracks, 92, 8, 170],
  [BUILDING_SPRITES.mercado, 76, 6, 150], [OBJECT_SPRITES.tree, 1, 4, 90], [UNIT_SPRITES.villager, 22, 8, 36],
  [BUILDING_SPRITES.house, 27, 2, 110], [OBJECT_SPRITES.tree, 66, 1, 74],
];

/** Aldea decorativa de fondo, armada con los mismos dibujos del juego. */
export function VillageScene() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 overflow-hidden"
      style={{ backgroundImage: `url(${TERRAIN_SPRITES.grass})`, backgroundSize: 64 }}
    >
      {ITEMS.map(([src, left, bottom, width], index) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={index}
          src={src}
          alt=""
          className="absolute -translate-x-1/2"
          style={{ left: `${left}%`, bottom: `${bottom}%`, width: `clamp(${width * 0.5}px, ${width / 12.8}vw, ${width * 1.3}px)` }}
        />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(28,19,13,0.1)_30%,rgba(28,19,13,0.6)_100%)]" />
    </div>
  );
}

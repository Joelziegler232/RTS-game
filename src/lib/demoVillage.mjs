// Aldea ya empezada. La usan la demo y los datos de la base local de desarrollo.
import perlin from 'perlin-noise';

const SIZE = 100;

/** Centro del mundo de la demo, con los rivales alrededor. */
export const DEMO_CENTER = { x: 500, y: 500 };

export const DEMO_RIVALS = ['Bruna de Roca Alta', 'Conde Aldric', 'Isolda la Roja', 'Barón Tancredo', 'Leonor del Valle', 'Guido Mano de Hierro']
  .map((fullname, i) => ({
    fullname,
    soldiers: 2 + i,
    location: { x: DEMO_CENTER.x + Math.round(45 * Math.cos(i)), y: DEMO_CENTER.y + Math.round(45 * Math.sin(i)) },
  }));

function createMap() {
  const noise = perlin.generatePerlinNoise(SIZE, SIZE, { octaveCount: 6 });
  return Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => {
      const roll = Math.random();
      // Lugar donde forman los aldeanos y los soldados
      if (x >= 46 && x <= 54 && y >= 53 && y <= 57) return 'plains';
      // Alrededor de la aldea siempre hay lugar para construir
      if (Math.hypot(x - 50, y - 52) < 12) return roll < 0.05 ? 'tree' : 'plains';
      if (Math.abs(y - 68 - Math.floor(Math.sin(x / 10) * 4)) <= 2) return 'water';
      const value = noise[y * SIZE + x];
      if (value < 0.2) return 'water';
      if (value < 0.4) return roll < 0.03 ? 'gold' : roll < 0.08 ? 'palm' : 'sand';
      if (roll < 0.14) return 'tree';
      if (roll < 0.17) return 'berry';
      if (roll < 0.19) return 'stone';
      return value < 0.6 ? 'plains' : 'forest';
    }),
  );
}

function generator(id, type, x, y, obreros, maxObreros) {
  return {
    id, type, position: { x, y }, obreros, maxObreros,
    produccion_hora: 720, maxCapacity: 200, capacity: 0, aumentar: false, updateTime: new Date(),
  };
}

/**
 * @param {{ userId: string, location: { x: number, y: number }, soldiers: number }} options
 */
export function createVillage({ userId, location, soldiers }) {
  const unit = (type, i) => ({ id: `${type}-${i}`, type, position: { x: 47 + (i % 5), y: 54 + Math.floor(i / 5) }, status: 'idle' });
  return {
    userId,
    location,
    resources: Object.entries({ gold: 500, money: 5000, food: 400, lumber: 600, stone: 150 })
      .map(([resource, amount]) => ({ resource, amount })),
    buildings: [
      { id: '1', type: 'ayuntamiento', position: { x: 50, y: 50 } },
      { id: '2', type: 'house', position: { x: 46, y: 50 }, aldeanos_por_casa: 5 },
      generator('3', 'lumber', 54, 49, 1, 5),
      generator('4', 'mill', 54, 53, 1, 5),
      generator('5', 'gold_mine', 46, 46, 0, 3),
      { id: '6', type: 'barracks', position: { x: 51, y: 46 } },
    ],
    units: [unit('villager', 0), unit('villager', 1), ...Array.from({ length: soldiers }, (_, i) => unit('soldier', i + 2))],
    aumentadores: [],
    map: { grid: createMap(), createdAt: new Date() },
    population: { villagers: 2, soldiers, maxPopulation: 15 },
    level: 3, elo: 1200, trophies: 0, battlesToday: 0, totalBattles: 0, victories: 0, battleReports: [],
  };
}

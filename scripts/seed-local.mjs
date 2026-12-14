import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import perlin from 'perlin-noise';

export const LOCAL_USER = { email: 'jugador@example.test', password: 'aldea123' };

const SIZE = 100;
const RIVALS = ['Bruna de Roca Alta', 'Conde Aldric', 'Isolda la Roja', 'Barón Tancredo', 'Leonor del Valle', 'Guido Mano de Hierro'];

function createMap() {
  const noise = perlin.generatePerlinNoise(SIZE, SIZE, { octaveCount: 6 });
  return Array.from({ length: SIZE }, (_, y) =>
    Array.from({ length: SIZE }, (_, x) => {
      const roll = Math.random();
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

function createInstance(userId, location, soldiers) {
  const unit = (type, i) => ({ id: `${type}-${i}`, type, position: { x: 47 + (i % 5), y: 54 + Math.floor(i / 5) }, status: 'idle' });
  return {
    userId: String(userId),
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

export async function seedLocal(uri) {
  const client = new MongoClient(uri);
  try {
    const db = client.db();
    const password = await bcrypt.hash(LOCAL_USER.password, 10);
    const people = [
      { fullname: 'Joaquín el Constructor', email: LOCAL_USER.email, location: { x: 500, y: 500 }, soldiers: 6 },
      ...RIVALS.map((fullname, i) => ({
        fullname,
        email: `rival${i}@example.test`,
        location: { x: 500 + Math.round(45 * Math.cos(i)), y: 500 + Math.round(45 * Math.sin(i)) },
        soldiers: 2 + i,
      })),
    ].map((person) => ({ _id: new ObjectId(), ...person }));

    await db.collection('users').insertMany(people.map(({ _id, fullname, email }) => ({
      _id, fullname, email, password, profilePicture: null, level: 3, failedLoginAttempts: 0, isLocked: false, createdAt: new Date(),
    })));
    await db.collection('userinstances').insertMany(people.map((p) => createInstance(p._id, p.location, p.soldiers)));
  } finally {
    await client.close();
  }
}

import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let server: MongoMemoryServer;

/** Base en memoria: las pruebas nunca usan la base de `.env.local`. */
export async function startDb() {
  server = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  process.env.MONGODB_URI = server.getUri('pruebas');
  process.env.NEXTAUTH_SECRET = 'prueba';
  const { connect } = await import('@/app/libs/mongodb');
  await connect();
}

export async function clearDb() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

export async function stopDb() {
  await mongoose.disconnect();
  await server?.stop();
}

const STOCK = { gold: 500, money: 5000, food: 200, lumber: 200, stone: 50 };

/** Crea un jugador con su aldea y devuelve su id. */
export async function createPlayer(fullname: string, { kind, level = 4, soldiers = 5, stock = {} }: {
  kind?: string; level?: number; soldiers?: number; stock?: Record<string, number>;
} = {}) {
  const User = (await import('@/app/models/user')).default;
  const UserInstance = (await import('@/app/models/instance')).default;
  const user = await User.create({ fullname, email: `${new mongoose.Types.ObjectId()}@example.test`, password: 'x', ...(kind && { kind }) });
  const id = user._id.toString();
  await UserInstance.create({
    userId: id,
    ...(kind && { kind }),
    level,
    location: { x: 500, y: 500 },
    resources: Object.entries({ ...STOCK, ...stock }).map(([resource, amount]) => ({ resource, amount })),
    population: { villagers: 2, soldiers, maxPopulation: 15 },
    map: { grid: [['plains']] },
  });
  return id;
}

export async function stockOf(userId: string): Promise<Record<string, number>> {
  const UserInstance = (await import('@/app/models/instance')).default;
  const instance = await UserInstance.findOne({ userId });
  return Object.fromEntries(instance!.resources.map((r: any) => [r.resource, r.amount]));
}

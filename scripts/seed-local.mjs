import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import { createVillage, DEMO_CENTER, DEMO_RIVALS } from '../src/lib/demoVillage.mjs';

export const LOCAL_USER = { email: 'jugador@example.test', password: 'aldea123' };

export async function seedLocal(uri) {
  const client = new MongoClient(uri);
  try {
    const db = client.db();
    const password = await bcrypt.hash(LOCAL_USER.password, 10);
    const people = [
      { fullname: 'Joaquín el Constructor', email: LOCAL_USER.email, location: DEMO_CENTER, soldiers: 6 },
      ...DEMO_RIVALS.map((rival, i) => ({ ...rival, email: `rival${i}@example.test` })),
    ].map((person) => ({ _id: new ObjectId(), ...person }));

    await db.collection('users').insertMany(people.map(({ _id, fullname, email }) => ({
      _id, fullname, email, password, profilePicture: null, level: 3, failedLoginAttempts: 0, isLocked: false, createdAt: new Date(),
    })));
    await db.collection('userinstances').insertMany(people.map(({ _id, location, soldiers }) => createVillage({ userId: String(_id), location, soldiers })));
  } finally {
    await client.close();
  }
}

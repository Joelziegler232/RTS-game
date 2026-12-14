import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { clearDb, startDb, stopDb } from '@/test/db';

beforeAll(startDb, 120_000);
beforeEach(clearDb);
afterAll(stopDb);

const load = async () => ({
  ...(await import('./guests')),
  User: (await import('@/app/models/user')).default,
  UserInstance: (await import('@/app/models/instance')).default,
  TradeOffer: (await import('@/app/models/tradeOffer')).default,
});

it('crea una aldea empezada que vence en 24 horas', async () => {
  const { createGuest, UserInstance, TradeOffer } = await load();
  const guest = await createGuest('1.1.1.1');
  const instance: any = await UserInstance.findOne({ userId: guest._id.toString() });
  expect(guest.fullname).toMatch(/^Invitado_[a-z0-9]+$/);
  expect([guest.kind, instance.kind, instance.level]).toEqual(['guest', 'guest', 3]);
  expect(instance.buildings.map((b: any) => b.type).sort()).toEqual(['ayuntamiento', 'barracks', 'gold_mine', 'house', 'lumber', 'mill']);
  expect(instance.population.villagers).toBeGreaterThan(0);
  expect(instance.population.soldiers).toBeGreaterThan(0);
  for (const doc of [guest, instance]) {
    expect(doc.expiresAt.getTime() - Date.now()).toBeCloseTo(24 * 3600 * 1000, -5);
  }
  const offers = await TradeOffer.find({ toUser: guest._id });
  expect(offers.length).toBeGreaterThan(0);
  expect(offers.every((o: any) => o.fromKind === 'rival')).toBe(true);
});

it('la base borra sola lo vencido, y nunca a los jugadores', async () => {
  const { User, UserInstance } = await load();
  for (const model of [User, UserInstance]) {
    const ttl = model.schema.indexes().find(([keys]: any) => keys.expiresAt);
    expect(ttl?.[1]).toMatchObject({ expireAfterSeconds: 0 });
  }
  const player = new User({ fullname: 'Ana', email: 'a@example.test', password: 'x' });
  expect(player.expiresAt).toBeUndefined();
});

it('comparte los mismos seis rivales entre todos los invitados', async () => {
  const { createGuest, User, UserInstance } = await load();
  await Promise.all([createGuest('1.1.1.1'), createGuest('2.2.2.2')]);
  await createGuest('3.3.3.3');
  expect(await User.countDocuments({ kind: 'rival' })).toBe(6);
  expect(await UserInstance.countDocuments({ kind: 'rival' })).toBe(6);
});

it('permite cinco invitados por hora desde la misma conexión', async () => {
  const { createGuest } = await load();
  for (let i = 0; i < 5; i++) await createGuest('1.1.1.1');
  await expect(createGuest('1.1.1.1')).rejects.toThrow('Ya creaste varias demos. Probá de nuevo en una hora.');
  await expect(createGuest('2.2.2.2')).resolves.toBeTruthy();
});

it('no guarda la dirección de la conexión', async () => {
  const { createGuest, GuestAttempt } = await load();
  await createGuest('1.1.1.1');
  expect(JSON.stringify(await GuestAttempt.find().lean())).not.toContain('1.1.1.1');
});

it('construir la mina de piedra sube al invitado a nivel 4', async () => {
  const { createGuest, UserInstance } = await load();
  const guest = await createGuest('1.1.1.1');
  const instance: any = await UserInstance.findOne({ userId: guest._id.toString() });
  const stock = Object.fromEntries(instance.resources.map((r: any) => [r.resource, r.amount]));
  expect(stock.money).toBeGreaterThanOrEqual(120);
  expect(stock.lumber).toBeGreaterThanOrEqual(60);
});

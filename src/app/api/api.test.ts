import { NextRequest } from 'next/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDb, createPlayer, startDb, stockOf, stopDb } from '@/test/db';

const auth = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock('next-auth/jwt', () => ({ getToken: async () => (auth.userId ? { sub: auth.userId } : null) }));
vi.mock('@/app/utils/cloudinary', () => ({ uploadToCloudinary: vi.fn(), deleteFromCloudinary: vi.fn() }));

beforeAll(startDb, 120_000);
beforeEach(async () => {
  auth.userId = null;
  await clearDb();
});
afterAll(stopDb);

/** Llama a una ruta como `userId` y devuelve estado y respuesta. */
async function call(path: string, method: string, userId: string | null, { params = {}, body, form, query = '' }: {
  params?: Record<string, string>; body?: unknown; form?: FormData; query?: string;
} = {}) {
  auth.userId = userId;
  const route = await import(`./${path}/route`);
  const request = new NextRequest(`http://localhost/api${query}`, {
    method,
    ...(form ? { body: form } : body !== undefined && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }),
  });
  const response = await route[method](request, { params: Promise.resolve(params) });
  return { status: response.status, body: await response.json() };
}

const profile = (method: string, as: string | null, userId: string, form?: FormData) =>
  call('users/[userId]', method, as, { params: { userId }, form });
const village = (as: string, body: unknown) => call('user_instance/[userId]', 'PATCH', as, { params: { userId: as }, body });
const rename = (fullname: string) => {
  const form = new FormData();
  form.append('fullname', fullname);
  return form;
};

describe('perfil', () => {
  it('solo lo ve y lo cambia su dueño', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    expect((await profile('GET', null, ana)).status).toBe(403);
    expect((await profile('GET', beto, ana)).status).toBe(403);
    expect((await profile('PATCH', null, ana, rename('Robada'))).status).toBe(403);
    expect((await profile('PATCH', beto, ana, rename('Robada'))).status).toBe(403);
    expect((await profile('GET', ana, ana)).body.fullname).toBe('Ana');
    expect((await profile('PATCH', ana, ana, rename('Ana_2'))).body.user.name).toBe('Ana_2');
  });

  it('un invitado no lo puede cambiar', async () => {
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    expect((await profile('PATCH', guest, guest, rename('Otro'))).status).toBe(403);
  });
});

describe('registro', () => {
  it('aplica en el servidor las mismas reglas del nombre', async () => {
    const form = rename('.*');
    form.append('email', 'a@example.test');
    form.append('password', 'aldea123');
    expect((await call('auth/signup', 'POST', null, { form })).status).toBe(400);
    form.set('fullname', 'nombre con espacios');
    expect((await call('auth/signup', 'POST', null, { form })).status).toBe(400);
    form.set('fullname', 'Ana_1');
    expect((await call('auth/signup', 'POST', null, { form })).status).toBe(201);
  });
});

describe('enlaces de cuenta', () => {
  it('no acepta un filtro en lugar del código', async () => {
    const ana = await createPlayer('Ana');
    const ResetToken = (await import('@/app/models/resetToken')).default;
    await ResetToken.create({ userId: ana, token: 'secreto' });
    const reset = await call('auth/reset-password', 'POST', null, { body: { token: { $ne: null }, password: 'robada123' } });
    expect(reset.status).toBe(400);

    const User = (await import('@/app/models/user')).default;
    await User.updateOne({ _id: ana }, { isLocked: true, unlockToken: 'x', unlockTokenExpires: new Date(Date.now() + 60_000) });
    expect((await call('auth/unlock', 'POST', null, { body: { token: { $ne: null } } })).status).toBe(400);
    expect((await User.findById(ana)).isLocked).toBe(true);
  });
});

describe('construir', () => {
  const house = { id: '9', type: 'house', position: { x: 1, y: 1 } };

  it('descuenta el costo', async () => {
    const ana = await createPlayer('Ana');
    const { status, body } = await village(ana, { building: house });
    expect(status).toBe(200);
    expect(body.buildings).toHaveLength(1);
    expect(await stockOf(ana)).toMatchObject({ money: 4850, lumber: 150 });
  });

  it('rechaza si no alcanza y no descuenta nada', async () => {
    const ana = await createPlayer('Ana', { stock: { lumber: 49 } });
    const { status, body } = await village(ana, { building: house });
    expect(status).toBe(400);
    expect(body.error).toBe('No te alcanza para construir. Falta: madera.');
    expect(await stockOf(ana)).toMatchObject({ money: 5000, lumber: 49 });
  });

  it('cuenta lo producido que todavía no se había guardado', async () => {
    const ana = await createPlayer('Ana', { stock: { lumber: 49 } });
    const { status } = await village(ana, { building: house, resources: [{ resource: 'lumber', amount: 60 }] });
    expect(status).toBe(200);
    expect(await stockOf(ana)).toMatchObject({ money: 4850, lumber: 10 });
  });

  it('no guarda cantidades negativas ni que no sean números', async () => {
    const ana = await createPlayer('Ana');
    for (const amount of [-1, 'mucho', null]) {
      expect((await village(ana, { resources: [{ resource: 'gold', amount }] })).status).toBe(400);
    }
    expect(await stockOf(ana)).toMatchObject({ gold: 500 });
  });

  it('crear la aldea ignora recursos inventados y no sirve para demos vencidas', async () => {
    const UserInstance = (await import('@/app/models/instance')).default;
    const User = (await import('@/app/models/user')).default;
    const create = (as: string) => call('user_instance/[userId]', 'POST', as, {
      params: { userId: as }, body: { resources: [{ resource: 'gold', amount: 999999 }], population: { villagers: 99, maxPopulation: 99 } },
    });
    const ana = await createPlayer('Ana');
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    const gone = await createPlayer('Invitado_2', { kind: 'guest' });
    await UserInstance.deleteMany({});
    await User.deleteOne({ _id: gone });
    expect((await create(guest)).status).toBe(403);
    expect((await create(gone)).status).toBe(403);
    expect((await create(ana)).status).toBe(201);
    expect(await stockOf(ana)).toMatchObject({ gold: 500 });
  });
});

describe('comercio', () => {
  const offer = (as: string, body: object) => call('trade/offer', 'POST', as, { body: { openOrder: true, offer: { lumber: 10 }, request: { gold: 5 }, ...body } });
  const accept = (as: string, id: string) => call('trade/offer/[id]/accept', 'POST', as, { params: { id } });
  const offers = async (as: string) => (await call('trade/offers', 'GET', as)).body;

  it('intercambia entre jugadores', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    expect((await offer(ana, {})).status).toBe(201);
    const [open] = await offers(beto);
    expect((await accept(beto, open._id)).status).toBe(200);
    expect(await stockOf(ana)).toMatchObject({ lumber: 190, gold: 505 });
    expect(await stockOf(beto)).toMatchObject({ lumber: 210, gold: 495 });
  });

  it('rechaza cantidades inválidas, que servían para robar', async () => {
    const ana = await createPlayer('Ana');
    for (const bad of [{ lumber: -100 }, { lumber: 'x' }, { inventado: 5 }, {}]) {
      expect((await offer(ana, { offer: bad })).status).toBe(400);
      expect((await offer(ana, { request: bad })).status).toBe(400);
    }
  });

  it('busca el nombre exacto, sin tratarlo como patrón', async () => {
    const ana = await createPlayer('Ana');
    await createPlayer('Beto');
    expect((await offer(ana, { openOrder: false, toUsername: '.*' })).status).toBe(404);
    expect((await offer(ana, { openOrder: false, toUsername: ' beto ' })).status).toBe(201);
  });

  it('separa a los invitados de los jugadores', async () => {
    const ana = await createPlayer('Ana');
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    const other = await createPlayer('Invitado_2', { kind: 'guest' });
    await offer(ana, {});
    const fromGuest = (await offer(guest, {})).body.offer;
    expect(await offers(guest)).toHaveLength(1); // solo la propia
    expect(await offers(other)).toHaveLength(0);
    const [own] = await offers(ana);
    expect(await offers(ana)).toHaveLength(1);
    expect((await accept(guest, own._id)).status).toBe(403);
    expect((await accept(ana, fromGuest._id)).status).toBe(403);
    expect((await offer(guest, { openOrder: false, toUsername: 'Ana' })).status).toBe(404);
    expect((await offer(ana, { openOrder: false, toUsername: 'Invitado_1' })).status).toBe(404);
  });

  it('dos aceptaciones a la vez cobran una sola vez', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    const caro = await createPlayer('Caro');
    const { _id } = (await offer(ana, {})).body.offer;
    const first = accept(beto, _id);
    const results = await Promise.all([first, accept(caro, _id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    expect(await stockOf(ana)).toMatchObject({ lumber: 190, gold: 505 });
  });

  it('si no alcanza, la oferta abierta sigue disponible para otros', async () => {
    const ana = await createPlayer('Ana');
    const pobre = await createPlayer('Pobre', { stock: { gold: 1 } });
    const beto = await createPlayer('Beto');
    const { _id } = (await offer(ana, {})).body.offer;
    expect((await accept(pobre, _id)).status).toBe(400);
    expect((await accept(beto, _id)).status).toBe(200);
  });

  it('rechazar solo sirve para el destinatario y mientras esté pendiente', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    const reject = (as: string, id: string) => call('trade/offer/[id]/reject', 'POST', as, { params: { id } });
    const open = (await offer(ana, {})).body.offer;
    expect((await reject(beto, open._id)).status).toBe(403);
    const direct = (await offer(ana, { openOrder: false, toUsername: 'Beto' })).body.offer;
    await accept(beto, direct._id);
    expect((await reject(beto, direct._id)).status).toBe(400);
  });
});

describe('mensajes', () => {
  const send = (as: string, body: object) => call('messages', 'POST', as, { body: { content: 'Hola', ...body } });

  it('pide sesión para leer', async () => {
    expect((await call('messages', 'GET', null)).status).toBe(401);
  });

  it('busca al destinatario por nombre exacto', async () => {
    const ana = await createPlayer('Ana');
    await createPlayer('Beto');
    expect((await send(ana, { messageType: 'private', toUsername: '.*' })).status).toBe(404);
    expect((await send(ana, { messageType: 'private', toUsername: '' })).status).toBe(400);
    expect((await send(ana, { messageType: 'private', toUsername: 'beto' })).status).toBe(201);
  });

  it('rechaza adjuntos que no sean cantidades válidas', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    const resourceAttachments = [{ resource: 'gold', amount: 'x' }];
    expect((await send(ana, { messageType: 'private', toUsername: 'Beto', resourceAttachments })).status).toBe(400);
    expect(await stockOf(beto)).toMatchObject({ gold: 500 });
  });

  it('los invitados leen ejemplos y no escriben ni reciben', async () => {
    const ana = await createPlayer('Ana');
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    await send(ana, { content: 'Solo para jugadores' });
    const { body } = await call('messages', 'GET', guest);
    expect(body.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain('Solo para jugadores');
    expect((await send(guest, {})).status).toBe(403);
    expect((await send(ana, { messageType: 'private', toUsername: 'Invitado_1' })).status).toBe(404);
  });

  it('no deja mandarse recursos a uno mismo, que los duplicaba', async () => {
    const ana = await createPlayer('Ana');
    const resourceAttachments = [{ resource: 'gold', amount: 100 }];
    expect((await send(ana, { messageType: 'private', toUsername: 'Ana', resourceAttachments })).status).toBe(400);
    expect(await stockOf(ana)).toMatchObject({ gold: 500 });
  });

  it('con más de cien muestra los últimos, en orden', async () => {
    const ana = await createPlayer('Ana');
    const Message = (await import('@/app/models/messageModel')).default;
    await Message.insertMany(Array.from({ length: 105 }, (_, i) => ({
      senderId: ana, senderName: 'Ana', content: `m${i}`, messageType: 'global', createdAt: new Date(1_700_000_000_000 + i * 1000),
    })));
    const { body } = await call('messages', 'GET', ana);
    expect([body.length, body[0].content, body[99].content]).toEqual([100, 'm5', 'm104']);
  });
});

describe('batallas y visitas', () => {
  const nearby = async (as: string) => (await call('instances/nearby', 'GET', as)).body.nearby.map((n: any) => n.displayName);
  const attack = (as: string, defenderId: string, soldiers: unknown = 5) =>
    call('battle/start', 'POST', as, { body: { attackerId: as, defenderId, troops: { soldiers } } });
  const multi = (as: string, defenderId: string, soldiers: unknown = 5) =>
    call('battle/multi', 'POST', as, { body: { attackerId: as, missions: [{ defenderId, soldiers }] } });
  const visit = (as: string, userId: string) => call('instances/public/[userId]', 'GET', as, { params: { userId } });

  it('cada uno ve y alcanza solo a los suyos', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    const other = await createPlayer('Invitado_2', { kind: 'guest' });
    const rival = await createPlayer('Rival', { kind: 'rival', soldiers: 1 });

    expect(await nearby(ana)).toEqual(['Beto']);
    expect(await nearby(guest)).toEqual(['Rival']);
    for (const [as, target] of [[guest, ana], [guest, other], [ana, guest], [ana, rival]]) {
      expect((await visit(as, target)).status).toBe(404);
      expect((await attack(as, target)).status).toBe(404);
      expect((await multi(as, target)).body.summary.ok).toBe(0);
    }
    expect((await visit(guest, rival)).status).toBe(200);
    expect((await visit(ana, beto)).status).toBe(200);
    const find = (as: string) => call('battle/find', 'POST', as, { body: { userId: as } });
    expect((await find(guest)).body.enemy.name).toBe('Rival');
    expect((await find(ana)).body.enemy.name).toBe('Beto');
  });

  it('los rivales de prueba quedan enteros después de cada batalla', async () => {
    const guest = await createPlayer('Invitado_1', { kind: 'guest' });
    const rival = await createPlayer('Rival', { kind: 'rival', soldiers: 1 });
    expect((await attack(guest, rival)).body.report.attackerWins).toBe(true);
    expect((await multi(guest, rival)).body.results[0].attackerWins).toBe(true);
    expect((await stockOf(guest)).gold).toBeGreaterThan(500);
    expect(await stockOf(rival)).toMatchObject({ gold: 500, money: 5000 });
  });

  it('a un jugador sí le descuenta el saqueo', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto', { soldiers: 1 });
    await attack(ana, beto);
    expect(await stockOf(beto)).toMatchObject({ gold: 425 });
  });

  it('rechaza atacarse a sí mismo y cantidades que no son enteras', async () => {
    const ana = await createPlayer('Ana');
    const beto = await createPlayer('Beto');
    expect((await attack(ana, ana)).status).toBe(400);
    expect((await multi(ana, ana)).body.summary.ok).toBe(0);
    for (const soldiers of ['x', 1.5, -2]) {
      expect((await attack(ana, beto, soldiers)).status).toBe(400);
      expect((await multi(ana, beto, soldiers)).body.summary.ok).toBe(0);
    }
  });
});

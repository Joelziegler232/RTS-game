import { createHash, randomBytes } from 'node:crypto';
import { model, models, Schema, Types } from 'mongoose';
import TradeOffer from '@/app/models/tradeOffer';
import User from '@/app/models/user';
import UserInstance from '@/app/models/instance';
import { createVillage, DEMO_CENTER, DEMO_RIVALS } from '@/lib/demoVillage.mjs';

const GUEST_HOURS = 24;
const GUESTS_PER_HOUR = 5;

const guestAttemptSchema = new Schema({
  connection: { type: String, required: true, index: true },
  createdAt: { type: Date, default: Date.now, expires: 3600 },
});
export const GuestAttempt = models.GuestAttempt || model('GuestAttempt', guestAttemptSchema);

// Identificadores fijos: todos los invitados comparten los mismos rivales
const RIVALS = DEMO_RIVALS.map((rival, i) => ({ ...rival, id: new Types.ObjectId(`de30${String(i).padStart(20, '0')}`) }));

const SAMPLE_OFFERS = [
  { rival: 0, give: { stone: 80 }, want: { lumber: 100 } },
  { rival: 2, give: { food: 150 }, want: { gold: 40 } },
  { rival: 4, give: { gold: 60 }, want: { money: 250 } },
];

export const SAMPLE_MESSAGES = [
  { rival: 0, content: '¿Alguien cambia madera por piedra? Dejé una oferta en el mercado.' },
  { rival: 3, content: 'Mis soldados ya afilaron las espadas. Cuiden sus aldeas.' },
  { rival: 2, content: 'Consejo: construí la mina de piedra y vas a subir a nivel 4.' },
].map(({ rival, content }, i) => ({
  _id: `ejemplo-${i}`,
  sender: RIVALS[rival].fullname,
  senderPicture: null,
  content,
  resourceAttachments: [],
  messageType: 'global',
  isPrivate: false,
}));

async function ensureRivals() {
  if ((await UserInstance.countDocuments({ kind: 'rival' })) >= RIVALS.length) return;
  await Promise.all(RIVALS.map(async ({ id, fullname, location, soldiers }) => {
    const create = (target: any, filter: object, data: object) =>
      target.updateOne(filter, { $setOnInsert: data }, { upsert: true }).catch((error: any) => {
        if (error.code !== 11000) throw error; // otro visitante lo creó al mismo tiempo
      });
    // La contraseña no es un hash válido, así que nadie puede entrar con estas cuentas
    await create(User, { _id: id }, { fullname, email: `${id}@rival.invalid`, password: 'sin-acceso', kind: 'rival', level: 3 });
    const { userId, ...village } = createVillage({ userId: id.toString(), location, soldiers });
    await create(UserInstance, { userId }, { ...village, kind: 'rival' });
  }));
}

/** Crea un invitado con su aldea. `address` solo se usa para limitar cuántos crea cada conexión. */
export async function createGuest(address: string) {
  const connection = createHash('sha256').update(`${process.env.NEXTAUTH_SECRET}:${address}`).digest('hex');
  const since = new Date(Date.now() - 3600 * 1000);
  if ((await GuestAttempt.countDocuments({ connection, createdAt: { $gt: since } })) >= GUESTS_PER_HOUR) {
    throw new Error('Ya creaste varias demos. Probá de nuevo en una hora.');
  }
  await GuestAttempt.create({ connection });
  await ensureRivals();

  const expiresAt = new Date(Date.now() + GUEST_HOURS * 3600 * 1000);
  const code = randomBytes(4).toString('hex');
  const guest = await User.create({
    fullname: `Invitado_${code}`,
    email: `${randomBytes(12).toString('hex')}@invitado.invalid`,
    password: 'sin-acceso',
    kind: 'guest',
    level: 3,
    expiresAt,
  });
  await UserInstance.create({
    ...createVillage({ userId: guest._id.toString(), location: DEMO_CENTER, soldiers: 6 }),
    kind: 'guest',
    expiresAt,
  });
  await TradeOffer.create(SAMPLE_OFFERS.map(({ rival, give, want }) => ({
    fromUser: RIVALS[rival].id,
    fromKind: 'rival',
    toUser: guest._id,
    fromUserLocation: RIVALS[rival].location,
    fromResources: give,
    toResources: want,
  })));
  return guest;
}

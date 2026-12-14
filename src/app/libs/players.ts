import { RESOURCE_KEYS, type ResourceAmounts, type ResourceKey } from '@/lib/resources';

/**
 * player: cuenta real. guest: visitante de la demo. rival: aldea de prueba de la demo.
 * Los jugadores solo tratan con jugadores; los invitados, solo con rivales.
 */
export type PlayerKind = 'player' | 'guest' | 'rival';

/** Las cuentas anteriores a la demo no tienen tipo guardado: son jugadores. */
export const kindOf = (doc: { kind?: PlayerKind | null } | null | undefined): PlayerKind => doc?.kind ?? 'player';

/** Filtro de la base con quienes `viewer` puede ver, atacar o comerciar. */
export const reachableBy = (viewer: PlayerKind) => (viewer === 'guest' ? 'rival' : { $nin: ['guest', 'rival'] });

export const canReach = (viewer: PlayerKind, target: PlayerKind) => target === (viewer === 'guest' ? 'rival' : 'player');

/** Busca un nombre sin distinguir mayúsculas y sin interpretarlo como patrón. */
export const exactName = (name: unknown) => ({
  $regex: `^${String(name ?? '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`,
  $options: 'i',
});

export const isValidName = (name: string) => /^[a-zA-Z0-9_]{3,20}$/.test(name);

export const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;

export const isResource = (key: unknown): key is ResourceKey => RESOURCE_KEYS.includes(key as ResourceKey);

/** Recursos de una oferta, o null si hay algo inválido o no hay nada. */
export function parseAmounts(raw: unknown): ResourceAmounts | null {
  if (!raw || typeof raw !== 'object') return null;
  const entries = Object.entries(raw);
  if (!entries.every(([key, amount]) => isResource(key) && isAmount(amount))) return null;
  return entries.some(([, amount]) => amount > 0) ? Object.fromEntries(entries) : null;
}

export const isSoldierCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 0;

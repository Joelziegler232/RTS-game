const DAY = 24 * 60 * 60 * 1000;

/** Último ataque recibido en el día. El historial también guarda los que hizo uno mismo. */
export function lastIncomingAttack<T extends { attackerId: string; timestamp: string }>(reports: T[] | undefined, userId: string, now = Date.now()): T | undefined {
  return reports?.find((r) => r.attackerId !== userId && now - new Date(r.timestamp).getTime() < DAY);
}

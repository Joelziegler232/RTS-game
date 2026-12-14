const CASTLE_COLORS = ['#b86a00', '#b3261e', '#1f7a3d', '#7b3fb5', '#1f5fb0', '#c2410c', '#0f766e', '#8a6d00'];

/** Mismo color siempre para el mismo jugador. */
export function castleColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
  return CASTLE_COLORS[Math.abs(hash) % CASTLE_COLORS.length];
}

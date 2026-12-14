export const RESOURCE_KEYS = ['lumber', 'food', 'stone', 'gold', 'money'] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];
export type ResourceAmounts = Partial<Record<ResourceKey, number>>;

export const RESOURCE_LABELS: Record<ResourceKey, string> = {
  lumber: 'Madera',
  food: 'Comida',
  stone: 'Piedra',
  gold: 'Oro',
  money: 'Dinero',
};

export function formatAmount(amount: number | undefined): string {
  const whole = Math.floor(Number.isFinite(amount) ? (amount as number) : 0);
  return String(whole).replace(/\B(?=(\d{3})+$)/g, '.');
}

export function missingResources(cost: ResourceAmounts, owned: ResourceAmounts): ResourceKey[] {
  return RESOURCE_KEYS.filter((key) => (cost[key] ?? 0) > (owned[key] ?? 0));
}

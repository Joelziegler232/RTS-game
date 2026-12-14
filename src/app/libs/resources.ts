interface StoredResource { resource: string; amount: number }

/**
 * Descuenta un costo de los recursos guardados e indica cuáles no alcanzan.
 * Copia campo por campo: expandir un subdocumento de mongoose con `...` pierde sus datos.
 */
export function spendResources(resources: StoredResource[], cost: Record<string, number | undefined>) {
  const copy = resources.map((r) => ({ resource: r.resource, amount: r.amount }));
  const missing: string[] = [];
  for (const [key, price] of Object.entries(cost)) {
    const found = copy.find((r) => r.resource === key);
    if ((found?.amount ?? 0) < Number(price)) missing.push(key);
    if (found) found.amount -= Number(price);
  }
  return { resources: copy, missing };
}

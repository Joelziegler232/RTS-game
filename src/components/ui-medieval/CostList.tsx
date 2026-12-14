import { formatAmount, missingResources, RESOURCE_KEYS, RESOURCE_LABELS, type ResourceAmounts } from '@/lib/resources';
import { ResourceIcon } from './ResourceIcon';

/** Costos con ícono. Lo que no alcanza va en rojo y también se dice con texto. */
export function CostList({ cost, owned }: { cost: ResourceAmounts; owned: ResourceAmounts }) {
  const keys = RESOURCE_KEYS.filter((key) => (cost[key] ?? 0) > 0);
  if (keys.length === 0) return <p className="text-sm font-bold">Gratis</p>;
  const missing = missingResources(cost, owned);

  return (
    <ul className="flex flex-wrap gap-1.5">
      {keys.map((key) => {
        const lacking = missing.includes(key);
        const text = `${RESOURCE_LABELS[key]}: ${formatAmount(cost[key])}`;
        return (
          <li key={key} title={lacking ? `${text} (no alcanza)` : text} className={`hud-item ${lacking ? '!border-[#e58a7b] !bg-heraldic' : ''}`}>
            <ResourceIcon resource={key} />
            <span aria-hidden>{formatAmount(cost[key])}</span>
            <span className="sr-only">{lacking ? `${text} (no alcanza)` : text}</span>
          </li>
        );
      })}
    </ul>
  );
}

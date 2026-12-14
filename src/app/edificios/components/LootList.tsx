import { ResourceIcon } from '@/components/ui-medieval/ResourceIcon';
import { formatAmount, RESOURCE_KEYS, RESOURCE_LABELS, type ResourceAmounts } from '@/lib/resources';

/** Recursos ganados o perdidos en una batalla. No muestra nada si no hubo saqueo. */
export function LootList({ title, loot }: { title: string; loot: ResourceAmounts }) {
  const keys = RESOURCE_KEYS.filter((key) => (loot[key] ?? 0) > 0);
  if (keys.length === 0) return null;
  return (
    <div className="mt-4">
      <h3 className="mb-2 font-bold">{title}</h3>
      <ul className="flex flex-wrap justify-center gap-2">
        {keys.map((key) => (
          <li key={key} className="hud-item !text-base">
            <ResourceIcon resource={key} /> {formatAmount(loot[key])} {RESOURCE_LABELS[key].toLowerCase()}
          </li>
        ))}
      </ul>
    </div>
  );
}

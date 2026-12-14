import { formatAmount, RESOURCE_LABELS, type ResourceKey } from '@/lib/resources';
import { ResourceIcon } from './ResourceIcon';

export function ResourceBadge({ resource, amount }: { resource: ResourceKey; amount: number | undefined }) {
  const label = RESOURCE_LABELS[resource];
  return (
    <span role="img" aria-label={`${label}: ${formatAmount(amount)}`} title={label} className="hud-item">
      <ResourceIcon resource={resource} />
      {formatAmount(amount)}
    </span>
  );
}

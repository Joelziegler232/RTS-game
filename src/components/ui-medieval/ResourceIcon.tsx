import { Coins, Gem, Mountain, TreePine, Wheat, type LucideIcon } from 'lucide-react';
import type { ResourceKey } from '@/lib/resources';

const ICONS: Record<ResourceKey, { Icon: LucideIcon; color: string }> = {
  lumber: { Icon: TreePine, color: 'text-[#8fbf6a]' },
  food: { Icon: Wheat, color: 'text-[#f0c766]' },
  stone: { Icon: Mountain, color: 'text-[#c3c9cc]' },
  gold: { Icon: Gem, color: 'text-[#ffd35c]' },
  money: { Icon: Coins, color: 'text-[#e9b872]' },
};

export function ResourceIcon({ resource, className = 'h-4 w-4' }: { resource: ResourceKey; className?: string }) {
  const { Icon, color } = ICONS[resource];
  return <Icon aria-hidden className={`shrink-0 ${color} ${className}`} />;
}

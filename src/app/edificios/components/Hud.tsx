import { Home, Sword, UserRound } from 'lucide-react';
import Image from 'next/image';
import { ResourceBadge } from '@/components/ui-medieval/ResourceBadge';
import { RESOURCE_KEYS, type ResourceAmounts } from '@/lib/resources';

interface Props {
  name: string;
  picture?: string | null;
  level: number;
  resources: ResourceAmounts;
  population: number;
  populationCap: number;
  soldiers: number;
  freeVillagers: number;
  onProfile: () => void;
}

export function Hud({ name, picture, level, resources, population, populationCap, soldiers, freeVillagers, onProfile }: Props) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[1000] flex flex-col items-start justify-between gap-2 p-2 sm:p-3 lg:flex-row">
      <button
        type="button"
        aria-label={`Ver perfil de ${name}`}
        onClick={onProfile}
        className="panel-wood pointer-events-auto flex max-w-[15rem] items-center gap-2.5 !p-1.5 !pr-3 text-left hover:brightness-110"
      >
        {picture ? (
          <Image src={picture} alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full border-2 border-gold object-cover" />
        ) : (
          <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-wood-dark font-display text-lg font-bold text-gold">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <span title={name} className="block truncate font-bold leading-tight">{name}</span>
          <span className="block text-sm leading-tight text-gold">Nivel {level}</span>
        </span>
      </button>

      <div className="panel-wood pointer-events-auto flex max-w-full flex-wrap gap-1.5 !p-1.5 lg:justify-end">
        {RESOURCE_KEYS.map((key) => (
          <ResourceBadge key={key} resource={key} amount={resources[key]} />
        ))}
        <span role="img" aria-label={`Población: ${population} de ${populationCap}`} title="Población" className="hud-item">
          <Home aria-hidden className="h-4 w-4 text-gold" /> {population}/{populationCap}
        </span>
        <span role="img" aria-label={`Soldados: ${soldiers}`} title="Soldados" className="hud-item">
          <Sword aria-hidden className="h-4 w-4 text-[#e58a7b]" /> {soldiers}
        </span>
        <span role="img" aria-label={`Aldeanos libres: ${freeVillagers}`} title="Aldeanos libres" className="hud-item">
          <UserRound aria-hidden className="h-4 w-4 text-[#8ec5e8]" /> {freeVillagers}
        </span>
      </div>
    </header>
  );
}

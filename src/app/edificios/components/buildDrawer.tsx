import { Lock } from 'lucide-react';
import React from 'react';
import { CostList } from '@/components/ui-medieval/CostList';
import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Modal } from '@/components/ui-medieval/Modal';
import { missingResources, type ResourceAmounts } from '@/lib/resources';
import { structures, type Structure } from '../utils/StructuresData';

interface BuildingDrawerProps {
  open: boolean;
  onClose: () => void;
  onBuild: (cost: Structure['cost']) => void;
  setStructure: (id: number | null) => void;
  playerLevel: number;
  ayuntamientoArray: Structure[];
  resources: ResourceAmounts;
}

const DESCRIPTIONS: Record<Structure['type'], string> = {
  ayuntamiento: 'El corazón de la aldea. Crea aldeanos.',
  house: 'Suma 5 lugares de población.',
  lumber: 'Produce madera.',
  mill: 'Produce comida.',
  gold_mine: 'Produce oro.',
  stone_mine: 'Produce piedra.',
  barracks: 'Entrena soldados y busca batallas.',
  mercado: 'Cambia recursos y comercia con otros jugadores.',
  shipyard: 'Se construye sobre el agua.',
};

function BuildingDrawer({ open, onClose, onBuild, setStructure, playerLevel, ayuntamientoArray, resources }: BuildingDrawerProps) {
  const available = structures
    .filter((building) => building.type !== 'ayuntamiento' || ayuntamientoArray.length === 0)
    .sort((a, b) => a.desbloqueo - b.desbloqueo);

  // elegimos el edificio a construir; después se ubica en el mapa
  const handleBuild = (building: Structure) => {
    setStructure(building.id);
    onBuild(building.cost);
  };

  return (
    <Modal open={open} title="Construir" onClose={onClose} className="max-w-5xl">
      <p className="mb-3">Elegí un edificio y después hacé clic en el mapa para ubicarlo. Con Escape cancelás.</p>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {available.map((building) => {
          const locked = building.desbloqueo > playerLevel;
          const unaffordable = missingResources(building.cost, resources).length > 0;
          return (
            <li key={building.id} aria-label={building.name} className="flex flex-col rounded-md border-2 border-[#b08a55] bg-[#fff8e6]/60 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={building.spriteImage} alt="" className={`mx-auto h-24 w-24 object-contain ${locked ? 'opacity-50 grayscale' : ''}`} />
              <h3 className="mt-2 text-lg font-bold leading-tight">{building.name}</h3>
              <p className="mb-3 mt-1 flex-1 leading-snug">{DESCRIPTIONS[building.type]}</p>
              {locked ? (
                <p className="flex items-center gap-1.5 font-bold text-heraldic">
                  <Lock aria-hidden className="h-4 w-4" />
                  <span>Nivel {building.desbloqueo}</span>
                </p>
              ) : (
                <>
                  <CostList cost={building.cost} owned={resources} />
                  <MedievalButton
                    aria-label={`Construir ${building.name}`}
                    disabled={unaffordable}
                    onClick={() => handleBuild(building)}
                    className="mt-3 w-full"
                  >
                    Construir
                  </MedievalButton>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export default React.memo(BuildingDrawer);

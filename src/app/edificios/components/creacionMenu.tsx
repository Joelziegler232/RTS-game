'use client';
import Units from '@/app/generadores/objects/Units';
import { User } from '@/app/objects/user';
import Image from 'next/image';
import { Dispatch, SetStateAction, useState } from 'react';
import toast from 'react-hot-toast';
import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { UNIT_SPRITES } from '../utils/sprites';
import { SidePanel } from './SidePanel';

const units_Array: Units[] = [
  {
    id: 1,
    name: 'Aldeano',
    img: <Image key="Aldeano" src={UNIT_SPRITES.villager} width={64} height={64} alt="" />,
    precio: 20,
    incrementador_time: 5,
    level: 1,
    desbloqueo: 1,
  },
];

interface CreacionMenuProps {
  user: User;
  quantity: number;
  setProgressBar: Dispatch<SetStateAction<boolean | null>>;
  setUnit: Dispatch<SetStateAction<Units | undefined>>;
  setQuantity: Dispatch<SetStateAction<number>>;
  playerPopulationCap: number;
  playerVillagers: number;
  playerLevel: number;
  playerFood: number;
  setPlayerFood: Dispatch<SetStateAction<number>>;
  ayunMenu: boolean;

  lumberCampArray: any[];
  goldMineArray: any[];
  stoneMineArray: any[];
  millArray: any[];
  soldierCount: number;
}

export default function CreacionMenu({
  user,
  quantity,
  setProgressBar,
  setUnit,
  setQuantity,
  playerPopulationCap,
  playerVillagers,
  playerLevel,
  playerFood,
  setPlayerFood,
  ayunMenu,
  lumberCampArray,
  goldMineArray,
  stoneMineArray,
  millArray,
  soldierCount,
}: CreacionMenuProps) {
  const [creating, setCreating] = useState(false);
  const [isCreatingUnit, setIsCreatingUnit] = useState(false);

  // Crea aldeano si hay comida, capacidad y no hay otra unidad en cola.
  const handleCreateVillager = async () => {
    if (quantity > 0 || creating) {
      return;
    }

    setCreating(true);
    setIsCreatingUnit(true);

    try {
      const aldeanosTrabajando =
        (lumberCampArray?.reduce((sum, b) => sum + (b.obreros || 0), 0) || 0) +
        (goldMineArray?.reduce((sum, b) => sum + (b.obreros || 0), 0) || 0) +
        (stoneMineArray?.reduce((sum, b) => sum + (b.obreros || 0), 0) || 0) +
        (millArray?.reduce((sum, b) => sum + (b.obreros || 0), 0) || 0);

      const poblacionActual = playerVillagers + aldeanosTrabajando + soldierCount;

      if (poblacionActual + 1 > playerPopulationCap) {
        toast.error(`No hay lugar para más aldeanos (${poblacionActual}/${playerPopulationCap}). Construí otra casa.`);
        setCreating(false);
        setIsCreatingUnit(false);
        return;
      }

      if (playerFood < 20) {
        toast.error('Necesitás 20 de comida para crear un aldeano.');
        setCreating(false);
        setIsCreatingUnit(false);
        return;
      }

      setPlayerFood((prev) => prev - 20);

      await fetch(`/api/user_instance/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resources: [{ resource: 'food', amount: playerFood - 20 }],
        }),
      });

      setUnit(units_Array[0]);
      setQuantity(1);
      setProgressBar(true);
    } catch (error) {
      console.error('Error:', error);
      setPlayerFood((prev) => prev + 20);
      toast.error('No se pudo crear el aldeano. Probá de nuevo.');
    } finally {
      setCreating(false);
      setIsCreatingUnit(false);
    }
  };

  if (!ayunMenu) return null;

  return (
    <SidePanel title="Ayuntamiento">
      <div className="flex items-center gap-3">
        {units_Array[0].img}
        <div>
          <h3 className="text-lg font-bold">Aldeano</h3>
          <p>Cuesta 20 de comida y tarda 5 segundos.</p>
        </div>
      </div>
      <p className="mt-3">Aldeanos libres: <strong>{playerVillagers}</strong></p>
      <p>Nivel de la aldea: <strong>{playerLevel}</strong></p>
      <MedievalButton
        onClick={handleCreateVillager}
        disabled={playerFood < 20 || isCreatingUnit || quantity > 0}
        className="mt-4 w-full"
      >
        {creating || quantity > 0 ? 'Creando...' : 'Crear aldeano'}
      </MedievalButton>
    </SidePanel>
  );
}

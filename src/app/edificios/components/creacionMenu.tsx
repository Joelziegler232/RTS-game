'use client';
import Units from '@/app/generadores/objects/Units';
import { User } from '@/app/objects/user';
import Image from 'next/image';
import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import styles from './BuildingPanels.module.css';

const units_Array: Units[] = [
  {
    id: 1,
    name: 'Aldeano',
    img: <Image key="Aldeano" src="/Aldeano.png" width={60} height={70} alt="png Aldeano" />,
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
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        window.dispatchEvent(new CustomEvent('closeBuildingMenu'));
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        alert(`Límite de población alcanzado: ${poblacionActual}/${playerPopulationCap}`);
        setCreating(false);
        setIsCreatingUnit(false);
        return;
      }

      if (playerFood < 20) {
        alert('No tienes suficiente comida (20)');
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
      alert('Error al iniciar creación');
    } finally {
      setCreating(false);
      setIsCreatingUnit(false);
    }
  };

  if (!ayunMenu) return null;

  return (
    <div ref={menuRef} className={styles.panel}>
      <h3 className={styles.header}>Ayuntamiento</h3>
      <div className={styles.body}>
        <div className={styles.stats}>
          <div className={styles.statCard}>
            <span>Aldeanos libres</span>
            <strong>{playerVillagers}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Comida</span>
            <strong>{Math.floor(playerFood)}</strong>
          </div>
          <div className={styles.statCard}>
            <span>Nivel</span>
            <strong>{playerLevel}</strong>
          </div>
        </div>

        <div className={styles.unitCard}>
          <div className={styles.unitPreview}>{units_Array[0].img}</div>
          <div>
            <div className={styles.unitTitle}>{units_Array[0].name}</div>
            <div className={styles.unitMeta}>Costo: 20 comida</div>
            <div className={styles.unitMeta}>Tiempo: 5s</div>
          </div>
        </div>

        <div className={styles.stack}>
          <button
            onClick={handleCreateVillager}
            disabled={playerFood < 20 || isCreatingUnit || quantity > 0}
            className={`${styles.button} ${styles.buttonPrimary}`}
          >
            {creating ? 'Creando...' : 'Crear aldeano (-20 comida)'}
          </button>

          <button
            className={`${styles.button} ${styles.buttonDanger}`}
            onClick={() => window.dispatchEvent(new CustomEvent('closeBuildingMenu'))}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
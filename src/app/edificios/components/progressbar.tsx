'use client';

import Units from '@/app/generadores/objects/Units';
import { Dispatch, SetStateAction, useCallback, useEffect, useState, useRef } from 'react';
import { Structure } from '../utils/StructuresData';
import { v4 as uuidv4 } from 'uuid';
import toast from 'react-hot-toast';
import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Panel } from '@/components/ui-medieval/Panel';
import { ProgressBar } from '@/components/ui-medieval/ProgressBar';

interface ProgressbarProps {
  running: boolean;                    
  unit: Units;                          
  quantity: number;                    
  setProgressBar: Dispatch<SetStateAction<boolean | null>>; 
  ayuntamiento: Structure;              
  setQuantity: Dispatch<SetStateAction<number>>;          
  userId: string;                       
  playerFood: number;
  setPlayerFood: Dispatch<SetStateAction<number>>;         
}

export default function Progressbar({
  running,
  unit,
  quantity,
  setProgressBar,
  ayuntamiento,
  setQuantity,
  userId,
  playerFood,
  setPlayerFood,
}: ProgressbarProps) {
  const [seconds, setSeconds] = useState(0);                    
  const timePerUnit = unit.incrementador_time;                  
  const isCreatingUnit = useRef(false);
  const [isCancelling, setIsCancelling] = useState(false);                

  useEffect(() => {
    setSeconds(0);
  }, [running, quantity]);

  const finishOneUnit = useCallback(async () => {
    if (isCreatingUnit.current) return;
    isCreatingUnit.current = true;

    const newUnit = {
      id: uuidv4(),
      type: 'villager',
      position: {
        x: ayuntamiento.position!.x + 1,
        y: ayuntamiento.position!.y + 1,
      },
      status: 'idle',
    };

    try {
      await fetch(`/api/user_instance/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ units: [newUnit] }),
      });

      window.dispatchEvent(new CustomEvent("villagerCreated"));
    } catch (error) {
      console.error('Error:', error);
      toast.error('No se pudo crear el aldeano.');
      setQuantity(prev => prev - 1);
    } finally {
      setQuantity(0);
      if (quantity <= 1) {
        setProgressBar(false);
      }
      isCreatingUnit.current = false;
    }
  }, [ayuntamiento.position, quantity, setProgressBar, setQuantity, userId]);

  useEffect(() => {
    if (!running || quantity <= 0) return;

    const interval = setInterval(() => {
      setSeconds((prev) => {
        if (prev >= timePerUnit) {
          clearInterval(interval);
          finishOneUnit();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [finishOneUnit, running, quantity, timePerUnit]);

const handleCancel = async () => {
  if (isCancelling) return;
  setIsCancelling(true);

  // Devolver comida al jugador
  const refundedFood = unit.precio; // 20 comida por aldeano
  const newFood = playerFood + refundedFood;

  try {
    // Actualizar en el backend
    await fetch(`/api/user_instance/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resources: [{ resource: 'food', amount: newFood }]
      })
    });

    // Actualizar estado local
    setPlayerFood(newFood);
    setQuantity(0);
    setProgressBar(false);
  } catch (error) {
    console.error('Error al cancelar:', error);
    toast.error('No se pudo cancelar. Probá de nuevo.');
  } finally {
    setIsCancelling(false);
  }
};

  const progress = timePerUnit > 0 ? (seconds / timePerUnit) * 100 : 0;

  if (!running || quantity === 0) return null;

  return (
    <div className="fixed left-1/2 top-40 z-[1050] w-[min(92vw,20rem)] -translate-x-1/2 lg:top-24">
      <Panel>
        <p className="mb-2 text-center font-bold">Creando aldeano: {seconds} de {timePerUnit} s</p>
        <ProgressBar value={progress} label="Creación del aldeano" />
        <MedievalButton variant="secondary" onClick={handleCancel} disabled={isCancelling} className="mt-3 w-full">
          {isCancelling ? 'Cancelando...' : 'Cancelar'}
        </MedievalButton>
      </Panel>
    </div>
  );
}

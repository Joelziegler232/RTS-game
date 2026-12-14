'use client';

import Units from '@/app/generadores/objects/Units';
import { Dispatch, SetStateAction, useCallback, useEffect, useState, useRef } from 'react';
import { Structure } from '../utils/StructuresData';
import { v4 as uuidv4 } from 'uuid';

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
      alert('Error creando aldeano');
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
    alert('Error al cancelar la producción');
  } finally {
    setIsCancelling(false);
  }
};

  const progress = timePerUnit > 0 ? (seconds / timePerUnit) * 100 : 0;

  if (!running || quantity === 0) return null;

  return (
    <div className="absolute left-1/2 top-4 z-50 w-[92vw] max-w-md -translate-x-1/2 rounded-2xl border border-teal-700/30 bg-white/85 px-5 py-4 text-teal-950 shadow-2xl backdrop-blur-md">
      <div className="relative h-11 w-full overflow-hidden rounded-lg border border-teal-700/25 bg-teal-100">
        <progress
          className="h-full w-full appearance-none [&::-webkit-progress-bar]:bg-teal-100 [&::-webkit-progress-value]:bg-gradient-to-r [&::-webkit-progress-value]:from-teal-600 [&::-webkit-progress-value]:via-cyan-500 [&::-webkit-progress-value]:to-amber-500 [&::-moz-progress-bar]:bg-teal-600"
          max={100}
          value={progress}
        />
        <div className="absolute inset-0 flex items-center justify-center text-base font-bold md:text-lg">
          {seconds}s / {timePerUnit}s
        </div>
      </div>

      <div className="mt-3 text-center text-lg font-bold text-teal-900 md:text-xl">
        Creando aldeano...
      </div>

      <button
        onClick={handleCancel}
        disabled={isCancelling}
        className="mt-3 w-full rounded-xl bg-rose-600 px-4 py-2.5 font-bold text-white transition-colors hover:bg-rose-700 disabled:bg-rose-900"
      >
        {isCancelling ? 'Cancelando...' : 'Cancelar'}
      </button>
    </div>
  );
}
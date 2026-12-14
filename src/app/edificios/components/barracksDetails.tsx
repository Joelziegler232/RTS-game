"use client";

import { Structure } from "../utils/StructuresData";
import styles from "./BuildingPanels.module.css";

export default function BarracksDetails({
  cuartel,
  state,
  buildingId,
  onTrainSoldier,
  playerLevel,
  trainingData,
  onSearchBattle,
}: {
  cuartel: Structure;
  state: boolean;                    
  buildingId: number;                
  onTrainSoldier: (bId: number) => void;  
  playerLevel: number;            
  trainingData?: { id: number; progress: number } | null;  
  onSearchBattle: () => void;        
}) {
  if (!state || buildingId !== cuartel.id) return null;

  return (
    <div className={styles.panel}>
      <h2 className={styles.header}>Cuartel</h2>
      <div className={styles.body}>
        <div className={styles.stack}>
          <button
            className={`${styles.button} ${styles.buttonAccent}`}
            onClick={() => onTrainSoldier(buildingId)}
          >
            Entrenar soldado (30 comida)
          </button>

          {trainingData?.id === buildingId && (
            <div>
              <progress className={styles.progressNative} value={trainingData.progress} max={100} />
              <p className={styles.unitMeta}>Entrenando soldado... {trainingData.progress}%</p>
            </div>
          )}

          {playerLevel >= 3 && (
            <button
              className={`${styles.button} ${styles.buttonBattle}`}
              onClick={onSearchBattle}
            >
              Buscar batalla
            </button>
          )}

          <button
            className={`${styles.button} ${styles.buttonDanger}`}
            onClick={() => window.dispatchEvent(new CustomEvent("closeBuildingMenu"))}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
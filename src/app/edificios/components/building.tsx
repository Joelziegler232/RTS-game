"use client";

import { Generadores } from "../utils/StructuresData";
import styles from "./BuildingPanels.module.css";

export default function BuildingDetails({
  buildingId,
  state,
  onAssignVillager,
  onRemoveVillager,
  onUpgradeExtraction,

  allGenerators,
}: {
  buildingId: number;
  state: boolean;
  onAssignVillager: (bId: number) => void;
  onRemoveVillager: (bId: number) => void;
  onUpgradeExtraction: (bId: number) => void;
  allGenerators: Generadores[];
}) {
  if (!state) return null;

  // Siempre busca el edificio más actualizado del array
  const generador = allGenerators.find(g => g.id === buildingId);
  if (!generador) return null; 

  const isFull = generador.obreros >= generador.maxObreros;
  const progress = (generador.obreros / generador.maxObreros) * 100;

  return (
    <div className={styles.panel}>
      <h2 className={styles.header}>{generador.name}</h2>
      <div className={styles.body}>
        <div className={styles.stats}>
          <p>
            Produccion: <span className={styles.statStrong}>{generador.produccion_hora}/hora</span>
          </p>
          <p>
            Obreros: <span className={styles.statStrong}>{generador.obreros} / {generador.maxObreros}</span>
          </p>
        </div>

        <progress className={styles.progressNative} value={progress} max={100} />

        <div className={styles.stack}>
          <button
            disabled={isFull}
            className={`${styles.button} ${styles.buttonPrimary}`}
            onClick={() => onAssignVillager(buildingId)}
          >
            {isFull ? "Capacidad completa" : "Asignar aldeano"}
          </button>

          {generador.obreros > 0 && (
            <button
              className={`${styles.button} ${styles.buttonWarn}`}
              onClick={() => onRemoveVillager(generador.id)}
            >
              Quitar aldeano
            </button>
          )}

          <button
            className={`${styles.button} ${styles.buttonAccent}`}
            onClick={() => onUpgradeExtraction(generador.id)}
          >
            Mejorar extraccion (200 dinero, 60 madera, 40 piedra)
          </button>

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
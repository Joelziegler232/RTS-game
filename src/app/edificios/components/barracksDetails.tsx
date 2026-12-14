"use client";

import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { ProgressBar } from "@/components/ui-medieval/ProgressBar";
import { Structure } from "../utils/StructuresData";
import { SidePanel } from "./SidePanel";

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

  const training = trainingData?.id === buildingId ? trainingData : null;

  return (
    <SidePanel title="Cuartel">
      <p className="mb-3">Cada soldado cuesta 30 de comida y un aldeano libre.</p>
      <div className="grid gap-2">
        <MedievalButton disabled={training !== null} onClick={() => onTrainSoldier(buildingId)}>
          {training ? "Entrenando..." : "Entrenar soldado"}
        </MedievalButton>
        {training && <ProgressBar value={training.progress} label="Entrenamiento" />}
        {playerLevel >= 3 && (
          <MedievalButton variant="danger" onClick={onSearchBattle}>Buscar batalla</MedievalButton>
        )}
      </div>
    </SidePanel>
  );
}

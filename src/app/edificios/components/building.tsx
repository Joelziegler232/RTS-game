"use client";

import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { ProgressBar } from "@/components/ui-medieval/ProgressBar";
import { Generadores, structures } from "../utils/StructuresData";
import { SidePanel } from "./SidePanel";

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

  // La base guarda el tipo, no el nombre
  const name = structures.find(s => s.type === generador.type)?.name ?? "Edificio";
  const isFull = generador.obreros >= generador.maxObreros;

  return (
    <SidePanel title={name}>
      <p>Producción base: <strong>{generador.produccion_hora} por hora</strong></p>
      <p className="mb-2">Aldeanos trabajando: <strong>{generador.obreros} de {generador.maxObreros}</strong></p>
      <ProgressBar value={(generador.obreros / generador.maxObreros) * 100} label="Puestos ocupados" />

      <div className="mt-4 grid gap-2">
        <MedievalButton disabled={isFull} onClick={() => onAssignVillager(buildingId)}>
          {isFull ? "Puestos completos" : "Asignar aldeano"}
        </MedievalButton>
        {generador.obreros > 0 && (
          <MedievalButton variant="secondary" onClick={() => onRemoveVillager(generador.id)}>
            Quitar aldeano
          </MedievalButton>
        )}
        <MedievalButton variant="secondary" onClick={() => onUpgradeExtraction(generador.id)}>
          Mejorar producción
        </MedievalButton>
        <p className="text-center text-sm">La mejora cuesta 200 de dinero, 60 de madera y 40 de piedra.</p>
      </div>
    </SidePanel>
  );
}

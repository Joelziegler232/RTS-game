"use client";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Modal } from "@/components/ui-medieval/Modal";
import { BUILDING_SPRITES } from "../utils/sprites";

export default function BattleModal({
  open,
  onClose,
  enemy,
  onAttack,
  loading = false,
  onSearchAgain,
}: {
  open: boolean;
  onClose: () => void;
  enemy: any | null;
  onAttack: () => Promise<void>;
  loading?: boolean;
  onSearchAgain: () => void;
}) {
  if (!enemy) return null;

  return (
    <Modal open={open} title="Rival encontrado" onClose={onClose} className="max-w-md">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BUILDING_SPRITES.barracks} alt="" className="mx-auto h-28 w-28 object-contain" />
        <h3 className="mt-2 break-words text-2xl font-bold">{enemy.name}</h3>
        <p className="mt-1 text-lg">
          Nivel <strong>{enemy.level}</strong> · <strong>{enemy.soldiers}</strong> {enemy.soldiers === 1 ? "soldado" : "soldados"}
        </p>
        <p className="mt-2">Vas a atacar con todos tus soldados.</p>
        <div className="mt-5 grid gap-2">
          <MedievalButton variant="danger" onClick={onAttack} disabled={loading}>
            {loading ? "Atacando..." : "Atacar"}
          </MedievalButton>
          <MedievalButton variant="secondary" disabled={loading} onClick={onSearchAgain}>Buscar otro rival</MedievalButton>
        </div>
      </div>
    </Modal>
  );
}

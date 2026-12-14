"use client";
import { useEffect, useState } from "react";
import Confetti from "react-confetti";
import { useReducedMotion } from "framer-motion";
import { MedievalButton } from "@/components/ui-medieval/MedievalButton";
import { Modal } from "@/components/ui-medieval/Modal";
import { LootList } from "./LootList";

export default function BattleResultModal({
  open,
  report,
  onClose,
}: {
  open: boolean;
  report: any;
  onClose: () => void;
}) {
  const [showConfetti, setShowConfetti] = useState(false);
  const reduceMotion = useReducedMotion();
  const youWin = report?.attackerWins;

  useEffect(() => {
    if (open && youWin) {
      setShowConfetti(true);
      const audio = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-triumphant-bugle-2163.mp3");
      audio.volume = 0.8;
      audio.play().catch(() => {});

      const timer = setTimeout(() => setShowConfetti(false), 10000);
      return () => clearTimeout(timer);
    }
  }, [open, youWin]);

  if (!open || !report) return null;

  return (
    <>
      {showConfetti && youWin && !reduceMotion && (
        <Confetti
          width={window.innerWidth}
          height={window.innerHeight}
          style={{ zIndex: 2100 }}
          recycle={false}
          numberOfPieces={350}
          gravity={0.12}
          colors={["#d9a441", "#efc268", "#9b2d20", "#f0e0bd", "#4d6b35"]}
        />
      )}
      <Modal open={open} title={youWin ? "¡Victoria!" : "Derrota"} onClose={onClose} className="max-w-md">
        <div className="text-center text-lg">
          <p className="text-xl font-bold">
            {youWin ? "Tus soldados vuelven con el botín." : "El rival resistió tu ataque."}
          </p>
          <p className="mt-2">Soldados perdidos: <strong>{report.attacker?.losses || 0}</strong></p>
          <p>Bajas del rival: <strong>{report.defender?.losses || 0}</strong></p>
          {youWin && <LootList title="Botín" loot={report.loot ?? {}} />}
          <MedievalButton onClick={onClose} className="mt-5 w-full">Volver a la aldea</MedievalButton>
        </div>
      </Modal>
    </>
  );
}

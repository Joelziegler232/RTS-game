import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Modal } from '@/components/ui-medieval/Modal';
import { LootList } from './LootList';

export function AttackAlert({ open, attack, onClose }: { open: boolean; attack: any | null; onClose: () => void }) {
  if (!attack) return null;
  const attacker = attack.attackerName || 'Un enemigo';

  return (
    <Modal open={open} title={attack.attackerWins ? 'Te atacaron' : 'Ataque rechazado'} onClose={onClose} className="max-w-md">
      <div className="text-center text-lg">
        {attack.attackerWins ? (
          <>
            <p><strong className="break-words">{attacker}</strong> saqueó tu aldea.</p>
            <p>Soldados perdidos: <strong>{attack.losses}</strong></p>
            <LootList title="Te robaron" loot={attack.stolenResources ?? {}} />
          </>
        ) : (
          <p>Tus soldados defendieron la aldea del ataque de <strong className="break-words">{attacker}</strong>.</p>
        )}
        <MedievalButton onClick={onClose} className="mt-5 w-full">Entendido</MedievalButton>
      </div>
    </Modal>
  );
}

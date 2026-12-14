"use client";
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { Notice } from '@/components/ui-medieval/Notice';

/** Crea una aldea de invitado y entra al juego. */
export function DemoButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const start = async () => {
    setLoading(true);
    setError('');
    const result = await signIn('guest', { redirect: false }).catch(() => undefined);
    if (result?.ok) return router.push('/edificios');
    setError(result?.error || 'No se pudo crear la demo. Probá de nuevo.');
    setLoading(false);
  };

  return (
    <>
      <MedievalButton onClick={start} disabled={loading}>{loading ? 'Preparando tu aldea...' : 'Probar demo'}</MedievalButton>
      {error && <div className="order-last w-full"><Notice type="error">{error}</Notice></div>}
    </>
  );
}

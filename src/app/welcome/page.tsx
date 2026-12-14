"use client";
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useEffect } from 'react';
import { buttonClass, MedievalButton } from '@/components/ui-medieval/MedievalButton';
import { GAME_NAME } from '@/lib/game';
import { VillageScene } from '../components/VillageScene';

export default function WelcomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirigir a /login si no está autenticado
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  if (status === 'loading') return <p className="app-shell text-center">Cargando...</p>;
  if (!session) return null;

  const name = session.user?.name || 'Jugador';

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <VillageScene />
      <div className="panel-wood relative w-full max-w-md !p-3">
        <div className="surface-parchment px-6 py-8 text-center">
          <p className="font-display font-bold text-heraldic">{GAME_NAME}</p>
          {session.user?.profilePicture ? (
            <Image
              src={session.user.profilePicture}
              alt="Foto de perfil"
              width={96}
              height={96}
              className="mx-auto my-4 h-24 w-24 rounded-full border-4 border-gold object-cover"
            />
          ) : (
            <div aria-hidden className="mx-auto my-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-gold bg-wood font-display text-4xl font-bold text-gold">
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <h1 className="break-words text-2xl font-bold">¡Hola, {name}!</h1>
          <p className="mt-2 text-lg">Tu aldea te espera.</p>
          <div className="mt-6 grid gap-3 text-lg">
            <Link href="/edificios" className={buttonClass('primary')}>Ir a jugar</Link>
            <Link href="/panel" className={buttonClass('secondary')}>Ver perfil</Link>
            <MedievalButton variant="danger" onClick={() => signOut({ callbackUrl: '/login' })}>Cerrar sesión</MedievalButton>
          </div>
        </div>
      </div>
    </main>
  );
}

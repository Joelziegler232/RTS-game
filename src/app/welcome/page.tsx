
"use client";
import { useSession, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useEffect } from 'react';

export default function WelcomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirigir a /login si no está autenticado
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  const handleSignOut = () => {
    signOut({ callbackUrl: '/login' });
  };

  if (status === 'loading') {
    return <p className="text-white text-center">Cargando...</p>;
  }

  if (!session) {
    return null; 
  }

  return (
    <main className="app-shell flex flex-col items-center justify-center">
      <section className="app-auth-card app-slide-up text-center">
        <h1 className="app-title mb-2">Bienvenido a RTS Game</h1>
        <p className="app-subtitle mb-6">Gestiona recursos, expande tu base y domina el mapa.</p>
      <div className="flex flex-col items-center text-center text-teal-950">
        {/* Foto de perfil */}
        <div className="mb-4">
          {session.user?.profilePicture ? (
            <Image
              src={session.user.profilePicture}
              alt="Foto de perfil"
              width={96}
              height={96}
              className="h-24 w-24 rounded-full border-2 border-teal-700/25 object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-teal-700/25 bg-white/60 text-teal-700">
              Sin imagen
            </div>
          )}
        </div>
        <p className="mb-5 text-2xl">Hola, {session.user?.name || 'Usuario'}!</p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/edificios"
            className="rounded-xl bg-gradient-to-b from-teal-600 to-teal-700 px-4 py-2 text-lg font-semibold text-white shadow-md hover:from-teal-700 hover:to-teal-800"
          >
            Ir a jugar
          </Link>
          <Link
            href="/panel"
            className="rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 px-4 py-2 text-lg font-semibold text-white shadow-md hover:from-amber-600 hover:to-amber-700"
          >
            Ver perfil
          </Link>
        </div>
        <button
          className="app-btn-danger mt-4 text-lg"
          onClick={handleSignOut}
        >
          Cerrar sesión
        </button>
        
      </div>
      </section>
    </main>
  );
}
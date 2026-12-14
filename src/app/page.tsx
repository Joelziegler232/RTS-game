// src/page.tsx
"use client";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    console.log(
      '%cEl maldito game😈',
      'color: red; font-size: 20px; font-weight: bold;'
    );

    const timer = setTimeout(() => {
      router.push('/welcome');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <main className="app-shell flex items-center justify-center">
      <section className="app-surface app-fade-in mx-auto w-full max-w-2xl p-8 text-center md:p-12">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-teal-800">RTS Game</p>
        <h1 className="app-title mb-3 text-4xl md:text-5xl">Preparando tu reino</h1>
        <p className="app-subtitle mb-8">Cargando mapa, unidades y recursos iniciales.</p>
        <div className="mx-auto h-2.5 w-64 overflow-hidden rounded-full bg-teal-100">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-teal-600 to-amber-500" />
        </div>
        <p className="mt-5 text-sm text-teal-900">Ingresando a la base central...</p>
      </section>
    </main>
  );
}
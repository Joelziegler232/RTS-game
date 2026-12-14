"use client";
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { buttonClass } from '@/components/ui-medieval/MedievalButton';
import { Panel } from '@/components/ui-medieval/Panel';
import { GAME_NAME, GAME_TAGLINE, REPOSITORY_URL } from '@/lib/game';
import { DemoButton } from './components/DemoButton';
import { VillageScene } from './components/VillageScene';
import { BUILDING_SPRITES } from './edificios/utils/sprites';

const FEATURES = [
  { image: BUILDING_SPRITES.ayuntamiento, title: 'Construí', text: 'Levantá casas, minas y molinos, y asigná aldeanos para producir recursos.' },
  { image: BUILDING_SPRITES.mercado, title: 'Comerciá', text: 'Publicá ofertas en el mercado e intercambiá recursos con otros jugadores.' },
  { image: BUILDING_SPRITES.barracks, title: 'Batallá', text: 'Entrená soldados, explorá las aldeas cercanas y saqueá a tus rivales.' },
];

export default function Home() {
  const { status } = useSession();

  return (
    <main>
      <section className="relative flex min-h-[88dvh] items-center justify-center px-4 py-12">
        <VillageScene />
        <div className="panel-wood app-fade-in relative w-full max-w-xl !p-3">
          <div className="surface-parchment px-5 py-9 text-center sm:px-10">
            <h1 className="text-4xl font-bold sm:text-5xl">{GAME_NAME}</h1>
            <p className="mx-auto mt-4 max-w-md text-lg sm:text-xl">{GAME_TAGLINE}</p>
            <div className="mt-7 flex min-h-[48px] flex-wrap justify-center gap-3 text-lg">
              {status === 'authenticated' && (
                <Link href="/edificios" className={buttonClass('primary', 'min-w-[180px]')}>Jugar</Link>
              )}
              {status === 'unauthenticated' && (
                <>
                  <DemoButton />
                  <Link href="/login" className={buttonClass('secondary')}>Iniciar sesión</Link>
                </>
              )}
            </div>
            {status === 'unauthenticated' && <p className="mt-3">La demo no pide datos y se borra sola a las 24 horas.</p>}
          </div>
        </div>
      </section>

      <section aria-label="Qué podés hacer" className="mx-auto grid max-w-5xl gap-5 px-4 py-12 md:grid-cols-3">
        {FEATURES.map(({ image, title, text }) => (
          <Panel key={title} title={title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="mx-auto h-28 w-28 object-contain" />
            <p className="mt-3 text-center text-lg">{text}</p>
          </Panel>
        ))}
      </section>

      <footer className="pb-10 text-center">
        <a href={REPOSITORY_URL} className="app-link-inline">Ver el código en GitHub</a>
      </footer>
    </main>
  );
}

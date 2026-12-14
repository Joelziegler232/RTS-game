import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClass } from './MedievalButton';

interface Props {
  title: string;
  image?: string;
  back: { href: string; label: string };
  actions?: ReactNode;
  children: ReactNode;
}

/** Encabezado y ancho comunes de las pantallas fuera del mapa. */
export function PageShell({ title, image, back, actions, children }: Props) {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-3 py-5 sm:px-6 sm:py-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="h-14 w-14 object-contain sm:h-16 sm:w-16" />}
          <h1 className="text-2xl font-bold text-gold sm:text-4xl">{title}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions}
          <Link href={back.href} className={buttonClass('secondary')}>{back.label}</Link>
        </div>
      </header>
      {children}
    </main>
  );
}

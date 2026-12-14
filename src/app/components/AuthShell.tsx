import Link from 'next/link';
import type { ReactNode } from 'react';
import { GAME_NAME } from '@/lib/game';
import { VillageScene } from './VillageScene';

/** Marco común de las pantallas de cuenta, con la aldea de fondo. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <VillageScene />
      <div className="panel-wood relative w-full max-w-md !p-3">
        <div className="surface-parchment px-5 py-7 sm:px-7">
          <Link href="/" className="block text-center font-display font-bold text-heraldic hover:underline">{GAME_NAME}</Link>
          <h1 className="mt-1 text-center text-2xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-center">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </main>
  );
}

export const authLinkClass = 'font-bold text-heraldic underline underline-offset-4';

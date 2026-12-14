import type { ReactNode } from 'react';
import { Panel } from '@/components/ui-medieval/Panel';

/** Panel lateral de un edificio del mapa. */
export function SidePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="fixed inset-x-2 bottom-32 z-[1100] max-h-[50dvh] overflow-y-auto sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-24 sm:max-h-[75dvh] sm:w-80">
      <Panel title={title} onClose={() => window.dispatchEvent(new CustomEvent('closeBuildingMenu'))}>
        {children}
      </Panel>
    </div>
  );
}

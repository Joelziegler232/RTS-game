import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  title?: ReactNode;
  onClose?: () => void;
  className?: string;
  children: ReactNode;
}

/** Marco de madera con el contenido sobre pergamino. */
export function Panel({ title, onClose, className = '', children }: Props) {
  return (
    <section className={`panel-wood flex flex-col ${className}`}>
      {(title || onClose) && (
        <header className="flex items-center justify-between gap-3 px-2 pb-2 pt-1">
          <h2 className="text-lg font-bold text-gold sm:text-xl">{title}</h2>
          {onClose && (
            <button type="button" aria-label="Cerrar" onClick={onClose} className="rounded p-1.5 text-parchment hover:bg-black/30">
              <X aria-hidden className="h-5 w-5" />
            </button>
          )}
        </header>
      )}
      <div className="surface-parchment flex-1 p-4">{children}</div>
    </section>
  );
}

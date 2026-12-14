import type { ReactNode } from 'react';

/** Resultado de una acción. Los errores se anuncian enseguida a lectores de pantalla. */
export function Notice({ type, children }: { type: 'error' | 'success'; children: ReactNode }) {
  return (
    <p
      role={type === 'error' ? 'alert' : 'status'}
      className={`rounded-md px-3 py-2 font-bold text-white ${type === 'error' ? 'bg-heraldic' : 'bg-forest'}`}
    >
      {children}
    </p>
  );
}

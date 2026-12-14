export const dynamic = 'force-dynamic';  

import { Suspense } from 'react';
import UnlockAccount from './UnlockAccountClient';

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="app-shell text-center">Cargando...</p>}>
      <UnlockAccount />
    </Suspense>
  );
}
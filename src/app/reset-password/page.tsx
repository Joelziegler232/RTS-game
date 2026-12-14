// app/reset-password/page.tsx
export const dynamic = 'force-dynamic';   

import { Suspense } from 'react';
import ResetPassword from './ResetPasswordClient';

interface PageProps {
  searchParams: Promise<{ token?: string }>;  
}

export default function Page() {
  return (
    <Suspense fallback={<p className="app-shell text-center">Cargando...</p>}>
      <ResetPassword />
    </Suspense>
  );
}
import Link from 'next/link';
import { useSession } from 'next-auth/react';

function Navbar() {
  // Obtener la sesión del usuario
  const { data: session } = useSession();

  return (
    <nav className='border-b border-teal-800/10 bg-white/75 p-4 backdrop-blur-md'>
      <div className='container mx-auto flex items-center justify-between'>
        {/* Enlace al inicio */}
        <Link href="/" className='text-xl font-bold tracking-tight text-teal-900'>
          RTS
        </Link>

        {/* Menú de navegación */}
        <ul className='flex gap-x-2'>
          {/* Si no hay sesión → mostrar Login y Register */}
          {!session && (
            <>
              <li>
                <Link href="/login" className='rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800'>
                  Login
                </Link>
              </li>
              <li>
                <Link href="/register" className='rounded-lg bg-amber-500 px-4 py-2 font-medium text-white hover:bg-amber-600'>
                  Register
                </Link>
              </li>
            </>
          )}

          {/* Botón Home siempre visible */}
          <li>
            <Link href="/welcome" className='rounded-lg bg-white px-4 py-2 font-medium text-teal-900 ring-1 ring-teal-700/25 hover:bg-teal-50'>
              Home
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;
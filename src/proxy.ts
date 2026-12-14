
import { default as proxy } from 'next-auth/middleware';

export default proxy;

// Configuración para proteger las rutas
export const config = {
  matcher: ['/welcome', "/edificios/:path*", "/panel/:path*", "/mercado/:path*", "/nearby/:path*"]
};

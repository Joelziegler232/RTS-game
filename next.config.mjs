/** @type {import('next').NextConfig} */
const nextConfig = {
  // En desarrollo, el botón de Next tapaba "Construir"
  devIndicators: false,
  // Que Next no genere AGENTS.md al arrancar
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    // Las fotos ya vienen livianas de Cloudinary, y así no se expone /_next/image
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/dsysfsm2o/image/upload/**', // Específico para tu cuenta de Cloudinary
      },
    ],
  },
};

export default nextConfig;
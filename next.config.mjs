/** @type {import('next').NextConfig} */
const nextConfig = {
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
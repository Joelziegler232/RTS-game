const PORT = 3000;

/** Variables para desarrollar sin tocar la base, las imágenes ni el correo reales. */
export function buildLocalEnv(baseEnv, mongoUri) {
  const url = new URL(mongoUri);
  if (url.protocol !== 'mongodb:' || url.hostname !== '127.0.0.1') {
    throw new Error('La base de desarrollo tiene que estar en 127.0.0.1');
  }
  const site = `http://localhost:${PORT}`;
  return {
    ...baseEnv,
    MONGODB_URI: mongoUri,
    NEXTAUTH_URL: site,
    NEXT_PUBLIC_BASE_URL: site,
    NEXTAUTH_SECRET: 'solo-para-desarrollo-local',
    CLOUDINARY_CLOUD_NAME: 'local-disabled',
    CLOUDINARY_API_KEY: 'local-disabled',
    CLOUDINARY_API_SECRET: 'local-disabled',
    EMAIL_SERVER_HOST: '127.0.0.1',
    EMAIL_SERVER_PORT: '1025',
    EMAIL_SERVER_USER: 'local',
    EMAIL_SERVER_PASSWORD: 'local',
    EMAIL_FROM: 'local@example.test',
  };
}

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildLocalEnv } from './dev-env.mjs';

const LOCAL = 'mongodb://127.0.0.1:5000/rts';

describe('buildLocalEnv', () => {
  it('reemplaza los servicios reales por valores locales', () => {
    const env = buildLocalEnv({ MONGODB_URI: 'mongodb+srv://real', PATH: 'x' }, LOCAL);
    expect(env.MONGODB_URI).toBe(LOCAL);
    expect(env.NEXTAUTH_URL).toBe('http://localhost:3000');
    expect(env.CLOUDINARY_API_KEY).toBe('local-disabled');
    expect(env.EMAIL_SERVER_HOST).toBe('127.0.0.1');
    expect(env.PATH).toBe('x');
  });

  it('rechaza una base que no es local', () => {
    expect(() => buildLocalEnv({}, 'mongodb+srv://real')).toThrow();
    expect(() => buildLocalEnv({}, 'mongodb://127.0.0.1.example.com/rts')).toThrow();
  });

  it('define todas las variables de .env.example', () => {
    const names = readFileSync('.env.example', 'utf8').match(/^[A-Z_]+(?==)/gm);
    expect(names.length).toBeGreaterThan(0);
    const env = buildLocalEnv({}, LOCAL);
    for (const name of names) expect(env[name], name).toBeTruthy();
  });
});

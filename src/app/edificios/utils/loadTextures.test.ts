import { expect, it } from 'vitest';
import { loadTextures } from './loadTextures';

it('devuelve las imágenes que cargaron aunque una falle', async () => {
  const load = async (url: string) => {
    if (url === '/rota.webp') throw new Error('404');
    return `textura de ${url}`;
  };
  const result = await loadTextures({ tree: '/arbol.webp', gold: '/rota.webp' }, load);
  expect(result).toEqual({ tree: 'textura de /arbol.webp' });
});

/** Carga varias imágenes; si una falla, devuelve igual las demás. */
export async function loadTextures<K extends string, T>(
  sources: Readonly<Record<K, string>>,
  load: (url: string) => Promise<T>,
): Promise<Partial<Record<K, T>>> {
  const entries = Object.entries(sources) as [K, string][];
  const results = await Promise.allSettled(entries.map(([, url]) => load(url)));
  const loaded: Partial<Record<K, T>> = {};
  results.forEach((result, index) => {
    const [key, url] = entries[index];
    if (result.status === 'fulfilled') loaded[key] = result.value;
    else console.error(`No se pudo cargar ${url}`);
  });
  return loaded;
}

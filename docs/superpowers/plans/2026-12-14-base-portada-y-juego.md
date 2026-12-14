# Base visual, portada y pantalla de juego: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dejar la portada y la pantalla de juego con el estilo medieval, los dibujos nuevos y una base local segura para desarrollar.

**Architecture:** Componentes propios en `src/components/ui-medieval/` sobre Tailwind y variables CSS. Los datos de recursos e imágenes viven en módulos compartidos. El juego conserva su lógica y sus llamadas al servidor; cambia lo que se muestra.

**Tech Stack:** Next.js 14.2, React 18, Tailwind 3, three.js, react-hot-toast, lucide-react; para desarrollo, vitest, Testing Library, mongodb-memory-server y sharp.

**Spec:** `docs/superpowers/specs/2026-12-14-rediseno-medieval-design.md`

Este plan cubre las etapas 1 y 2. Siguen otros dos: (a) mercado, aldeas
cercanas, visita, mensajes, perfil y cuentas; (b) demo, servidor y README.
Hasta el plan (b), "Probar demo" no se muestra en la portada.

## Global Constraints

- Nunca conectarse a la base de `.env.local`, ni a su Cloudinary o su correo. No modificar ni mostrar ese archivo.
- No cambiar costos, producción, niveles ni fórmulas de batalla.
- Conservar las funciones de marzo: aldeas cercanas, visitas, ataques múltiples, mensajes privados, órdenes abiertas y mejoras.
- Colores: `#1c130d`, `#3a2618`, `#f0e0bd`, `#2b1b10`, `#d9a441`, `#9b2d20`, `#4d6b35`.
- Títulos en Cinzel; texto en Alegreya Sans. Textos en español con tildes; `<html lang="es">`.
- Contraste mínimo 4.5:1, foco visible y respeto por `prefers-reduced-motion`.
- Nombre del juego solo en `src/lib/game.ts`: "Tierras del Rey".
- Commits locales en `rediseno-medieval`. No hacer push.

## Review Focus

1. Clic en un panel que está encima del mapa: no debe activar el edificio de atrás (Tarea 5).
2. Recursos en cero, con decimales o muy grandes: se muestran enteros y con separador de miles (Tarea 3).
3. Recurso ausente en los datos del jugador: cuenta como 0 y no rompe la pantalla (Tarea 3).
4. Una imagen que no carga: el resto del mapa se dibuja igual (Tarea 5).
5. Nombre de jugador de 50 caracteres: se recorta sin empujar los recursos (Tarea 6).

---

### Task 1: Entorno local y capturas de "antes"

**Files:** Create `scripts/dev-local.mjs`, `scripts/dev-env.mjs`, `scripts/dev-env.test.mjs`, `vitest.config.mts`, `.env.example`, `docs/capturas/antes/`. Modify `package.json`.

**Interfaces:** Produces `buildLocalEnv(baseEnv, mongoUri): Record<string,string>`; comandos `npm run dev:local` y `npm test`.

- [ ] Instalar como dependencias de desarrollo `vitest`, `jsdom`, `@testing-library/react`, `mongodb-memory-server` y `sharp`.
- [ ] Escribir la prueba:

```js
const env = buildLocalEnv({ MONGODB_URI: 'mongodb+srv://real', PATH: 'x' }, 'mongodb://127.0.0.1:5000/rts');
expect(env.MONGODB_URI).toBe('mongodb://127.0.0.1:5000/rts');
expect(env.NEXTAUTH_URL).toBe('http://localhost:3000');
expect(env.CLOUDINARY_API_KEY).toBe('local-disabled');
expect(env.EMAIL_SERVER_HOST).toBe('127.0.0.1');
expect(env.PATH).toBe('x');
expect(() => buildLocalEnv({}, 'mongodb+srv://real')).toThrow();
```

- [ ] Correr `npm test`; debe fallar porque falta la función.
- [ ] Implementar `buildLocalEnv`, que define todas las variables de `.env.example` (las del proceso tienen prioridad sobre `.env.local`) y rechaza una base que no sea `127.0.0.1`.
- [ ] Implementar `dev-local.mjs`: inicia la base temporal, carga un jugador de ejemplo con aldea y seis rivales, y ejecuta `next dev`. Al cerrar, detiene ambos.
- [ ] Correr `npm test`; debe pasar. Abrir el juego con `npm run dev:local` e iniciar sesión con el jugador de ejemplo.
- [ ] Guardar capturas de inicio, login, juego, mercado y aldeas cercanas en `docs/capturas/antes/`.
- [ ] Commit: `Agregar entorno local con base temporal`.

### Task 2: Dibujos nuevos

**Files:** Create `scripts/build-sprites.mjs`, `public/sprites/*.webp`, `public/sprites/LICENCIA.txt`, `src/app/edificios/utils/sprites.ts`, `src/app/edificios/utils/sprites.test.ts`.

**Interfaces:** Produces `BUILDING_SPRITES: Record<Structure['type'], string>`, `UNIT_SPRITES: Record<'villager'|'soldier', string>`, `TERRAIN_SPRITES: Record<'grass'|'sand'|'water', string>`, `OBJECT_SPRITES: Record<'tree'|'palm'|'gold'|'stone'|'berry', string>`.

- [ ] Escribir la prueba: cada ruta de los cuatro mapas existe en `public/`, pesa menos de 100 KB y los nueve edificios usan imágenes distintas.
- [ ] Correr `npm test`; debe fallar.
- [ ] Elegir piezas del pack de Kenney para cada entrada y exportarlas a WebP, de 256 px como máximo, con `build-sprites.mjs`. Lo que falte se compone con piezas del pack o se dibuja en SVG con el mismo trazo.
- [ ] Copiar la licencia del pack y revisar todas las piezas juntas en una hoja de contacto.
- [ ] Correr `npm test`; debe pasar. Commit: `Agregar dibujos con licencia CC0`.

### Task 3: Estilo y componentes comunes

**Files:** Create `src/lib/game.ts`, `src/lib/resources.ts`, `src/lib/resources.test.ts`, `src/components/ui-medieval/{Panel,MedievalButton,ResourceBadge,CostList,Modal,Field}.tsx`, `src/components/ui-medieval/ui.test.tsx`. Modify `src/app/globals.css`, `src/app/layout.tsx`, `src/app/Providers.tsx`, `tailwind.config.ts`. Delete `tailwind.config.js`, `postcss.config.mjs`.

**Interfaces:** Produces:
- `type ResourceKey = 'lumber'|'food'|'stone'|'gold'|'money'`; `RESOURCE_LABELS: Record<ResourceKey, string>`
- `type ResourceAmounts = Partial<Record<ResourceKey, number>>`
- `formatAmount(n: number | undefined): string`; `missingResources(cost: ResourceAmounts, owned: ResourceAmounts): ResourceKey[]`
- `<Panel title? onClose?>`, `<MedievalButton variant="primary"|"secondary"|"danger">`, `<ResourceBadge resource amount>`, `<CostList cost owned>`, `<Modal open title onClose>`, `<Field label id ...inputProps>`

- [ ] Escribir las pruebas:

```ts
expect(formatAmount(1234567.9)).toBe('1.234.567');
expect(formatAmount(undefined)).toBe('0');
expect(missingResources({ lumber: 50, money: 100 }, { lumber: 49.9 })).toEqual(['lumber', 'money']);
expect(missingResources({}, {})).toEqual([]);
```

  Además: `CostList` marca lo faltante con texto accesible "no alcanza", no solo con color; `Modal` se cierra con Escape y devuelve el foco.
- [ ] Correr `npm test`; debe fallar.
- [ ] Implementar módulos, componentes, colores y tipografías. Montar `<Toaster>` en `Providers`. Mantener las clases `app-*` que usan las pantallas del plan (a), con los colores nuevos.
- [ ] Correr `npm test` y `npx tsc --noEmit`; deben pasar. Commit: `Agregar estilo y componentes medievales`.

### Task 4: Portada

**Files:** Create `src/app/components/VillageScene.tsx`. Modify `src/app/page.tsx`, `src/app/welcome/page.tsx`. Test `src/app/page.test.tsx`.

**Interfaces:** Consumes `game.ts`, `sprites.ts`, `MedievalButton`, `Panel`.

- [ ] Escribir las pruebas: sin sesión se ven el nombre y el enlace "Iniciar sesión" a `/login`; con sesión, "Jugar" a `/edificios`; no hay redirección automática.
- [ ] Correr `npm test`; debe fallar.
- [ ] Implementar la portada: escena de aldea, frase "Construí tu aldea, entrená tu ejército y conquistá a tus vecinos.", tres funciones (construir, comerciar, batallar) y enlace al repositorio.
- [ ] Correr `npm test`; debe pasar. Revisar en escritorio y a 375 px. Commit: `Agregar portada`.

### Task 5: Mapa y avisos

**Files:** Create `src/app/edificios/utils/mapEvents.ts`, `src/app/edificios/utils/mapEvents.test.ts`, `src/app/edificios/utils/loadTextures.ts`, `src/app/edificios/utils/loadTextures.test.ts`. Modify `mapBuildings.tsx`, `units/units.tsx`, `utils/StructuresData.tsx`, y los `alert()` de `src/app/edificios/`.

**Interfaces:** Produces `isMapEvent(event: Event, canvas: HTMLElement | null): boolean`; `loadTextures<K extends string>(sources: Record<K, string>, load: (url: string) => Promise<T>): Promise<Partial<Record<K, T>>>`.

- [ ] Escribir las pruebas: `isMapEvent` es verdadero solo si el evento nace en el canvas; `loadTextures` devuelve las que cargaron aunque una falle.
- [ ] Correr `npm test`; debe fallar.
- [ ] Implementar ambas y usarlas. Bajar el terreno de 100 a 48 px por casilla, suavizar la cuadrícula y quitar los `console.log` del mapa.
- [ ] Cambiar cada `alert()` de la carpeta por `toast.error`, con tildes y mensajes claros.
- [ ] Correr `npm test`; debe pasar. Comprobar en el navegador construir, arrastrar, zoom y abrir edificios. Commit: `Renovar mapa y avisos del juego`.

### Task 6: Barra, construcción y paneles

**Files:** Create `src/app/edificios/components/Hud.tsx`, `Hud.test.tsx`, `buildDrawer.test.tsx`. Modify `page.tsx`, `page.module.css`, `buildDrawer.tsx`, `building.tsx`, `barracksDetails.tsx`, `creacionMenu.tsx`, `progressbar.tsx`, `BattleModal.tsx`, `BattleResultModal.tsx`, `MessageIcon.tsx`.

**Interfaces:** Consumes los componentes de la Tarea 3. Produces `<Hud name picture level resources population populationCap soldiers freeVillagers onProfile>`.

- [ ] Escribir las pruebas: `Hud` muestra los cinco recursos con nombre accesible y recorta un nombre de 50 caracteres; el menú de construir muestra los bloqueados con "Nivel N", marca lo que no alcanza y deshabilita "Construir" en ese caso.
- [ ] Correr `npm test`; debe fallar.
- [ ] Implementar la barra según el esquema del diseño y pasar todos los paneles al marco común. Quitar Material UI de estos archivos.
- [ ] Correr `npm test`, `npx tsc --noEmit` y `npm run build`; deben pasar.
- [ ] Recorrer en el navegador: construir, asignar aldeano, mejorar, crear aldeano, entrenar, buscar rival, atacar y ver el resultado. Repetir los menús a 375 px.
- [ ] Desinstalar `@mui/material`, `@emotion/react` y `@emotion/styled` si ya nadie los usa. Borrar las imágenes viejas sin referencias.
- [ ] Guardar capturas en `docs/capturas/despues/`. Commit: `Renovar pantalla de juego`.

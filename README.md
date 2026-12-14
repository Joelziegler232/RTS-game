# Tierras del Rey

Juego de estrategia medieval para el navegador. Construís una aldea, juntás
recursos, entrenás soldados y atacás a tus vecinos.

Empezó en agosto de 2025 como proyecto universitario. En diciembre de 2026 se
renovó el diseño, se sumó una demo sin registro y se reforzó la seguridad del
servidor.

![Aldea con ayuntamiento, casa, molino, aserradero, mina y soldados](docs/capturas/despues/juego.jpg)

## Qué se puede hacer

- **Probar sin registrarse.** La demo crea una aldea ya empezada, con seis
  rivales de prueba. Se borra sola a las 24 horas.
- **Construir.** Nueve edificios que se desbloquean en cuatro niveles.
- **Producir.** Los aldeanos trabajan en aserraderos, molinos y minas, que se
  pueden mejorar.
- **Batallar.** Entrenás soldados, buscás un rival o atacás varias aldeas a la
  vez. Si ganás, te llevás parte de sus recursos.
- **Explorar.** Un mapa muestra las aldeas cercanas y se pueden visitar.
- **Comerciar.** Cambiás recursos en el mercado o publicás ofertas para otros
  jugadores.
- **Escribirse.** Mensajes para todos o privados, con recursos adjuntos.

| Construir | Aldeas cercanas |
| --- | --- |
| ![Menú con los edificios y sus costos](docs/capturas/despues/construir.jpg) | ![Mapa con las aldeas vecinas](docs/capturas/despues/aldeas-cercanas.jpg) |
| **Mercado** | **Visita** |
| ![Ofertas de otros jugadores](docs/capturas/despues/mercado.jpg) | ![Aldea de otro jugador](docs/capturas/despues/visita.jpg) |

Los menús se adaptan al celular. Para mover el mapa hace falta un mouse.

<img src="docs/capturas/despues/juego-celular.jpg" alt="El juego en un celular" width="260">

## Antes y después

| Antes | Después |
| --- | --- |
| ![Inicio anterior](docs/capturas/antes/inicio.jpg) | ![Inicio actual](docs/capturas/despues/inicio.jpg) |
| ![Juego anterior](docs/capturas/antes/juego.jpg) | ![Juego actual](docs/capturas/despues/juego.jpg) |
| ![Mercado anterior](docs/capturas/antes/mercado.jpg) | ![Mercado actual](docs/capturas/despues/mercado.jpg) |

## Tecnologías

- **Interfaz:** Next.js 16, React 19, TypeScript, Tailwind CSS y Framer Motion
- **Mapa:** Three.js, con terreno generado por ruido Perlin
- **Servidor:** rutas de Next.js, MongoDB con Mongoose y NextAuth
- **Servicios:** Cloudinary para las fotos y Nodemailer para los correos
- **Pruebas:** Vitest, Testing Library y una base MongoDB en memoria

## Cómo ejecutarlo

Hace falta Node.js 20.19 o más nuevo.

```bash
npm install
npm run dev:local
```

Abrí <http://localhost:3000> y elegí **Probar demo**. Este modo no necesita
configuración: usa una base temporal con datos de ejemplo, que se borra al
cerrarlo. La primera vez descarga MongoDB y puede demorar. Las fotos de perfil y
los correos no funcionan en este modo.

Para usar servicios propios, copiá `.env.example` como `.env.local`, completá
los valores y ejecutá `npm run dev`.

| Comando | Qué hace |
| --- | --- |
| `npm run dev:local` | Desarrollo con base temporal |
| `npm run dev` | Desarrollo con los datos de `.env.local` |
| `npm run build` y `npm start` | Versión de producción |
| `npm test` | Pruebas |
| `npm run lint` | Control del código |

## Cómo está organizado

```text
src/app/            pantallas
src/app/api/        rutas del servidor
src/app/edificios/  juego principal y mapa
src/app/libs/       reglas del servidor: invitados, recursos y ejército
src/app/models/     modelos de la base
src/components/     componentes medievales compartidos
src/lib/            recursos y aldea de ejemplo
scripts/            entorno local y armado de los dibujos
```

## Límite conocido

La producción de recursos se calcula en el navegador y el servidor confía en
ese total. El próximo paso sería calcularla en el servidor, para que no se
pueda alterar.

## Créditos

Dibujos basados en [Medieval RTS](https://kenney.nl/assets/medieval-rts) de
Kenney, con licencia CC0. Tipografías Cinzel y Alegreya Sans, de Google Fonts.

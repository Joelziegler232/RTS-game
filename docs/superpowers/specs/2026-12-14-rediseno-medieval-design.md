# Rediseño medieval y demo para portfolio

Estado: pendiente de aprobación.

## Para qué

Dejar el juego lindo y presentable para mostrarlo en un portfolio. Quien
entre tiene que entender qué es, probarlo en menos de un minuto sin
registrarse y ver un proyecto terminado.

## Objetivos

1. Un solo estilo medieval en todas las pantallas.
2. Portada que presente el juego, sin esperas.
3. Demo con un botón: cada visitante recibe una aldea propia ya empezada.
4. Carga liviana: `public/` pasa de unos 32 MB a menos de 3 MB.
5. README con capturas, funciones, tecnologías y cómo ejecutarlo.

## Qué no incluye

- Cambiar costos, producción, niveles o fórmulas de batalla.
- Rehacer el mapa 3D ni agregar sonido.
- Controles táctiles del mapa. Menús y pantallas se adaptan al celular, pero
  el mapa sigue pensado para mouse.
- Publicarlo en internet. Se deja listo; publicarlo se decide aparte.

## Qué lo haría fracasar

- Que se pierda alguna función de marzo (aldeas cercanas, visitas, ataques
  múltiples, mensajes privados, órdenes abiertas, mejoras).
- Que la decoración dificulte leer recursos o costos.
- Que un visitante de la demo afecte a jugadores reales.

## Estilo

| Uso | Color |
|---|---|
| Fondo, madera oscura | `#1c130d` |
| Paneles, madera | `#3a2618` |
| Superficie de lectura, pergamino | `#f0e0bd` |
| Texto sobre pergamino | `#2b1b10` |
| Dorado: bordes, títulos, acción principal | `#d9a441` |
| Rojo heráldico: ataque, peligro | `#9b2d20` |
| Verde bosque: éxito | `#4d6b35` |

- Títulos en Cinzel; texto y números en Alegreya Sans.
- Paneles de madera con borde dorado fino; formularios y textos sobre
  pergamino. Las texturas se hacen con CSS, sin imágenes pesadas.
- Textos en español, con sus tildes, y la página declarada en español.
- Contraste mínimo de 4.5:1, foco visible y animaciones reducidas si el
  sistema lo pide.

## Pantallas

**Portada (`/`)**: nombre, una frase, imagen de una aldea, "Probar demo" como
botón principal e "Iniciar sesión" como secundario. Debajo, tres funciones
destacadas y el enlace a GitHub. Con sesión iniciada, el botón es "Jugar".

**Juego (`/edificios`)**

```
[foto] Nombre · Nivel 3     [madera 200] [comida 200] [piedra 50] [oro 500] [dinero 5000]
                            [población 4/10] [soldados 3] [aldeanos libres 1]
                                   (mapa)
[Construir]  [Aldeas cercanas]                                        [Mensajes]
```

- Cada recurso lleva ícono, y su nombre aparece al pasar el mouse.
- Construir: tarjetas con imagen y costos con íconos, en rojo lo que no
  alcanza. Los edificios bloqueados se ven en gris con el nivel que piden.
- Paneles de edificios, ayuntamiento, cuartel, entrenamiento, batalla,
  resultado y ataque recibido comparten un mismo marco.

**Mercado, aldeas cercanas, visita, mensajes, perfil y cuentas**: mismas
funciones, con los componentes comunes y tamaños normales. "Instancias" pasa a
llamarse "aldeas".

**Avisos**: los `alert()` se reemplazan por avisos dentro del juego con
`react-hot-toast`, que ya está instalado.

## Enfoques

**Interfaz**

1. **Componentes propios con Tailwind (elegido).** Panel, botón, recurso,
   costo, ventana y campo, reutilizados en todas las pantallas. Reemplaza a
   Material UI. Más trabajo inicial, pero queda un solo sistema.
2. Tema sobre Material UI. Menos cambios en el juego, pero el resto no usa esa
   librería y seguirían conviviendo dos estilos.
3. Librería de interfaz estilo RPG. Rápida, pero poco flexible y con aspecto
   genérico.

**Demo**

1. **Aldea de invitado en el servidor (elegido).** Muestra el juego real.
   Necesita base de datos en línea y limpieza automática.
2. Demo solo en el navegador. No depende del servidor, pero duplica reglas.
3. Cuenta compartida. Descartada: los visitantes se pisarían entre sí.

## Demo de invitado

- "Probar demo" crea un usuario invitado e inicia sesión. Sin email ni
  contraseña.
- La aldea empieza en nivel 3 con ayuntamiento, casa, aserradero, molino, mina
  de oro y cuartel, más aldeanos y soldados. Construir la mina de piedra la
  sube a nivel 4, así el visitante ve un avance enseguida.
- Hay seis rivales de prueba ubicados cerca. Recuperan recursos y soldados
  después de cada batalla.
- Los invitados solo ven y atacan rivales de prueba. No aparecen para
  jugadores reales, no comercian con ellos ni les escriben. Pueden leer el
  buzón, que para ellos muestra mensajes de ejemplo.
- El mercado muestra órdenes de ejemplo de los rivales de prueba.
- Los datos del invitado se borran solos a las 24 horas.
- Máximo 5 invitados por hora desde una misma conexión.

## Servidor

- Al construir, comprobar que alcancen los recursos. Hoy se descuentan aunque
  no alcancen.
- Escapar el nombre buscado en mensajes y ofertas, que hoy se usa directo como
  patrón de búsqueda.
- Las reglas de separación de invitados se aplican en el servidor, no solo
  ocultando botones.

## Imágenes

Los dibujos actuales se bajaron de internet sin registrar origen ni licencia,
y mezclan estilos. Se reemplazan todos: edificios, unidades, terreno, árboles
y recursos.

Opciones consideradas:

1. **Pack "Medieval RTS" de Kenney (elegido).** Unas 120 piezas en un mismo
   estilo, con licencia CC0: uso libre, también comercial, sin obligación de
   dar crédito. Fuente: https://kenney.nl/assets/medieval-rts
2. Combinar packs isométricos CC0 de distintos autores. Más parecidos a los
   dibujos actuales, pero volverían a mezclar estilos.
3. Dibujar todo desde cero. Originales, pero mucho más trabajo.

- Es un estilo caricaturesco, plano y colorido. La madera y el pergamino de la
  interfaz lo enmarcan, y el verde y el rojo se ajustan para combinar.
- Lo que el pack no traiga (por ejemplo, el puerto o alguna mina) se arma
  combinando sus piezas o se dibuja en SVG con el mismo trazo y colores.
- La portada usa una aldea compuesta con las mismas piezas.
- Se guardan en un tamaño acorde a como se ven, y se borran las viejas.
- El README acredita a Kenney aunque no sea obligatorio.
- Las imágenes viejas siguen en el historial de git. Reescribirlo no entra en
  este trabajo.

## Cómo se comprueba

- Compilación y revisión de tipos sin errores.
- Pruebas automáticas para costos, separación de invitados y límite de
  creación, usando una base de datos de prueba.
- Recorrido en el navegador de cada pantalla, en escritorio y a 375 px.
- Capturas de antes y después.
- La base de datos de `.env.local` tiene datos que el juego necesita: no se usa
  para desarrollar ni para probar. Se trabaja con una base local temporal,
  cargada con datos de ejemplo.
- `.env.local` no se modifica ni se sube. Se agrega `.env.example`, solo con
  los nombres de las variables.

## Etapas

1. Ejecutarlo con la base local, capturas de "antes", dibujos nuevos y
   componentes comunes.
2. Portada y pantalla de juego.
3. Mercado, aldeas cercanas, visita, mensajes, perfil y cuentas.
4. Demo de invitado y correcciones del servidor.
5. README, y revisión final de peso y capturas.

## Decisiones tomadas por Claude, para confirmar

- Nombre provisorio: "Tierras del Rey". Hoy dice "RTS Game".
- Colores, tipografías y reemplazo de Material UI.
- Detalles de la demo: nivel inicial, seis rivales, 24 horas y límite.

## Queda a criterio de quien lo construya

Nombres de archivos, división de componentes y detalles de animación.

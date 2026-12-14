// Arma public/sprites a partir del pack "Medieval RTS" de Kenney (CC0).
// Uso: node scripts/build-sprites.mjs <carpeta del pack descomprimido>
import { copyFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const pack = process.argv[2];
if (!pack) throw new Error('Falta la carpeta del pack');
const out = 'public/sprites';
const T = 128; // lado de cada pieza

const piece = (kind, n) => path.join(pack, 'PNG/Retina', kind, `medieval${kind}_${String(n).padStart(2, '0')}.png`);
const S = (n) => piece('Structure', n);
const E = (n) => piece('Environment', n);
const scaled = async (file, size) => sharp(await sharp(file).trim().toBuffer()).resize(size, size, { fit: 'inside' }).toBuffer();
const svg = (body, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`);

const palm = svg(`
  <path d="M60 122C58 92 60 70 68 48" stroke="#7a5128" stroke-width="16" fill="none"/>
  <path d="M60 122C58 92 60 70 68 48" stroke="#bd8144" stroke-width="9" fill="none"/>
  <g fill="#1d924c" stroke="#125f31" stroke-width="5">
    <path d="M68 46C50 22 26 24 10 44C32 38 48 44 68 46Z"/><path d="M68 46C84 18 108 22 120 42C100 38 86 44 68 46Z"/>
    <path d="M68 46C40 44 24 62 22 84C38 66 52 56 68 46Z"/><path d="M68 46C94 46 110 62 112 84C96 68 84 56 68 46Z"/>
    <path d="M68 46C56 28 60 10 72 4C82 14 80 30 68 46Z"/>
  </g>
  <g fill="#bd8144" stroke="#7a5128" stroke-width="3"><circle cx="60" cy="54" r="6"/><circle cx="74" cy="56" r="6"/></g>`, 128, 128);

const dock = svg(`
  <g fill="#bd8144" stroke="#7a5128" stroke-width="5">
    <rect x="24" y="112" width="12" height="46"/><rect x="92" y="112" width="12" height="46"/><rect x="206" y="104" width="12" height="46"/>
    <rect x="8" y="104" width="218" height="26" rx="4"/>
  </g>
  <path d="M44 106V128M80 106V128M116 106V128M152 106V128M188 106V128" stroke="#7a5128" stroke-width="3"/>
  <path d="M172 18V92" stroke="#7a5128" stroke-width="8"/>
  <path d="M178 20C206 34 212 60 208 80H178Z" fill="#ecdcb8" stroke="#7a5128" stroke-width="5"/>
  <path d="M138 88H216C212 108 202 116 188 116H162C148 116 140 106 138 88Z" fill="#bd8144" stroke="#7a5128" stroke-width="5"/>`, 236, 164);

const at = (input, left, top) => ({ input, left: Math.round(left), top: Math.round(top) });

async function compose(name, layers, { width = T * 2, height = T * 2, size = 256 } = {}) {
  const raw = await sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers).png().toBuffer();
  const trimmed = await sharp(raw).trim().resize(size, size, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp(trimmed).webp({ quality: 90 }).toFile(`${out}/${name}.webp`);
}

const single = (name, file, size = 128) => compose(name, [at(file, 0, 0)], { width: T, height: T, size });
const tile = (name, n, tint) => {
  const image = sharp(piece('Tile', n)).resize(64, 64);
  return (tint ? image.modulate(tint) : image).webp({ quality: 92 }).toFile(`${out}/${name}.webp`);
};

await mkdir(out, { recursive: true });

await compose('ayuntamiento', [at(S(2), 0, 0), at(S(6), 0, T)]);
await compose('cuartel', [at(S(1), 0, 0), at(S(5), 0, T), at(await scaled(piece('Unit', 4), 58), 84, 178)]);
await compose('molino', [at(S(10), 64, 0), at(S(11), 64, T), at(S(13), 64, 56)]);
await compose('mercado', [at(S(3), 0, 0), at(S(7), 0, T), at(await scaled(S(22), 80), 112, 122)]);
await single('casa', S(18), 256);
await compose('aserradero', [at(S(21), 0, 0), at(await scaled(E(5), 74), 58, 98), at(await scaled(E(5), 74), 78, 110)]);
for (const [name, rock] of [['mina-oro', 18], ['mina-piedra', 9]]) {
  await compose(name, [at(await scaled(E(rock), 200), 20, 20), at(await scaled(S(8), 96), 96, 112)]);
}
await compose('puerto', [at(S(9), 0, 0), at(dock, 4, 16)]);

await single('aldeana', piece('Unit', 24));
await single('soldado', piece('Unit', 4));
await single('arbol', E(3));
await single('palmera', palm);
await single('oro', E(11));
await single('piedra', E(9));
await single('bayas', E(19));
await tile('pasto', 57);
await tile('arena', 1);
await tile('roca', 15);
await tile('agua', 27, { saturation: 1.35, brightness: 0.86 });

await copyFile(path.join(pack, 'License.txt'), `${out}/LICENCIA.txt`);

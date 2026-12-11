// Génère build/icon.png (512 × 512) sans dépendance : une pièce en isométrique avec un petit meuble ambre, sur fond vert d'eau.
// Utilisation : npm run icon
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const S = 512, SS = 3; // SS : sur-échantillonnage pour des bords lisses
const px = Buffer.alloc(S * S * 4);

const inPoly = (x, y, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

// Pièce vue de dessus en isométrique (sol et deux murs du fond) avec un petit meuble ambre : « plan » + « vision 3D ».
const cx = S / 2, cy = 246, a = 150, h = a / 2, wh = 130;
const floor = [[cx, cy], [cx + a, cy + h], [cx, cy + a], [cx - a, cy + h]];
const wallL = [[cx - a, cy + h], [cx, cy], [cx, cy - wh], [cx - a, cy + h - wh]];
const wallR = [[cx, cy], [cx + a, cy + h], [cx + a, cy + h - wh], [cx, cy - wh]];
// meuble : cube posé au centre du sol (côté s)
const s = 46, bx = cx + 6, by = cy + h + 14, bh = 52;
const cubeTop = [[bx, by - s / 2 - bh], [bx + s, by - bh], [bx, by + s / 2 - bh], [bx - s, by - bh]];
const cubeL = [[bx - s, by - bh], [bx, by + s / 2 - bh], [bx, by + s / 2], [bx - s, by]];
const cubeR = [[bx, by + s / 2 - bh], [bx + s, by - bh], [bx + s, by], [bx, by + s / 2]];
const R = 96; // rayon des coins

const layers = [
  [wallL, [214, 196, 170]], [wallR, [176, 150, 118]], [floor, [244, 239, 230]],
  [cubeL, [214, 130, 30]], [cubeR, [176, 100, 20]], [cubeTop, [244, 176, 66]],
];
const colorAt = (x, y) => {
  const dx = Math.max(R - x, x - (S - R), 0), dy = Math.max(R - y, y - (S - R), 0);
  if (dx * dx + dy * dy > R * R) return null;
  let c = [47, 111, 115];
  for (const [p, col] of layers) if (inPoly(x, y, p)) c = col;
  return c;
};
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const c = colorAt(x + (i + 0.5) / SS, y + (j + 0.5) / SS);
      if (c) { r += c[0]; g += c[1]; b += c[2]; n++; }
    }
    const o = (y * S + x) * 4;
    if (n) { px[o] = r / n; px[o + 1] = g / n; px[o + 2] = b / n; px[o + 3] = Math.round(255 * n / (SS * SS)); }
  }
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = b => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, cr]);
};

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8 bits, RGBA
const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(path.join(__dirname, 'icon.png'), png);
console.log('build/icon.png écrit');

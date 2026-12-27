// Isometric parcel box + dimension lines icon for Pos Laju Size & Vol Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const len2 = vx * vx + vy * vy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / len2));
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const s = n / 100;
  const stroke = 3.6 * s;
  // Isometric cube vertices in 0..100 coordinates
  const top = [50 * s, 21 * s];
  const leftTop = [24 * s, 35 * s];
  const rightTop = [76 * s, 35 * s];
  const mid = [50 * s, 49 * s];
  const leftBot = [24 * s, 66 * s];
  const rightBot = [76 * s, 66 * s];
  const bot = [50 * s, 80 * s];
  // Tape / fold accent across top face
  const tapeA = [37 * s, 28 * s];
  const tapeB = [63 * s, 42 * s];

  const segments = [
    [top, leftTop],
    [top, rightTop],
    [leftTop, mid],
    [rightTop, mid],
    [leftTop, leftBot],
    [rightTop, rightBot],
    [mid, bot],
    [leftBot, bot],
    [rightBot, bot],
    [tapeA, tapeB]
  ];

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let minD = Infinity;
      for (const [a, b] of segments) {
        const d = distToSegment(x + 0.5, y + 0.5, a[0], a[1], b[0], b[1]);
        if (d < minD) minD = d;
      }
      const ink = minD <= stroke / 2;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x2c5244, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}

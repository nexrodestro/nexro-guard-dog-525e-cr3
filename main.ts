// Ta-Da! The Guard Dog Serves the Burglar
// Wordless 1024x1024 PNG, drawn pixel by pixel. No dependencies:
// node:zlib deflates the scanlines, a small CRC table finishes the PNG.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 4);

type RGB = [number, number, number];
const C = {
  wall: [255, 232, 194] as RGB,
  wallShade: [250, 214, 160] as RGB,
  floor: [214, 164, 110] as RGB,
  counterTop: [146, 92, 52] as RGB,
  cabinet: [38, 128, 128] as RGB,
  cabinetDark: [28, 102, 104] as RGB,
  gold: [240, 178, 84] as RGB,
  goldDark: [214, 140, 54] as RGB,
  cream: [255, 243, 214] as RGB,
  brown: [122, 74, 40] as RGB,
  ink: [46, 34, 28] as RGB,
  pink: [244, 130, 140] as RGB,
  tongue: [238, 102, 122] as RGB,
  red: [206, 52, 58] as RGB,
  grey: [150, 156, 168] as RGB,
  greyDark: [92, 98, 112] as RGB,
  white: [255, 252, 244] as RGB,
  cookie: [196, 128, 66] as RGB,
  choc: [96, 56, 32] as RGB,
  jar: [178, 220, 226] as RGB,
  jarEdge: [110, 168, 182] as RGB,
  sparkle: [255, 196, 40] as RGB,
  heart: [232, 76, 96] as RGB,
};

function set(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, rot = 0) {
  const cos = Math.cos(rot), sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x - cx, dy = y - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) set(x, y, c);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB) {
  ellipse(cx, cy, r, r, c);
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) set(x, y, c);
}

function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  rect(x0 + r, y0, x1 - r, y1, c);
  rect(x0, y0 + r, x1, y1 - r, c);
  circle(x0 + r, y0 + r, r, c);
  circle(x1 - r, y0 + r, r, c);
  circle(x0 + r, y1 - r, r, c);
  circle(x1 - r, y1 - r, r, c);
}

function poly(points: [number, number][], c: RGB) {
  let minY = H, maxY = 0;
  for (const [, y] of points) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.floor(minY); y <= maxY; y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) set(x, y, c);
    }
  }
}

function line(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c);
  }
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB) {
  const steps = Math.ceil(Math.abs(a1 - a0) * r) + 1;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 2, c);
  }
}

function heart(cx: number, cy: number, s: number, c: RGB) {
  circle(cx - s * 0.45, cy - s * 0.25, s * 0.5, c);
  circle(cx + s * 0.45, cy - s * 0.25, s * 0.5, c);
  poly([[cx - s * 0.92, cy], [cx + s * 0.92, cy], [cx, cy + s * 1.15]], c);
}

function sparkle(cx: number, cy: number, s: number, c: RGB) {
  poly([[cx, cy - s], [cx + s * 0.22, cy - s * 0.22], [cx + s, cy],
        [cx + s * 0.22, cy + s * 0.22], [cx, cy + s],
        [cx - s * 0.22, cy + s * 0.22], [cx - s, cy],
        [cx - s * 0.22, cy - s * 0.22]], c);
}

function cookie(cx: number, cy: number, r: number) {
  circle(cx, cy, r, C.cookie);
  circle(cx, cy, r, C.cookie);
  const chips: [number, number][] = [[-0.4, -0.3], [0.3, -0.45], [0.05, 0.1], [-0.25, 0.4], [0.45, 0.3]];
  for (const [dx, dy] of chips) circle(cx + dx * r, cy + dy * r, r * 0.16, C.choc);
}

// ---- kitchen ----
rect(0, 0, W, H, C.wall);
for (let i = 0; i < 6; i++) rect(0, 90 + i * 92, W, 96 + i * 92, C.wallShade);
rect(0, 880, W, H, C.floor);
rrect(48, 64, 300, 300, 26, C.white);
rrect(70, 86, 278, 278, 18, [170, 220, 240]);
circle(226, 140, 34, C.sparkle);
ellipse(140, 220, 62, 26, C.white);
ellipse(196, 206, 48, 22, C.white);
line(174, 86, 174, 278, 10, C.white);

// counter the raccoon raids
rect(430, 636, W, 1024, C.cabinet);
rect(430, 636, 452, 1024, C.cabinetDark);
rrect(700, 700, 920, 830, 18, C.cabinetDark);
rrect(722, 722, 898, 808, 14, C.cabinet);
circle(810, 765, 13, C.sparkle);
rect(404, 596, W, 646, C.counterTop);
rect(404, 596, W, 610, [172, 114, 68]);

// ---- the guard dog, serving with pride ----
ellipse(150, 700, 58, 150, C.goldDark, 0.5);          // wagging tail base
arc(96, 560, 92, -2.4, -0.7, 17, C.goldDark);          // wag arcs
arc(70, 560, 128, -2.3, -0.9, 13, C.gold);
ellipse(320, 760, 215, 265, C.gold);                    // body
ellipse(320, 800, 128, 185, C.cream);                   // belly
ellipse(168, 330, 74, 168, C.brown, 0.28);              // left ear
ellipse(492, 330, 74, 168, C.brown, -0.28);             // right ear
circle(330, 352, 196, C.gold);                          // head
ellipse(330, 168, 66, 30, C.goldDark);                  // proud brow tuft
arc(238, 330, 46, Math.PI * 1.08, Math.PI * 1.92, 17, C.ink);  // happy closed eye
arc(424, 330, 46, Math.PI * 1.08, Math.PI * 1.92, 17, C.ink);
ellipse(330, 452, 118, 82, C.cream);                    // muzzle
ellipse(330, 408, 44, 30, C.ink);                       // nose
circle(314, 396, 11, C.white);
arc(330, 448, 74, Math.PI * 0.12, Math.PI * 0.88, 15, C.ink);  // huge grin
ellipse(330, 512, 40, 52, C.tongue);                    // tongue out
line(330, 478, 330, 540, 7, [206, 76, 96]);
circle(196, 438, 34, C.pink);                           // blush
circle(464, 438, 34, C.pink);
arc(330, 548, 150, Math.PI * 0.18, Math.PI * 0.82, 34, C.red); // collar
circle(330, 646, 27, C.sparkle);                        // tag, wordless
circle(330, 646, 27, C.sparkle);

// raised paw lifting the jar lid like a trophy
line(478, 640, 618, 420, 86, C.gold);
circle(628, 404, 52, C.gold);
ellipse(648, 330, 104, 34, C.red, -0.18);               // lid held high
ellipse(648, 318, 104, 30, [226, 84, 88], -0.18);
circle(648, 292, 24, C.sparkle);                        // lid knob
sparkle(520, 238, 34, C.sparkle);
sparkle(786, 226, 27, C.sparkle);
sparkle(700, 150, 22, C.sparkle);
heart(512, 140, 26, C.heart);

// presenting arm with a striped butler towel
line(452, 760, 640, 700, 80, C.gold);
circle(656, 694, 48, C.gold);
poly([[588, 660], [706, 640], [724, 838], [640, 862], [606, 838]], C.white); // towel drape
poly([[640, 862], [724, 838], [716, 760], [648, 780]], [238, 232, 218]);     // towel fold shade
for (let i = 0; i < 4; i++) {
  line(598 + i * 5, 698 + i * 38, 712 + i * 3, 678 + i * 38, 13, C.red);
}
line(588, 660, 706, 640, 12, [226, 218, 200]);
ellipse(240, 990, 96, 42, C.goldDark);                  // feet
ellipse(430, 990, 96, 42, C.goldDark);

// ---- open cookie jar on the counter ----
rrect(520, 462, 668, 600, 26, C.jar);
rrect(520, 462, 668, 600, 26, C.jar);
rect(520, 520, 668, 600, [150, 204, 214]);
cookie(566, 548, 34);
cookie(622, 562, 30);
cookie(594, 512, 30);
rrect(506, 440, 682, 478, 16, C.jarEdge);
cookie(716, 584, 30);                                   // spilled cookies
cookie(472, 588, 26);
circle(690, 612, 7, C.choc);
circle(742, 618, 6, C.choc);
circle(452, 616, 6, C.choc);

// ---- the tiny burglar, cheeks stuffed ----
ellipse(956, 512, 50, 124, C.grey, -0.5);               // striped tail
for (let i = 0; i < 3; i++) {
  ellipse(936 + i * 24, 590 - i * 66, 40, 20, C.greyDark, -0.5);
}
ellipse(986, 408, 30, 44, C.greyDark, -0.5);            // dark tail tip
ellipse(826, 520, 108, 96, C.grey);                     // body on counter
ellipse(826, 548, 62, 58, C.white);                     // belly
poly([[742, 330], [772, 252], [806, 322]], C.greyDark); // ears
poly([[910, 330], [880, 252], [846, 322]], C.greyDark);
poly([[758, 322], [776, 282], [794, 320]], C.pink);
poly([[894, 322], [876, 282], [858, 320]], C.pink);
circle(826, 386, 104, C.grey);                          // head
ellipse(764, 442, 52, 44, C.white);                     // stuffed cheeks
ellipse(888, 442, 52, 44, C.white);
ellipse(826, 384, 96, 44, C.ink);                       // bandit mask
circle(788, 382, 17, C.white);
circle(864, 382, 17, C.white);
circle(792, 386, 9, C.ink);
circle(860, 386, 9, C.ink);
ellipse(826, 452, 44, 32, C.white);                     // muzzle
ellipse(826, 438, 17, 12, C.ink);                       // nose
arc(826, 448, 30, Math.PI * 0.15, Math.PI * 0.85, 9, C.ink); // smug grin
line(760, 520, 806, 566, 42, C.greyDark);                // paws clutching a cookie
line(892, 520, 846, 566, 42, C.greyDark);
cookie(826, 576, 40);
circle(758, 612, 8, C.choc);                            // crumbs of triumph
circle(896, 616, 7, C.choc);
heart(958, 300, 22, C.heart);
sparkle(716, 330, 24, C.sparkle);

// ---- PNG encode (stdlib only) ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  raw.set(px.subarray(y * W * 4, (y + 1) * W * 4), y * (1 + W * 4) + 1);
}
const ihdr = new Uint8Array(13);
const ihdrView = new DataView(ihdr.buffer);
ihdrView.setUint32(0, W);
ihdrView.setUint32(4, H);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log(`wrote /output/entry.png ${png.length} bytes`);

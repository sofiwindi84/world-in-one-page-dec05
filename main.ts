// THE WORLD IN ONE PAGE — 5 December 2026.
// A newspaper front page drawn entirely in code: one image summing up
// five real stories from Saturday 5 December 2026, plus a ticker of
// further items from the day. No external images, no network, no clock,
// no randomness: every run writes byte-identical bytes.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER = [252, 252, 246];
const INK = [26, 26, 26];
const GREY = [107, 107, 107];
const RULE = [200, 200, 190];
const RED = [178, 34, 34];
const NAVY = [31, 58, 95];
const SKY = [168, 200, 224];
const SEA = [46, 111, 158];
const DEEPSEA = [28, 84, 128];
const GREEN = [74, 124, 67];
const DARKGREEN = [52, 94, 48];
const SAND = [232, 220, 192];
const WHITE = [255, 255, 255];
const GOLD = [201, 162, 39];
const BROWN = [122, 84, 52];
const LIGHTBLUE = [214, 231, 242];

// ---------------------------------------------------------------- buffer
const buf = Buffer.alloc(W * H * 3);

function px(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}

function fillRect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) px(i, j, c);
  }
}

function hline(x, y, w, c, th) {
  for (let t = 0; t < th; t++) fillRect(x, y + t, w, 1, c);
}

function line(x0, y0, x1, y1, c, th) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  const half = Math.floor(th / 2);
  for (;;) {
    for (let a = -half; a <= half; a++) {
      for (let b = -half; b <= half; b++) px(x + a, y + b, c);
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}

function circle(cx, cy, r, c, filled) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (filled ? d <= r : Math.abs(d - r) < 1.1) px(cx + x, cy + y, c);
    }
  }
}

function poly(points, c) {
  // Scanline fill for a simple polygon.
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.ceil(xs[k]);
      const x1 = Math.floor(xs[k + 1]);
      for (let x = x0; x <= x1; x++) px(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits, leftmost bit first. All-caps newspaper face.
const FONT = {
  A: [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
  B: [0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E],
  C: [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E],
  D: [0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E],
  E: [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F],
  F: [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10],
  G: [0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F],
  H: [0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
  I: [0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0C],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F],
  M: [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
  P: [0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10],
  Q: [0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D],
  R: [0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11],
  S: [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E],
  T: [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0A],
  X: [0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F],
  '0': [0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E],
  '1': [0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E],
  '2': [0x0E, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1F],
  '3': [0x1F, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0E],
  '4': [0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02],
  '5': [0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E],
  '6': [0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E],
  '7': [0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E],
  '9': [0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x06, 0x06],
  ',': [0, 0, 0, 0, 0x06, 0x04, 0x08],
  ':': [0, 0x06, 0x06, 0, 0x06, 0x06, 0],
  ';': [0, 0x06, 0x06, 0, 0x06, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0E, 0x11, 0x01, 0x06, 0x04, 0, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0A, 0x0A, 0x0A, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x0E, 0, 0, 0],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '$': [0x04, 0x0F, 0x14, 0x0E, 0x05, 0x1E, 0x04],
  '%': [0x19, 0x1A, 0x02, 0x04, 0x08, 0x0B, 0x13],
  '+': [0, 0x04, 0x04, 0x1F, 0x04, 0x04, 0],
  '=': [0, 0, 0x1F, 0, 0x1F, 0, 0],
  '&': [0x0C, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0D],
  '•': [0, 0, 0x0E, 0x0E, 0x0E, 0, 0],
};

function textWidth(s, scale) {
  if (!s) return 0;
  return s.length * 6 * scale - scale;
}

function drawText(s, x, y, scale, c) {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r] & (1 << (4 - col))) {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(s, cx, y, scale, c) {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrapText(s, maxW, scale) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (textWidth(trial, scale) <= maxW || !cur) {
      cur = trial;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- scenes
function sceneCourthouse(x, y, w, h) {
  fillRect(x, y, w, h, NAVY);
  // Stars.
  const starPos = [[14, 14], [52, 26], [96, 12], [150, 22], [196, 12], [240, 26], [288, 14]];
  for (const s of starPos) {
    fillRect(x + s[0], y + s[1], 3, 3, WHITE);
  }
  // Building.
  const bx = x + 48;
  const bw = w - 96;
  const by = y + 52;
  const bh = h - 72;
  fillRect(bx, by + 26, bw, bh - 26, [232, 230, 220]);
  poly([[bx - 10, by + 28], [bx + bw / 2, by - 6], [bx + bw + 10, by + 28]], [240, 238, 228]);
  circle(bx + bw / 2, by + 14, 7, GOLD, true);
  // Columns.
  const colW = 16;
  const gap = (bw - 4 * colW) / 5;
  for (let i = 0; i < 4; i++) {
    const cx = bx + gap + i * (colW + gap);
    fillRect(cx, by + 36, colW, bh - 52, WHITE);
    fillRect(cx - 3, by + 32, colW + 6, 6, WHITE);
  }
  // Steps.
  fillRect(bx - 8, by + bh - 8, bw + 16, 4, WHITE);
  fillRect(bx - 16, by + bh - 3, bw + 32, 3, [220, 218, 208]);
  // Flag.
  const fx = x + w - 34;
  line(fx, y + 18, fx, y + 62, INK, 2);
  fillRect(fx + 2, y + 18, 26, 16, WHITE);
  fillRect(fx + 2, y + 18, 26, 3, RED);
  fillRect(fx + 2, y + 24, 26, 3, RED);
  fillRect(fx + 2, y + 30, 26, 3, RED);
  fillRect(fx + 2, y + 18, 11, 9, NAVY);
}

function sceneJet(x, y, w, h) {
  fillRect(x, y, w, h, SKY);
  circle(x + w - 46, y + 30, 16, [255, 244, 200], true);
  // Clouds.
  fillRect(x + 30, y + 22, 60, 10, WHITE);
  fillRect(x + 44, y + 14, 34, 10, WHITE);
  fillRect(x + 210, y + 16, 52, 9, WHITE);
  // Sea.
  const seaY = y + h - 44;
  fillRect(x, seaY, w, 44, SEA);
  fillRect(x, seaY, w, 4, DEEPSEA);
  line(x + 20, seaY + 16, x + 70, seaY + 16, WHITE, 2);
  line(x + 150, seaY + 28, x + 220, seaY + 28, WHITE, 2);
  line(x + 250, seaY + 14, x + 300, seaY + 14, WHITE, 2);
  // Jet silhouette, flying right.
  const jx = x + 56;
  const jy = y + 58;
  poly([
    [jx, jy + 10], [jx + 66, jy + 12], [jx + 118, jy + 4],
    [jx + 150, jy + 8], [jx + 118, jy + 12], [jx + 96, jy + 14],
    [jx + 92, jy + 24], [jx + 66, jy + 20], [jx + 30, jy + 26],
    [jx + 34, jy + 16], [jx + 8, jy + 20], [jx + 22, jy + 12],
  ], [40, 44, 52]);
  poly([[jx + 118, jy + 4], [jx + 132, jy - 12], [jx + 140, jy + 2]], [40, 44, 52]);
  fillRect(jx + 96, jy + 8, 14, 4, SKY);
  // Drone boat on the sea.
  const bx = x + w - 96;
  const by = seaY + 8;
  poly([[bx, by + 14], [bx + 52, by + 14], [bx + 44, by + 26], [bx + 8, by + 26]], [30, 30, 30]);
  fillRect(bx + 20, by + 4, 14, 10, WHITE);
  line(bx + 27, by + 4, bx + 27, by - 8, INK, 2);
  circle(bx + 27, by - 9, 2, RED, true);
}

function scenePapua(x, y, w, h) {
  fillRect(x, y, w, h, LIGHTBLUE);
  circle(x + 40, y + 26, 15, [255, 244, 200], true);
  // Mountains.
  poly([[x, y + h], [x + 90, y + 34], [x + 190, y + h]], DARKGREEN);
  poly([[x + 120, y + h], [x + 240, y + 22], [x + 360, y + h]], GREEN);
  poly([[x + 280, y + h], [x + 380, y + 46], [x + w, y + h]], DARKGREEN);
  // Snow caps.
  poly([[x + 222, y + 34], [x + 240, y + 22], [x + 258, y + 34], [x + 248, y + 42], [x + 232, y + 42]], WHITE);
  // Ground.
  fillRect(x, y + h - 30, w, 30, [120, 150, 90]);
  // Huts.
  const hut = (hx, hw) => {
    const hy = y + h - 30;
    fillRect(hx, hy - 22, hw, 22, BROWN);
    poly([[hx - 6, hy - 22], [hx + hw / 2, hy - 40], [hx + hw + 6, hy - 22]], RED);
    fillRect(hx + hw / 2 - 4, hy - 12, 8, 12, [60, 40, 24]);
  };
  hut(x + 36, 34);
  hut(x + 96, 30);
  hut(x + 300, 36);
  // Road with a bus.
  fillRect(x, y + h - 12, w, 12, SAND);
  const bx = x + 180;
  const by = y + h - 30;
  fillRect(bx, by - 2, 56, 18, [220, 220, 220]);
  fillRect(bx + 6, by + 2, 12, 8, SKY);
  fillRect(bx + 22, by + 2, 12, 8, SKY);
  fillRect(bx + 38, by + 2, 12, 8, SKY);
  circle(bx + 12, by + 17, 4, INK, true);
  circle(bx + 44, by + 17, 4, INK, true);
}

function sceneMadagascar(x, y, w, h) {
  fillRect(x, y, w, h, SEA);
  line(x + 16, y + 24, x + 60, y + 24, WHITE, 2);
  line(x + 120, y + 16, x + 170, y + 16, WHITE, 2);
  line(x + w - 70, y + 30, x + w - 20, y + 30, WHITE, 2);
  // Island shape.
  poly([
    [x + 96, y + 18], [x + 150, y + 10], [x + 196, y + 30],
    [x + 210, y + 62], [x + 186, y + 92], [x + 140, y + 100],
    [x + 104, y + 82], [x + 88, y + 50],
  ], [196, 84, 60]);
  poly([
    [x + 104, y + 26], [x + 148, y + 18], [x + 186, y + 34],
    [x + 196, y + 58], [x + 178, y + 84], [x + 140, y + 90],
    [x + 112, y + 76], [x + 98, y + 50],
  ], GREEN);
  // Warrant document.
  const dx = x + w - 148;
  const dy = y + 12;
  fillRect(dx, dy, 116, 84, WHITE);
  fillRect(dx, dy, 116, 3, INK);
  fillRect(dx, dy, 3, 84, INK);
  fillRect(dx + 113, dy, 3, 84, INK);
  fillRect(dx, dy + 81, 116, 3, INK);
  drawText('WARRANT', dx + 14, dy + 12, 1, INK);
  for (let i = 0; i < 4; i++) {
    fillRect(dx + 12, dy + 30 + i * 10, 92 - i * 12, 3, GREY);
  }
  circle(dx + 88, dy + 62, 11, RED, true);
  circle(dx + 88, dy + 62, 7, WHITE, false);
  // Small plane silhouette.
  const px0 = x + 30;
  const py0 = y + h - 22;
  poly([[px0, py0], [px0 + 40, py0 - 6], [px0 + 44, py0 - 2], [px0 + 18, py0 + 4]], WHITE);
}

function sceneGaza(x, y, w, h) {
  fillRect(x, y, w, h, [238, 232, 220]);
  // Hospital building.
  const bx = x + 26;
  const bw = 190;
  const by = y + 18;
  const bh = h - 30;
  fillRect(bx, by, bw, bh, WHITE);
  fillRect(bx, by, bw, 6, RED);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      fillRect(bx + 20 + j * 56, by + 22 + i * 24, 26, 14, SKY);
    }
  }
  fillRect(bx + 84, by + bh - 24, 24, 24, BROWN);
  // Red cross sign.
  fillRect(bx + bw / 2 - 5, by - 12, 10, 12, RED);
  fillRect(bx + bw / 2 - 5, by - 12, 10, 12, RED);
  // Fuel gauge.
  const gx = x + w - 92;
  const gy = y + 56;
  circle(gx, gy, 40, WHITE, true);
  circle(gx, gy, 40, INK, false);
  circle(gx, gy, 32, RED, false);
  drawText('FUEL', gx - 14, gy - 30, 1, INK);
  drawText('E', gx - 30, gy + 12, 1, RED);
  drawText('F', gx + 24, gy + 12, 1, INK);
  line(gx, gy, gx - 24, gy + 16, RED, 3);
  circle(gx, gy, 4, INK, true);
  drawText('LOW', gx - 11, gy + 44, 1, RED);
  // Ambulance.
  const ax = x + 250;
  const ay = y + h - 26;
  fillRect(ax, ay - 10, 66, 16, WHITE);
  fillRect(ax + 44, ay - 18, 22, 10, WHITE);
  fillRect(ax + 48, ay - 15, 14, 7, SKY);
  fillRect(ax + 6, ay - 6, 54, 3, RED);
  circle(ax + 14, ay + 7, 4, INK, true);
  circle(ax + 52, ay + 7, 4, INK, true);
}

// ---------------------------------------------------------------- page
fillRect(0, 0, W, H, PAPER);

// Masthead.
fillRect(0, 0, W, 4, INK);
// Globe mark.
const gx0 = 44;
const gy0 = 52;
circle(gx0, gy0, 26, NAVY, false);
circle(gx0, gy0, 26, NAVY, false);
fillRect(gx0 - 26, gy0 - 1, 52, 2, NAVY);
fillRect(gx0 - 1, gy0 - 26, 2, 52, NAVY);
for (const off of [-13, 13]) {
  for (let a = 0; a <= 26; a++) {
    const yy = gy0 - 26 + a * 2;
    const half = Math.floor(Math.sqrt(26 * 26 - (yy - gy0) * (yy - gy0)) * 0.62);
    px(gx0 - half + off * 0 + (off < 0 ? -half : half) * 0, yy, NAVY);
  }
}
// Simpler meridian ellipses: draw two arcs with line segments.
for (const rx of [12, 22]) {
  for (let deg = 0; deg < 360; deg += 6) {
    const rad = (deg * Math.PI) / 180;
    px(Math.round(gx0 + rx * Math.cos(rad)), Math.round(gy0 + 26 * Math.sin(rad)), NAVY);
  }
}
drawText('THE WORLD IN ONE PAGE', 118, 30, 5, INK);
drawTextCentered('SATURDAY, 5 DECEMBER 2026', 512, 76, 2, RED);
drawText('ONE DAY', 28, 100, 1, GREY);
drawText('FIVE STORIES', 934, 100, 1, GREY);
hline(28, 112, 968, INK, 3);
hline(28, 118, 968, INK, 1);

// Lead story: Fort Hood.
const LX = 28;
const LY = 130;
const LW = 640;
const IX = 692;
const IW = 304;
const IH = 196;
drawText('UNITED STATES  •  JUSTICE', LX, LY, 1, RED);
drawText('FIRING SQUAD SET FOR TODAY', LX, LY + 22, 3, INK);
drawText('AT FORT HOOD', LX, LY + 58, 3, INK);
const leadSummary = wrapText(
  "THE SUPREME COURT CLEARED THE WAY FOR THE U.S. ARMY'S FIRST EXECUTION SINCE 1961. NIDAL HASAN, WHO KILLED 13 AT FORT HOOD IN 2009, FACES A FIRING SQUAD AT 1 P.M. TODAY.",
  LW, 2);
let sy = LY + 104;
for (const ln of leadSummary) {
  drawText(ln, LX, sy, 2, INK);
  sy += 24;
}
sceneCourthouse(IX, LY, IW, IH);
hline(28, 340, 968, INK, 2);

// Grid stories.
const stories = [
  {
    kicker: 'THE GULF  •  U.S.-IRAN WAR',
    head: ['F-16 DOWN NEAR HORMUZ;', 'PILOT SAVED BY DRONE BOAT'],
    summary: 'A U.S. F-16 WENT DOWN NEAR THE STRAIT OF HORMUZ AND A CREWLESS BOAT PULLED THE PILOT FROM THE SEA. THE PENTAGON IS REPORTED TO SUSPECT AN IRANIAN MISSILE.',
    scene: sceneJet,
  },
  {
    kicker: 'INDONESIA  •  PAPUA',
    head: ['64 DEAD AS PAPUA', 'UNREST EASES'],
    summary: 'POLICE PUT THE DEATH TOLL AT 64, WITH 39 KILLED IN WAMENA, AND SAY 11,111 PEOPLE WERE DISPLACED. 1,900 EXTRA OFFICERS ARE DUE IN PLACE TODAY AS CALM RETURNS.',
    scene: scenePapua,
  },
  {
    kicker: 'MADAGASCAR  •  AFRICA',
    head: ['WARRANT FOR EX-PRESIDENT', 'OVER IRAN PLANES'],
    summary: 'A COURT ISSUED AN INTERNATIONAL WARRANT FOR ANDRY RAJOELINA AND EX-PREMIER CHRISTIAN NTSAY, ACCUSED OF HELPING IRAN OBTAIN FIVE BOEING JETS DESPITE SANCTIONS. BOTH FLED LAST YEAR.',
    scene: sceneMadagascar,
  },
  {
    kicker: 'GAZA  •  HEALTH',
    head: ['MENINGITIS CASES', 'QUADRUPLE IN GAZA'],
    summary: "THE WHO COUNTS MORE THAN 570 SUSPECTED CASES SINCE MID-OCTOBER, FOUR TIMES LAST YEAR'S FIGURE, MOSTLY BABIES UNDER ONE. FORTY HOSPITALS ARE CLOSE TO RUNNING OUT OF FUEL.",
    scene: sceneGaza,
  },
];

const CW = 472;
const CGAP = 24;
const CH = 282;
const ROW1 = 354;
const ROW2 = 650;
for (let i = 0; i < 4; i++) {
  const st = stories[i];
  const cx = 28 + (i % 2) * (CW + CGAP);
  const cy = i < 2 ? ROW1 : ROW2;
  st.scene(cx, cy, CW, 104);
  drawText(st.kicker, cx, cy + 116, 1, RED);
  let hy = cy + 134;
  for (const ln of st.head) {
    drawText(ln, cx, hy, 2, INK);
    hy += 24;
  }
  const lines = wrapText(st.summary, CW, 2);
  let by = hy + 2;
  for (const ln of lines) {
    drawText(ln, cx, by, 2, [52, 52, 52]);
    by += 19;
  }
  if (i % 2 === 0) {
    for (let y = cy; y < cy + CH - 14; y++) px(cx + CW + 11, y, RULE);
  }
}
hline(28, ROW2 + CH - 6, 968, INK, 2);

// Ticker.
const TY = 944;
fillRect(0, TY, W, H - TY, INK);
drawTextCentered('F1: VERSTAPPEN FAVOURITE FOR POLE IN ABU DHABI  •  BITCOIN BELOW $50,000', 512, TY + 12, 2, WHITE);
drawTextCentered('GONZALEZ AT COROMOTO PILGRIMAGE  •  WORLD SOIL DAY  •  SYDNEY HEAT EASES', 512, TY + 40, 2, GOLD);
drawTextCentered('SOURCES: REUTERS  •  AP  •  UN NEWS  •  WALL STREET JOURNAL', 512, TY + 62, 1, [180, 180, 180]);

// ---------------------------------------------------------------- PNG out
function crc32(buf2) {
  let table = crc32.table;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    crc32.table = table;
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf2.length; i++) c = table[(c ^ buf2[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  const crcBuf = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  out.writeUInt32BE(crc32(crcBuf), 8 + data.length);
  return out;
}

function writePng() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/entry.png', png);
}

writePng();

'use strict';

// Palette definitions (indigo-themed, matches terminal).
// Each palette is an array of [stopPosition, [r, g, b]] entries.
const PALETTES = [
  // 0: default indigo — dark → indigo → pale → dark
  [
    [0, [5, 5, 14]],
    [32, [20, 18, 60]],
    [72, [49, 46, 129]],
    [112, [67, 56, 202]],
    [150, [99, 102, 241]],
    [190, [165, 180, 252]],
    [225, [233, 234, 255]],
    [242, [99, 102, 241]],
    [255, [24, 20, 64]]
  ],
  // 1: deep violet → cyan → indigo → dark
  [
    [0, [8, 6, 20]],
    [40, [40, 20, 80]],
    [80, [80, 40, 160]],
    [120, [120, 80, 220]],
    [160, [160, 140, 255]],
    [200, [100, 180, 255]],
    [230, [60, 120, 200]],
    [255, [20, 40, 80]]
  ],
  // 2: indigo → magenta → pale pink → dark
  [
    [0, [5, 5, 14]],
    [30, [30, 10, 60]],
    [70, [80, 30, 140]],
    [110, [140, 60, 180]],
    [150, [200, 100, 220]],
    [190, [240, 160, 240]],
    [220, [180, 100, 180]],
    [255, [24, 20, 64]]
  ],
  // 3: monochrome indigo (grayscale with indigo tint)
  [
    [0, [5, 5, 14]],
    [64, [25, 25, 45]],
    [128, [60, 60, 90]],
    [192, [130, 130, 160]],
    [255, [220, 220, 240]]
  ],
  // 4: indigo → amber → white (warm accent)
  [
    [0, [5, 5, 14]],
    [32, [40, 20, 80]],
    [72, [100, 60, 140]],
    [120, [180, 100, 180]],
    [170, [240, 180, 100]],
    [210, [255, 230, 160]],
    [255, [240, 240, 255]]
  ]
];

const PALETTE_NAMES = [
  'indigo',
  'violet-cyan',
  'magenta',
  'mono-indigo',
  'amber'
];

// Build a 256-entry RGB lookup table from stop definitions.
function buildPalette(stops) {
  const out = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    let a = stops[0];
    let b = stops[stops.length - 1];
    for (let j = 0; j < stops.length - 1; j++) {
      if (i >= stops[j][0] && i <= stops[j + 1][0]) {
        a = stops[j];
        b = stops[j + 1];
        break;
      }
    }
    const t = b[0] === a[0] ? 0 : (i - a[0]) / (b[0] - a[0]);
    out[i * 3] = Math.round(a[1][0] + (b[1][0] - a[1][0]) * t);
    out[i * 3 + 1] = Math.round(a[1][1] + (b[1][1] - a[1][1]) * t);
    out[i * 3 + 2] = Math.round(a[1][2] + (b[1][2] - a[1][2]) * t);
  }
  return out;
}

const PALETTE_TABLES = PALETTES.map(buildPalette);

// Preset Julia constants (c = jx + jy*i). Cycling through these gives varied Julia sets.
const JULIA_CONSTANTS = [
  { jx: -0.4, jy: 0.6 },
  { jx: -0.8, jy: 0.156 },
  { jx: -0.7, jy: 0.27015 },
  { jx: 0.285, jy: 0.01 },
  { jx: -0.835, jy: -0.2321 },
  { jx: 0.3, jy: 0.5 }
];

// Fractal iteration:
// 'mandelbrot': z = z^2 + c, z starts at 0, c = pixel
// 'julia':      z = z^2 + c, z starts at pixel, c = constant
// 'burningship': z = (|Re(z)| + i|Im(z)|)^2 + c, z starts at 0, c = pixel
// Returns { iter, zr, zi } of the final state.
function iterate(type, zr, zi, cr, ci, maxIter) {
  let iter = 0;
  while (iter < maxIter) {
    const zr2 = zr * zr;
    const zi2 = zi * zi;
    if (zr2 + zi2 > 4) break;
    if (type === 'burningship') {
      const absZr = Math.abs(zr);
      const absZi = Math.abs(zi);
      zi = 2 * absZr * absZi + ci;
      zr = absZr * absZr - absZi * absZi + cr;
    } else {
      zi = 2 * zr * zi + ci;
      zr = zr2 - zi2 + cr;
    }
    iter++;
  }
  return { iter, zr, zi };
}

self.onmessage = (event) => {
  const { id, kind, width, height, cx, cy, span, maxIter, type, palette, jx, jy, juliaIdx } = event.data;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const table = PALETTE_TABLES[palette] || PALETTE_TABLES[0];
  const ySpan = (span * height) / width;
  const xLeft = cx - span / 2;
  const yTop = cy + ySpan / 2;
  const dx = span / width;
  const dy = ySpan / height;

  // For julia mode, c is fixed; z starts at the pixel coordinate.
  // For mandelbrot/burningship, c is the pixel coordinate; z starts at 0.
  const isJulia = type === 'julia';
  const juliaConst = JULIA_CONSTANTS[juliaIdx % JULIA_CONSTANTS.length];
  const cJx = isJulia ? (jx !== undefined ? jx : juliaConst.jx) : 0;
  const cJy = isJulia ? (jy !== undefined ? jy : juliaConst.jy) : 0;

  let p = 0;
  for (let y = 0; y < height; y++) {
    const ci = yTop - (y + 0.5) * dy;
    // burningship is flipped vertically (ci negated)
    const ciBurn = type === 'burningship' ? -ci : ci;
    for (let x = 0; x < width; x++) {
      const cr = xLeft + (x + 0.5) * dx;
      // julia: z starts at the pixel, c is the fixed constant.
      // mandelbrot/burningship: z starts at 0, c is the pixel.
      const zr0 = isJulia ? cr : 0;
      const zi0 = isJulia ? ci : 0;
      const crC = isJulia ? cJx : cr;
      const ciC = isJulia ? cJy : ciBurn;
      const { iter, zr, zi } = iterate(type, zr0, zi0, crC, ciC, maxIter);

      if (iter >= maxIter) {
        pixels[p] = 0;
        pixels[p + 1] = 0;
        pixels[p + 2] = 6;
      } else {
        const mag = zr * zr + zi * zi;
        const smooth = iter + 1 - Math.log2(Math.log(mag) * 0.5);
        const idx = ((Math.floor(Math.max(0, smooth) * 2) % 256) + 256) % 256;
        const c = idx * 3;
        pixels[p] = table[c];
        pixels[p + 1] = table[c + 1];
        pixels[p + 2] = table[c + 2];
      }
      pixels[p + 3] = 255;
      p += 4;
    }
  }

  self.postMessage(
    { id, kind, width, height, buffer: pixels.buffer },
    [pixels.buffer]
  );
};

'use strict';

// indigo palette, period dark -> indigo -> pale -> dark
const PALETTE = (() => {
  const stops = [
    [0, [5, 5, 14]],
    [32, [20, 18, 60]],
    [72, [49, 46, 129]],
    [112, [67, 56, 202]],
    [150, [99, 102, 241]],
    [190, [165, 180, 252]],
    [225, [233, 234, 255]],
    [242, [99, 102, 241]],
    [255, [24, 20, 64]]
  ];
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
})();

self.onmessage = (event) => {
  const { id, kind, width, height, cx, cy, span, maxIter } = event.data;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const ySpan = (span * height) / width;
  const xLeft = cx - span / 2;
  const yTop = cy + ySpan / 2;
  const dx = span / width;
  const dy = ySpan / height;

  let p = 0;
  for (let y = 0; y < height; y++) {
    const ci = yTop - (y + 0.5) * dy;
    for (let x = 0; x < width; x++) {
      const cr = xLeft + (x + 0.5) * dx;
      let zr = 0;
      let zi = 0;
      let iter = 0;
      while (iter < maxIter) {
        const zr2 = zr * zr;
        const zi2 = zi * zi;
        if (zr2 + zi2 > 4) break;
        zi = 2 * zr * zi + ci;
        zr = zr2 - zi2 + cr;
        iter++;
      }

      if (iter >= maxIter) {
        pixels[p] = 0;
        pixels[p + 1] = 0;
        pixels[p + 2] = 6;
      } else {
        const mag = zr * zr + zi * zi;
        const smooth = iter + 1 - Math.log2(Math.log(mag) * 0.5);
        const idx = ((Math.floor(Math.max(0, smooth) * 2) % 256) + 256) % 256;
        const c = idx * 3;
        pixels[p] = PALETTE[c];
        pixels[p + 1] = PALETTE[c + 1];
        pixels[p + 2] = PALETTE[c + 2];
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

(() => {
  'use strict';

  if (window.ZerozeroMandelbrot) return;

  const SCRIPT_BASE = (() => {
    try {
      const url = (document.currentScript && document.currentScript.src) || window.location.href;
      return new URL('.', url).href;
    } catch {
      return window.location.href;
    }
  })();

  const workerUrl = (() => {
    try {
      const here = (document.currentScript && document.currentScript.src) || window.location.href;
      const query = new URL(here).search;
      return new URL(`mandelbrot-worker.js${query}`, SCRIPT_BASE).href;
    } catch {
      return 'mandelbrot-worker.js';
    }
  })();

  const DEFAULT_VIEW = { x: -0.6, y: 0, zoom: 1 };
  const BASE_SPAN = 3.5;
  const MIN_ZOOM = 0.25;
  const MAX_ZOOM = 1e9;
  const TITLEBAR_H = 34;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // Match the CSS mobile breakpoint: coarse pointers and narrow viewports.
  const isMobileLayout = () => {
    try {
      return !!(window.matchMedia && window.matchMedia('(pointer: coarse), (max-width: 700px)').matches);
    } catch {
      return false;
    }
  };

  // Fractal types: 'mandelbrot', 'julia', 'burningship'
  const FRACTAL_TYPES = ['mandelbrot', 'julia', 'burningship'];
  const FRACTAL_TYPE_NAMES = {
    mandelbrot: 'mandelbrot',
    julia: 'julia',
    burningship: 'burningship'
  };

  // Preset Julia constants (c = jx + jy*i). Cycling through these gives varied Julia sets.
  const JULIA_CONSTANTS = [
    { jx: -0.4, jy: 0.6 },
    { jx: -0.8, jy: 0.156 },
    { jx: -0.7, jy: 0.27015 },
    { jx: 0.285, jy: 0.01 },
    { jx: -0.835, jy: -0.2321 },
    { jx: 0.3, jy: 0.5 }
  ];

  // fallback palette, same stops as the worker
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

  let running = false;
  let opts = null;
  let terminal = null;
  let canvas = null;
  let ctx = null;
  let fractalCanvas = null;
  let fractalCtx = null;
  let worker = null;
  let workerBroken = false;
  let dpr = 1;
  let width = 1;
  let height = 1;
  let fontSize = 14;
  let fontFamily = 'monospace';
  let coarse = false;
  let view = { ...DEFAULT_VIEW };
  let generation = 0;
  let renderTimer = 0;
  let lastRenderAt = 0;
  let resizeTimer = 0;
  let toastText = '';
  let toastTimer = 0;
  let footerHits = [];
  let shareArmed = false;
  let shortcutsOpen = false;
  let shortcutsButton = null;
  let mobileMoreOpen = false;
  let drag = null;
  const pointers = new Map();
  let pinch = null;
  let previewWorker = null;
  let previewBroken = false;
  let previewGen = 0;
  let previewPending = false;
  let lastPreviewAt = 0;
  let commitTimer = 0;
  let interacting = false;

  // current fractal type: 'mandelbrot' | 'julia' | 'burningship'
  let fractalType = 'mandelbrot';
  // current palette index
  let fractalPalette = 0;
  // current index into the julia constants list
  let juliaIdx = 0;

  const PALETTE_NAMES = [
    'indigo',
    'violet-cyan',
    'magenta',
    'mono-indigo',
    'amber'
  ];

  const currentSpan = () => BASE_SPAN / view.zoom;

  function iterationLimit() {
    const depth = Math.max(0, Math.log2(view.zoom));
    return Math.min(1800, Math.round(90 + depth * 45));
  }

  function formatCoord(n) {
    const digits = clamp(Math.ceil(Math.log10(Math.max(1, view.zoom))) + 4, 4, 12);
    const text = n.toFixed(digits).replace(/0+$/, '').replace(/\.$/, '');
    return !text || text === '-0' ? '0' : text;
  }

  function formatZoom(z) {
    if (z < 1000) return `${z.toFixed(z < 10 ? 2 : z < 100 ? 1 : 0)}x`;
    return `${z.toExponential(1).replace('e+', 'e')}x`;
  }

  function formatView() {
    const coord = (n) => Number(n.toPrecision(15)).toString();
    const zoom = Number(view.zoom.toPrecision(8)).toString();
    const t = FRACTAL_TYPES.indexOf(fractalType);
    return `${coord(view.x)},${coord(view.y)},${zoom},${t},${fractalPalette},${juliaIdx}`;
  }

  function parseFractalTypeChar(c) {
    const i = Number(c);
    if (Number.isFinite(i) && i >= 0 && i < FRACTAL_TYPES.length) return FRACTAL_TYPES[i];
    return null;
  }

  function readView() {
    const raw = (window.location && window.location.hash) || '';
    let hash = raw.replace(/^#/, '');
    try {
      hash = decodeURIComponent(hash);
    } catch {
      // keep the raw hash
    }
    const result = { ...DEFAULT_VIEW };
    if (hash.startsWith('mandelbrot=')) {
      try {
        const value = new URLSearchParams(hash).get('mandelbrot') || '';
        const parts = value.split(',');
        if (parts.length >= 3 && parts.slice(0, 3).every((part) => part.trim() !== '')) {
          const x = Number(parts[0]);
          const y = Number(parts[1]);
          const zoom = Number(parts[2]);
          if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(zoom) && zoom > 0) {
            result.x = clamp(x, -4, 4);
            result.y = clamp(y, -4, 4);
            result.zoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
          }
        }
        if (parts.length >= 4) {
          const t = parseFractalTypeChar(parts[3]);
          if (t) fractalType = t;
        }
        if (parts.length >= 5) {
          const p = Number(parts[4]);
          if (Number.isFinite(p) && p >= 0 && p < PALETTE_NAMES.length) fractalPalette = p;
        }
        if (parts.length >= 6) {
          const j = Number(parts[5]);
          if (Number.isFinite(j) && j >= 0 && j < JULIA_CONSTANTS.length) juliaIdx = j;
        }
      } catch {
        // fall through to the default view
      }
    }
    return result;
  }

  function refreshStyle() {
    const style = getComputedStyle(terminal);
    fontSize = parseFloat(style.fontSize) || 14;
    fontFamily = style.fontFamily || 'monospace';
    dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  function setupCanvas() {
    width = Math.max(1, terminal.clientWidth);
    height = Math.max(1, terminal.clientHeight - TITLEBAR_H);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
  }

  function specFor(kind) {
    const iter = iterationLimit();
    const isPreview = kind === 'preview';
    const isFinal = kind === 'final';
    const maxDim = kind === 'low'
      ? Math.min(width * dpr, 420)
      : isPreview
        ? Math.min(width * dpr, 480)
        : Math.min(width * dpr, 1280);
    const aspect = height / Math.max(1, width);
    let w = Math.max(64, Math.round(maxDim));
    let h = Math.max(48, Math.round(w * aspect));

    const workCap = isPreview
      ? 32000000
      : isFinal
        ? 240000000
        : kind === 'high'
          ? 120000000
          : 16000000;
    const minPixels = isPreview ? 20000 : isFinal ? 60000 : kind === 'high' ? 40000 : 12000;
    const maxPixels = isPreview ? 300000 : 900000;
    const pixelCap = Math.max(minPixels, Math.floor(workCap / Math.max(1, iter)));
    const cap = Math.min(maxPixels, pixelCap);
    if (w * h > cap) {
      const f = Math.sqrt(cap / (w * h));
      w = Math.max(48, Math.floor(w * f));
      h = Math.max(32, Math.floor(h * f));
    }

    let maxIter;
    if (kind === 'low') {
      maxIter = Math.max(40, Math.min(500, Math.round(iter * 0.55)));
    } else if (isPreview) {
      maxIter = Math.min(600, Math.max(80, Math.round(iter * 0.6)));
    } else {
      maxIter = iter;
    }

    const juliaConst = JULIA_CONSTANTS[juliaIdx % JULIA_CONSTANTS.length];
    return {
      width: w,
      height: h,
      cx: view.x,
      cy: view.y,
      span: currentSpan(),
      maxIter,
      type: fractalType,
      palette: fractalPalette,
      jx: fractalType === 'julia' ? juliaConst.jx : undefined,
      jy: fractalType === 'julia' ? juliaConst.jy : undefined,
      juliaIdx
    };
  }

  function cancelWorker() {
    if (!worker) return;
    const old = worker;
    worker = null;
    old.onmessage = null;
    old.onerror = null;
    old.onmessageerror = null;
    try { old.terminate(); } catch {}
  }

  function currentJobs() {
    const low = specFor('low');
    const high = specFor('high');
    const final = specFor('final');
    const jobs = [
      { kind: 'low', spec: low },
      { kind: 'high', spec: high }
    ];
    const needsFinal = (final.width > high.width || final.height > high.height) &&
      (high.width < width * dpr * 0.85 || high.height < height * dpr * 0.85);
    if (needsFinal) jobs.push({ kind: 'final', spec: final });
    return jobs;
  }

  function cancelPreviewWorker() {
    previewGen++;
    previewPending = false;
    if (!previewWorker) return;
    const old = previewWorker;
    previewWorker = null;
    old.onmessage = null;
    old.onerror = null;
    old.onmessageerror = null;
    try { old.terminate(); } catch {}
  }

  function ensurePreviewWorker() {
    if (previewBroken || typeof Worker === 'undefined') return null;
    if (previewWorker) return previewWorker;
    try {
      const next = new Worker(workerUrl);
      next.onmessage = (event) => {
        if (!running || event.data.id !== previewGen) return;
        previewPending = false;
        drawPixels(event.data.buffer, event.data.width, event.data.height, event.data.kind);
      };
      next.onerror = () => {
        previewBroken = true;
        cancelPreviewWorker();
      };
      next.onmessageerror = next.onerror;
      previewWorker = next;
      return previewWorker;
    } catch {
      previewBroken = true;
      return null;
    }
  }

  function requestPreview() {
    if (!running || previewPending) return;
    const now = performance.now();
    if (now - lastPreviewAt < 40) return;
    lastPreviewAt = now;
    const spec = specFor('preview');
    const w = ensurePreviewWorker();
    if (!w) {
      if ((!worker && workerBroken) || typeof Worker === 'undefined') {
        fallbackOne(generation, spec);
      }
      return;
    }
    previewPending = true;
    const gen = ++previewGen;
    try {
      w.postMessage({ id: gen, kind: 'preview', ...spec });
    } catch {
      previewBroken = true;
      cancelPreviewWorker();
    }
  }

  function scheduleCommit(delay) {
    clearTimeout(commitTimer);
    commitTimer = setTimeout(() => {
      commitTimer = 0;
      commitRender();
    }, delay);
  }

  function beginInteraction() {
    if (interacting) return;
    interacting = true;
    generation++;
    cancelWorker();
    clearTimeout(commitTimer);
    commitTimer = 0;
  }

  function commitRender() {
    clearTimeout(commitTimer);
    commitTimer = 0;
    interacting = false;
    cancelPreviewWorker();
    startRender();
  }

  function ensureWorker() {
    if (workerBroken || typeof Worker === 'undefined') return null;
    if (worker) return worker;
    try {
      const next = new Worker(workerUrl);
      next.onmessage = (event) => {
        if (!running || event.data.id !== generation) return;
        drawPixels(event.data.buffer, event.data.width, event.data.height, event.data.kind);
      };
      next.onerror = () => {
        workerBroken = true;
        cancelWorker();
        if (!running) return;
        const gen = generation;
        fallbackRender(gen, currentJobs());
      };
      next.onmessageerror = next.onerror;
      worker = next;
      return worker;
    } catch {
      workerBroken = true;
      return null;
    }
  }

  function startRender() {
    if (!running) return;
    clearTimeout(renderTimer);
    renderTimer = 0;
    clearTimeout(commitTimer);
    commitTimer = 0;
    interacting = false;
    generation++;
    const gen = generation;
    lastRenderAt = performance.now();
    const jobs = currentJobs();

    cancelWorker();
    const w = ensureWorker();
    if (!w) {
      fallbackRender(gen, jobs);
      return;
    }
    try {
      for (const job of jobs) {
        w.postMessage({ id: gen, kind: job.kind, ...job.spec });
      }
    } catch {
      workerBroken = true;
      cancelWorker();
      fallbackRender(gen, jobs);
    }
  }

  function requestRender(immediate) {
    if (!running) return;
    if (immediate) {
      clearTimeout(renderTimer);
      renderTimer = 0;
      startRender();
      return;
    }
    if (renderTimer) return;
    const wait = Math.max(0, 60 - (performance.now() - lastRenderAt));
    renderTimer = setTimeout(() => {
      renderTimer = 0;
      startRender();
    }, wait);
  }

  // Shared compute for both worker and fallback. Mirrors the worker's iterate().
  function computeRow(spec, data, row) {
    const ySpan = (spec.span * spec.height) / spec.width;
    const xLeft = spec.cx - spec.span / 2;
    const yTop = spec.cy + ySpan / 2;
    const dx = spec.span / spec.width;
    const dy = ySpan / spec.height;
    const ci = yTop - (row + 0.5) * dy;
    const maxIter = spec.maxIter;
    const isJulia = spec.type === 'julia';
    const juliaConst = JULIA_CONSTANTS[spec.juliaIdx % JULIA_CONSTANTS.length];
    const cJx = isJulia ? juliaConst.jx : 0;
    let ciC = isJulia ? juliaConst.jy : ci;
    if (spec.type === 'burningship') ciC = -ciC; // burningship flipped vertically
    let p = row * spec.width * 4;

    for (let x = 0; x < spec.width; x++) {
      const cr = xLeft + (x + 0.5) * dx;
      let zr = isJulia ? cr : 0;
      let zi = isJulia ? ci : 0;
      const crC = isJulia ? cJx : cr;
      let iter = 0;
      while (iter < maxIter) {
        const zr2 = zr * zr;
        const zi2 = zi * zi;
        if (zr2 + zi2 > 4) break;
        if (spec.type === 'burningship') {
          const absZr = Math.abs(zr);
          const absZi = Math.abs(zi);
          zi = 2 * absZr * absZi + ciC;
          zr = absZr * absZr - absZi * absZi + crC;
        } else {
          zi = 2 * zr * zi + ciC;
          zr = zr2 - zi2 + crC;
        }
        iter++;
      }
      if (iter >= maxIter) {
        data[p] = 0;
        data[p + 1] = 0;
        data[p + 2] = 6;
      } else {
        const mag = zr * zr + zi * zi;
        const smooth = iter + 1 - Math.log2(Math.log(mag) * 0.5);
        const idx = ((Math.floor(Math.max(0, smooth) * 2) % 256) + 256) % 256;
        const c = idx * 3;
        data[p] = PALETTE[c];
        data[p + 1] = PALETTE[c + 1];
        data[p + 2] = PALETTE[c + 2];
      }
      data[p + 3] = 255;
      p += 4;
    }
  }

  function fallbackRender(gen, jobs) {
    let index = 0;
    const next = () => {
      if (!running || gen !== generation) return;
      if (index >= jobs.length) return;
      const job = jobs[index++];
      fallbackOne(gen, job.spec, job.kind, next);
    };
    next();
  }

  function fallbackOne(gen, spec, kind, done) {
    if (!running || gen !== generation) return;
    const data = new Uint8ClampedArray(spec.width * spec.height * 4);
    let row = 0;

    const step = () => {
      if (!running || gen !== generation) return;
      const deadline = performance.now() + 8;
      while (row < spec.height && performance.now() < deadline) {
        computeRow(spec, data, row);
        row++;
      }
      if (row < spec.height) {
        setTimeout(step, 0);
        return;
      }
      drawPixels(data.buffer, spec.width, spec.height, kind);
      if (done) done();
    };
    step();
  }

  function drawPixels(buffer, w, h, kind) {
    if (!running || !fractalCanvas || !fractalCtx) return;
    if (fractalCanvas.width !== w) fractalCanvas.width = w;
    if (fractalCanvas.height !== h) fractalCanvas.height = h;
    const image = fractalCtx.createImageData(w, h);
    image.data.set(new Uint8ClampedArray(buffer));
    fractalCtx.putImageData(image, 0, 0);
    drawScene();
  }

  function typeBadge() {
    if (fractalType === 'julia') return `[J${juliaIdx}]`;
    if (fractalType === 'burningship') return '[B]';
    return '[M]';
  }

  function drawHud() {
    const pad = 6;
    let hudFont = fontSize;
    const modeTxt = FRACTAL_TYPE_NAMES[fractalType] + (fractalType === 'julia' ? ` c${juliaIdx}` : '');
    const palTxt = ` p${fractalPalette}`;
    let hud = coarse
      ? `${typeBadge()}${palTxt}  zoom ${formatZoom(view.zoom)}  iter ${iterationLimit()}`
      : `${modeTxt}${palTxt}  x ${formatCoord(view.x)}  y ${formatCoord(view.y)}  zoom ${formatZoom(view.zoom)}  iter ${iterationLimit()}`;

    ctx.font = `${hudFont}px ${fontFamily}`;
    let hudW = ctx.measureText(hud).width + pad * 2;
    if (hudW > width - 20) {
      hud = coarse
        ? `${typeBadge()}  z ${formatZoom(view.zoom)}  i ${iterationLimit()}`
        : `${modeTxt}  z ${formatZoom(view.zoom)}  i ${iterationLimit()}`;
      hudW = ctx.measureText(hud).width + pad * 2;
    }
    if (hudW > width - 20) {
      hudFont = Math.max(9, Math.round(fontSize * 0.8));
      ctx.font = `${hudFont}px ${fontFamily}`;
      hudW = ctx.measureText(hud).width + pad * 2;
    }

    const hudH = hudFont + pad * 2;
    const hudX = coarse ? Math.max(10, (width - hudW) / 2) : 10;

    // shortcuts button on the right (desktop only)
    shortcutsButton = null;
    if (!coarse) {
      const btnLabel = '[shortcuts]';
      const btnW = ctx.measureText(btnLabel).width + pad * 2;
      const btnX = width - btnW - 10;
      if (btnX > hudX + hudW + 8) {
        shortcutsButton = { x: btnX, y: 8, w: btnW, h: hudH };
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(btnX, 8, btnW, hudH);
        ctx.fillStyle = '#a5b4fc';
        ctx.textAlign = 'center';
        ctx.fillText(btnLabel, btnX + btnW / 2, 8 + pad);
        ctx.textAlign = 'left';
      }
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(hudX, 8, hudW, hudH);
    ctx.fillStyle = '#a5b4fc';
    ctx.textAlign = coarse ? 'center' : 'left';
    ctx.fillText(hud, coarse ? hudX + hudW / 2 : 10 + pad, 8 + pad);
    ctx.textAlign = 'left';
    return hudH;
  }

  function drawFooter() {
    const rowGap = 6;
    ctx.font = `${fontSize}px ${fontFamily}`;
    const mobile = coarse;
    const pad = mobile ? 4 : 6;
    const gap = mobile ? 4 : 8;
    const bh = fontSize + pad * 2;
    const maxRowWidth = Math.max(1, width - 16);

    let rows;
    if (mobile) {
      const main = [
        ['[-]', 'zoomOut'],
        ['[+]', 'zoomIn'],
        ['[share]', 'share'],
        [mobileMoreOpen ? '[less]' : '[more]', 'more'],
        ['[quit]', 'quit']
      ];
      const extra = mobileMoreOpen
        ? [
            ['[reset]', 'reset'],
            ['[type]', 'type'],
            ['[pal]', 'palette'],
            ['[julia]', 'julia'],
            ['[png]', 'export']
          ]
        : [];
      rows = extra.length ? [extra, main] : [main];
    } else {
      rows = [[
        ['[ - ]', 'zoomOut'],
        ['[ + ]', 'zoomIn'],
        ['[ reset ]', 'reset'],
        ['[ share ]', 'share'],
        ['[ quit ]', 'quit']
      ]];
    }

    // Wrap a row only if it exceeds the available width.
    const wrapped = [];
    for (const row of rows) {
      let current = [];
      let currentW = 0;
      for (const [label, action] of row) {
        const w = ctx.measureText(label).width + pad * 2;
        if (current.length && currentW + gap + w > maxRowWidth) {
          wrapped.push(current);
          current = [];
          currentW = 0;
        }
        current.push({ label, action, w });
        currentW += (current.length > 1 ? gap : 0) + w;
      }
      if (current.length) wrapped.push(current);
    }

    const totalH = wrapped.length * bh + rowGap * (wrapped.length - 1);
    let top = Math.max(8, height - 8 - totalH);
    footerHits = [];

    wrapped.forEach((group) => {
      const rowW = group.reduce((sum, item) => sum + item.w, 0) + gap * (group.length - 1);
      let bx = Math.max(8, (width - rowW) / 2);
      group.forEach(({ label, action, w }) => {
        footerHits.push({ x: bx, y: top, w, h: bh, action });
        ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
        ctx.fillRect(bx, top, w, bh);
        ctx.fillStyle = '#e9eaff';
        ctx.textAlign = 'center';
        ctx.fillText(label, bx + w / 2, top + pad);
        bx += w + gap;
      });
      top += bh + rowGap;
    });
    ctx.textAlign = 'left';
  }

  function drawShortcutsPanel(hudH) {
    if (coarse) return;
    const pad = 6;
    const gap = 8;
    const rowGap = 4;
    const shortcuts = [
      ['t', 'cycle type (M/J/B)'],
      ['p', 'cycle palette'],
      ['j', 'cycle Julia c (julia only)'],
      ['e', 'export PNG'],
      ['arrows / WASD', 'pan'],
      ['+/- / wheel', 'zoom'],
      ['0 / r', 'reset view'],
      ['c', 'copy share link'],
      ['q / esc / ctrl+c', 'quit']
    ];
    ctx.font = `${fontSize}px ${fontFamily}`;
    const widths = shortcuts.map(([k, d]) => ctx.measureText(`${k}  ${d}`).width + pad * 2);
    const maxW = Math.max(...widths);
    const panelW = maxW + pad * 2;
    const bh = fontSize + pad * 2;
    const panelH = shortcuts.length * bh + rowGap * (shortcuts.length - 1);
    const panelX = width - panelW - 10;
    const panelY = 8 + hudH + 8;

    // Background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);

    // Items
    ctx.textAlign = 'left';
    shortcuts.forEach(([k, d], i) => {
      const y = panelY + pad + i * (bh + rowGap);
      const x = panelX + pad;
      // Key
      ctx.fillStyle = '#a5b4fc';
      ctx.fillText(k, x, y);
      // Description
      const kW = ctx.measureText(k).width + 8;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(d, x + kW, y);
    });
    ctx.textAlign = 'left';
  }

  function drawToast(hudH) {
    if (!toastText) return;
    const pad = 6;
    ctx.font = `${fontSize}px ${fontFamily}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(toastText).width + pad * 2;
    const ty = 8 + hudH + 8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
    ctx.fillRect((width - tw) / 2, ty, tw, fontSize + pad * 2);
    ctx.fillStyle = '#e9eaff';
    ctx.fillText(toastText, width / 2, ty + pad);
    ctx.textAlign = 'left';
  }

  function drawScene() {
    if (!running || !ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    if (fractalCanvas && fractalCanvas.width && fractalCanvas.height) {
      ctx.imageSmoothingEnabled = true;
      try { ctx.imageSmoothingQuality = 'high'; } catch {}
      ctx.drawImage(fractalCanvas, 0, 0, width, height);
    }
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    const hudH = drawHud();
    drawFooter();
    if (shortcutsOpen && !coarse) drawShortcutsPanel(hudH);
    drawToast(hudH);
  }

  function toast(text) {
    toastText = text;
    if (running) drawScene();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastText = '';
      toastTimer = 0;
      if (running) drawScene();
    }, 2200);
  }

  function shareView() {
    const hash = `mandelbrot=${formatView()}`;
    try {
      window.history.replaceState(null, '', `#${hash}`);
    } catch {
      // address bar is optional
    }
    const url = opts && typeof opts.shareUrl === 'function'
      ? opts.shareUrl(hash)
      : `${(window.location.href || '').split('#')[0]}#${hash}`;
    const copy = opts && typeof opts.copy === 'function'
      ? opts.copy
      : (text) => {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            return navigator.clipboard.writeText(text).then(() => true, () => false);
          }
          return Promise.resolve(false);
        };
    let result;
    try {
      result = copy(url);
    } catch {
      result = false;
    }
    Promise.resolve(result).then(
      (copied) => {
        if (running) toast(copied ? 'link copied' : 'link in address bar');
      },
      () => {
        if (running) toast('link in address bar');
      }
    );
  }

  function cycleType() {
    const i = FRACTAL_TYPES.indexOf(fractalType);
    const next = (i + 1) % FRACTAL_TYPES.length;
    fractalType = FRACTAL_TYPES[next];
    if (fractalType === 'julia') juliaIdx = 0;
    toast(`type: ${FRACTAL_TYPE_NAMES[fractalType]}`);
    requestRender(true);
  }

  function cyclePalette() {
    fractalPalette = (fractalPalette + 1) % PALETTE_NAMES.length;
    toast(`palette: ${PALETTE_NAMES[fractalPalette]}`);
    requestRender(true);
  }

  function cycleJulia() {
    if (fractalType !== 'julia') {
      toast('switch to julia type first (t)');
      return;
    }
    juliaIdx = (juliaIdx + 1) % JULIA_CONSTANTS.length;
    const c = JULIA_CONSTANTS[juliaIdx];
    toast(`julia c = ${c.jx}, ${c.jy}`);
    requestRender(true);
  }

  function exportPNG() {
    if (!running || !fractalCanvas || !fractalCanvas.width) return;
    try {
      const link = document.createElement('a');
      link.download = `fractal-${FRACTAL_TYPE_NAMES[fractalType]}-${formatZoom(view.zoom)}-${Date.now()}.png`;
      link.href = fractalCanvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast('png exported');
    } catch {
      toast('export failed');
    }
  }

  function zoomAt(factor, mx, my, interactive) {
    const oldSpan = currentSpan();
    const aspect = height / Math.max(1, width);
    const nx = mx / width - 0.5;
    const ny = 0.5 - my / height;
    const wx = view.x + nx * oldSpan;
    const wy = view.y + ny * oldSpan * aspect;
    view.zoom = clamp(view.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    const newSpan = currentSpan();
    view.x = clamp(wx - nx * newSpan, -4, 4);
    view.y = clamp(wy - ny * newSpan * aspect, -4, 4);
    if (interactive) {
      requestPreview();
      scheduleCommit(220);
    } else {
      requestRender(true);
    }
  }

  function panBy(dx, dy, interactive) {
    const span = currentSpan();
    view.x = clamp(view.x + dx * span, -4, 4);
    view.y = clamp(view.y + dy * span * (height / Math.max(1, width)), -4, 4);
    if (interactive) {
      requestPreview();
      scheduleCommit(220);
    } else {
      requestRender(true);
    }
  }

  function resetView() {
    view = { ...DEFAULT_VIEW };
    requestRender(true);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  const inBox = (point, box) =>
    point.x >= box.x &&
    point.x <= box.x + box.w &&
    point.y >= box.y &&
    point.y <= box.y + box.h;

  const shareButtonAt = (point) =>
    footerHits.some((box) => box.action === 'share' && inBox(point, box));

  function onKey(event) {
    const key = event.key;
    const code = event.code || '';
    const modified = event.ctrlKey || event.metaKey || event.altKey;

    if (key === 'Escape' || (event.ctrlKey && key === 'c') || (!modified && (key === 'q' || key === 'Q' || code === 'KeyQ'))) {
      event.preventDefault();
      event.stopPropagation();
      stop();
      return;
    }
    if (modified) return;

    const isLeft = key === 'ArrowLeft' || code === 'KeyA';
    const isRight = key === 'ArrowRight' || code === 'KeyD';
    const isUp = key === 'ArrowUp' || code === 'KeyW';
    const isDown = key === 'ArrowDown' || code === 'KeyS';
    const isZoomIn = key === '+' || key === '=' || code === 'Equal' || code === 'NumpadAdd';
    const isZoomOut = key === '-' || key === '_' || code === 'Minus' || code === 'NumpadSubtract';
    const isReset =
      key === '0' || key === 'r' || key === 'R' ||
      code === 'Digit0' || code === 'Numpad0' || code === 'KeyR';
    const isShare = key === 'c' || key === 'C' || code === 'KeyC';
    const isType = key === 't' || key === 'T' || code === 'KeyT';
    const isPalette = key === 'p' || key === 'P' || code === 'KeyP';
    const isJulia = key === 'j' || key === 'J' || code === 'KeyJ';
    const isExport = key === 'e' || key === 'E' || code === 'KeyE';

    if (isLeft) panBy(-0.12, 0);
    else if (isRight) panBy(0.12, 0);
    else if (isUp) panBy(0, 0.12);
    else if (isDown) panBy(0, -0.12);
    else if (isZoomIn) zoomAt(1.6, width / 2, height / 2);
    else if (isZoomOut) zoomAt(1 / 1.6, width / 2, height / 2);
    else if (isReset) {
      if (!event.repeat) resetView();
    } else if (isShare) {
      if (!event.repeat) shareView();
    } else if (isType) {
      if (!event.repeat) cycleType();
    } else if (isPalette) {
      if (!event.repeat) cyclePalette();
    } else if (isJulia) {
      if (!event.repeat) cycleJulia();
    } else if (isExport) {
      if (!event.repeat) exportPNG();
    } else {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
  }

  function startDrag(event, point) {
    drag = {
      id: event.pointerId,
      startX: point.x,
      startY: point.y,
      x: view.x,
      y: view.y,
      moved: false
    };
    try { canvas.setPointerCapture(event.pointerId); } catch {}
    canvas.style.cursor = 'grabbing';
  }

  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    canvas.style.cursor = coarse ? 'default' : 'grab';
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {}
    if (moved) commitRender();
    else {
      clearTimeout(commitTimer);
      commitTimer = 0;
      interacting = false;
    }
  }

  function pinchPairs() {
    return [...pointers.entries()].slice(0, 2);
  }

  function pinchDistance(pairs) {
    const [a, b] = pairs;
    return Math.max(1, Math.hypot(a[1].x - b[1].x, a[1].y - b[1].y));
  }

  function pinchMid(pairs) {
    const [a, b] = pairs;
    return { x: (a[1].x + b[1].x) / 2, y: (a[1].y + b[1].y) / 2 };
  }

  function beginPinch() {
    const pairs = pinchPairs();
    if (pairs.length < 2) return;
    pinch = {
      startDist: pinchDistance(pairs),
      startMid: pinchMid(pairs),
      startView: { x: view.x, y: view.y, zoom: view.zoom },
      moved: false
    };
    drag = null;
    for (const id of pointers.keys()) {
      try { canvas.setPointerCapture(id); } catch {}
    }
  }

  function updatePinch() {
    const pairs = pinchPairs();
    if (pairs.length < 2) return;
    const a = pairs[0][1];
    const b = pairs[1][1];
    const distNow = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    const mid = pinchMid(pairs);
    const span = currentSpan();
    const aspect = height / Math.max(1, width);
    const nx = pinch.startMid.x / width - 0.5;
    const ny = 0.5 - pinch.startMid.y / height;
    const wx = pinch.startView.x + nx * span;
    const wy = pinch.startView.y + ny * span * aspect;
    view.zoom = clamp(pinch.startView.zoom * (distNow / pinch.startDist), MIN_ZOOM, MAX_ZOOM);
    const newSpan = currentSpan();
    view.x = clamp(wx - nx * newSpan, -4, 4);
    view.y = clamp(wy - ny * newSpan * aspect, -4, 4);
    const dx = mid.x - pinch.startMid.x;
    const dy = mid.y - pinch.startMid.y;
    view.x = clamp(view.x - dx * newSpan / width, -4, 4);
    view.y = clamp(view.y + dy * newSpan / width, -4, 4);
    if (Math.abs(dx) + Math.abs(dy) > 2 || Math.abs(distNow - pinch.startDist) > 2) pinch.moved = true;
    requestPreview();
    scheduleCommit(220);
  }

  function onPointerEnd(event) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {}
    if (pinch) {
      if (pointers.size >= 2) {
        beginPinch();
        return;
      }
      const moved = pinch.moved;
      pinch = null;
      if (pointers.size === 1) {
        const [id, point] = [...pointers.entries()][0];
        clearTimeout(commitTimer);
        commitTimer = 0;
        drag = {
          id,
          startX: point.x,
          startY: point.y,
          x: view.x,
          y: view.y,
          moved
        };
        try { canvas.setPointerCapture(id); } catch {}
        return;
      }
      drag = null;
      if (moved) commitRender();
      else {
        clearTimeout(commitTimer);
        commitTimer = 0;
        interacting = false;
      }
      return;
    }
    if (drag && event.pointerId === drag.id) endDrag(event);
  }

  function onResizeNow() {
    if (!running || !terminal) return;
    const nextW = Math.max(1, terminal.clientWidth);
    const nextH = Math.max(1, terminal.clientHeight - TITLEBAR_H);
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      Math.abs(nextW - width) <= 1 &&
      Math.abs(nextH - height) <= 1 &&
      Math.abs(nextDpr - dpr) < 0.01
    ) {
      return;
    }
    refreshStyle();
    coarse = isMobileLayout();
    if (coarse) shortcutsOpen = false;
    setupCanvas();
    drawScene();
    requestRender(true);
  }

  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResizeNow, 80);
  }

  function listenerOn(target, type, fn, options) {
    target.addEventListener(type, fn, options);
    return () => target.removeEventListener(type, fn, options);
  }

  const cleanups = [];

  function stop() {
    if (!running) return;
    running = false;
    generation++;
    clearTimeout(renderTimer);
    renderTimer = 0;
    clearTimeout(resizeTimer);
    resizeTimer = 0;
    clearTimeout(toastTimer);
    toastTimer = 0;
    toastText = '';
    drag = null;
    pointers.clear();
    pinch = null;
    shareArmed = false;
    shortcutsOpen = false;
    shortcutsButton = null;
    mobileMoreOpen = false;
    interacting = false;
    clearTimeout(commitTimer);
    commitTimer = 0;
    cancelPreviewWorker();
    cancelWorker();
    while (cleanups.length) {
      try { cleanups.pop()(); } catch {}
    }
    if (canvas) {
      canvas.remove();
      canvas = null;
    }
    if (terminal) terminal.classList.remove('mandelbrot');
    fractalCanvas = null;
    fractalCtx = null;
    ctx = null;
    terminal = null;
    const input = document.getElementById('cmd');
    if (input) {
      input.disabled = false;
      setTimeout(() => {
        if (!running) input.focus();
      }, 0);
    }
    const exit = opts && opts.onExit;
    opts = null;
    if (typeof exit === 'function') {
      try { exit(); } catch {}
    }
  }

  function open(options = {}) {
    if (running) return false;
    const term = document.querySelector('.terminal');
    if (!term) return false;
    const nextCanvas = document.createElement('canvas');
    nextCanvas.className = 'mandelbrot-screen';
    nextCanvas.setAttribute('aria-hidden', 'true');
    term.appendChild(nextCanvas);
    let context = null;
    try {
      context = nextCanvas.getContext('2d');
    } catch {
      context = null;
    }
    const offscreen = document.createElement('canvas');
    let offCtx = null;
    try {
      offCtx = offscreen.getContext('2d');
    } catch {
      offCtx = null;
    }
    if (!context || !offCtx) {
      nextCanvas.remove();
      return false;
    }

    opts = options || {};
    terminal = term;
    canvas = nextCanvas;
    ctx = context;
    fractalCanvas = offscreen;
    fractalCtx = offCtx;
    workerBroken = false;
    view = readView();
    coarse = isMobileLayout();
    shortcutsOpen = false;
    mobileMoreOpen = false;
    refreshStyle();
    setupCanvas();
    running = true;

    canvas.style.cursor = coarse ? 'default' : 'grab';
    terminal.classList.add('mandelbrot');
    const input = document.getElementById('cmd');
    if (input) {
      input.disabled = true;
      input.blur();
    }

    cleanups.push(listenerOn(window, 'keydown', onKey, true));
    cleanups.push(listenerOn(window, 'resize', onResize));

    cleanups.push(listenerOn(canvas, 'wheel', (event) => {
      event.preventDefault();
      const point = canvasPoint(event);
      const factor = Math.exp(-event.deltaY * 0.0015);
      beginInteraction();
      zoomAt(factor, point.x, point.y, true);
    }, { passive: false }));

    cleanups.push(listenerOn(canvas, 'contextmenu', (event) => event.preventDefault()));

    cleanups.push(listenerOn(canvas, 'click', (event) => {
      const point = canvasPoint(event);
      if (shortcutsOpen && shortcutsButton && inBox(point, shortcutsButton)) {
        shortcutsOpen = false;
        drawScene();
        return;
      }
      if (!coarse && shortcutsButton && inBox(point, shortcutsButton)) {
        event.preventDefault();
        event.stopPropagation();
        shortcutsOpen = !shortcutsOpen;
        drawScene();
        return;
      }
      const armed = shareArmed;
      shareArmed = false;
      if (!armed || !shareButtonAt(point)) return;
      event.preventDefault();
      event.stopPropagation();
      shareView();
    }));

    cleanups.push(listenerOn(canvas, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const point = canvasPoint(event);
      if (!coarse && shortcutsButton && inBox(point, shortcutsButton)) {
        event.preventDefault();
        return;
      }
      shareArmed = shareButtonAt(point);
      if (shareArmed) return;
      const button = footerHits.find((box) => inBox(point, box));
      if (button) {
        event.preventDefault();
        if (button.action === 'zoomIn') zoomAt(1.6, width / 2, height / 2);
        else if (button.action === 'zoomOut') zoomAt(1 / 1.6, width / 2, height / 2);
        else if (button.action === 'reset') resetView();
        else if (button.action === 'quit') stop();
        else if (button.action === 'more') {
          mobileMoreOpen = !mobileMoreOpen;
          drawScene();
        }
        else if (button.action === 'type') cycleType();
        else if (button.action === 'palette') cyclePalette();
        else if (button.action === 'julia') cycleJulia();
        else if (button.action === 'export') exportPNG();
        return;
      }
      event.preventDefault();
      beginInteraction();
      pointers.set(event.pointerId, point);
      try { canvas.setPointerCapture(event.pointerId); } catch {}
      if (pointers.size === 1) {
        startDrag(event, point);
      } else if (pointers.size === 2) {
        beginPinch();
      }
    }));

    cleanups.push(listenerOn(canvas, 'pointermove', (event) => {
      if (!pointers.has(event.pointerId)) return;
      const point = canvasPoint(event);
      pointers.set(event.pointerId, point);
      event.preventDefault();
      if (pinch && pointers.size >= 2) {
        updatePinch();
        return;
      }
      if (!drag || event.pointerId !== drag.id) return;
      const dx = point.x - drag.startX;
      const dy = point.y - drag.startY;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (!drag.moved) return;
      const span = currentSpan();
      view.x = clamp(drag.x - (dx * span) / width, -4, 4);
      view.y = clamp(drag.y + (dy * span) / width, -4, 4);
      requestPreview();
      scheduleCommit(220);
    }));

    cleanups.push(listenerOn(canvas, 'pointerup', onPointerEnd));
    cleanups.push(listenerOn(canvas, 'pointercancel', onPointerEnd));

    drawScene();
    requestRender(true);
    return true;
  }

  window.ZerozeroMandelbrot = { open };
})();

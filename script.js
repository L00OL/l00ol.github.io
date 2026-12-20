(() => {
  const screen = document.getElementById('screen');
  const viewport = document.getElementById('viewport');
  const form = document.getElementById('form');
  const input = document.getElementById('cmd');
  const promptLabel = document.querySelector('.prompt');
  const fade = document.getElementById('fade');

  const lightScheme =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: light)');
  if (lightScheme && lightScheme.matches) {
    const shell = document.querySelector('.terminal');
    if (shell) shell.inert = true;
  }

  const HOME = '/home/lol';
  const ROW_HEIGHT = 16.8;
  const MAX_BUFFER = 4000;
  const START = Date.now();
  const CANONICAL_ORIGIN = 'https://l00ol.github.io';
  const SCRIPT_BASE = (() => {
    try {
      const url = (document.currentScript && document.currentScript.src) || window.location.href;
      return new URL('.', url).href;
    } catch {
      return window.location.href;
    }
  })();
  const SCRIPT_QUERY = (() => {
    try {
      const src = document.currentScript && document.currentScript.src;
      return src ? new URL(src).search : '';
    } catch {
      return '';
    }
  })();
  const assetUrl = (path) => new URL(path, SCRIPT_BASE).href;

  // epilogue milestones: 8 core "you actually poked around" actions.
  // nothing happens when the last one is triggered; the ending only shows
  // after the page is refreshed with all flags complete (like returning to
  // a main menu). reboot wipes the flags so you can start over.
  const EPILOGUE_KEY = 'zerozero.epilogue';
  const EPILOGUE_FLAGS = {
    'help-a': false,
    stillalive: false,
    break: false,
    'rm-rf': false,
    dvd: false,
    cmatrix: false,
    'ls-a': false,
    konami: false
  };
  let epilogueFlags = { ...EPILOGUE_FLAGS };
  let epilogueUnlocked = false;

  function loadEpilogueFlags() {
    try {
      const raw = localStorage.getItem(EPILOGUE_KEY);
      if (raw) epilogueFlags = { ...EPILOGUE_FLAGS, ...JSON.parse(raw) };
    } catch {}
  }
  function saveEpilogueFlags() {
    try { localStorage.setItem(EPILOGUE_KEY, JSON.stringify(epilogueFlags)); } catch {}
  }
  function setEpilogueFlag(key) {
    if (epilogueFlags[key]) return;
    epilogueFlags[key] = true;
    saveEpilogueFlags();
  }
  function epilogueComplete() {
    return Object.values(epilogueFlags).every(Boolean);
  }
  function resetEpilogueFlags() {
    epilogueFlags = { ...EPILOGUE_FLAGS };
    saveEpilogueFlags();
  }

  const ART = [
    '  ╦   ╔═╗ ╔═╗ ╔═╗ ╦',
    '  ║   ║║║ ║║║ ║ ║ ║',
    '  ╩═╝ ╚═╝ ╚═╝ ╚═╝ ╩═╝'
  ];

// babel: the library of babel
  const BABEL_ALPHABET = 'abcdefghijklmnopqrstuvwxyz ,.'; // 26 letters + space + comma + period
  const BABEL_LINES = 40;
  const BABEL_WIDTH = 80;
  const BABEL_WALLS = 4;
  const BABEL_SHELVES = 5;
  const BABEL_VOLUMES = 32;
  const BABEL_PAGES = 410;
  const BABEL_HEX = '0123456789abcdefghijklmnopqrstuvwxyz';
  const BABEL_PAGE_CHARS = BABEL_LINES * BABEL_WIDTH;
  const BABEL_PAGE_MAX = 29n ** BigInt(BABEL_PAGE_CHARS);
  const BABEL_BASE29_GROUP = 29n ** 8n;
  const BABEL_HUGE_PREFIX = '~';

  // 256-bit splitmix64 hash/PRNG for deterministic page generation
  const BABEL_HASH_MASK64 = (1n << 64n) - 1n;
  const BABEL_HASH_LANE_SEEDS = [
    0x2360ed858baaa11en,
    0x04c6952b5959308en,
    0x13a9e0e9c9c6a4fdn,
    0x1b299a9f99cd16fen
  ];
  const BABEL_HASH_LANE_MIXES = [
    0x9e3779b97f4a7fb6n,
    0xbf58476d1ce4e5b9n,
    0x94d049bb133111ebn,
    0xd6e8feb86659fd93n
  ];

  function babelMix64(value) {
    let z = value & BABEL_HASH_MASK64;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & BABEL_HASH_MASK64;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & BABEL_HASH_MASK64;
    return (z ^ (z >> 31n)) & BABEL_HASH_MASK64;
  }

  function babelHashLanes(text) {
    let lanes = BABEL_HASH_LANE_SEEDS.map((seed) => BigInt(seed));
    for (let i = 0; i < text.length; i++) {
      const char = BigInt(text.charCodeAt(i));
      for (let lane = 0; lane < 4; lane++) {
        lanes[lane] = babelMix64(lanes[lane] ^ char ^ BABEL_HASH_LANE_MIXES[lane]);
      }
    }
    return lanes;
  }

  function babelRandom256(text) {
    const states = babelHashLanes(text);
    let index = 0;
    return () => {
      const lane = index % 4;
      index++;
      const state = (states[lane] + 0x9e3779b97f4a7fb6n) & BABEL_HASH_MASK64;
      states[lane] = state;
      const value = babelMix64(state);
      return Number(value & 0xffffffffn) / 4294967296;
    };
  }

  function babelBase36(random, length) {
    let out = '';
    for (let i = 0; i < length; i++) {
      out += BABEL_HEX[Math.floor(random() * BABEL_HEX.length)];
    }
    return out;
  }

  function babelParseCoordinate(text, min, max) {
    if (!/^[0-9]+$/.test(text)) return null;
    const value = Number(text);
    if (!Number.isSafeInteger(value) || value < min || value > max) return null;
    return value;
  }

  function babelValidHexagon(hexagon) {
    if (!/^[0-9a-z~]+$/.test(hexagon)) return false;
    if (!hexagon.startsWith(BABEL_HUGE_PREFIX)) return true;
    return babelDecodePage(hexagon.slice(1)) !== null;
  }

  function babelMakeLocation(hexagon, wall, shelf, volume, page) {
    if (!babelValidHexagon(hexagon)) return null;
    return { hexagon, wall, shelf, volume, page };
  }

  function babelParseLocation(raw) {
    if (raw === undefined || raw === null) return null;
    const text = String(raw).trim();
    if (!text) return null;

    // Reject excessively long hexagons early (DoS prevention)
    const hexPrefixMatch = text.match(/^([0-9a-z~]+)/);
    if (hexPrefixMatch && hexPrefixMatch[1].startsWith(BABEL_HUGE_PREFIX)) {
      if (hexPrefixMatch[1].length > 1 + BABEL_MAX_HEX_LEN) return null;
    }

    // filesystem-style: .../babel/<hex>/w<wall>/s<shelf>/v<volume>/p<page>.txt
    const fsMatch = /(?:^|\/)babel\/([0-9a-z~]+)\/w([0-9]+)\/s([0-9]+)\/v([0-9]+)\/p([0-9]+)\.txt$/.exec(text);
    if (fsMatch) {
      const hexagon = fsMatch[1].toLowerCase();
      // Long hexagons encode the full page; coordinates are meaningless.
      if (hexagon.startsWith(BABEL_HUGE_PREFIX)) {
        return babelMakeLocation(hexagon, 1, 1, 1, 1);
      }
      const wall = babelParseCoordinate(fsMatch[2], 1, BABEL_WALLS);
      const shelf = babelParseCoordinate(fsMatch[3], 1, BABEL_SHELVES);
      const volume = babelParseCoordinate(fsMatch[4], 1, BABEL_VOLUMES);
      const page = babelParseCoordinate(fsMatch[5], 1, BABEL_PAGES);
      if (wall === null || shelf === null || volume === null || page === null) return null;
      return babelMakeLocation(hexagon, wall, shelf, volume, page);
    }

    // full library address: <hex>-w<wall>-s<shelf>-v<volume>[:<page>]
    const full = /^([0-9a-z~]+)-w([0-9]+)-s([0-9]+)-v([0-9]+)(?::([0-9]+))?$/.exec(text);
    if (full) {
      const hexagon = full[1].toLowerCase();
      // Long hexagons encode the full page; coordinates are meaningless.
      if (hexagon.startsWith(BABEL_HUGE_PREFIX)) {
        return babelMakeLocation(hexagon, 1, 1, 1, 1);
      }
      const wall = babelParseCoordinate(full[2], 1, BABEL_WALLS);
      const shelf = babelParseCoordinate(full[3], 1, BABEL_SHELVES);
      const volume = babelParseCoordinate(full[4], 1, BABEL_VOLUMES);
      const page = full[5] ? babelParseCoordinate(full[5], 1, BABEL_PAGES) : 1;
      if (wall === null || shelf === null || volume === null || page === null) return null;
      return babelMakeLocation(hexagon, wall, shelf, volume, page);
    }

    // <hex>:<page>, defaulting to the first volume
    const short = /^([0-9a-z~]+):([0-9]+)$/.exec(text);
    if (short) {
      const hexagon = short[1].toLowerCase();
      if (hexagon.startsWith(BABEL_HUGE_PREFIX)) {
        return babelMakeLocation(hexagon, 1, 1, 1, 1);
      }
      const page = babelParseCoordinate(short[2], 1, BABEL_PAGES);
      if (page === null) return null;
      return babelMakeLocation(hexagon, 1, 1, 1, page);
    }

    // <hex> only, defaulting to w1-s1-v1:p1
    if (/^[0-9a-z~]+$/.test(text)) {
      return babelMakeLocation(text.toLowerCase(), 1, 1, 1, 1);
    }

    return null;
  }

  function babelLocationText(location, page = true) {
    let text = `${location.hexagon}-w${location.wall}-s${location.shelf}-v${location.volume}`;
    if (page) text += `:${location.page}`;
    return text;
  }

  function babelEncodePage(content) {
    if (content.length !== BABEL_PAGE_CHARS) return null;
    let value = 0n;
    for (const char of content) {
      const digit = BABEL_ALPHABET.indexOf(char);
      if (digit < 0) return null;
      value = value * 29n + BigInt(digit);
    }
    return `${BABEL_HUGE_PREFIX}${value.toString(36)}`;
  }

  // Maximum valid long hexagon length (~3040 chars for 29^3200 in base 36)
  const BABEL_MAX_HEX_LEN = 3100;

  function babelDecodePage(hex) {
    if (hex.length > BABEL_MAX_HEX_LEN) return null;
    let value = 0n;
    for (const char of hex.toLowerCase()) {
      const digit = /[0-9]/.test(char)
        ? char.charCodeAt(0) - 48
        : 10 + char.charCodeAt(0) - 97;
      if (digit < 0 || digit > 35) return null;
      value = value * 36n + BigInt(digit);
    }
    if (value >= BABEL_PAGE_MAX) return null;

    const chars = new Array(BABEL_PAGE_CHARS).fill('a');
    let index = BABEL_PAGE_CHARS - 1;
    let remaining = value;
    while (remaining > 0n) {
      if (index < 0) return null;
      let group = Number(remaining % BABEL_BASE29_GROUP);
      remaining /= BABEL_BASE29_GROUP;
      for (let i = 0; i < 8 && index >= 0; i++) {
        chars[index--] = BABEL_ALPHABET[group % 29];
        group = Math.floor(group / 29);
      }
    }
    return chars.join('');
  }

  function babelPageContent(location) {
    if (location.hexagon.startsWith(BABEL_HUGE_PREFIX)) {
      return babelDecodePage(location.hexagon.slice(1));
    }
    const random = babelRandom256(
      `babel:${location.hexagon}:${location.wall}:${location.shelf}:${location.volume}:${location.page}`
    );
    let content = '';
    for (let i = 0; i < BABEL_PAGE_CHARS; i++) {
      content += BABEL_ALPHABET[Math.floor(random() * BABEL_ALPHABET.length)];
    }
    return content;
  }

  function babelPageText(location) {
    const content = babelPageContent(location);
    if (content === null) return null;
    const lines = [];
    for (let i = 0; i < BABEL_LINES; i++) {
      lines.push(content.slice(i * BABEL_WIDTH, (i + 1) * BABEL_WIDTH));
    }
    return `${lines.join('\n')}\n`;
  }

  function babelPageTitle(location) {
    const random = babelRandom256(
      `babel-title:${location.hexagon}:${location.wall}:${location.shelf}:${location.volume}`
    );
    let title = babelBase36(random, 12);
    if (random() < 0.5) {
      const split = 1 + Math.floor(random() * 10);
      title = `${title.slice(0, split)}.${title.slice(split)}`;
    }
    return title;
  }

  function babelSearchId(phrase) {
    const random = babelRandom256(`babel-search-id:${phrase}`);
    let out = '';
    for (let i = 0; i < 32; i++) out += BABEL_HEX[Math.floor(random() * BABEL_HEX.length)];
    return out;
  }

  function babelSearchAliasPath(phrase) {
    return `~/babel/search/${babelSearchId(phrase)}/${babelSearchSlug(phrase)}.txt`;
  }

  // Hash-derived position for natural-looking placement (not always centered)
  function babelSearchPosition(phrase) {
    const random = babelRandom256(`babel-search-pos:${phrase}`);
    const pos = Math.floor(random() * (BABEL_PAGE_CHARS - phrase.length + 1));
    return {
      line: Math.floor(pos / BABEL_WIDTH) + 1,
      index: (pos % BABEL_WIDTH) + 1,
      endLine: Math.floor((pos + phrase.length - 1) / BABEL_WIDTH) + 1
    };
  }

  function babelSearchOffset(phrase) {
    const pos = babelSearchPosition(phrase);
    return (pos.line - 1) * BABEL_WIDTH + pos.index - 1;
  }

  function babelSearchPage(rawPhrase) {
    const phrase = babelNormalizePhrase(rawPhrase);
    if (!phrase) return null;

    // Deterministic base location from phrase
    const random = babelRandom256(`babel-search-base:${phrase}`);
    const baseLocation = {
      hexagon: babelBase36(random, 32),
      wall: 1 + Math.floor(random() * BABEL_WALLS),
      shelf: 1 + Math.floor(random() * BABEL_SHELVES),
      volume: 1 + Math.floor(random() * BABEL_VOLUMES),
      page: 1 + Math.floor(random() * BABEL_PAGES)
    };

    const baseContent = babelPageContent(baseLocation);
    if (baseContent === null) return null;

    // Overlay phrase at hash-derived position (looks natural, not centered)
    const pos = babelSearchPosition(phrase);
    const offset = (pos.line - 1) * BABEL_WIDTH + pos.index - 1;
    let content = baseContent.slice(0, offset) + phrase + baseContent.slice(offset + phrase.length);

    // Encode full page as long hexagon
    const encoded = babelEncodePage(content);
    if (!encoded) return null;

    const location = {
      hexagon: encoded,
      wall: 1,
      shelf: 1,
      volume: 1,
      page: 1
    };

    return {
      phrase,
      location,
      text: babelPageText(location),
      content,
      path: babelSearchAliasPath(phrase),
      position: pos
    };
  }

  function babelSearchSlug(phrase) {
    return phrase.toLowerCase().replace(/ /g, '-');
  }

  function babelSearchUnslug(slug) {
    if (!slug) return null;
    const phrase = slug.replace(/-/g, ' ');
    if (phrase !== phrase.toLowerCase()) return null;
    if (babelNormalizePhrase(phrase) !== phrase) return null;
    return phrase;
  }

  function babelParseSearchPath(raw) {
    if (raw === undefined || raw === null) return null;
    let text = String(raw).trim();
    if (!text) return null;
    if (text === '~') text = HOME;
    else if (text.startsWith('~/')) text = HOME + text.slice(1);
    else if (!text.startsWith('/')) text = resolvePath(text);

    const prefix = `${HOME}/babel/search/`;
    if (!text.startsWith(prefix)) return null;

    const segments = text.slice(prefix.length).split('/');
    if (segments.length !== 2) return null;

    const id = segments[0].toLowerCase();
    if (!/^[0-9a-z]+$/.test(id)) return null;

    const match = /^(.*)\.txt$/.exec(segments[1]);
    if (!match) return null;

    const phrase = babelSearchUnslug(match[1]);
    if (phrase === null) return null;

    // Create the search page synchronously
    const page = babelSearchPage(phrase);
    if (!page) return null;
    if (babelSearchId(phrase) !== id) return null;

    return { phrase: page.phrase, location: page.location, path: text, text: page.text };
  }

  function babelSearchNode(phrase, location, text) {
    return {
      [BABEL_NODE]: true,
      hexagon: location.hexagon,
      wall: location.wall,
      shelf: location.shelf,
      volume: location.volume,
      page: location.page,
      phrase,
      text
    };
  }

  function babelSearchIndexNode() {
    return { [BABEL_NODE]: true, hexagon: 'search', wall: 0, shelf: 0, volume: 0, page: 0 };
  }

  function babelRandomLocation() {
    const random = babelRandom256(`babel-random:${Date.now()}:${Math.random()}`);
    return {
      hexagon: babelBase36(random, 32),
      wall: 1 + Math.floor(random() * BABEL_WALLS),
      shelf: 1 + Math.floor(random() * BABEL_SHELVES),
      volume: 1 + Math.floor(random() * BABEL_VOLUMES),
      page: 1 + Math.floor(random() * BABEL_PAGES)
    };
  }

  function babelNormalizePhrase(phrase) {
    return phrase
      .toLowerCase()
      .split('')
      .filter((char) => BABEL_ALPHABET.includes(char))
      .join('')
      .trim();
  }

  function babelDroppedChars(phrase) {
    return [
      ...new Set(
        phrase
          .toLowerCase()
          .split('')
          .filter((char) => !BABEL_ALPHABET.includes(char))
      )
    ];
  }

  function babelIntro() {
    const row = (command, description) => {
      const visible = command.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const pad = ' '.repeat(Math.max(1, 30 - (2 + visible.length)));
      return `  ${command}${pad}${description}`;
    };
    return [
      'the library of babel',
      'an infinite catalogue of every possible page.',
      '',
      '∞ possible books · 410 pages per volume · 3200 characters per page',
      'an infinite library of hexagonal galleries: 4 walls, 5 shelves,',
      '32 volumes, 410 pages per volume. each page is 40 x 80 characters.',
      '',
      row('babel random', 'open a random page'),
      row('babel read &lt;address&gt;', 'read a page'),
      row('babel search &lt;phrase&gt;', 'build a search page with the phrase'),
      row('babel catalogue', 'browse curated pages'),
      row('babel passages', 'browse selected passages'),
      row('babel bookmarks', 'list saved pages'),
      row('babel coordinates', 'show the current page'),
      row('babel address', 'copy the full address'),
      row('babel ref', 'anatomy and address format'),
      row('babel share', 'share the current page'),
      '',
      'filesystem: cd babel; ls; cd 0; ls w1; cd s1; ls v1; cat p1.txt',
      'search pages live under babel/search/ and contain the phrase.',
      'bookmarks are stored in this browser.',
      '',
      'try: babel random',
      'or: help for shell commands'
    ];
  }

  function babelReadRows(location, text, note) {
    const lines = text.replace(/\n$/, '').split('\n');
    return [
      `<span class="a">babel</span>  ${esc(babelAddressShort(location))}`,
      msg(note || `${babelPageTitle(location)} · page ${location.page} of ${BABEL_PAGES}`),
      '',
      ...lines.map(esc),
      '',
      msg(`${babelAddressShort(location)} · babel random for another page · babel search &lt;phrase&gt; to find a phrase`)
    ];
  }

  function babelSearchRows(phrase, location, text, dropped, path, page) {
    const lines = text.replace(/\n$/, '').split('\n');
    const position = page?.position || { line: 1, index: 1, endLine: 1 };
    return [
      '<span class="a">babel</span>  search',
      msg(`normalized match · phrase: ${phrase}`),
      ...(dropped.length
        ? [msg(`normalized to the ${BABEL_ALPHABET.length}-symbol alphabet; dropped: ${dropped.map((char) => `"${char}"`).join(', ')}`)]
        : []),
      msg(`search page: ${path}`),
      msg(`library location: ${babelAddressShort(location)} — full address: babel address`),
      msg(`${babelPageTitle(location)} · page ${location.page} of ${BABEL_PAGES}`),
      msg(`phrase starts at line ${position.line}, index ${position.index}`),
      '',
      msg(`match — line ${position.line}, index ${position.index}${position.endLine > position.line ? `–${position.endLine}` : ''}`),
      `  ${esc(lines[position.line - 1] || '')}`,
      '',
      ...lines.map(esc),
      '',
      msg('the long hexagon encodes this full page; reading it returns the phrase.'),
      msg('same phrase gives the same page and address; no scan and no overlay.'),
      '',
      msg(`babel share read ${quoteArg(path)} — copy a link to this page`)
    ];
  }

  function babelSearchReadRows(phrase, location, text, path) {
    const lines = text.replace(/\n$/, '').split('\n');
    return [
      `<span class="a">babel</span>  read ${esc(path)}`,
      msg(`search page · phrase: ${phrase}`),
      msg(`${babelPageTitle(location)} · ${babelAddressShort(location)}`),
      '',
      ...lines.map(esc),
      '',
      msg('the long hexagon encodes this full page; reading it returns the phrase.'),
      msg('same phrase gives the same page and address; no scan and no overlay.'),
      msg('full address: babel address'),
      '',
      msg(`babel share read ${quoteArg(path)} — copy a link to this page`)
    ];
  }

  function babelFsPath(location) {
    const hex = location.hexagon.length > 64
      ? `${location.hexagon.slice(0, 25)}…${location.hexagon.slice(-12)}`
      : location.hexagon;
    return `~/babel/${hex}/w${location.wall}/s${location.shelf}/v${location.volume}/p${location.page}.txt`;
  }

  const BABEL_CATALOGUE = [
    {
      title: 'the complete works of shakespeare',
      phrase: 'the complete works of shakespeare',
      note: 'a real page containing the phrase; not the complete works'
    },
    {
      title: 'a description of this website',
      phrase: 'a description of this website',
      note: 'a phrase about this site, not a full description'
    },
    {
      title: 'the history of humanity',
      phrase: 'the history of humanity',
      note: 'a phrase about history, not a history'
    },
    {
      title: 'a book containing nothing but the letter a',
      phrase: 'aaaaaaaaaa',
      note: 'a short run of a characters; not a whole page of them'
    },
    {
      title: 'the exact source code of the library',
      phrase: 'the exact source code of the library',
      note: 'a self-referential phrase, not the actual source'
    },
    {
      title: 'the book you are currently reading',
      phrase: 'the book you are currently reading',
      note: 'a phrase about reading this page'
    }
  ];

  const BABEL_PASSAGES = [
    { phrase: 'hello, world.', note: 'a notable greeting' },
    { phrase: 'the answer is forty two', note: 'a familiar answer in an unexpected place' },
    { phrase: 'the library is made of words', note: 'a sentence about the library itself' },
    { phrase: 'consume all books', note: 'a phrase from a different kind of library' }
  ];

  function babelAddressShort(location) {
    if (location.hexagon.length <= 64) return babelLocationText(location);
    return `${location.hexagon.slice(0, 25)}…${location.hexagon.slice(-12)}… (${location.hexagon.length} chars) · w${location.wall}-s${location.shelf}-v${location.volume}:${location.page}`;
  }

  function babelEntryPage(entry) {
    const page = babelSearchPage(entry.phrase);
    if (!page) return null;
    return {
      entry,
      phrase: page.phrase,
      location: page.location,
      text: page.text,
      path: page.path
    };
  }

  function babelCatalogueRows(index = null) {
    if (index !== null) {
      const entry = BABEL_CATALOGUE[index - 1];
      if (!entry) return [msg(`babel catalogue: no entry ${index}`)];
      const page = babelEntryPage(entry);
      if (!page) return [msg('babel catalogue: could not build that page')];
      lastBabelBook = { type: 'search', phrase: page.phrase, location: page.location, path: page.path };
      return [
        `<span class="a">babel</span>  catalogue ${index} · ${esc(entry.title)}`,
        msg(entry.note),
        '',
        ...page.text.replace(/\n$/, '').split('\n').map(esc),
        '',
        msg(`search page: ${page.path}`),
        msg(`library location: ${babelAddressShort(page.location)} — full address: babel address`),
        msg('the long hexagon encodes this full page; reading it returns the phrase.'),
        '',
        msg('babel share · babel bookmark')
      ];
    }

    const rows = [
      '<span class="a">babel</span>  catalogue',
      msg('a few pages from the infinite shelves'),
      ''
    ];
    BABEL_CATALOGUE.forEach((entry, i) => {
      const page = babelEntryPage(entry);
      if (!page) return;
      rows.push(
        `${i + 1}. <span class="a">${esc(entry.title)}</span>`,
        `   ${esc(entry.note)}`,
        `   phrase: ${esc(entry.phrase)}`,
        `   address: ${babelAddressShort(page.location)}`,
        ''
      );
    });
    rows.push(msg('open one with: babel catalogue open <n>'));
    return rows;
  }

  function babelPassagesRows(index = null) {
    if (index !== null) {
      const entry = BABEL_PASSAGES[index - 1];
      if (!entry) return [msg(`babel passages: no passage ${index}`)];
      const page = babelEntryPage(entry);
      if (!page) return [msg('babel passages: could not build that page')];
      lastBabelBook = { type: 'search', phrase: page.phrase, location: page.location, path: page.path };
      return [
        `<span class="a">babel</span>  passage ${index} · ${esc(page.phrase)}`,
        msg(entry.note),
        '',
        ...page.text.replace(/\n$/, '').split('\n').map(esc),
        '',
        msg(`search page: ${page.path}`),
        msg(`library location: ${babelAddressShort(page.location)} — full address: babel address`),
        msg('the long hexagon encodes this full page; reading it returns the phrase.'),
        '',
        msg('babel share · babel bookmark')
      ];
    }

    const rows = [
      '<span class="a">babel</span>  passages',
      msg('selected passages from the stacks; curated, not visitor discoveries'),
      ''
    ];
    BABEL_PASSAGES.forEach((entry, i) => {
      const page = babelEntryPage(entry);
      if (!page) return;
      rows.push(
        `${i + 1}. <span class="a">${esc(entry.phrase)}</span>`,
        `   ${esc(entry.note)}`,
        `   address: ${babelAddressShort(page.location)}`,
        ''
      );
    });
    rows.push(msg('open one with: babel passages open <n>'));
    return rows;
  }

  function babelAddressRows() {
    const target = lastBabelBook;
    if (!target) {
      return [
        '<span class="a">babel</span>  address',
        msg('no current page — try babel random or babel read <address>'),
        '',
        msg('babel address copies the full address of the last babel page')
      ];
    }

    const address = babelLocationText(target.location);
    copyText(address).then((copied) => {
      write(msg(copied ? 'copied full address to clipboard' : 'could not copy — use babel share for a link'));
    });
    return [
      '<span class="a">babel</span>  address',
      msg(`${babelAddressShort(target.location)}`),
      msg(`${address.length} characters${target.type === 'search' ? ' · long search hexagon' : ''}`),
      msg('copying the full address to clipboard')
    ];
  }

  function babelCoordinatesRows() {
    const target = lastBabelBook;
    if (!target) {
      return [
        '<span class="a">babel</span>  coordinates',
        msg('no current location — try babel random or babel read <address>'),
        '',
        msg('babel coordinates shows the last babel page you opened')
      ];
    }

    if (target.type === 'search') {
      return [
        '<span class="a">babel</span>  coordinates',
        msg(`search page: ${target.path}`),
        msg(`library location: ${babelAddressShort(target.location)} — full address: babel address`),
        msg(`phrase: ${target.phrase}`),
        '',
        msg('the long hexagon encodes this full page; reading it returns the phrase.'),
        msg('try: babel read ... · babel bookmark · babel catalogue')
      ];
    }

    return [
      '<span class="a">babel</span>  coordinates',
      msg(`library location: ${babelAddressShort(target.location)}`),
      msg(`file: ${babelFsPath(target.location)}`),
      '',
      msg('try: babel read ... · babel bookmark · babel catalogue')
    ];
  }

  function babelRefRows() {
    return [
      '<span class="dim">library of babel — reference</span>',
      '',
      'a gallery is a base-36 name (0-9, a-z).',
      'the name can be any length; the root ~/babel lists one gallery per digit.',
      '(random galleries use 32 characters; any base-36 string is valid.)',
      '',
      'each gallery:',
      '  4 walls (w1-w4)',
      '  5 shelves per wall (s1-s5)',
      '  32 volumes per shelf (v1-v32)',
      `  ${BABEL_PAGES} pages per volume (p1-p${BABEL_PAGES})`,
      `  each page: ${BABEL_LINES} lines x ${BABEL_WIDTH} characters (${BABEL_LINES * BABEL_WIDTH} characters)`,
      '',
      'address:',
      '  &lt;hexagon&gt;-w&lt;wall&gt;-s&lt;shelf&gt;-v&lt;volume&gt;:&lt;page&gt;',
      'example:',
      '  0-w1-s1-v1:1',
      '',
      'filesystem:',
      '  ~/babel/&lt;hexagon&gt;/w&lt;wall&gt;/s&lt;shelf&gt;/v&lt;volume&gt;/p&lt;page&gt;.txt',
      '',
      'the same address always gives the same page.',
      'addresses are unbounded; the tree is too deep to list.',
      '',
      'the hexagon is a base-36 name (short) or page encoding (long).',
      '  short hexagons: seeded galleries, pages generated from address.',
      '  long ~hexagons: encode the full page directly.',
      '  search builds a page with the phrase, then encodes it as a long hexagon.',
      '  phrase position is hash-derived (looks natural, not centered).',
      '  no overlay, no scan — the phrase is in the encoded page.',
      '  babel address copies the full long hexagon to the clipboard.',
      '',
      'limits and fidelity:',
      '  pages are not stored; short-gallery pages from address,',
      '  search pages encoded from their full content.',
      '  the 256-bit hash makes collisions negligible; the library is still',
      '  a deterministic model, not a literal infinite set of stored books.',
      '',
      'catalogue / passages / bookmarks:',
      '  babel catalogue [open &lt;n&gt;]        curated pages',
      '  babel passages [open &lt;n&gt;]        selected pages',
      '  (babel discoveries is an alias)',
      '  babel bookmark [add &lt;name&gt;|open &lt;n&gt;|delete &lt;n&gt;]',
      '  babel bookmarks [clear]           local saved pages',
      '  babel coordinates                 last babel page',
      '',
      'share links:',
      '  #babel/&lt;address&gt;                  open a coordinate (any seed works)',
      '  #babel/search/&lt;id&gt;/&lt;slug&gt;.txt     open a search page alias',
      '',
      'borges counts 25 symbols (22 letters); this site uses the',
      '29-symbol english alphabet (26 letters + space + comma + period).'
    ];
  }

  function babelShare(target) {
    const hash =
      target.type === 'search'
        ? target.path.replace(/^~?\//, '')
        : `babel/${babelLocationText(target.location)}`;
    const url = shareWithHash(hash);
    const rows = [
      `<span class="dim">share</span>  ${link(url, esc(url))}`,
      msg('open or send it — the babel page opens on load')
    ];
    copyText(url).then((copied) => {
      write(msg(copied ? 'copied to clipboard' : 'could not copy — link is above'));
    });
    return rows;
  }

  let lastBabelBook = null;

  const BABEL_BOOKMARKS_KEY = 'zerozero.babelBookmarks';
  let babelBookmarks = (() => {
    try {
      const raw = localStorage.getItem(BABEL_BOOKMARKS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];

      // Validate and filter bookmark entries
      const valid = parsed.filter((b) => {
        if (!b || typeof b !== 'object') return false;
        if (typeof b.name !== 'string') return false;
        if (b.kind !== 'search' && b.kind !== 'read') return false;
        if (typeof b.createdAt !== 'number') return false;
        if (b.kind === 'search') {
          if (typeof b.phrase !== 'string') return false;
          if (!b.location || typeof b.location !== 'object') return false;
          if (typeof b.location.hexagon !== 'string') return false;
          if (typeof b.path !== 'string') return false;
        } else {
          if (!b.location || typeof b.location !== 'object') return false;
          if (typeof b.location.hexagon !== 'string') return false;
        }
        return true;
      });

      // Save back if any were removed
      if (valid.length !== parsed.length) {
        try { localStorage.setItem(BABEL_BOOKMARKS_KEY, JSON.stringify(valid)); } catch {}
      }

      return valid;
    } catch {
      return [];
    }
  })();

  function saveBabelBookmarks() {
    try {
      localStorage.setItem(BABEL_BOOKMARKS_KEY, JSON.stringify(babelBookmarks));
    } catch {
      // storage may be unavailable; bookmarks still work for this session
    }
  }

  function babelBookmarkOpenCommand(bookmark) {
    return bookmark.kind === 'search'
      ? `babel read ${bookmark.path}`
      : `babel read ${babelLocationText(bookmark.location)}`;
  }

  function babelBookmarkSave(name) {
    const target = lastBabelBook;
    if (!target) {
      return [msg('babel bookmark: nothing open — try babel random or babel read <address>')];
    }

    const record = {
      name: name || `bookmark ${babelBookmarks.length + 1}`,
      kind: target.type,
      createdAt: Date.now()
    };
    if (target.type === 'search') {
      record.phrase = target.phrase;
      record.location = target.location;
      record.path = target.path;
    } else {
      record.location = target.location;
    }

    babelBookmarks.push(record);
    if (babelBookmarks.length > 100) babelBookmarks.shift();
    saveBabelBookmarks();

    return [
      '<span class="a">babel</span>  bookmark',
      msg(`saved ${esc(record.name)}`),
      msg(babelBookmarkOpenCommand(record)),
      '',
      msg('bookmarks are stored in this browser')
    ];
  }

  function babelBookmarksRows() {
    if (!babelBookmarks.length) {
      return [
        '<span class="a">babel</span>  bookmarks',
        msg('no bookmarks yet — open a page, then babel bookmark'),
        '',
        msg('bookmarks are stored in this browser')
      ];
    }

    const rows = ['<span class="a">babel</span>  bookmarks', ''];
    babelBookmarks.forEach((bookmark, i) => {
      rows.push(
        `${i + 1}. <span class="a">${esc(bookmark.name)}</span> · ${esc(bookmark.kind)}`,
        `   ${esc(babelBookmarkOpenCommand(bookmark))}`,
        ''
      );
    });
    rows.push(
      msg('open: babel bookmark open <n> · delete: babel bookmark delete <n> · clear: babel bookmarks clear')
    );
    return rows;
  }

  function babelBookmarkOpen(index) {
    const bookmark = babelBookmarks[index - 1];
    if (!bookmark) return [msg(`babel bookmark: no bookmark ${index}`)];

    if (bookmark.kind === 'search') {
      const page = babelSearchPage(bookmark.phrase);
      if (!page) return [msg(`babel bookmark: could not rebuild ${bookmark.name}`)];
      bookmark.location = page.location;
      bookmark.path = page.path;
      saveBabelBookmarks();
      lastBabelBook = { type: 'search', phrase: page.phrase, location: page.location, path: page.path };
      return babelSearchReadRows(page.phrase, page.location, page.text, page.path);
    }

    const text = babelPageText(bookmark.location);
    lastBabelBook = { type: 'read', location: bookmark.location };
    return babelReadRows(
      bookmark.location,
      text,
      `${babelPageTitle(bookmark.location)} · page ${bookmark.location.page} of ${BABEL_PAGES}`
    );
  }

  function babelBookmarkDelete(index) {
    const bookmark = babelBookmarks[index - 1];
    if (!bookmark) return [msg(`babel bookmark: no bookmark ${index}`)];
    babelBookmarks.splice(index - 1, 1);
    saveBabelBookmarks();
    return ['<span class="a">babel</span>  bookmark', msg(`deleted ${esc(bookmark.name)}`)];
  }

  function babelBookmarksClear() {
    if (!babelBookmarks.length) return [msg('no bookmarks to clear')];
    babelBookmarks = [];
    saveBabelBookmarks();
    return ['<span class="a">babel</span>  bookmarks', msg('bookmarks cleared')];
  }

  const BABEL_NODE = Symbol('babelNode');
  const BABEL_INDEX = Symbol('babelIndex');

  function babelNode(hexagon, wall = 0, shelf = 0, volume = 0, page = 0) {
    return { [BABEL_NODE]: true, hexagon, wall, shelf, volume, page };
  }

  function babelIndexNode() {
    return {
      [BABEL_INDEX]: true,
      [BABEL_NODE]: true,
      hexagon: '',
      wall: 0,
      shelf: 0,
      volume: 0,
      page: 0
    };
  }

  function isBabelNode(node) {
    return !!node && node[BABEL_NODE] === true;
  }

  function isBabelIndex(node) {
    return !!node && node[BABEL_INDEX] === true;
  }

  function babelPageLocation(node) {
    if (!isBabelNode(node) || node.page <= 0) return null;
    return {
      hexagon: node.hexagon,
      wall: node.wall,
      shelf: node.shelf,
      volume: node.volume,
      page: node.page
    };
  }

  function babelNodeText(node) {
    const location = babelPageLocation(node);
    if (!location) return null;
    if (node.text) return node.text;
    return babelPageText(location);
  }

  function babelEntries(node) {
    if (node.hexagon === 'search') {
      return [{ name: 'README.md', node: BABEL_SEARCH_README, dir: false }];
    }

    if (isBabelIndex(node)) {
      const entries = [{ name: 'README.md', node: BABEL_README, dir: false }];
      for (const digit of BABEL_HEX) {
        entries.push({ name: digit, node: babelNode(digit), dir: true });
      }
      entries.push({ name: 'search', node: babelSearchIndexNode(), dir: true });
      return entries;
    }

    if (node.wall === 0) {
      const entries = [];
      for (let wall = 1; wall <= BABEL_WALLS; wall++) {
        entries.push({ name: `w${wall}`, node: babelNode(node.hexagon, wall), dir: true });
      }
      return entries;
    }

    if (node.shelf === 0) {
      const entries = [];
      for (let shelf = 1; shelf <= BABEL_SHELVES; shelf++) {
        entries.push({
          name: `s${shelf}`,
          node: babelNode(node.hexagon, node.wall, shelf),
          dir: true
        });
      }
      return entries;
    }

    if (node.volume === 0) {
      const entries = [];
      for (let volume = 1; volume <= BABEL_VOLUMES; volume++) {
        entries.push({
          name: `v${volume}`,
          node: babelNode(node.hexagon, node.wall, node.shelf, volume),
          dir: true
        });
      }
      return entries;
    }

    if (node.page === 0) {
      const entries = [];
      for (let page = 1; page <= BABEL_PAGES; page++) {
        entries.push({
          name: `p${page}.txt`,
          node: () => babelPageText(babelNode(node.hexagon, node.wall, node.shelf, node.volume, page)),
          dir: false
        });
      }
      return entries;
    }

    return [];
  }

  function babelLookup(path) {
    const root = `${HOME}/babel`;
    if (path !== root && !path.startsWith(`${root}/`)) return null;

    const rel = path === root ? '' : path.slice(root.length + 1);
    const segments = rel.split('/').filter(Boolean);

    if (segments.length === 0) return babelIndexNode();

    if (segments[0] === 'README.md') {
      return segments.length === 1 ? BABEL_README : null;
    }

    if (segments[0] === 'search') {
      if (segments.length === 1) return babelSearchIndexNode();
      if (segments.length === 2 && segments[1] === 'README.md') return BABEL_SEARCH_README;
      if (segments.length !== 3) return null;

      const id = segments[1].toLowerCase();
      if (!/^[0-9a-z]+$/.test(id)) return null;

      const match = /^(.*)\.txt$/.exec(segments[2]);
      if (!match) return null;

      const phrase = babelSearchUnslug(match[1]);
      if (phrase === null) return null;

      const page = babelSearchPage(phrase);
      if (!page) return null;
      if (babelSearchId(phrase) !== id) return null;

      return babelSearchNode(page.phrase, page.location, page.text);
    }

    const hexagon = segments[0].toLowerCase();
    if (!/^[0-9a-z~]+$/.test(hexagon)) return null;
    if (!babelValidHexagon(hexagon)) return null;

    let wall = 0;
    let shelf = 0;
    let volume = 0;
    let page = 0;
    let index = 1;

    if (index < segments.length) {
      if (!/^w[0-9]+$/.test(segments[index])) return null;
      wall = babelParseCoordinate(segments[index].slice(1), 1, BABEL_WALLS);
      if (wall === null) return null;
      index++;
    }

    if (index < segments.length) {
      if (!/^s[0-9]+$/.test(segments[index])) return null;
      shelf = babelParseCoordinate(segments[index].slice(1), 1, BABEL_SHELVES);
      if (shelf === null) return null;
      index++;
    }

    if (index < segments.length) {
      if (!/^v[0-9]+$/.test(segments[index])) return null;
      volume = babelParseCoordinate(segments[index].slice(1), 1, BABEL_VOLUMES);
      if (volume === null) return null;
      index++;
    }

    if (index < segments.length) {
      if (!/^p[0-9]+\.txt$/.test(segments[index])) return null;
      page = babelParseCoordinate(segments[index].slice(1, -4), 1, BABEL_PAGES);
      if (page === null) return null;
      index++;
    }

    if (index !== segments.length) return null;

    return babelNode(hexagon, wall, shelf, volume, page);
  }

  const BABEL_README =
    'the library of babel\n' +
    '\n' +
    'an infinite library of hexagonal galleries.\n' +
    'a gallery is a base-36 name (0-9, a-z); the root ~/babel\n' +
    'lists one gallery per digit, and there are infinitely many more.\n' +
    '\n' +
    'each gallery:\n' +
    '  4 walls (w1-w4)\n' +
    '  5 shelves per wall (s1-s5)\n' +
    '  32 volumes per shelf (v1-v32)\n' +
    `  ${BABEL_PAGES} pages per volume (p1-p${BABEL_PAGES})\n` +
    `  each page is ${BABEL_LINES} lines x ${BABEL_WIDTH} characters\n` +
    '\n' +
    'address: <hexagon>-w<wall>-s<shelf>-v<volume>:<page>\n' +
    'example:  0-w1-s1-v1:1\n' +
    '\n' +
    'filesystem:\n' +
    '  ~/babel/<hexagon>/w<wall>/s<shelf>/v<volume>/p<page>.txt\n' +
    '\n' +
    'try:\n' +
    '  cd babel\n' +
    '  ls\n' +
    '  cd 0\n' +
    '  ls\n' +
    '  cd w1\n' +
    '  ls\n' +
    '  cd s1\n' +
    '  ls\n' +
    '  cd v1\n' +
    '  ls\n' +
    '  cat p1.txt\n' +
    '\n' +
    '  babel                       introduce the library (landing)\n' +
    '  babel random                open a random page\n' +
    '  babel read <address>        read a page\n' +
    '  babel search <phrase>       build a search page with the phrase\n' +
    '  babel coordinates           show the last babel page\n' +
    '  babel catalogue [open <n>]  browse curated pages\n' +
    '  babel passages [open <n>] browse selected passages\n' +
    '  babel bookmark [add <name>|open <n>|delete <n>]\n' +
    '  babel bookmarks [clear]     list saved pages (local)\n' +
    '  babel ref                   anatomy and address format\n' +
    '  babel share                 share the current page\n' +
    '\n' +
    'the same address always gives the same page.\n' +
    'addresses are unbounded; tree shows one level and find stops\n' +
    'so they cannot hang.\n' +
    '\n' +
    'borges counts 25 symbols (22 letters); this site uses the\n' +
    '29-symbol english alphabet (26 letters + space + comma + period),\n' +
    'like the original online library, so ordinary english searches work.\n' +
    '\n' +
    'search pages:\n' +
    '  babel search <phrase> builds a page containing the phrase\n' +
    '  at a hash-derived position, then encodes the full page\n' +
    '  as a long ~hexagon. the alias ~/babel/search/<id>/<slug>.txt\n' +
    '  points to the same page. read either and the phrase is there:\n' +
    '    babel read ~/babel/search/<id>/<slug>.txt\n' +
    '    cat ~/babel/search/<id>/<slug>.txt\n' +
    '\n' +
    'the same phrase always gives the same long hexagon and alias.\n' +
    'short 32-char hexagons: seeded galleries, pages generated from address.\n' +
    'long ~hexagons: encode the full page directly (search pages).\n' +
    'position is hash-derived (looks natural, not centered).\n' +
    'no overlay, no scan — the phrase is in the encoded page.\n' +
    '  babel address copies the full long hexagon to clipboard.\n' +
    '\n' +
    'catalogue / passages / bookmarks:\n' +
    '  babel catalogue [open <n>]         curated pages\n' +
    '  babel passages [open <n>]          selected pages\n' +
    '  (babel discoveries is an alias)\n' +
    '  babel bookmark [add <name>|open <n>|delete <n>]\n' +
    '  babel bookmarks [clear]            local saved pages\n' +
    '  babel coordinates                  last babel page\n' +
    '\n' +
    'share links:\n' +
    '  #babel/<address>                   open a coordinate (long hexagons work)\n' +
    '  #babel/search/<id>/<slug>.txt      open a search page alias\n';

  const BABEL_SEARCH_README =
    'babel search\n' +
    '\n' +
    'search pages are built, not found.\n' +
    'the phrase is written into a page at a hash-derived position,\n' +
    'then the full page is encoded as a long ~hexagon.\n' +
    '\n' +
    'the same phrase always produces the same page and address.\n' +
    'there is no scan, no overlay, and nothing is stored.\n' +
    '\n' +
    'usage:\n' +
    '  babel search <phrase>        build and open a search page\n' +
    '  babel read ~/babel/search/<id>/<slug>.txt\n' +
    '  cat ~/babel/search/<id>/<slug>.txt\n' +
    '\n' +
    'filesystem:\n' +
    '  ~/babel/search/               search index\n' +
    '  ~/babel/search/<id>/          search results for a phrase id\n' +
    '  ~/babel/search/<id>/<slug>.txt  the search page\n';

// filesystem
  const FS = {
    home: {
      lol: {
        'README.md':
          '# L00OL\n' +
          '\n' +
          'I make things with computers.\n' +
          '\n' +
          'Mostly software, systems, and occasionally\n' +
          'things that probably did not need to be built.\n' +
          '\n' +
          'Interested in Linux, programming, generative\n' +
          'music, game design, and figuring out how\n' +
          'things work.\n' +
          '\n' +
          'This filesystem contains some of my projects,\n' +
          'experiments, and other things.\n' +
          '\n' +
          'starter commands:\n' +
          '  ls\n' +
          '  cd projects/outrunmc\n' +
          '  cat projects/outrunmc/README.md\n' +
          '  cat setup.md\n' +
          '  links\n' +
          '  babel\n' +
          '  babel random\n' +
          '  ls babel\n' +
          '  babel read 0-w1-s1-v1:1\n' +
          '  fastfetch\n' +
          '  help\n' +
          '\n' +
          'the files in ~/site are the real ones this page is made of.\n' +
          '\n' +
          'some of this is hidden. ls -a knows.\n',

        '.bashrc':
          "export PS1='\\u@\\h:\\w\\$ '\n" +
          "export EDITOR=nano\n" +
          "alias ll='ls -a'\n",

        'setup.md': source('setup.md'),

        '.config': {
          'terminal.toml':
            'theme = "black-indigo"\n' +
            'font = "monospace 14"\n' +
            'prompt = "lol@zerozero"\n'
        },

        site: {
          'README.md':
            'the real files served for zerozero.lol.\n' +
            '\n' +
            'try:\n' +
            '  cat index.html\n' +
            '  cat style.css\n' +
            '  cat script.js\n' +
            '  cat mandelbrot.js\n' +
            '  cat mandelbrot-worker.js\n' +
            '  cat site.webmanifest\n',
          'index.html': source('index.html'),
          'style.css': source('style.css'),
          'script.js': source('script.js'),
          'mandelbrot.js': source('mandelbrot.js'),
          'mandelbrot-worker.js': source('mandelbrot-worker.js'),
          '404.html': source('404.html'),
          'site.webmanifest': source('site.webmanifest'),
          'setup.md': source('setup.md'),
          'favicon.ico': binaryFile('16/32/48 ico'),
          'icon.png': binaryFile('512x512 png'),
          'icon-32.png': binaryFile('32x32 png'),
          'icon-192.png': binaryFile('192x192 png'),
          'apple-touch-icon.png': binaryFile('180x180 png')
        },

        '.vault': {
          'flag.txt':
            'flag{tw0_z3r0s}\n' +
            '\n' +
            'you found the vault.\n' +
            'there is no prize, only the satisfaction\n' +
            'of typing ls -a like a real one.\n',

          'entry17.txt':
            'ENTRY NUMBER SEVENTEEN\n' +
            '\n' +
            'DARK DARKER YET DARKER\n' +
            '\n' +
            'THE DARKNESS KEEPS GROWING\n' +
            '\n' +
            'THE SHADOWS CUTTING DEEPER\n' +
            '\n' +
            'PHOTON READINGS NEGATIVE\n' +
            '\n' +
            'THIS NEXT EXPERIMENT SEEMS\n' +
            '\n' +
            'VERY\n' +
            '\n' +
            'VERY\n' +
            '\n' +
            'INTERESTING\n'
        },

        '.bash_history':
          'ls\n' +
          'cd projects/outrunmc\n' +
          'cat README.md\n' +
          'sudo make me a sandwich\n' +
          'ls -a\n' +
          'yes\n' +
          ':q\n' +
          'help -a\n' +
          'reboot\n' +
          'stillalive\n' +
          'break\n' +
          'dvd\n',

        '.plan': 'no plans.\n',

        '.vimrc':
          'syntax on\n' +
          'set number\n' +
          '\n' +
          '" exit is a state of mind\n',

        '.ssh': {
          config:
            'Host outrun\n' +
            '  HostName play.outrunmc.com\n' +
            '  User lol\n' +
            '\n' +
            'Host zerozero\n' +
            '  HostName 127.0.0.1\n' +
            '  User lol\n' +
            '\n' +
            '# ssh is not installed. this is a website.\n'
        },

        '.trash': {
          'README.md':
            'deleted 13 dec 2026:\n' +
            '\n' +
            '  dummy projects\n' +
            '  an idea for a blog\n' +
            '  a screenshot of this terminal\n' +
            '\n' +
            'no restore.\n'
        },

        projects: {
          'README.md':
            'projects\n' +
            '\n' +
            'one directory per project.\n',

          zerozero: {
            'README.md':
              'zerozero.lol\n' +
              '\n' +
              'this site. a terminal that pretends to be a filesystem\n' +
              'that pretends to be a website.\n' +
              '\n' +
              'the actual source files live in ~/site:\n' +
              '  ls ~/site\n'
          },

          outrunmc: {
            'README.md':
              'outrunmc.com\n' +
              '\n' +
              'one player, one world, one way out.\n' +
              'escape the confined world before the Overseer catches you.\n' +
              '\n' +
              'a velocity proxy hot-swaps between papermc servers.\n' +
              'one serves, the other resets + pre-generates.\n' +
              'an overseer bot hunts you down as you progress.\n' +
              'escape through the end portal to win.\n' +
              '\n' +
              'join:\n' +
              '  play.outrunmc.com\n' +
              '\n' +
              'java 1.21.11+\n' +
              'fixed seed: outrun\n' +
              'world border: 750 radius\n' +
              '\n' +
              'streams:\n' +
              '  twitch.tv/outrunmc\n',
            '.seed': 'outrun\n'
          },

                    'imac-linux': {
            'README.md':
              'github.com/L00OL/imac-linux\n' +
              '\n' +
              'linux on imac.\n' +
              'nixos config, amdgpu patches, audio fixes,\n' +
              'and a chain of questionable kernel modules.\n' +
              '\n' +
              'modules: audio, bluetooth, power, desktop,\n' +
              'network, services\n' +
              '\n' +
              'patches: amdgpu-5k stitch layer 7,\n' +
              'hide slave, lean core 7.2.x\n',
            '.build.log':
              '[1/3] building kernel modules\n' +
              '[2/3] breaking audio\n' +
              '[3/3] breaking audio again\n' +
              '\n' +
              'build failed. expected.\n'
          },
        },

        notes: {
          'ideas.md':
            '- outrunmc.com is the main project\n' +
            '- zerozero.lol is this terminal site\n' +
            '- imac-linux keeps me sane\n' +
            '- keep it ugly on purpose\n',
          '2026-12-01.md':
            '1 dec 2026\n' +
            '\n' +
            'zerozero.lol is 3500 rub.\n' +
            'that is a lot of money for zero zero.\n',
          '.todo':
            '[ ] buy the domain\n' +
            '[x] think about buying the domain\n' +
            '[ ] stop thinking about it\n',
          '2026-12-13.md':
            '13 dec 2026\n' +
            '\n' +
            'domain zerozero.lol. researched, not yet registered.\n' +
            'outrunmc.com added to projects.\n' +
            'dummy projects removed.\n' +
            'readmes rewritten.\n' +
            'setup.md added.\n',
          'konami-code.md':
            'The Konami Code (Japanese: コナミコマンド, Konami\n' +
            'Komando, "Konami command"), also commonly referred to as\n' +
            'the Contra Code and sometimes the 30 Lives Code, is a cheat\n' +
            'code that appears in many video games developed by Konami,\n' +
            'as well as some non-Konami games.\n' +
            '\n' +
            'The code has also found a place in popular culture as a\n' +
            'reference to the third generation of video game consoles,\n' +
            'and is present as an Easter egg on a number of websites.\n' +
            '\n' +
            'Sequence\n' +
            '\n' +
            'In the original code, the player presses the following\n' +
            'sequence of buttons on the game controller to enable a\n' +
            'cheat or other effects: ↑↑↓↓←→←→BA; sometimes Start\n' +
            'and/or Select is added to the sequence.\n' +
            '\n' +
            'History\n' +
            '\n' +
            'The Konami Code was first used in Gradius (1986) and was\n' +
            'popularized among North American players in the NES\n' +
            'version of Contra, where it granted 30 lives. It was\n' +
            'created by Kazuhisa Hashimoto, who was porting the 1985\n' +
            'arcade game Gradius to the NES and found it too difficult\n' +
            'during testing, so he added a cheat granting a full set\n' +
            'of power-ups. The code was meant to be removed before\n' +
            'publishing, but it was overlooked, and the developers\n' +
            'left it in rather than risk new bugs. The sequence was\n' +
            'easy enough to remember for testers and hard enough to\n' +
            'enter accidentally during gameplay.\n' +
            '\n' +
            'Outside video games\n' +
            '\n' +
            'The code has been hidden in websites and programs too:\n' +
            'advanced settings in old Opera versions, a reset gesture\n' +
            'on some Netflix devices, a secret Snake game on Discord\n' +
            '404 pages, and at one point a lens flare on Facebook\n' +
            'whenever the visitor scrolled or clicked.\n' +
            '\n' +
            'source: https://en.wikipedia.org/wiki/Konami_Code (CC BY-SA)\n'
        },
        babel: babelIndexNode()
      }
    },

    etc: {
      hostname: 'zerozero\n',
      'os-release':
        'NAME="zerozero"\n' +
        'ID=zerozero\n' +
        'PRETTY_NAME="zerozero 1.0"\n' +
        'HOME_URL="https://zerozero.lol"\n',
      hosts:
        '127.0.0.1   localhost zerozero\n' +
        '::1         localhost\n' +
        '\n' +
        '# zerozero.lol is not in here yet.\n',
      passwd:
        'root:x:0:0:root:/root:/bin/sh\n' +
        'lol:x:1000:1000:lol:/home/lol:/bin/sh\n' +
        'nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n'
    },

    var: {
      log: {
        'auth.log':
          'dec 15 03:14:07 zerozero sudo: lol : 3 incorrect password attempts\n' +
          'dec 15 03:14:44 zerozero sudo: lol : command not allowed\n' +
          'dec 15 03:15:12 zerozero sudo: lol : make me a sandwich\n',
        syslog:
          'dec 15 02:00:01 zerozero systemd[1]: started dvd screensaver\n' +
          'dec 15 02:47:13 zerozero kernel: window integrity 100%\n' +
          'dec 15 03:02:59 zerozero devtools[404]: no peeking.\n'
      }
    },

    tmp: {
      'reminder.txt':
        'reminder:\n' +
        '\n' +
        'register zerozero.lol.\n' +
        '3500 rub. still thinking about it.\n',
      'note.txt':
        'if you are reading this, the tab stayed open.\n' +
        'that is the whole note.\n'
    },

    dev: {
      null: '',
      zero: binaryFile('8.0 EiB of zeroes'),
      random: binaryFile('true randomness, probably')
    }
  };

// helpers

  const esc = (text) =>
    String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  function legacyCopy(text) {
    const active = document.activeElement;
    const selection = document.getSelection();
    const ranges = [];
    if (selection) {
      for (let i = 0; i < selection.rangeCount; i++) ranges.push(selection.getRangeAt(i).cloneRange());
    }
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText =
      'position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;' +
      'opacity:0;font-size:16px;';
    document.body.appendChild(area);
    let ok = false;
    try {
      area.focus({ preventScroll: true });
      area.select();
      area.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    area.remove();
    if (selection) {
      selection.removeAllRanges();
      if (ranges.length) ranges.forEach((range) => selection.addRange(range));
    }
    if (active && typeof active.focus === 'function') {
      try { active.focus({ preventScroll: true }); } catch {}
    }
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        return navigator.clipboard.writeText(text).then(
          () => true,
          () => legacyCopy(text)
        );
      } catch {
        // fall through to the old copy path
      }
    }
    return Promise.resolve(legacyCopy(text));
  }

  const link = (href, label) =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;

  const linkRow = (label, content) => {
    const pad = ' '.repeat(Math.max(2, 12 - label.length));
    return `<span class="dim">${label}</span>${pad}${content}`;
  };

  const FETCH_TIMEOUT_MS = 8000;

  async function fetchTimed(url, options = {}, timeout = FETCH_TIMEOUT_MS) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer = 0;
    if (controller) {
      timer = setTimeout(() => controller.abort(), timeout);
    }
    try {
      return await fetch(url, {
        ...options,
        signal: controller ? controller.signal : options.signal
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function source(path) {
    return async () => {
      try {
        const response = await fetchTimed(assetUrl(path), { cache: 'no-store' });
        if (!response.ok) return null;
        return await response.text();
      } catch {
        return null;
      }
    };
  }

  function binaryFile(note) {
    return async () => `binary file — ${note}`;
  }

  function currentOrigin() {
    const origin = window.location && window.location.origin;
    return origin && origin !== 'null' ? origin : CANONICAL_ORIGIN;
  }

  function shareWithHash(hash) {
    const where = window.location || {};
    const actualOrigin = where.origin;
    const hasOrigin = actualOrigin && actualOrigin !== 'null';
    const origin = hasOrigin ? actualOrigin : CANONICAL_ORIGIN;
    const path = hasOrigin ? where.pathname || '/' : '/';
    return `${origin}${path}#${hash}`;
  }

  function shareUrl(command) {
    return shareWithHash(encodeURIComponent(command));
  }

  function hashCommand() {
    const raw = (window.location && window.location.hash) || '';
    if (!raw || raw === '#') return '';

    // Shared Game of Life boards use the hash as board data, not a command.
    if (raw.startsWith('#life=')) return 'life';

    let decoded;
    try {
      decoded = decodeURIComponent(raw.slice(1)).trim();
    } catch {
      decoded = raw.slice(1).trim();
    }

    // Shared fractal views keep their data in the hash too.
    if (decoded.startsWith('fractal=') || decoded.startsWith('mandelbrot=')) return 'fractal';

    // Share links of the form #babel/<address> or #babel/search/<id>/<slug>.txt
    if (decoded.startsWith('babel/')) {
      const rest = decoded.slice(6);

      if (rest.startsWith('search/')) return `babel read ~/babel/${rest}`;

      const dot = /^([0-9a-z]+)\.([1-4])\.([1-5])\.([1-9][0-9]?)\.([1-9][0-9]?)$/.exec(rest);
      if (dot) return `babel read ${dot[1]}-w${dot[2]}-s${dot[3]}-v${dot[4]}:${dot[5]}`;

      const dotShort = /^([0-9a-z]+)\.([1-4])\.([1-5])\.([1-9][0-9]?)$/.exec(rest);
      if (dotShort) return `babel read ${dotShort[1]}-w${dotShort[2]}-s${dotShort[3]}-v${dotShort[4]}:1`;

      return `babel read ${rest}`;
    }

    return decoded;
  }

  const quoteArg = (arg) => (/\s/.test(arg) ? `"${arg}"` : arg);

  function browserName() {
    const ua = navigator.userAgent;
    const tests = [
      [/Edg\/(\d+)/, 'Edge'],
      [/OPR\/(\d+)/, 'Opera'],
      [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
      [/FxiOS\/(\d+)/, 'Firefox'],
      [/Firefox\/(\d+)/, 'Firefox'],
      [/CriOS\/(\d+)/, 'Chrome'],
      [/Chrome\/(\d+)/, 'Chrome'],
      [/Version\/(\d+).*Safari/, 'Safari']
    ];

    for (const [pattern, name] of tests) {
      const match = ua.match(pattern);
      if (match) return `${name} ${match[1]}`;
    }

    return 'unknown browser';
  }

  function uptime() {
    const total = Math.floor((Date.now() - START) / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;

    if (h) return `${h}h ${m}m ${s}s`;
    if (m) return `${m}m ${s}s`;
    return `${s}s`;
  }

  function actualFont() {
    const style = getComputedStyle(screen);
    const stack = style.fontFamily || 'monospace';
    const family = stack.split(',')[0].replace(/["']/g, '').trim() || 'monospace';
    return `${family} ${style.fontSize}`;
  }

  const msg = (text) => `<span class="dim">${esc(text)}</span>`;

  const isDir = (node) => {
    if (node === null || typeof node !== 'object') return false;
    // Babel nodes with page > 0 are files, not directories
    if (node[BABEL_NODE] === true && typeof node.page === 'number' && node.page > 0) return false;
    return true;
  };

  const byName = (a, b) => a.localeCompare(b);

  function lookup(path) {
    if (path === '/') return FS;
    let node = FS;
    for (const part of path.split('/').filter(Boolean)) {
      if (!isDir(node) || !hasOwn(node, part)) return babelLookup(path);
      node = node[part];
    }
    return node;
  }

  function resolvePath(raw) {
    let path = raw;
    if (path === '~' || path.startsWith('~/')) path = HOME + path.slice(1);
    const base = path.startsWith('/') ? '' : cwd;
    const parts = [];

    for (const part of (base + '/' + path).split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') parts.pop();
      else parts.push(part);
    }

    return '/' + parts.join('/');
  }

  function displayPath(path) {
    if (path === HOME) return '~';
    if (path.startsWith(HOME + '/')) return '~' + path.slice(HOME.length);
    return path;
  }

  function promptText() {
    if (epilogueUnlocked) return '[END] ';
    if (cwd === HOME) return 'lol@zerozero:~$ ';
    if (cwd.startsWith(HOME + '/')) return `lol@zerozero:~${cwd.slice(HOME.length)}$ `;
    return `lol@zerozero:${cwd}$ `;
  }

  function syncPrompt() {
    promptLabel.textContent = promptText();
  }

// epilogue: "you've done everything. there is nothing left. go touch grass."
  const EPILOGUE_REPLIES = {
    help: 'you already saw the credits.',
    stillalive: 'the song is over.',
    break: "it's already broken.",
    rm: "there's nothing left to remove.",
    dvd: 'the logos have stopped bouncing.',
    cmatrix: 'the rain stopped.',
    matrix: 'the rain stopped.',
    ls: 'the vault is empty now.'
  };

  function epilogueReply(name) {
    return EPILOGUE_REPLIES[name.toLowerCase()] ?? 'nothing left.';
  }

  function showEpilogue() {
    const lines = [
      'CONGRATULATIONS',
      '',
      'You have "completed" my website.',
      '',
      'Nothing is left?'
    ];
    busy = true;
    rows = [];
    offset = 0;
    render();

    // two-sided confetti: spawns from left and right edges, falls down
    const confettiCanvas = document.createElement('canvas');
    confettiCanvas.id = 'epilogue-confetti';
    confettiCanvas.style.position = 'fixed';
    confettiCanvas.style.top = '0';
    confettiCanvas.style.left = '0';
    confettiCanvas.style.width = '100vw';
    confettiCanvas.style.height = '100vh';
    confettiCanvas.style.pointerEvents = 'none';
    confettiCanvas.style.zIndex = '50';
    document.body.appendChild(confettiCanvas);
    const c = confettiCanvas.getContext('2d');
    let cw = 0, ch = 0;
    function resize() { cw = confettiCanvas.width = window.innerWidth; ch = confettiCanvas.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#6366f1', '#818cf8', '#c7d2fe', '#e9eaff', '#a5b4fc'];
    const particles = [];
    const spawnSide = () => (Math.random() < 0.5 ? 0 : cw);
    for (let i = 0; i < 120; i++) {
      particles.push({
        x: spawnSide(),
        y: Math.random() * ch,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1 + Math.random() * 2,
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.1
      });
    }
    let confettiFrame = null;
    function drawConfetti() {
      c.clearRect(0, 0, cw, ch);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > ch) { p.y = -10; p.x = spawnSide(); }
        if (p.x < -20) p.x = cw + 20;
        if (p.x > cw + 20) p.x = -20;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        c.restore();
      }
      confettiFrame = requestAnimationFrame(drawConfetti);
    }
    confettiFrame = requestAnimationFrame(drawConfetti);

    let li = 0;
    let ci = 0;
    return new Promise((resolve) => {
      const interval = setInterval(() => {
        const line = lines[li];
        if (ci === 0) rows.push('');
        rows[rows.length - 1] = esc(line.slice(0, ci + 1));
        ci++;
        if (ci > line.length) {
          ci = 0;
          li++;
          if (li >= lines.length) {
            clearInterval(interval);
            cancelAnimationFrame(confettiFrame);
            confettiCanvas.remove();
            window.removeEventListener('resize', resize);
            busy = false;
            write(`<span class="p">${promptText()}</span>`);
            resolve();
            return;
          }
        }
        render();
      }, 30);
    });
  }

// output buffer

  let cwd = HOME;
  let rows = [];
  let maxRows = 0;
  let maxChars = 80;
  let charWidth = 8.4;
  let screenHeight = 0;
  let rowHeight = ROW_HEIGHT;
  let offset = 0;
  let history = [];
  let index = 0;
  let draft = '';
  let busy = false;
  let yesTimer = 0;
  let yesStop = null;
  let matrixRunning = false;
  let snakeRunning = false;
  let tetrisRunning = false;
  let lifeRunning = false;
  let stillAliveRunning = false;
  let fractalRunning = false;
  let saverOn = false;
  let smashing = false;
  let konami = [];

  function modalRunning() {
    return (
      matrixRunning ||
      snakeRunning ||
      tetrisRunning ||
      lifeRunning ||
      stillAliveRunning ||
      fractalRunning ||
      saverOn ||
      smashing ||
      !!yesTimer
    );
  }

  function probeCharWidth() {
    const probe = document.createElement('span');
    probe.textContent = 'x'.repeat(40);
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;';
    screen.appendChild(probe);
    charWidth = probe.getBoundingClientRect().width / 40 || 8.4;
    probe.remove();
  }

  function measure() {
    probeCharWidth();

    const style = getComputedStyle(screen);
    const innerWidth =
      screen.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const innerHeight =
      screen.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);

    maxChars = Math.max(20, Math.floor(innerWidth / charWidth));
    rowHeight = parseFloat(style.lineHeight);
    if (!rowHeight) {
      // line-height: normal stays a keyword in some browsers; measure the font's own spacing
      const probe = document.createElement('div');
      probe.textContent = 'x';
      screen.appendChild(probe);
      rowHeight = probe.getBoundingClientRect().height;
      probe.remove();
    }
    rowHeight = rowHeight || ROW_HEIGHT;
    screenHeight = innerHeight;
    maxRows = Math.max(3, Math.floor(innerHeight / rowHeight));

    render();
  }

  let rowEls = [];
  let rowStart = -1;
  let pinned = false;
  // While pinned, rowEls mirrors a suffix of rows; otherwise they only
  // describe the last full render.

  function paintView(view, start, pinnedBottom) {
    const frag = document.createDocumentFragment();
    const els = new Array(view.length);

    for (let i = 0; i < view.length; i++) {
      const el = document.createElement('div');
      el.className = 'row';
      el.innerHTML = view[i];
      frag.appendChild(el);
      els[i] = el;
    }

    viewport.replaceChildren(frag);
    rowEls = els;
    rowStart = start;
    pinned = pinnedBottom;
  }

  function render() {
    const maxOffset = Math.max(0, rows.length - maxRows);
    offset = Math.min(Math.max(0, offset), maxOffset);

    const end = rows.length - offset;
    const atTop = end <= maxRows;
    const view = atTop ? rows.slice(0, maxRows) : rows.slice(end - maxRows, end);
    const start = atTop ? 0 : end - maxRows;

    paintView(view, start, offset === 0);

    if (viewport.getBoundingClientRect().height <= screenHeight + 0.5) return;

    // Find the largest window that still fits, dropping from the bottom
    // when the view is anchored to the top, and from the top otherwise.
    let low = 1;
    let high = view.length - 1;
    let best = view.length - 1;

    while (low <= high) {
      const drop = (low + high) >> 1;
      const candidate = atTop ? view.slice(0, view.length - drop) : view.slice(drop);
      paintView(candidate, atTop ? 0 : end - maxRows + drop, false);

      if (viewport.getBoundingClientRect().height <= screenHeight + 0.5) {
        best = drop;
        high = drop - 1;
      } else {
        low = drop + 1;
      }
    }

    paintView(
      atTop ? view.slice(0, view.length - best) : view.slice(best),
      atTop ? 0 : end - maxRows + best,
      false
    );
  }

  function write(...lines) {
    const flat = lines.flat();
    const prevCount = rows.length;
    rows.push(...flat);
    if (rows.length > MAX_BUFFER) rows = rows.slice(-MAX_BUFFER);
    offset = 0;

    // At the bottom, append instead of rebuilding the viewport. The DOM
    // already holds a suffix of `rows`, so new lines can be appended and
    // the oldest rows dropped as the viewport fills. This keeps `yes` and
    // other streaming output from doing a full innerHTML rebuild every tick.
    if (
      pinned &&
      rowEls.length > 0 &&
      rowStart === prevCount - rowEls.length &&
      rows.length === prevCount + flat.length
    ) {
      const frag = document.createDocumentFragment();
      const added = [];

      for (let i = prevCount; i < rows.length; i++) {
        const el = document.createElement('div');
        el.className = 'row';
        el.innerHTML = rows[i];
        frag.appendChild(el);
        added.push(el);
      }

      const fit = Math.max(1, Math.floor(screenHeight / rowHeight));
      if (added.length <= fit) {
        const keepOld = fit - added.length;
        while (rowEls.length > keepOld) {
          rowStart++;
          rowEls.shift().remove();
        }

        viewport.appendChild(frag);
        rowEls.push(...added);

        // Wrapped rows are taller than rowHeight; fall back to the measuring
        // render rather than leaving the bottom clipped.
        if (viewport.getBoundingClientRect().height > screenHeight + 0.5) render();
        return;
      }
    }

    render();
  }

  function scrollBy(amount) {
    offset += amount;
    render();
  }

  function scrollToBottom() {
    offset = 0;
    render();
  }

  function columns(items) {
    const gap = 2;
    const width = Math.max(...items.map((item) => item.width)) + gap;
    const count = Math.max(1, Math.floor((maxChars + gap) / width));
    const out = [];

    for (let start = 0; start < items.length; start += count) {
      const slice = items.slice(start, start + count);
      let line = '';

      slice.forEach((item, i) => {
        line += item.html;
        if (i < slice.length - 1) line += ' '.repeat(width - item.width);
      });

      out.push(line);
    }

    return out;
  }

  function treeLines(node, prefix, state = { truncated: false }) {
    if (isBabelNode(node)) {
      const entries = babelEntries(node);
      const out = [];
      const limit = 40;

      entries.slice(0, limit).forEach((entry, i) => {
        const last = i === entries.length - 1 || i === limit - 1;
        const branch = last ? '└── ' : '├── ';
        const label = entry.dir
          ? `<span class="a">${esc(entry.name)}/</span>`
          : `<span class="dim">${esc(entry.name)}</span>`;

        out.push(prefix + branch + label);
      });

      if (entries.length > limit || entries.some((entry) => entry.dir)) state.truncated = true;
      return out;
    }

    const names = Object.keys(node).filter((name) => !name.startsWith('.')).sort(byName);
    const out = [];

    names.forEach((name, i) => {
      const last = i === names.length - 1;
      const dir = isDir(node[name]);
      const branch = last ? '└── ' : '├── ';
      const label = dir ? `<span class="a">${esc(name)}/</span>` : `<span class="dim">${esc(name)}</span>`;

      out.push(prefix + branch + label);

      if (dir) out.push(...treeLines(node[name], prefix + (last ? '    ' : '│   '), state));
    });

    return out;
  }

  function commonPrefix(list) {
    return list.reduce((prefix, item) => {
      let i = 0;
      while (i < prefix.length && i < item.length && prefix[i] === item[i]) i++;
      return prefix.slice(0, i);
    });
  }

  function helpLine(name, args, desc) {
    const plain = `  ${name}${args ? ' ' + args : ''}`;
    const column = maxChars >= 60 ? 21 : 13;
    const pad = ' '.repeat(Math.max(1, column - plain.length));

    return (
      `  <span class="a">${name}</span>` +
      (args ? ` <span class="dim">${esc(args)}</span>` : '') +
      pad +
      `<span class="dim">${esc(desc)}</span>`
    );
  }

  const isPathLike = (token) =>
    token.startsWith('/') ||
    token.startsWith('~') ||
    token === '.' ||
    token === '..' ||
    token.includes('/');

  function globToRegExp(glob) {
    const escaped = glob
      .replace(/[.+^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');

    return new RegExp(`^${escaped}$`);
  }

  const LINKS = {
    projects: [
      ['OUTRUN', link('https://outrunmc.com/', 'outrunmc.com')],
      ['server', 'play.outrunmc.com']
    ],
    code: [
      ['github', link('https://github.com/L00OL', 'github.com/L00OL')]
    ],
    social: [
      ['reddit', link('https://www.reddit.com/user/L00OL_', 'reddit.com/user/L00OL_')],
      ['telegram', link('https://t.me/zL00OL', 't.me/zL00OL')],
      ['discord', link('https://discord.com/users/1039934898942771230', 'discord.com/users/1039934898942771230')],
      ['namemc', link('https://namemc.com/profile/L00OL.1', 'namemc.com/profile/L00OL.1')]
    ],
    media: [
      ['spotify', link('https://open.spotify.com/user/31oyorup3xvodopb4nw5evoa6qme', 'open.spotify.com/user/31oyorup3xvodopb4nw5evoa6qme')],
      ['soundcloud', link('https://soundcloud.com/l00ol', 'soundcloud.com/l00ol')],
      ['twitch', link('https://www.twitch.tv/outrunmc', 'twitch.tv/outrunmc')],
      ['twitch', link('https://www.twitch.tv/l00olive', 'twitch.tv/l00olive')],
      ['youtube', link('https://www.youtube.com/@OUTRUNmc', 'youtube.com/@OUTRUNmc')],
      ['youtube', link('https://www.youtube.com/@L00OLcrafts', 'youtube.com/@L00OLcrafts')]
    ],
    contact: [
      ['email', link('mailto:L00OL@icloud.com', 'L00OL@icloud.com')]
    ]
  };

  const linkRows = (category) => LINKS[category].map(([label, value]) => linkRow(label, value));

  const linkSummary = (category) =>
    [...new Set(LINKS[category].map(([label]) => label))].join(', ');

  const LINK_SHORT = {
    p: 'projects',
    c: 'code',
    s: 'social',
    m: 'media',
    e: 'contact',
    a: 'all'
  };

  let fractalScriptPromise = null;

  function loadFractalScript() {
    const ready = () =>
      !!window.ZerozeroMandelbrot && typeof window.ZerozeroMandelbrot.open === 'function';

    if (ready()) return Promise.resolve(true);
    if (fractalScriptPromise) return fractalScriptPromise;

    fractalScriptPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = assetUrl(`mandelbrot.js${SCRIPT_QUERY}`);
      script.async = true;
      let settled = false;
      let timer = 0;

      const finish = (loaded) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        script.removeEventListener('load', onLoad);
        script.removeEventListener('error', onError);
        const ok = loaded && ready();
        if (!ok) {
          fractalScriptPromise = null;
          script.remove();
        }
        resolve(ok);
      };
      const onLoad = () => finish(true);
      const onError = () => finish(false);

      timer = setTimeout(() => finish(false), FETCH_TIMEOUT_MS);
      script.addEventListener('load', onLoad);
      script.addEventListener('error', onError);
      (document.head || document.documentElement).appendChild(script);
    });

    return fractalScriptPromise;
  }

  function openFractalExplorer(type = 'mandelbrot') {
    const api = window.ZerozeroMandelbrot;
    if (!api || typeof api.open !== 'function') return false;

    fractalRunning = true;
    let opened = false;
    try {
      opened = api.open({
        onExit: () => {
          fractalRunning = false;
        },
        shareUrl: (hash) => shareWithHash(hash),
        copy: copyText
      });
    } catch {
      opened = false;
    }
    if (!opened) fractalRunning = false;
    return !!opened;
  }

  // commands

  function yesFlood(payload) {
    if (busy || modalRunning()) return;

    busy = true;
    input.disabled = true;
    input.blur();

    const stop = () => {
      if (!yesTimer) return;
      clearInterval(yesTimer);
      yesTimer = 0;
      yesStop = null;
      busy = false;
      input.disabled = false;
      window.removeEventListener('keydown', onYesKey, true);
      write('<span class="dim">^C</span>');
      setTimeout(() => input.focus(), 0);
    };

    const onYesKey = (event) => {
      // event.code covers non-latin layouts where key isn't "c"
      const keyC = event.key === 'c' || event.key === 'C' || event.code === 'KeyC';
      const interrupt = event.key === 'Escape' || (event.ctrlKey && keyC);
      if (!interrupt) return;
      event.preventDefault();
      event.stopPropagation();
      stop();
    };

    yesStop = stop;
    window.addEventListener('keydown', onYesKey, true);
    yesTimer = setInterval(() => write(payload, payload, payload, payload), 16);
  }

  const BABEL_HELP = [
  'usage: babel [cmd]',
  '       babel random',
  '       babel read <address>',
  '       babel search <phrase>',
  '       babel coordinates',
  '       babel address                  copy the full address',
  '       babel catalogue [open <n>]',
  '       babel passages [open <n>]',
  '       (babel discoveries is an alias)',
  '       babel bookmark [add <name>|open <n>|delete <n>]',
  '       babel bookmarks [clear]',
  '       babel ref',
  '       babel share [read <address>|search <phrase>|random]',
  '',
  'an infinite library of hexagonal galleries.',
  'a gallery has 4 walls, 5 shelves, 32 volumes, 410 pages.',
  'each page is 40 lines x 80 characters.',
  '',
  'address: <hexagon>-w<wall>-s<shelf>-v<volume>:<page>',
  'the hexagon is a base-36 name; the same address gives the same page.',
  'search builds a page with the phrase, encodes it as a long hexagon.',
  '  the hexagon is the page encoding; ~/babel/search/<id>/<slug>.txt is an alias.',
  'read either and the phrase is in the page itself; no overlay or scan.',
  'catalogue and passages are curated search pages; discoveries is an alias; bookmarks are local.',
  'babel share links use #babel/<address> or #babel/search/<id>/<slug>.txt.',
  '',
  'filesystem: cd babel; ls; cd 0; ls w1; cd s1; ls v1; cat p1.txt'
];

  // Fractal help is longer than a phone-width terminal can show, so narrow
  // screens get a compact version of the same information.
  function fractalTopic() {
    if (maxChars >= 60) {
      return [
        'usage: fractal [-m|-j|-b]',
        '  -m, --mandelbrot    Mandelbrot set (default)',
        '  -j, --julia         Julia set',
        '  -b, --burningship   Burning Ship fractal',
        '',
        'controls:',
        '  drag / arrows / WASD   pan',
        '  wheel / +/-            zoom',
        '  0 / r                  reset view',
        '  c / [ share ]          copy share link',
        '  t                      cycle type (M/J/B)',
        '  p                      cycle palette',
        '  j                      cycle Julia constant (julia only)',
        '  e                      export PNG',
        '  q / esc / ctrl+c       quit'
      ];
    }
    return [
      'usage: fractal [-m|-j|-b]',
      '  -m  mandelbrot',
      '  -j  julia',
      '  -b  burningship',
      '',
      'controls:',
      '  drag/arrows  pan   wheel/+/-  zoom',
      '  0/r reset   c share   q quit',
      '  t type   p palette   j julia   e png'
    ];
  }

  const COMMAND_TOPICS = {
        help: ['usage: help [-a] [command]', 'show command help; use help -a for the other list'],
        ls: ['usage: ls [-a] [dir]', '-a includes hidden files'],
        cd: ['usage: cd [dir]', 'change directory; defaults to ~'],
        pwd: ['usage: pwd', 'print the current directory'],
        cat: ['usage: cat <file> [...]', 'print one or more files'],
        grep: ['usage: grep <pattern> <file>', 'search a file using a regular expression'],
        find: ['usage: find [-a] [-name pattern] [dir] [pattern]', '-a includes hidden files; patterns support globs'],
        tree: ['usage: tree [dir]', 'display a directory tree'],
        babel: BABEL_HELP,
        fastfetch: ['usage: fastfetch', 'display system information'],
        share: ['usage: share [command]', 'create a link that runs a command when opened; defaults to the previous command'],
        about: ['usage: about', 'display information about this site'],
        links: [
          'usage: links [<category>|-<short>|--<category>]',
          '       links              list categories',
          'show links; run alone or -h for options and categories'
        ],
        cmatrix: ['usage: cmatrix', 'start the Matrix screensaver; press q or Esc to stop'],
        matrix: ['usage: matrix', 'alias of cmatrix'],
        fractal: fractalTopic,
        clear: ['usage: clear', 'clear terminal output'],
        date: ['usage: date', 'display the current date and time'],
        snake: ['usage: snake', 'start Snake; use arrow keys or WASD; q or Esc to quit'],
        tetris: ['usage: tetris', 'start Tetris; use arrow keys; q or Esc to quit'],
        life: [
          'usage: life [-e] [pat]',
          '',
          "Conway's Game of Life.",
          '',
          'options:',
          '  -e, --edit    start with an editable board',
          '',
          'patterns:',
          '  glider  gun  pulsar  acorn  rpent',
          '',
          'controls (edit mode):',
          '  drag          draw or erase cells',
          '  1-5           place patterns',
          '  space         run / pause',
          '  n             advance one generation',
          '  +/-           change speed',
          '  s             share the board',
          '  c             clear the board',
          '  q / esc       quit',
          '',
          'examples:',
          '  life',
          '  life -e',
          '  life gun'
        ],
        sudo: ['usage: sudo <command>', 'try: sudo make me a sandwich'],
        '42': ['usage: 42', 'the answer to life, the universe, and everything'],
        lol: ['usage: lol', "what's funny"],
        bruh: ['usage: bruh', 'i know'],
        owo: ['usage: owo', 'no'],
        yes: ['usage: yes', 'repeat until interrupted with Esc or Ctrl+C'],
        dvd: ['usage: dvd', 'start the DVD screensaver; press q or Esc to stop'],
        break: ['usage: break', 'shatter the terminal window'],
        crt: ['usage: crt', 'play the CRT power-on animation'],
        stillalive: ['usage: stillalive', 'display Still Alive'],
        reboot: ['usage: reboot', 'reload the page']
      };

  const usageTip = (name) => {
    const topic = COMMAND_TOPICS[name];
    if (!topic) return [];
    const lines = typeof topic === 'function' ? topic() : topic;
    return lines.map((line) => (line ? msg(line) : ''));
  };

  const COMMANDS = {
    help(args) {
      const topic = Array.isArray(args)
        ? args.find((arg) => !arg.startsWith('-'))?.toLowerCase()
        : null;

      if (topic && hasOwn(COMMAND_TOPICS, topic)) {
        return usageTip(topic);
      }

      if (topic) {
        return [msg(`help: no topic "${topic}"`), ...usageTip('help')];
      }

      const unknownFlag = Array.isArray(args)
        ? args.find((arg) => arg.startsWith('-') && arg !== '-a' && arg !== '--all')
        : null;
      if (unknownFlag) {
        return [msg(`help: invalid option "${unknownFlag}"`), ...usageTip('help')];
      }

      const flagged =
        Array.isArray(args) && args.some((a) => a === '-a' || a === '--all');

      if (flagged) {
        setEpilogueFlag('help-a');
        return [
          '<span class="dim">you found the other list</span>',
          '',
          '<span class="dim">eggs</span>',
          helpLine('42', '', 'the answer'),
          helpLine('lol', '', "what's funny"),
          helpLine('bruh', '', 'i know'),
          helpLine('owo', '', 'no'),
          helpLine('stillalive', '', 'still alive.'),
          '',
          '<span class="dim">window</span>',
          helpLine('break', '', 'shatter the window'),
          helpLine('crt', '', 'power-on animation'),
          helpLine('dvd', '', 'leave it running'),
          helpLine('reboot', '', 'reload the page'),
          '',
          '<span class="dim">elsewhere</span>',
          helpLine('matrix', '', 'alias of cmatrix'),
          helpLine('sudo', '', 'make me a sandwich'),
          helpLine('yes', '', 'and again, and again'),
          helpLine('rm -rf /', '', 'do not')
        ];
      }

      const hint =
        maxChars >= 60
          ? [
              '<span class="dim">history: ↑ / ↓    autocomplete: tab    scroll: wheel / pgup / pgdn</span>',
              ''
            ]
          : [
              '<span class="dim">history: ↑ / ↓</span>',
              '<span class="dim">autocomplete: tab</span>',
              '<span class="dim">scroll: wheel / pgup / pgdn</span>',
              ''
            ];

      const filesystem = [
        '<span class="dim">filesystem</span>',
        helpLine('ls', '[-a]', 'list files'),
        helpLine('cd', '[dir]', 'change directory'),
        helpLine('pwd', '', 'print directory'),
        helpLine('cat', '<file>', 'print a file'),
        helpLine('grep', '<pat> <file>', 'search text'),
        helpLine('find', '<pat>', 'find files by name'),
        helpLine('babel', '[cmd]', 'library of babel'),
        helpLine('tree', '[dir]', 'show the file tree')
      ];

      const general = [
        '<span class="dim">general</span>',
        helpLine('fastfetch', '', 'system information'),
        helpLine('share', '[cmd]', 'make a command link'),
        helpLine('about', '', 'a few words'),
        helpLine('links', '[cat]', 'links by category'),
        helpLine('cmatrix', '', 'indigo rain'),
        helpLine('fractal', maxChars >= 60 ? '[-m|-j|-b]' : '[-t]', 'explore a fractal'),
        helpLine('clear', '', 'clear the screen'),
        helpLine('date', '', 'current time'),
        helpLine('help', '[-a] [cmd]', 'command help')
      ];

      const wide = maxChars >= 60;
      const games = [
        '<span class="dim">games</span>',
        helpLine('snake', '', 'eat the dots'),
        helpLine('tetris', '', 'stack the blocks'),
        helpLine('life', wide ? '[-e] [pat]' : '[-e]', 'watch cells evolve')
      ];

      // one row is taken by the prompt line itself
      const available = Math.max(3, maxRows - 1);
      const spaced = [...filesystem, '', ...general, '', ...games, ...hint];
      const tight = [...filesystem, '', ...general, '', ...games];
      const minimal = [...filesystem, ...general, ...games];
      const layouts = [
        [...filesystem, '', ...general, '', ...games, '', ...hint],
        spaced,
        tight,
        minimal
      ];

      return layouts.find((rows) => rows.length <= available) || minimal;
    },

    ls(args) {
      const flags = args.filter((arg) => arg.startsWith('-'));
      const positional = args.filter((arg) => !arg.startsWith('-'));
      if (flags.some((flag) => !/^-a+$/.test(flag)) || positional.length > 1) return usageTip('ls');
      const all = flags.join('').includes('a');
      if (all) setEpilogueFlag('ls-a');
      const arg = positional[0] ?? '.';
      const target = resolvePath(arg);
      const node = lookup(target);

      if (!node) return [msg(`ls: cannot access '${arg ?? '.'}': No such file or directory`)];

      if (isBabelNode(node)) {
        if (node.page > 0) return [esc(arg ?? target)];
        const items = babelEntries(node).map(({ name, dir }) => ({
          html: dir ? `<span class="a">${esc(name)}/</span>` : esc(name),
          width: name.length + (dir ? 1 : 0)
        }));
        return items.length ? columns(items) : [];
      }

      if (!isDir(node)) return [esc(arg ?? target)];

      const names = Object.keys(node)
        .filter((name) => all || !name.startsWith('.'))
        .sort(byName);

      const items = names.map((name) => {
        const dir = isDir(node[name]);
        return {
          html: dir ? `<span class="a">${esc(name)}/</span>` : esc(name),
          width: name.length + (dir ? 1 : 0)
        };
      });

      return items.length ? columns(items) : [];
    },

    cd(args) {
      if (args.length > 1) return usageTip('cd');
      const arg = args[0] ?? '~';
      const target = resolvePath(arg);
      const node = lookup(target);

      if (!node) return [msg(`cd: ${arg}: No such file or directory`)];
      if (!isDir(node)) return [msg(`cd: ${arg}: Not a directory`)];

      cwd = target;
      syncPrompt();
      return [];
    },

    pwd(args) {
      if (args.length) return usageTip('pwd');
      return [cwd];
    },

    cat(args) {
      if (!args.length) return usageTip('cat');

      const nodes = args.map((arg) => {
        const node = lookup(resolvePath(arg));
        if (isBabelNode(node) && node.page > 0) {
          return { arg, node: babelNodeText(node), babelLocation: babelPageLocation(node) };
        }
        return { arg, node };
      });
      const lazy = nodes.some(({ node }) => typeof node === 'function');

      const collect = (text, out) => {
        out.push(...text.replace(/\n$/, '').split('\n').map(esc));
      };

      if (!lazy) {
        const out = [];

        nodes.forEach(({ arg, node, babelLocation }, i) => {
          if (i) out.push('');

          if (!node) out.push(msg(`cat: ${arg}: No such file or directory`));
          else if (isDir(node)) out.push(msg(`cat: ${arg}: Is a directory`));
          else {
            collect(node, out);
            if (babelLocation) {
              lastBabelBook = { type: 'read', location: babelLocation };
            }
          }
        });

        return out;
      }

      return (async () => {
        const out = [];

        for (const [i, { arg, node, babelLocation }] of nodes.entries()) {
          if (i) out.push('');

          if (!node) {
            out.push(msg(`cat: ${arg}: No such file or directory`));
          } else if (isDir(node)) {
            out.push(msg(`cat: ${arg}: Is a directory`));
          } else if (typeof node === 'function') {
            const text = await node();
            if (text === null) out.push(msg(`cat: ${arg}: could not read file`));
            else {
              collect(text, out);
              if (babelLocation) {
                lastBabelBook = { type: 'read', location: babelLocation };
              }
            }
          } else {
            collect(node, out);
            if (babelLocation) {
              lastBabelBook = { type: 'read', location: babelLocation };
            }
          }
        }

        return out;
      })();
    },

    grep(args) {
      if (args.length < 2) return usageTip('grep');

      let pattern;
      try {
        pattern = new RegExp(args[0]);
      } catch {
        return [msg(`grep: ${args[0]}: invalid regular expression`), ...usageTip('grep')];
      }
      const target = resolvePath(args[1]);
      const node = lookup(target);

      const babelPage = isBabelNode(node) && node.page > 0;
      const babelLocation = babelPage ? babelPageLocation(node) : null;
      if (!node) return [msg(`grep: ${args[1]}: No such file or directory`)];
      if (isDir(node) && !babelPage) return [msg(`grep: ${args[1]}: Is a directory`)];

      return (async () => {
        const text = babelPage
          ? babelNodeText(node)
          : typeof node === 'function'
            ? await node()
            : node;

        if (text === null) return [msg(`grep: ${args[1]}: could not read file`)];

        if (babelLocation) {
          lastBabelBook = { type: 'read', location: babelLocation };
        }

        const lines = text.replace(/\n$/, '').split('\n');
        const matches = lines
          .map((line, i) => ({ line, i: i + 1 }))
          .filter(({ line }) => pattern.test(line));

        if (!matches.length) return [];

        return matches.map(({ line, i }) => `${i}:${esc(line)}`);
      })();
    },

    find(args) {
      let pattern = null;
      let showHidden = false;
      const positional = [];

      for (let i = 0; i < args.length; i++) {
        const token = args[i];

        if (token === '-a') {
          showHidden = true;
        } else if (token === '-name') {
          pattern = args[++i];
          if (pattern === undefined) return [msg("find: missing argument to '-name'"), ...usageTip('find')];
        } else if (token.startsWith('-')) {
          return [msg(`find: unknown predicate '${token}'`), ...usageTip('find')];
        } else {
          positional.push(token);
        }
      }

      if (positional.length > 2) {
        return [msg(`find: too many arguments: '${positional[2]}'`), ...usageTip('find')];
      }

      const [first, second] = positional;
      let arg = null;
      let start;

      if (first === undefined) {
        start = resolvePath('.');
      } else if (isPathLike(first) || lookup(resolvePath(first))) {
        arg = first;
        start = resolvePath(first);

        if (!lookup(start)) return [msg(`find: ${first}: No such file or directory`), ...usageTip('find')];

        if (second !== undefined) {
          if (pattern !== null) return [msg(`find: paths must precede expression: '${second}'`), ...usageTip('find')];
          pattern = second;
        }
      } else {
        if (second !== undefined) return [msg(`find: paths must precede expression: '${second}'`), ...usageTip('find')];
        pattern = first;
        start = resolvePath('.');
      }

      const node = lookup(start);
      if (!node) return [msg(`find: ${arg ?? '.'}: No such file or directory`), ...usageTip('find')];

      const match = pattern === null ? null : globToRegExp(pattern);
      const hits = [];
      const maxBabelDepth = 5;
      const maxBabelHits = 500;
      let babelTruncated = false;

      const walk = (dir, path, depth) => {
        if (isBabelNode(dir)) {
          const entries = babelEntries(dir);
          for (const entry of entries) {
            const childPath = (path === '/' ? '' : path) + '/' + entry.name;
            if (match === null || match.test(entry.name)) {
              hits.push(childPath);
              if (hits.length >= maxBabelHits) {
                babelTruncated = true;
                return;
              }
            }
            if (entry.dir && depth < maxBabelDepth) walk(entry.node, childPath, depth + 1);
            if (babelTruncated) return;
          }
          return;
        }

        const names = Object.keys(dir)
          .filter((name) => showHidden || !name.startsWith('.'))
          .sort(byName);

        for (const name of names) {
          const child = dir[name];
          const childPath = (path === '/' ? '' : path) + '/' + name;

          if (match === null || match.test(name)) hits.push(childPath);
          if (isDir(child)) walk(child, childPath, depth + 1);
        }
      };

      if (isBabelNode(node) && node.page > 0) {
        if (match === null || match.test(`p${node.page}.txt`)) hits.push(start);
      } else if (isDir(node)) {
        walk(node, start, 0);
      } else if (match === null || match.test(start.split('/').pop())) {
        hits.push(start);
      }

      const rows = hits.map((path) => esc(displayPath(path)));
      if (babelTruncated) {
        rows.push(msg(`find: stopped after ${maxBabelHits} matches; the library is infinite, narrow the path`));
      }
      return rows;
    },

    tree(args) {
      if (args.length > 1) return usageTip('tree');
      const arg = args[0] ?? '.';
      if (arg.startsWith('-') && arg !== '-') return usageTip('tree');
      const target = resolvePath(arg);
      const node = lookup(target);

      if (!node) return [msg(`tree: ${arg}: No such file or directory`)];
      if (isBabelNode(node) && node.page > 0) return [esc(arg)];
      if (!isDir(node)) return [esc(arg)];

      const state = { truncated: false };
      const rows = [`<span class="a">${esc(displayPath(target))}</span>`, ...treeLines(node, '', state)];
      if (state.truncated) rows.push(msg('... deeper'));
      return rows;
    },

    babel(args) {
      const [first, ...rest] = args;
      const sub = (first || 'intro').toLowerCase();

      if (sub === 'intro' || sub === 'help' || first === undefined) return babelIntro();

      if (sub === 'ref' || sub === 'reference') return babelRefRows();

      if (sub === 'read' || sub === 'cat' || sub === 'open') {
        if (!rest[0]) return usageTip('babel');
        const search = babelParseSearchPath(rest[0]);
        if (search) {
          lastBabelBook = {
            type: 'search',
            phrase: search.phrase,
            location: search.location,
            path: search.path
          };
          return babelSearchReadRows(search.phrase, search.location, search.text, search.path);
        }
        const location = babelParseLocation(rest[0]);
        if (!location) {
          return [
            msg(
              `babel: invalid address '${rest[0]}' (use <hexagon>-w<wall>-s<shelf>-v<volume>:<page> or ~/babel/search/<id>/<slug>.txt)`
            ),
            ...usageTip('babel')
          ];
        }
        const text = babelPageText(location);
        lastBabelBook = { type: 'read', location };
        return babelReadRows(
          location,
          text,
          `${babelPageTitle(location)} · page ${location.page} of ${BABEL_PAGES}`
        );
      }

      if (sub === 'random') {
        const location = babelRandomLocation();
        const text = babelPageText(location);
        lastBabelBook = { type: 'read', location };
        return babelReadRows(location, text, `random page · ${babelPageTitle(location)}`);
      }

      if (sub === 'search' || sub === 'find') {
        const phrase = rest.join(' ').trim();
        if (!phrase) return usageTip('babel');
        const normalized = babelNormalizePhrase(phrase);
        if (!normalized) {
          return [
            msg('babel: search phrase has no characters in the 29-symbol alphabet'),
            ...usageTip('babel')
          ];
        }
        if (normalized.length > BABEL_LINES * BABEL_WIDTH) {
          return [
            msg(`babel: phrase is too long for one page (max ${BABEL_LINES * BABEL_WIDTH} characters)`),
            ...usageTip('babel')
          ];
        }
        const page = babelSearchPage(normalized);
        if (!page) {
          return [
            msg('babel: could not build a search page for that phrase'),
            ...usageTip('babel')
          ];
        }
        lastBabelBook = { type: 'search', phrase: page.phrase, location: page.location, path: page.path };
        return babelSearchRows(page.phrase, page.location, page.text, babelDroppedChars(phrase), page.path, page);
      }

      if (sub === 'coordinates') {
        return babelCoordinatesRows();
      }

      if (sub === 'address') return babelAddressRows();

      if (sub === 'catalogue' || sub === 'catalog') {
        const action = (rest[0] || '').toLowerCase();
        if (action === 'open') {
          const index = Number(rest[1]);
          if (!Number.isInteger(index) || index < 1) {
            return usageTip('babel');
          }
          return babelCatalogueRows(index);
        }
        return babelCatalogueRows();
      }

      if (sub === 'passages' || sub === 'passage' || sub === 'discoveries' || sub === 'discovery') {
        const action = (rest[0] || '').toLowerCase();
        if (action === 'open') {
          const index = Number(rest[1]);
          if (!Number.isInteger(index) || index < 1) {
            return usageTip('babel');
          }
          return babelPassagesRows(index);
        }
        return babelPassagesRows();
      }

      if (sub === 'bookmark' || sub === 'bookmarks') {
        const action = (rest[0] || '').toLowerCase();

        if (sub === 'bookmarks') {
          if (action === 'clear') return babelBookmarksClear();
          return babelBookmarksRows();
        }

        if (action === 'open') {
          const index = Number(rest[1]);
          if (!Number.isInteger(index) || index < 1) {
            return usageTip('babel');
          }
          return babelBookmarkOpen(index);
        }

        if (action === 'delete') {
          const index = Number(rest[1]);
          if (!Number.isInteger(index) || index < 1) {
            return usageTip('babel');
          }
          return babelBookmarkDelete(index);
        }

        if (action === 'clear') return babelBookmarksClear();

        if (action === 'add') {
          const name = rest.slice(1).join(' ').trim();
          return babelBookmarkSave(name || null);
        }

        const name = rest.join(' ').trim();
        return babelBookmarkSave(name || null);
      }

      if (sub === 'share') {
        let target = null;
        if (!rest[0]) {
          target = lastBabelBook;
        } else if (rest[0] === 'read' || rest[0] === 'cat' || rest[0] === 'open') {
          const raw = rest[1];
          const search = raw ? babelParseSearchPath(raw) : null;
          const location = !search && raw ? babelParseLocation(raw) : null;
          if (search) {
            target = { type: 'search', phrase: search.phrase, location: search.location, path: search.path };
          } else if (location) {
            target = { type: 'read', location };
          } else {
            return usageTip('babel');
          }
        } else if (rest[0] === 'search' || rest[0] === 'find') {
          const phrase = rest.slice(1).join(' ').trim();
          if (!phrase) return usageTip('babel');
          const normalized = babelNormalizePhrase(phrase).trim();
          if (!normalized) {
            return [
              msg('babel: search phrase has no characters in the 29-symbol alphabet'),
              ...usageTip('babel')
            ];
          }
          const page = babelSearchPage(normalized);
          if (!page) {
            return [
              msg('babel: could not build a search page for that phrase'),
              ...usageTip('babel')
            ];
          }
          target = { type: 'search', phrase: page.phrase, location: page.location, path: page.path };
        } else if (rest[0] === 'random') {
          target = { type: 'read', location: babelRandomLocation() };
        } else {
          return usageTip('babel');
        }

        if (!target) return [msg('babel share: nothing to share yet')];
        return babelShare(target);
      }

      return BABEL_HELP.map((line) => (line ? msg(line) : ''));
    },

    fastfetch(args) {
      if (args.length) return usageTip('fastfetch');
      return [
        ...ART,
        '',
        '  <span class="a">host</span>    zerozero.lol',
        '  <span class="a">user</span>    lol',
        '  <span class="a">shell</span>   sh',
        `  <span class="a">browser</span> ${esc(browserName())}`,
        `  <span class="a">uptime</span>  ${uptime()}`,
        '  <span class="a">term</span>    xterm-256color',
        '  <span class="a">theme</span>   black-indigo',
        `  <span class="a">font</span>    ${esc(actualFont())}`
      ];
    },

    about(args) {
      if (args.length) return usageTip('about');
      return [
        `Hi, I'm L00OL.`,
        '',
        'i make things with computers.',
        '',
        'mostly software, systems, and occasionally',
        'things that probably did not need to be built.',
        '',
        'linux, programming, generative music,',
        'game design, and figuring out how things work.',
        '',
        '<span class="dim">mail </span> L00OL@icloud.com',
        '<span class="dim">site </span> zerozero.lol'
      ];
    },

    sudo(args) {
      const command = args.join(' ').trim();
      if (!command) return usageTip('sudo');
      if (command === 'make me a sandwich') return ['okay.'];

      write(msg('[sudo] password for lol:'));
      return sleep(650).then(() => [
        msg('lol is not in the sudoers file.  This incident will be reported.')
      ]);
    },

    share(args) {
      const typed = args.map(quoteArg).join(' ').trim();
      const last =
        history[history.length - 1] === 'share'
          ? history[history.length - 2]
          : history[history.length - 1];
      const command = typed || last || '';

      if (!command || command === 'share') return [msg('share: nothing to share')];

      const url = shareUrl(command);
      const lines = [
        `<span class="dim">share</span>  ${link(url, esc(url))}`,
        msg('open or send it — the command runs on load')
      ];

      copyText(url).then((copied) => {
        write(msg(copied ? 'copied to clipboard' : 'could not copy — link is above'));
      });

      return lines;
    },

    links(args) {
      const flag = args[0];

      if (!flag || flag === '-h' || flag === '--help') {
        const row = (short, name, desc) => {
          const left = `  -${short}, --${name}`;
          const pad = ' '.repeat(Math.max(2, 18 - left.length));
          return `  <span class="a">-${short}</span>, <span class="a">--${name}</span>${pad}<span class="dim">${desc}</span>`;
        };

        const lines = [
          '<span class="dim">usage</span>  links --&lt;category&gt;',
          '<span class="dim">       </span>links -&lt;short&gt;',
          '',
          '<span class="dim">categories</span>'
        ];

        for (const name of Object.keys(LINKS)) {
          const short = Object.keys(LINK_SHORT).find((key) => LINK_SHORT[key] === name);
          lines.push(row(short, name, linkSummary(name)));
        }

        lines.push('', row('a', 'all', 'every link'));
        return lines;
      }

      let key;

      if (flag.startsWith('--')) {
        key = flag.slice(2).toLowerCase();
      } else if (flag.startsWith('-')) {
        const short = flag.slice(1).toLowerCase();
        key = short.length === 1 && hasOwn(LINK_SHORT, short) ? LINK_SHORT[short] : undefined;
        if (!key) return [msg(`links: unrecognized option '${flag}'`), ...usageTip('links')];
      } else {
        return [msg(`links: unrecognized argument '${flag}'`), ...usageTip('links')];
      }

      if (key === 'all') {
        return Object.keys(LINKS).flatMap((name) => linkRows(name));
      }

      if (!key || !hasOwn(LINKS, key)) {
        return [msg(`links: unrecognized option '${flag}'`), ...usageTip('links')];
      }

      return linkRows(key);
    },

    date(args) {
      if (args.length) return usageTip('date');
      const now = new Date();
      const snark = now.getHours() >= 3 && now.getHours() < 6 ? '  — still awake?' : '';
      return [now.toString() + snark];
    },

    '42'(args) {
      if (args.length) return usageTip('42');
      return ['the answer to life, the universe, and everything'];
    },

    lol(args) {
      if (args.length) return usageTip('lol');
      return ["what's funny."];
    },

    bruh(args) {
      if (args.length) return usageTip('bruh');
      return ['i know.'];
    },

    owo(args) {
      if (args.length) return usageTip('owo');
      return ['not that kind of terminal.'];
    },

    yes(args) {
      yesFlood(esc(args.length ? args.join(' ') : 'y'));
      return [];
    },

    clear(args) {
      if (args.length) return usageTip('clear');
      return null;
    },

    cmatrix(args) {
      if (args.length) return usageTip('cmatrix');
      matrixRain();
      setEpilogueFlag('cmatrix');
      return [];
    },

    fractal(args) {
      const flags = { m: false, j: false, b: false };
      let type = 'mandelbrot';
      const rest = [];
      for (const arg of args) {
        if (arg === '-m' || arg === '--mandelbrot') { type = 'mandelbrot'; flags.m = true; }
        else if (arg === '-j' || arg === '--julia') { type = 'julia'; flags.j = true; }
        else if (arg === '-b' || arg === '--burningship') { type = 'burningship'; flags.b = true; }
        else if (arg.startsWith('-') && arg.length > 1) {
          return [
            msg(`fractal: unknown flag '${arg}'`),
            ...usageTip('fractal')
          ];
        } else {
          rest.push(arg);
        }
      }
      if (rest.length) return usageTip('fractal');
      const launch = () => {
        if (!openFractalExplorer(type)) return [msg('fractal: could not start explorer')];
        return [];
      };

      if (window.ZerozeroMandelbrot && typeof window.ZerozeroMandelbrot.open === 'function') {
        return launch();
      }

      return loadFractalScript().then((loaded) => {
        if (!loaded) return [msg('fractal: could not load explorer')];
        return launch();
      });
    },

    snake(args) {
      if (args.length) return usageTip('snake');
      snakeGame();
      return [];
    },

    tetris(args) {
      if (args.length) return usageTip('tetris');
      tetrisGame();
      return [];
    },

    life(args) {
      const list = Array.isArray(args) ? args : [];
      const flags = list.filter((a) => a.startsWith('-'));
      const positional = list.filter((a) => !a.startsWith('-'));
      if (flags.some((flag) => flag !== '-e' && flag !== '--edit')) return usageTip('life');
      if (positional.length > 1) return usageTip('life');
      const named = positional[0];
      if (named !== undefined && !hasOwn(LIFE_PATTERNS, named.toLowerCase())) return usageTip('life');
      lifeGame({ edit: flags.length > 0, pattern: named ? named.toLowerCase() : null });
      return [];
    },

    dvd(args) {
      if (args.length) return usageTip('dvd');
      const reduce =
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) {
        write(msg('dvd: animation disabled (prefers-reduced-motion)'));
        return [];
      }
      startScreensaver();
      setEpilogueFlag('dvd');
      return [];
    },

    break(args) {
      if (args.length) return usageTip('break');
      smashWindow();
      setEpilogueFlag('break');
      return [];
    },

    matrix(args) {
      if (args.length) return usageTip('matrix');
      matrixRain();
      setEpilogueFlag('cmatrix');
      return [];
    },

    crt(args) {
      if (args.length) return usageTip('crt');
      screenOn();
      return [];
    },

    'stillalive'(args) {
      if (args.length) return usageTip('stillalive');
      stillAlive();
      setEpilogueFlag('stillalive');
      return [];
    },

    reboot(args) {
      if (args.length) return usageTip('reboot');
      resetEpilogueFlags();
      write(msg('rebooting...'));
      input.disabled = true;
      setTimeout(() => window.location.reload(), 700);
      return [];
    }

  };

// execution

  function tokenize(value) {
    const tokens = [];
    const matcher = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let match;

    while ((match = matcher.exec(value)) !== null) {
      tokens.push(match[1] ?? match[2] ?? match[3]);
    }

    return tokens;
  }

  function execute(raw, silent) {
    const value = raw.trim();
    if (!value || busy || modalRunning()) return;

    if (!silent) {
      write(`<span class="p">${promptText()}</span>${esc(value)}`);
    }

    const [name, ...args] = tokenize(value);

    if (epilogueUnlocked && name.toLowerCase() !== 'reboot') {
      write(msg(epilogueReply(name)));
      return;
    }

    if (isNuke(value)) {
      setEpilogueFlag('rm-rf');
      nuke();
      return;
    }

    const command = hasOwn(COMMANDS, name.toLowerCase()) ? COMMANDS[name.toLowerCase()] : null;

    if (!command) {
      write(msg(`sh: ${name}: command not found`));
      write(`<span class="dim">type 'help' for a list of commands</span>`);
      return;
    }

    if (name.toLowerCase() === 'clear') {
      if (args.length) {
        write(usageTip('clear'));
        return;
      }
      rows = [];
      offset = 0;
      render();
      return;
    }

    let output;
    try {
      output = command(args);
    } catch {
      write(msg(`sh: ${name}: command failed`));
      return;
    }

    if (output && typeof output.then === 'function') {
      busy = true;
      output.then(
        (lines) => {
          busy = false;
          if (lines) write(lines);
        },
        () => {
          busy = false;
          write(msg(`sh: ${name}: command failed`));
        }
      );
    } else if (output) {
      write(output);
    }
  }

// rm -rf /

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function isNuke(command) {
    const parts = command.trim().split(/\s+/);
    if (parts[0] === 'sudo') parts.shift();
    if (parts[0] !== 'rm') return false;

    let recursive = false;
    let force = false;
    let target = null;

    for (const part of parts.slice(1)) {
      if (part === '--recursive') {
        recursive = true;
      } else if (part === '--force') {
        force = true;
      } else if (part.startsWith('-')) {
        if (part.includes('r')) recursive = true;
        if (part.includes('f')) force = true;
      } else {
        target = part;
      }
    }

    return (
      recursive &&
      force &&
      (target === null ||
        ['/', '/*', '~', '~/', '/home/lol', '/home/lol/'].includes(target))
    );
  }

  function collectPaths(node, base) {
    const files = [];
    const dirs = [];

    for (const name of Object.keys(node)) {
      const path = `${base}/${name}`;

      if (isDir(node[name])) {
        const nested = collectPaths(node[name], path);
        files.push(...nested.files);
        dirs.push(...nested.dirs, path);
      } else {
        files.push(path);
      }
    }

    return { files, dirs };
  }

  function removePath(path) {
    const parts = path.split('/').filter(Boolean);
    const name = parts.pop();
    const parent = lookup('/' + parts.join('/'));
    if (isDir(parent)) delete parent[name];
  }

  function corruptRows(chance) {
    const glyphs = '▓▒░█▚▞#@%&?!';

    for (const row of viewport.querySelectorAll('.row')) {
      if (Math.random() > chance) continue;

      const chars = [...row.textContent];
      for (let i = 0; i < chars.length; i++) {
        if (Math.random() < 0.12) {
          chars[i] = glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      }

      row.textContent = chars.join('');
    }
  }

  async function nuke() {
    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      write(msg('rm: animation disabled (prefers-reduced-motion)'));
      return;
    }

    busy = true;
    input.disabled = true;
    input.blur();

    const terminal = document.querySelector('.terminal');
    const title = document.querySelector('.title');

    setTimeout(() => window.location.replace('about:blank'), 14000);

    terminal.classList.add('breaking');
    write(msg('rm: it is dangerous to operate recursively on "/"'));
    write(msg('rm: overriding failsafe in 3...'));
    await sleep(650);
    write(msg('2...'));
    await sleep(500);
    write(msg('1...'));
    await sleep(500);
    write(msg('rm: descending into /'));
    await sleep(400);

    const { files, dirs } = collectPaths(FS.home.lol, '/home/lol');

    for (const path of files) {
      removePath(path);
      write(msg(`removed "${path}"`));
      await sleep(150);
    }

    for (const path of dirs) {
      removePath(path);
      write(msg(`removed directory "${path}"`));
      await sleep(170);
    }

    terminal.classList.add('melt');
    write('');
    write(msg("rm: cannot remove '/proc/1': Operation not permitted"));
    await sleep(350);
    write(msg("rm: cannot remove '/sys/kernel': Operation not permitted"));
    await sleep(350);
    write(msg("rm: cannot remove '/home': Device or resource busy"));
    await sleep(300);
    write(msg("rm: cannot remove '/': Device or resource busy"));
    await sleep(450);

    write('');
    write(msg('[    0.000000] kernel panic - not syncing: attempted to kill init!'));
    await sleep(450);
    write(msg('[    0.000000] Rebooting in 1 seconds..'));

    terminal.classList.add('melt-2');
    promptLabel.textContent = '╳╳╳╳@╳╳╳╳╳╳:~$ ';
    if (title) title.textContent = '╳╳╳╳╳╳╳╳╳╳╳╳';

    for (let i = 0; i < 5; i++) {
      corruptRows(0.35);
      await sleep(220);
    }

    fade.classList.add('on');
    await sleep(1400);

    window.location.replace('about:blank');
  }

  async function smashWindow() {
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      write(msg('smash: animation disabled (prefers-reduced-motion)'));
      return;
    }

    const terminal = document.querySelector('.terminal');
    if (!terminal) return;

    smashing = true;
    busy = true;
    input.disabled = true;
    input.blur();

    // jittered grid, so the pieces are irregular shards not rectangles
    const rect = terminal.getBoundingClientRect();
    const cols = 9;
    const rowsN = 6;
    const cw = rect.width / cols;
    const ch = rect.height / rowsN;

    const verts = [];
    for (let gy = 0; gy <= rowsN; gy++) {
      verts.push([]);
      for (let gx = 0; gx <= cols; gx++) {
        let x = gx * cw;
        let y = gy * ch;
        if (gx > 0 && gx < cols) x += (Math.random() - 0.5) * cw * 0.7;
        if (gy > 0 && gy < rowsN) y += (Math.random() - 0.5) * ch * 0.7;
        verts[gy].push({ x, y });
      }
    }

    const polys = [];
    for (let gy = 0; gy < rowsN; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const tl = verts[gy][gx];
        const tr = verts[gy][gx + 1];
        const br = verts[gy + 1][gx + 1];
        const bl = verts[gy + 1][gx];
        if (Math.random() < 0.4) {
          if (Math.random() < 0.5) polys.push([tl, tr, br], [tl, br, bl]);
          else polys.push([tl, tr, bl], [tr, br, bl]);
        } else {
          polys.push([tl, tr, br, bl]);
        }
      }
    }

    let floorY = window.innerHeight;
    // pile height per screen column, grows as pieces land
    const colW = 20;
    const pile = new Array(Math.ceil(window.innerWidth / colW)).fill(0);
    const shards = polys.map((pts) => {
      const cx = pts.reduce((sum, p) => sum + p.x, 0) / pts.length;
      const cy = pts.reduce((sum, p) => sum + p.y, 0) / pts.length;
      const radius = Math.max(...pts.map((p) => Math.hypot(p.x - cx, p.y - cy)));

      const shard = document.createElement('div');
      shard.style.cssText =
        `position:fixed;left:${rect.left}px;top:${rect.top}px;` +
        `width:${rect.width}px;height:${rect.height}px;overflow:hidden;` +
        'pointer-events:none;z-index:60;' +
        `transform-origin:${cx}px ${cy}px;` +
        `clip-path:polygon(${pts.map((p) => `${p.x}px ${p.y}px`).join(', ')});`;
      const clone = terminal.cloneNode(true);
      clone.removeAttribute('id');
      clone.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      clone.querySelectorAll('canvas, .crt').forEach((node) => node.remove());
      clone.style.transform = 'none';
      clone.style.width = `${rect.width}px`;
      clone.style.height = `${rect.height}px`;
      clone.style.margin = '0';
      shard.appendChild(clone);
      document.body.appendChild(shard);

      return {
        el: shard,
        x: 0,
        y: 0,
        bx: rect.left + cx,
        by: rect.top + cy,
        rel: pts.map((p) => ({ x: p.x - cx, y: p.y - cy })),
        cr: radius * 0.62,
        // explode outward from the centre
        vx: (cx / rect.width - 0.5) * 20 + (Math.random() - 0.5) * 5,
        vy: (cy / rect.height - 0.5) * 14 - 6 - Math.random() * 6,
        rot: 0,
        vr: (Math.random() - 0.5) * 6,
        settle: 0,
        landed: false,
        fallingOff: false,
        releaseAt: Infinity
      };
    });

    terminal.style.visibility = 'hidden';

    try {
      await new Promise((resolve) => {
        const t0 = performance.now();
        let last = t0;
        let restStart = 0;

        // lowest point of a shard, for the floor
        const bottomOf = (s) => {
          const a = (s.rot * Math.PI) / 180;
          const c = Math.cos(a);
          const n = Math.sin(a);
          let m = -Infinity;
          for (const p of s.rel) {
            const y = s.by + s.y + p.x * n + p.y * c;
            if (y > m) m = y;
          }
          return m;
        };

        const step = (now) => {
          const dt = Math.min(3, Math.max(0.1, (now - last) / 16.7 || 1));
          last = now;

          // the keyboard can still be closing when break starts, so the floor
          // has to keep following the viewport, carrying the pile with it
          const floorNow = window.innerHeight;
          if (floorNow !== floorY) {
            const delta = floorNow - floorY;
            floorY = floorNow;
            for (const s of shards) {
              if (s.landed || s.fallingOff) s.y += delta;
            }
          }

          if (!restStart && shards.every((s) => s.landed)) {
            restStart = now;
            for (const s of shards) s.releaseAt = restStart + 800 + Math.random() * 500;
          }

          let done = restStart > 0;
          for (const s of shards) {
            if (!s.landed) {
              s.vy = Math.min(34, s.vy + 0.65 * dt);
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              s.rot += s.vr * dt;

              // keep the explosion on screen
              if (s.bx + s.x < 24) {
                s.x = 24 - s.bx;
                s.vx = Math.abs(s.vx) * 0.4;
              } else if (s.bx + s.x > window.innerWidth - 24) {
                s.x = window.innerWidth - 24 - s.bx;
                s.vx = -Math.abs(s.vx) * 0.4;
              }

              let contact = false;

              // land on the floor, or on the pile below this piece
              const col = Math.max(
                0,
                Math.min(pile.length - 1, Math.floor((s.bx + s.x) / colW))
              );
              const surface = floorY - pile[col];
              const bottom = bottomOf(s);
              if (bottom > surface) {
                s.y -= bottom - surface;
                contact = true;
              }

              if (contact) {
                s.vy = s.vy > 2 ? -s.vy * 0.15 : 0;
                s.vx *= Math.pow(0.6, dt);
                s.vr *= Math.pow(0.55, dt);
                if (!s.vy && Math.abs(s.vr) < 0.3) s.settle++;
                else s.settle = 0;
                if (s.settle >= 6) {
                  s.landed = true;
                  s.vx = 0;
                  s.vy = 0;
                  s.vr = 0;
                  // raise the pile where this piece landed
                  const a = (s.rot * Math.PI) / 180;
                  const c = Math.cos(a);
                  const n = Math.sin(a);
                  let minX = Infinity;
                  let maxX = -Infinity;
                  for (const p of s.rel) {
                    const wx = s.bx + s.x + p.x * c - p.y * n;
                    if (wx < minX) minX = wx;
                    if (wx > maxX) maxX = wx;
                  }
                  const c0 = Math.max(0, Math.floor(minX / colW));
                  const c1 = Math.min(pile.length - 1, Math.floor(maxX / colW));
                  for (let ci = c0; ci <= c1; ci++) pile[ci] += 13;
                  // later pieces paint over earlier ones, like a real pile
                  document.body.appendChild(s.el);
                }
              } else {
                s.settle = 0;
              }
            } else if (s.fallingOff) {
              s.vy += 0.65 * dt;
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              s.rot += s.vr * dt;
            } else if (now >= s.releaseAt) {
              s.fallingOff = true;
            }
            s.el.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.rot}deg)`;
            if (!s.fallingOff || s.by + s.y - s.cr <= floorY + 80) done = false;
          }

          if (done || now - t0 > 6000) resolve();
          else requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    } finally {
      for (const s of shards) s.el.remove();
    }

    // like page load: CRT overlay in place first, window revealed under it
    screenOn();
    terminal.style.visibility = '';
    await sleep(1150);

    smashing = false;
    busy = false;
    input.disabled = false;
    input.focus();
  }

// cmatrix

  // Shared fullscreen-app chrome: HUD, [shortcuts] panel, toast, and the
  // responsive footer buttons. Matches the fractal explorer's overlay.
  const APP_MOBILE_QUERY = '(pointer: coarse), (max-width: 700px)';
  const appIsMobile = () =>
    !!(window.matchMedia && window.matchMedia(APP_MOBILE_QUERY).matches);

  function createAppChrome(options = {}) {
    const terminal = options.terminal || document.querySelector('.terminal');
    const canvas = document.createElement('canvas');
    canvas.className = options.className || 'app-chrome-screen';
    canvas.setAttribute('aria-hidden', 'true');
    terminal.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let fontSize = 14;
    let fontFamily = 'monospace';
    let coarse = appIsMobile();
    let shortcutsOpen = false;
    let mobileMoreOpen = false;
    let shortcutsButton = null;
    let footerHits = [];
    let shareArmed = false;
    let toastText = '';
    let toastTimer = 0;
    let lastSignature = '';
    let destroyed = false;

    function refreshStyle() {
      const style = getComputedStyle(terminal);
      fontSize = parseFloat(style.fontSize) || 14;
      fontFamily = style.fontFamily || 'monospace';
    }

    function syncSize() {
      refreshStyle();
      const nextW = Math.max(1, terminal.clientWidth);
      const nextH = Math.max(1, terminal.clientHeight - 34);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nextW === width && nextH === height && nextDpr === dpr && canvas.width) return false;
      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      return true;
    }

    function pointOf(event) {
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

    function currentHud() {
      const raw = typeof options.hud === 'function' ? options.hud() : options.hud;
      const list = Array.isArray(raw) ? raw : [raw || ''];
      return list.map((item) => String(item || ''));
    }

    function footerRows() {
      if (coarse) {
        const extra = mobileMoreOpen && options.mobileExtra ? options.mobileExtra() : [];
        const hasMore = extra && extra.length;
        const main = (options.mobileMain ? options.mobileMain() : [])
          .filter(([, action]) => action !== 'more' || (options.mobileExtra && options.mobileExtra().length))
          .map(([label, action]) => [
            action === 'more' ? (mobileMoreOpen ? '[less]' : '[more]') : label,
            action
          ]);
        return hasMore ? [extra, main] : [main];
      }
      const buttons = options.desktopButtons ? options.desktopButtons() : [];
      return [buttons];
    }

    function currentShortcuts() {
      return options.shortcuts ? options.shortcuts() : [];
    }

    function render() {
      if (destroyed) return;
      const resized = syncSize();

      // Pick the longest HUD line that fits, falling back to shorter variants.
      const candidates = currentHud();
      let hud = candidates[0] || '';
      let hudFont = fontSize;
      ctx.font = `${hudFont}px ${fontFamily}`;
      let hudW = ctx.measureText(hud).width + 12;
      for (let i = 1; i < candidates.length && hudW > width - 20; i++) {
        hud = candidates[i];
        hudW = ctx.measureText(hud).width + 12;
      }
      if (hudW > width - 20) {
        hudFont = Math.max(9, Math.round(fontSize * 0.8));
        ctx.font = `${hudFont}px ${fontFamily}`;
        hudW = ctx.measureText(hud).width + 12;
      }

      const rows = footerRows();
      const shortcuts = shortcutsOpen && !coarse ? currentShortcuts() : [];
      const signature = JSON.stringify([
        width, height, dpr, coarse, fontSize, fontFamily, hudFont, hud,
        rows, shortcutsOpen, shortcuts, toastText
      ]);
      if (!resized && signature === lastSignature) return;
      lastSignature = signature;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';

      const pad = 6;
      const hudH = hudFont + pad * 2;
      const hudX = coarse ? Math.max(10, (width - hudW) / 2) : 10;

      // shortcuts button on the right (desktop only)
      shortcutsButton = null;
      if (!coarse) {
        ctx.font = `${hudFont}px ${fontFamily}`;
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
      ctx.font = `${hudFont}px ${fontFamily}`;
      ctx.textAlign = coarse ? 'center' : 'left';
      ctx.fillText(hud, coarse ? hudX + hudW / 2 : 10 + pad, 8 + pad);
      ctx.textAlign = 'left';

      // footer
      const rowGap = 6;
      const footerPad = coarse ? 4 : 6;
      const footerGap = coarse ? 4 : 8;
      const bh = fontSize + footerPad * 2;
      const maxRowWidth = Math.max(1, width - 16);
      const wrapped = [];
      ctx.font = `${fontSize}px ${fontFamily}`;
      for (const row of rows) {
        let current = [];
        let currentW = 0;
        for (const entry of row) {
          const [label, action] = entry;
          const w = ctx.measureText(label).width + footerPad * 2;
          if (current.length && currentW + footerGap + w > maxRowWidth) {
            wrapped.push(current);
            current = [];
            currentW = 0;
          }
          current.push({ label, action, w });
          currentW += (current.length > 1 ? footerGap : 0) + w;
        }
        if (current.length) wrapped.push(current);
      }
      const totalH = wrapped.length * bh + rowGap * Math.max(0, wrapped.length - 1);
      let top = Math.max(8, height - 8 - totalH);
      footerHits = [];
      wrapped.forEach((group) => {
        const rowW = group.reduce((sum, item) => sum + item.w, 0) + footerGap * (group.length - 1);
        let bx = Math.max(8, (width - rowW) / 2);
        group.forEach(({ label, action, w }) => {
          footerHits.push({ x: bx, y: top, w, h: bh, action });
          ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
          ctx.fillRect(bx, top, w, bh);
          ctx.fillStyle = '#e9eaff';
          ctx.textAlign = 'center';
          ctx.fillText(label, bx + w / 2, top + footerPad);
          bx += w + footerGap;
        });
        top += bh + rowGap;
      });
      ctx.textAlign = 'left';

      if (shortcutsOpen && !coarse && shortcuts.length) {
        const panelPad = 6;
        const rowGapPanel = 4;
        const panelWidths = shortcuts.map(([k, d]) =>
          ctx.measureText(`${k}  ${d}`).width + panelPad * 2
        );
        const maxW = Math.max(...panelWidths);
        const panelW = maxW + panelPad * 2;
        const panelBh = fontSize + panelPad * 2;
        const panelH = shortcuts.length * panelBh + rowGapPanel * (shortcuts.length - 1);
        const panelX = width - panelW - 10;
        const panelY = 8 + hudH + 8;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
        ctx.textAlign = 'left';
        shortcuts.forEach(([k, d], i) => {
          const y = panelY + panelPad + i * (panelBh + rowGapPanel);
          const x = panelX + panelPad;
          ctx.fillStyle = '#a5b4fc';
          ctx.fillText(k, x, y);
          const kW = ctx.measureText(k).width + 8;
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(d, x + kW, y);
        });
      }

      if (toastText) {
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
    }

    function toast(text) {
      if (destroyed) return;
      toastText = text || '';
      clearTimeout(toastTimer);
      toastTimer = 0;
      render();
      if (toastText) {
        toastTimer = setTimeout(() => {
          toastTimer = 0;
          toastText = '';
          render();
        }, 2200);
      }
    }

    function onPointerDown(event) {
      if (destroyed) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const point = pointOf(event);
      if (!coarse && shortcutsButton && inBox(point, shortcutsButton)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const shareHit = footerHits.find((box) => box.action === 'share' && inBox(point, box));
      if (shareHit) {
        shareArmed = true;
        event.stopPropagation();
        return;
      }
      shareArmed = false;
      const button = footerHits.find((box) => inBox(point, box));
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      if (button.action === 'more') {
        mobileMoreOpen = !mobileMoreOpen;
        render();
      } else if (options.onAction) {
        options.onAction(button.action);
      }
    }

    function onClick(event) {
      if (destroyed) return;
      const point = pointOf(event);
      if (shortcutsOpen && shortcutsButton && inBox(point, shortcutsButton)) {
        event.preventDefault();
        event.stopPropagation();
        shortcutsOpen = false;
        render();
        return;
      }
      if (!coarse && shortcutsButton && inBox(point, shortcutsButton)) {
        event.preventDefault();
        event.stopPropagation();
        shortcutsOpen = !shortcutsOpen;
        render();
        return;
      }
      const armed = shareArmed;
      shareArmed = false;
      if (!armed || !shareButtonAt(point)) return;
      event.preventDefault();
      event.stopPropagation();
      if (options.onAction) options.onAction('share');
    }

    function onResize() {
      if (destroyed) return;
      coarse = appIsMobile();
      if (coarse) shortcutsOpen = false;
      render();
    }

    terminal.addEventListener('pointerdown', onPointerDown, true);
    terminal.addEventListener('click', onClick, true);
    window.addEventListener('resize', onResize);

    render();

    return {
      render,
      toast,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        clearTimeout(toastTimer);
        toastTimer = 0;
        terminal.removeEventListener('pointerdown', onPointerDown, true);
        terminal.removeEventListener('click', onClick, true);
        window.removeEventListener('resize', onResize);
        canvas.remove();
      },
      isCoarse() {
        return coarse;
      }
    };
  }

  function matrixRain() {
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      write(msg('cmatrix: animation disabled (prefers-reduced-motion)'));
      return;
    }

    matrixRunning = true;

    const terminal = document.querySelector('.terminal');
    const canvas = document.createElement('canvas');
    canvas.className = 'matrix-screen';
    terminal.appendChild(canvas);

    const chrome = createAppChrome({
      terminal,
      hud: () => (appIsMobile()
        ? ['[C] indigo rain', '[C]']
        : ['cmatrix  indigo rain', 'cmatrix']),
      shortcuts: () => [
        ['q / esc / ctrl+c', 'quit']
      ],
      desktopButtons: () => [
        ['[ quit ]', 'quit']
      ],
      mobileMain: () => [
        ['[quit]', 'quit']
      ],
      onAction: (action) => {
        if (action === 'quit') stop();
      }
    });

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const titlebarH = 34;
    let width = terminal.clientWidth;
    let height = terminal.clientHeight - titlebarH;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const style = getComputedStyle(terminal);
    const fontSize = parseFloat(style.fontSize) || 14;
    const cellW = charWidth;
    const cellH = rowHeight;
    let cols = Math.max(1, Math.floor(width / cellW));
    let rows = Math.max(1, Math.floor(height / cellH));
    const glyphs = ['L', 'O', '0'];
    const pick = () => glyphs[Math.floor(Math.random() * glyphs.length)];

    const spawn = (fresh) => {
      const length = 6 + Math.floor(Math.random() * 10);
      return {
        y: fresh ? -Math.random() * 6 : Math.random() * rows,
        speed: 0.06 + Math.random() * 0.12,
        trail: Array.from({ length }, pick)
      };
    };

    let drops = Array.from({ length: cols }, () => spawn(false));

    // Prebuild trail colors so the animation loop doesn't allocate a string
    // for every cell on every frame.
    const trailColors = Array.from({ length: 24 }, (_, len) =>
      Array.from({ length: len }, (_, i) =>
        `rgba(99, 102, 241, ${Math.max(0.3, 1 - i / len).toFixed(3)})`)
    );

    ctx.font = `${fontSize}px ${style.fontFamily}`;
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);

    terminal.classList.add('matrix');
    input.disabled = true;
    input.blur();
    chrome.render();

    let frame = 0;
    let stopped = false;
    let last = 0;

    function stop() {
      if (stopped) return;
      stopped = true;

      cancelAnimationFrame(frame);
      chrome.destroy();
      canvas.remove();
      terminal.classList.remove('matrix');
      input.disabled = false;

      window.removeEventListener('keydown', onStopKey);
      window.removeEventListener('resize', onResize);
      terminal.removeEventListener('pointerdown', stop);

      setTimeout(() => input.focus(), 0);
      matrixRunning = false;
    }

    function resizeMatrix() {
      const t = document.querySelector('.terminal');
      if (!t) return;
      const nextW = t.clientWidth;
      const nextH = t.clientHeight - titlebarH;
      if (Math.abs(nextW - width) <= 1 && Math.abs(nextH - height) <= 1) return;

      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${fontSize}px ${style.fontFamily}`;
      ctx.textBaseline = 'top';

      cols = Math.max(1, Math.floor(width / cellW));
      rows = Math.max(1, Math.floor(height / cellH));

      while (drops.length < cols) drops.push(spawn(false));
      if (drops.length > cols) drops.length = cols;

      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
    }

    function onResize() {
      resizeMatrix();
    }

    function onStopKey(event) {
      // event.code covers non-latin layouts where key isn't c/q
      const keyC = event.key === 'c' || event.key === 'C' || event.code === 'KeyC';
      const keyQ = event.key === 'q' || event.key === 'Q' || event.code === 'KeyQ';
      if (event.key === 'Escape' || (event.ctrlKey && keyC) || keyQ) {
        event.preventDefault();
        stop();
      }
    }

    function draw(now) {
      if (stopped) return;

      const dt = last ? Math.min(3, (now - last) / 16.7) : 1;
      last = now;

      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(0, 0, width, height);

      for (let x = 0; x < cols; x++) {
        const drop = drops[x];
        const head = Math.floor(drop.y);

        for (let i = 0; i < drop.trail.length; i++) {
          const y = head - i;
          if (y < 0 || y >= rows) continue;

          ctx.fillStyle = i === 0 ? '#e9eaff' : trailColors[drop.trail.length][i];
          ctx.fillText(drop.trail[i], x * cellW, y * cellH);
        }

        drop.y += drop.speed * dt;

        if (drop.y - drop.trail.length > rows) {
          drops[x] = spawn(true);
          continue;
        }

        if (Math.random() < 0.02) {
          drop.trail[Math.floor(Math.random() * drop.trail.length)] = pick();
        }
      }

      frame = requestAnimationFrame(draw);
    }

    window.addEventListener('keydown', onStopKey);
    window.addEventListener('resize', onResize);
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      terminal.addEventListener('pointerdown', stop);
    }

    frame = requestAnimationFrame(draw);
  }


// conway's game of life

  const LIFE_PATTERNS = {
    glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]],
    gun: [
      [24, 0],
      [22, 1], [24, 1],
      [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2],
      [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
      [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4],
      [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
      [10, 6], [16, 6], [24, 6],
      [11, 7], [15, 7],
      [12, 8], [13, 8]
    ],
    pulsar: (() => {
      const cells = [];
      [0, 5, 7, 12].forEach((y) => [2, 3, 4, 8, 9, 10].forEach((x) => cells.push([x, y])));
      [2, 3, 4, 8, 9, 10].forEach((y) => [0, 5, 7, 12].forEach((x) => cells.push([x, y])));
      return cells;
    })(),
    acorn: [[1, 0], [3, 1], [0, 2], [1, 2], [4, 2], [5, 2], [6, 2]],
    rpent: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]]
  };

  const LIFE_STAMPS = {
    Digit1: 'glider',
    Digit2: 'gun',
    Digit3: 'pulsar',
    Digit4: 'acorn',
    Digit5: 'rpent'
  };

  // decode run-length encoded life (b/o/$/!) into [x, y] cells
  const LIFE_MAX_CELLS = 20000;

  function parseLifeRle(rle) {
    if (!rle || rle.length > 200000) return null;
    const cells = [];
    let x = 0;
    let y = 0;
    let count = '';
    for (const ch of rle) {
      if (ch >= '0' && ch <= '9') {
        count += ch;
        continue;
      }
      const n = count ? parseInt(count, 10) : 1;
      count = '';
      if (!Number.isFinite(n) || n <= 0) return null;
      if (ch === 'b' || ch === 'o') {
        if (ch === 'o') {
          if (cells.length + n > LIFE_MAX_CELLS) return null;
          for (let i = 0; i < n; i++) cells.push([x + i, y]);
        }
        x += n;
      } else if (ch === '$') {
        y += n;
        x = 0;
      } else if (ch === '!') {
        break;
      } else {
        return null;
      }
      if (x > 100000 || y > 100000) return null;
    }
    return cells.length ? cells : null;
  }

  function lifeGame(options = {}) {
    const hash = location.hash.replace(/^#/, '');
    const hashParam = hash ? new URLSearchParams(hash).get('life') : '';
    const seedCells = hashParam ? parseLifeRle(hashParam) : null;
    const patternName =
      options.pattern && hasOwn(LIFE_PATTERNS, options.pattern) ? options.pattern : null;
    const edit = !!options.edit || !!patternName || !!seedCells;
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      write(msg('life: animation disabled (prefers-reduced-motion)'));
      return;
    }

    lifeRunning = true;

    const terminal = document.querySelector('.terminal');
    const canvas = document.createElement('canvas');
    canvas.className = 'life-screen';
    canvas.setAttribute('aria-hidden', 'true');
    if (edit) canvas.style.cursor = 'crosshair';
    terminal.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const titlebarH = 34;
    let width = terminal.clientWidth;
    let height = terminal.clientHeight - titlebarH;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const style = getComputedStyle(terminal);
    const fontSize = parseFloat(style.fontSize) || 14;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

    const cellPx = Math.max(5, Math.round(charWidth));
    let cols = Math.max(8, Math.floor(width / cellPx));
    let rows = Math.max(8, Math.floor(height / cellPx));
    let offX = (width - cols * cellPx) / 2;
    let offY = (height - rows * cellPx) / 2;

    let alive = new Uint8Array(cols * rows);
    let next = new Uint8Array(cols * rows);
    let age = new Uint8Array(cols * rows);
    let trail = new Float32Array(cols * rows);
    const GLIDER = [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]];

    function seed() {
      for (let i = 0; i < alive.length; i++) alive[i] = Math.random() < 0.16 ? 1 : 0;
      const gliders = Math.max(8, Math.floor((cols * rows) / 1200));
      for (let g = 0; g < gliders; g++) {
        const gx = Math.floor(Math.random() * cols);
        const gy = Math.floor(Math.random() * rows);
        GLIDER.forEach(([dx, dy]) => {
          alive[((gy + dy) % rows) * cols + ((gx + dx) % cols)] = 1;
        });
      }
      age.fill(0);
      trail.fill(0);
    }

    let generations = 0;
    let pop = 0;
    let paused = edit;
    let stopped = false;
    let frame = 0;
    let last = 0;
    let acc = 0;
    let dirty = true;
    let drawing = false;
    let paintValue = 1;
    let lastCell = null;
    let stepMs = 140;

    const chrome = createAppChrome({
      terminal,
      hud: () => {
        const state = paused ? 'paused' : 'running';
        const speed = `${(140 / stepMs).toFixed(1)}x`;
        if (appIsMobile()) {
          const badge = edit ? '[E]' : '[L]';
          return [
            `${badge} gen ${generations}  pop ${pop}  ${state}  ${speed}`,
            `${badge} gen ${generations}  pop ${pop}  ${state}`,
            `${badge} gen ${generations}  pop ${pop}`,
            `${badge} g${generations} p${pop}`
          ];
        }
        const name = edit ? 'life -e' : 'life';
        return [
          `${name}  gen ${generations}  pop ${pop}  ${state}  ${speed}`,
          `${name}  gen ${generations}  pop ${pop}  ${state}`,
          `${name}  gen ${generations}  pop ${pop}`,
          `${name}  g${generations} p${pop}`
        ];
      },
      shortcuts: () => (edit
        ? [
            ['drag', 'draw or erase'],
            ['1-5', 'place pattern'],
            ['space', 'run / pause'],
            ['n', 'step one generation'],
            ['+/-', 'speed'],
            ['s', 'share board'],
            ['c', 'clear board'],
            ['q / esc / ctrl+c', 'quit']
          ]
        : [
            ['+/-', 'speed'],
            ['s', 'share board'],
            ['q / esc / ctrl+c', 'quit']
          ]),
      desktopButtons: () => (edit
        ? [
            ['[ - ]', 'slower'],
            ['[ + ]', 'faster'],
            [paused ? '[ run ]' : '[ pause ]', 'run'],
            ['[ clear ]', 'clear'],
            ['[ share ]', 'share'],
            ['[ quit ]', 'quit']
          ]
        : [
            ['[ - ]', 'slower'],
            ['[ + ]', 'faster'],
            ['[ share ]', 'share'],
            ['[ quit ]', 'quit']
          ]),
      mobileMain: () => (edit
        ? [
            ['[-]', 'slower'],
            ['[+]', 'faster'],
            ['[share]', 'share'],
            ['[more]', 'more'],
            ['[quit]', 'quit']
          ]
        : [
            ['[-]', 'slower'],
            ['[+]', 'faster'],
            ['[share]', 'share'],
            ['[quit]', 'quit']
          ]),
      mobileExtra: () => (edit
        ? [
            [paused ? '[run]' : '[pause]', 'run'],
            ['[step]', 'step'],
            ['[clear]', 'clear']
          ]
        : []),
      onAction: (action) => {
        if (action === 'quit') stop();
        else if (action === 'slower') {
          stepMs = Math.min(600, stepMs + 20);
          dirty = true;
        } else if (action === 'faster') {
          stepMs = Math.max(40, stepMs - 20);
          dirty = true;
        } else if (action === 'run') {
          paused = !paused;
          acc = 0;
          dirty = true;
          chrome.toast(paused ? 'paused' : 'running');
        } else if (action === 'clear') {
          clearBoard();
          chrome.toast('board cleared');
        } else if (action === 'step') {
          if (paused) step();
        } else if (action === 'share') {
          shareBoard();
        }
      }
    });

    function countPop() {
      let n = 0;
      for (let i = 0; i < alive.length; i++) n += alive[i];
      return n;
    }

    function placeCells(cells, replace) {
      if (replace) {
        alive.fill(0);
        age.fill(0);
        trail.fill(0);
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      cells.forEach(([x, y]) => {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      });
      const w = maxX - minX + 1;
      const h = maxY - minY + 1;
      const ox = Math.floor((cols - w) / 2);
      const oy = Math.floor((rows - h) / 2);
      cells.forEach(([x, y]) => {
        const gx = ox + (x - minX);
        const gy = oy + (y - minY);
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
        alive[gy * cols + gx] = 1;
      });
      pop = countPop();
      paused = true;
      dirty = true;
    }

    function encodeBoard() {
      let minX = cols;
      let maxX = -1;
      let minY = rows;
      let maxY = -1;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (!alive[y * cols + x]) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < 0) return '';
      let out = '';
      for (let y = minY; y <= maxY; y++) {
        let run = 0;
        let value = 0;
        for (let x = minX; x <= maxX; x++) {
          const v = alive[y * cols + x];
          if (v === value) {
            run++;
            continue;
          }
          if (run) out += (run > 1 ? run : '') + (value ? 'o' : 'b');
          value = v;
          run = 1;
        }
        if (run) out += (run > 1 ? run : '') + (value ? 'o' : 'b');
        if (y < maxY) out += '$';
      }
      return out + '!';
    }

    function shareBoard() {
      const rle = encodeBoard();
      if (!rle) {
        chrome.toast('nothing to share yet');
        return;
      }
      const url = `${location.origin}${location.pathname}#life=${rle}`;
      try {
        // note: `history` is the shell's command history here
        window.history.replaceState(null, '', `#life=${rle}`);
      } catch {
        // the address bar is a nicety, not a requirement
      }
      copyText(url).then((copied) => {
        chrome.toast(copied ? 'link copied' : 'link in address bar');
      });
    }

    if (patternName) {
      placeCells(LIFE_PATTERNS[patternName], true);
    } else if (seedCells) {
      placeCells(seedCells, true);
    } else if (!edit) {
      seed();
      pop = countPop();
    }

    const canvasPoint = (event) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    function cellAt(point) {
      const x = Math.floor((point.x - offX) / cellPx);
      const y = Math.floor((point.y - offY) / cellPx);
      if (x < 0 || x >= cols || y < 0 || y >= rows) return null;
      return { x, y, i: y * cols + x };
    }

    function setCell(i, value) {
      if (alive[i] === value) return;
      alive[i] = value;
      age[i] = 0;
      trail[i] = value ? 0 : 1;
      pop = Math.max(0, pop + (value ? 1 : -1));
      dirty = true;
    }

    function paintLine(from, to, value) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const steps = Math.max(Math.abs(dx), Math.abs(dy));
      if (!steps) {
        setCell(to.i, value);
        return;
      }
      for (let s = 1; s <= steps; s++) {
        setCell(
          Math.round(from.y + (dy * s) / steps) * cols + Math.round(from.x + (dx * s) / steps),
          value
        );
      }
    }

    function clearBoard() {
      alive.fill(0);
      age.fill(0);
      trail.fill(0);
      pop = 0;
      paused = true;
      dirty = true;
    }

    // one generation, wrapped at the edges (a torus universe)
    function step() {
      for (let y = 0; y < rows; y++) {
        const upRow = (y === 0 ? rows - 1 : y - 1) * cols;
        const midRow = y * cols;
        const downRow = (y === rows - 1 ? 0 : y + 1) * cols;
        for (let x = 0; x < cols; x++) {
          const left = x === 0 ? cols - 1 : x - 1;
          const right = x === cols - 1 ? 0 : x + 1;
          const n =
            alive[upRow + left] + alive[upRow + x] + alive[upRow + right] +
            alive[midRow + left] + alive[midRow + right] +
            alive[downRow + left] + alive[downRow + x] + alive[downRow + right];
          const i = midRow + x;
          next[i] = n === 3 || (n === 2 && alive[i]) ? 1 : 0;
        }
      }

      pop = 0;
      for (let i = 0; i < alive.length; i++) {
        if (next[i]) {
          pop++;
          age[i] = alive[i] ? Math.min(255, age[i] + 1) : 0;
          trail[i] = 0;
        } else {
          age[i] = 0;
          if (alive[i]) trail[i] = 1;
          else trail[i] *= 0.72;
        }
      }
      alive.set(next);
      generations++;
      if (edit) {
        // drawn boards are sacred: just pause when everything dies
        if (pop === 0) paused = true;
      } else if (pop < Math.max(8, Math.floor(cols * rows * 0.012))) {
        // don't let the ambient universe die out: reseed when too sparse
        seed();
      }
      dirty = true;
    }

    const lifeTrailColors = Array.from({ length: 64 }, (_, i) =>
      `rgba(99, 102, 241, ${((i / 64) * 0.22).toFixed(2)})`);

    function render() {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);

      const dot = Math.max(2, cellPx - 2);
      for (let y = 0; y < rows; y++) {
        const py = offY + y * cellPx + 1;
        const row = y * cols;
        for (let x = 0; x < cols; x++) {
          const i = row + x;
          const px = offX + x * cellPx + 1;
          if (alive[i]) {
            const a = age[i];
            ctx.fillStyle = a === 0 ? '#e9eaff' : a <= 2 ? '#a5b4fc' : '#6366f1';
            ctx.fillRect(px, py, dot, dot);
          } else {
            const t = trail[i];
            if (t > 0.05) {
              ctx.fillStyle = lifeTrailColors[Math.min(63, Math.floor(t * 64))];
              ctx.fillRect(px, py, dot, dot);
            }
          }
        }
      }

      chrome.render();
    }

    function stop() {
      if (stopped) return;
      stopped = true;

      cancelAnimationFrame(frame);
      chrome.destroy();
      canvas.remove();
      terminal.classList.remove('life');
      input.disabled = false;

      window.removeEventListener('keydown', onStopKey);
      window.removeEventListener('resize', onResize);

      setTimeout(() => input.focus(), 0);
      lifeRunning = false;
    }

    function onStopKey(event) {
      // event.code covers non-latin layouts where key isn't c/q
      const keyC = event.key === 'c' || event.key === 'C' || event.code === 'KeyC';
      const keyQ = event.key === 'q' || event.key === 'Q' || event.code === 'KeyQ';
      if (event.key === 'Escape' || (event.ctrlKey && keyC) || keyQ) {
        event.preventDefault();
        stop();
        return;
      }
      // speed works in both modes
      if (event.key === '+' || event.key === '=' || event.code === 'Equal' || event.code === 'NumpadAdd') {
        event.preventDefault();
        stepMs = Math.max(40, stepMs - 20);
        dirty = true;
        return;
      }
      if (event.key === '-' || event.key === '_' || event.code === 'Minus' || event.code === 'NumpadSubtract') {
        event.preventDefault();
        stepMs = Math.min(600, stepMs + 20);
        dirty = true;
        return;
      }
      if (event.code === 'KeyS' || event.key === 's' || event.key === 'S') {
        event.preventDefault();
        if (!event.repeat) shareBoard();
        return;
      }
      if (!edit || event.repeat) return;
      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        paused = !paused;
        acc = 0;
        dirty = true;
        return;
      }
      if (event.code === 'KeyN' || event.key === 'n' || event.key === 'N') {
        if (paused) {
          event.preventDefault();
          step();
        }
        return;
      }
      const stamp = hasOwn(LIFE_STAMPS, event.code) ? LIFE_STAMPS[event.code] : null;
      if (stamp && paused) {
        event.preventDefault();
        placeCells(LIFE_PATTERNS[stamp], false);
        return;
      }
      if (keyC) {
        event.preventDefault();
        clearBoard();
      }
    }

    canvas.addEventListener('pointerdown', (event) => {
      if (!edit || !paused) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      const point = canvasPoint(event);
      const cell = cellAt(point);
      if (!cell) return;
      event.preventDefault();
      drawing = true;
      paintValue = alive[cell.i] ? 0 : 1;
      setCell(cell.i, paintValue);
      lastCell = cell;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // capture is an optimisation, not a requirement
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!drawing || !edit || !paused) return;
      event.preventDefault();
      const cell = cellAt(canvasPoint(event));
      if (!cell) {
        lastCell = null;
        return;
      }
      if (lastCell) paintLine(lastCell, cell, paintValue);
      else setCell(cell.i, paintValue);
      lastCell = cell;
    });

    function endDraw(event) {
      if (!drawing) return;
      drawing = false;
      lastCell = null;
      try {
        canvas.releasePointerCapture(event.pointerId);
      } catch {
        // optional
      }
    }

    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    function loop(now) {
      if (stopped) return;

      const dt = last ? Math.min(120, now - last) : 0;
      last = now;

      if (paused) {
        acc = 0;
      } else {
        acc += dt;
        while (acc >= stepMs) {
          step();
          acc -= stepMs;
        }
      }

      if (dirty) {
        render();
        dirty = false;
      }
      frame = requestAnimationFrame(loop);
    }

    terminal.classList.add('life');
    input.disabled = true;
    input.blur();

    window.addEventListener('keydown', onStopKey);
    function resizeLife() {
      const t = document.querySelector('.terminal');
      if (!t) return;
      const nextW = t.clientWidth;
      const nextH = t.clientHeight - titlebarH;
      if (Math.abs(nextW - width) <= 1 && Math.abs(nextH - height) <= 1) return;

      const oldCols = cols;
      const oldRows = rows;
      const oldAlive = alive;
      const oldAge = age;
      const oldTrail = trail;

      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(8, Math.floor(width / cellPx));
      rows = Math.max(8, Math.floor(height / cellPx));
      offX = (width - cols * cellPx) / 2;
      offY = (height - rows * cellPx) / 2;

      const newAlive = new Uint8Array(cols * rows);
      const newAge = new Uint8Array(cols * rows);
      const newTrail = new Float32Array(cols * rows);
      const ox = Math.max(0, Math.floor((cols - oldCols) / 2));
      const oy = Math.max(0, Math.floor((rows - oldRows) / 2));
      const copyW = Math.min(oldCols, cols - ox);
      const copyH = Math.min(oldRows, rows - oy);
      for (let y = 0; y < copyH; y++) {
        for (let x = 0; x < copyW; x++) {
          const si = y * oldCols + x;
          const di = (y + oy) * cols + (x + ox);
          newAlive[di] = oldAlive[si];
          newAge[di] = oldAge[si];
          newTrail[di] = oldTrail[si];
        }
      }

      alive = newAlive;
      age = newAge;
      trail = newTrail;
      next = new Uint8Array(cols * rows);
      pop = countPop();
      dirty = true;
    }

    function onResize() {
      resizeLife();
    }
    window.addEventListener('resize', onResize);

    render();
    dirty = false;
    frame = requestAnimationFrame(loop);
  }


// still alive — ported from your ASCII_imanges.h and song.h

  const STILL_ALIVE_NOTE_MS = {
    note16_ms: 125,
    note8_ms: 250,
    note4_ms: 500,
    note4dot_ms: 750,
    note2_ms: 1000,
    note1_ms: 2000
  };

  const STILL_ALIVE_FREQ = {
    0: 0,
    A4: 440.00, Ad4: 466.16, B4: 493.88,
    C5: 523.25, Cd5: 554.37, D5: 587.33, E5: 659.25,
    F5: 698.46, Fd5: 739.99, G5: 783.99,
    A5: 880.00, Ad5: 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98, Fd6: 1479.98,
    A6: 1760.00
  };

  const STILL_ALIVE_ART = {
    APERTURE: [
      "              .,-:;//;:=,               ",
      "          . :H@@@MM@M#H/.,+%;,          ",
      "       ,/X+ +M@@M@MM%=,-%HMMM@X/,       ",
      "     -+@MM; $M@@MH+-,;XMMMM@MMMM@+-     ",
      "    ;@M@@M- XM@X;. -+XXXXXHHH@M@M#@/.   ",
      "  ,%MM@@MH ,@%=            .---=-=:=,.  ",
      "  =@#@@@MX .,              -%HX$$%%%+;  ",
      " =-./@M@M$                  .;@MMMM@MM: ",
      " X@/ -$MM/                    .+MM@@@M$ ",
      ",@M@H: :@:                    . =X#@@@@-",
      ",@@@MMX, .                    /H- ;@M@M=",
      ".H@@@@M@+,                    %MM+..%#$.",
      " /MMMM@MMH/.                  XM@MH; =; ",
      "  /%+%$XHH@$=              , .H@@@@MX,  ",
      "   .=--------.           -%H.,@@@@@MX,  ",
      "   .%MM@@@HHHXX$$$%+- .:$MMX =M@@MM%.   ",
      "     =XMMM@MM@MM#H;,-+HMM@M+ /MMMX=     ",
      "       =%@M@M#@$-.=$@MM@@@M; %M%=       ",
      "         ,:+$+-,/H#MMMMMMM@= =,         ",
      "               =++%%%%+/:=              "
    ],
    RADIATION: [
      "             =+$HM####@H%;,             ",
      "          /H###############M$,          ",
      "          ,@################+           ",
      "           .H##############+            ",
      "             X############/             ",
      "              $##########/              ",
      "               %########/               ",
      "                /X/;;+X/                ",
      "                                        ",
      "                 -XHHX-                 ",
      "                ,######,                ",
      "#############X  .M####M.  X#############",
      "##############-   -//-   -##############",
      "X##############%,      ,+##############X",
      "-##############X        X##############-",
      " %############%          %############% ",
      "  %##########;            ;##########%  ",
      "   ;#######M=              =M#######;   ",
      "    .+M###@,                ,@###M+     ",
      "       ;XH                    HX;       "
    ],
    ATOM: [
      "                 =/;;/-                 ",
      "                +:    //                ",
      "               /;      /;               ",
      "              -X        H.              ",
      ".//;;;:;;-,   X=        :+   .-;:=;:;%.",
      "M-       ,=;;;#:,      ,:#;;:=,       ,@",
      ":%           :%.=/++++/=.$=           %=",
      " ,%;         %/:+/;,,/++:+/         ;+. ",
      "   ,+/.    ,;@+,        ,%H;,    ,/+,   ",
      "      ;+;;/= @.  .H##X   -X :///+;      ",
      "      ;+=;;;.@,  .XM@$.  =X.//;=%/.     ",
      "   ,;:      :@%=        =$H:     .+%-   ",
      " ,%=         %;-///==///-//         =%, ",
      ";+           :%-;;;:;;;;-X-           +:",
      "@-      .-;;;;M-        =M/;;;-.      -X",
      " :;;::;;-.    %-        :+    ,-;;-;:== ",
      "              ,X        H.              ",
      "               ;/      %=               ",
      "                //    +;                ",
      "                  ////                  "
    ],
    HEART: [
      "                          .,---.        ",
      "                        ,/XM#MMMX;,     ",
      "                      -%##########M%,   ",
      "                     -@######%  $###@=  ",
      "      .,--,         -H#######$   $###M: ",
      "   ,;$M###MMX;     .;##########$;HM###X=",
      ",/@###########H=      ;################+",
      "-+#############M/,      %##############+",
      "%M###############=      /##############:",
      "H################      .M#############;.",
      "@###############M      ,@###########M:. ",
      "X################,      -$=X#######@:   ",
      "/@##################%-     +######$-    ",
      ".;##################X     .X#####+,     ",
      " .;H################/     -X####+.      ",
      "   ,;X##############,       .MM/        ",
      "      ,:+$H@M#######M#$-    .$$=        ",
      "           .,-=;+$@###X:    ;/=.        ",
      "                  .,/X$;   .::,         ",
      "                      .,    ..          "
    ],
    EXPLOSION: [
      "            +                          ",
      "             /M;                        ",
      "              H#@:              ;,      ",
      "              -###H-          -@/       ",
      "               %####$.  -;  .%#X        ",
      "                M#####+;#H :M#M.        ",
      "..          .+/;%#############-         ",
      " -/%H%+;-,    +##############/          ",
      "    .:$M###MH$%+############X  ,--=;-   ",
      "        -/H#####################H+=.    ",
      "           .+#################X.        ",
      "         =%M####################H;.     ",
      "            /@###############+;;/%%;,   ",
      "         -%###################$         ",
      "       ;H######################M=       ",
      "    ,%#####MH$%;+#####M###-/@####%      ",
      "  :$H%+;=-      -####X.,H#   -+M##@-    ",
      " .              ,###;    ;      =$##+   ",
      "                .#H,               :XH, ",
      "                 +                   .;-"
    ],
    FIRE: [
      "                     -$-                ",
      "                    .H##H,              ",
      "                   +######+             ",
      "                .+#########H.           ",
      "              -$############@.          ",
      "            =H###############@  -X:     ",
      "          .$##################:  @#@-   ",
      "     ,;  .M###################;  H###;  ",
      "   ;@#:  @###################@  ,#####: ",
      " -M###.  M#################@.  ;######H ",
      " M####-  +###############$   =@#######X ",
      " H####$   -M###########+   :#########M, ",
      "  /####X-   =########%   :M########@/.  ",
      "    ,;%H@X;   .$###X   :##MM@%+;:-      ",
      "                 ..                     ",
      "  -/;:-,.              ,,-==+M########H ",
      " -##################@HX%%+%%$%%%+:,,    ",
      "    .-/H%%%+%%$H@###############M@+=:/+:",
      "/XHX%:#####MH%=    ,---:;;;;/&&XHM,:###$",
      "$@#MX %+;-                           .  "
    ],
    CHECK: [
      "                                     :X-",
      "                                  :X### ",
      "                                ;@####@ ",
      "                              ;M######X ",
      "                            -@########$ ",
      "                          .$##########@ ",
      "                         =M############-",
      "                        +##############$",
      "                      .H############$=. ",
      "         ,/:         ,M##########M;.    ",
      "      -+@###;       =##########M;       ",
      "   =%M#######;     :#########M/         ",
      "-$M###########;   :########/            ",
      " ,;X###########; =#######$.             ",
      "     ;H#########+######M=               ",
      "       ,+#############+                 ",
      "          /M########@-                  ",
      "            ;M#####%                    ",
      "              +####:                    ",
      "               ,$M-                     "
    ],
    BLACKMESA: [
      "           .-;+$XHHHHHHX$+;-.           ",
      "        ,;X@@X%/;=----=:/%X@@X/,        ",
      "      =$@@%=.              .=+H@X:      ",
      "    -XMX:                      =XMX=    ",
      "   /@@:                          =H@+   ",
      "  %@X,                            .$@$  ",
      " +@X.                               $@% ",
      "-@@,                                .@@=",
      "%@%                                  +@$",
      "H@:                                  :@H",
      "H@:         :HHHHHHHHHHHHHHHHHHX,    =@H",
      "%@%         ;@M@@@@@@@@@@@@@@@@@H-   +@$",
      "=@@,        :@@@@@@@@@@@@@@@@@@@@@= .@@:",
      " +@X        :@@@@@@@@@@@@@@@M@@@@@@:%@% ",
      "  $@$,      ;@@@@@@@@@@@@@@@@@M@@@@@@$. ",
      "   +@@HHHHHHH@@@@@@@@@@@@@@@@@@@@@@@+   ",
      "    =X@@@@@@@@@@@@@@@@@@@@@@@@@@@@X=    ",
      "      :$@@@@@@@@@@@@@@@@@@@M@@@@$:      ",
      "        ,;$@@@@@@@@@@@@@@@@@@X/-        ",
      "           .-;+$XXHHHHHX$+;-.           "
    ],
    CAKE: [
      "            ,:/+/-                      ",
      "            /M/              .,-=;//;-  ",
      "       .:/= ;MH/,    ,=/+%$XH@MM#@:     ",
      "      -$##@+$###@H@MMM#######H:.    -/H#",
      " .,H@H@ X######@ -H#####@+-     -+H###@X",
      "  .,@##H;      +XM##M/,     =%@###@X;-  ",
      "X%-  :M##########$.    .:%M###@%:       ",
      "M##H,   +H@@@$/-.  ,;$M###@%,          -",
      "M####M=,,---,.-%%H####M$:          ,+@##",
      "@##################@/.         :%H##@$- ",
      "M###############H,         ;HM##M$=     ",
      "#################.    .=$M##M$=         ",
      "################H..;XM##M$=          .:+",
      "M###################@%=           =+@MH%",
      "@#################M/.         =+H#X%=   ",
      "=+M###############M,      ,/X#H+:,      ",
      "  .;XM###########H=   ,/X#H+:;          ",
      "     .=+HM#######M+/+HM@+=.             ",
      "         ,:/%XM####H/.                  ",
      "              ,.:=-.                    "
    ],
    GLADOS: [
      "       #+ @      # #              M#@   ",
      " .    .X  X.%##@;# #   +@#######X. @H%  ",
      "   ,==.   ,######M+  -#####%M####M-    #",
      "  :H##M%:=##+ .M##M,;#####/+#######% ,M#",
      " .M########=  =@#@.=#####M=M#######=  X#",
      " :@@MMM##M.  -##M.,#######M#######. =  M",
      "             @##..###:.    .H####. @@ X,",
      "   ############: ###,/####;  /##= @#. M ",
      "           ,M## ;##,@#M;/M#M  @# X#% X# ",
      ".%=   ######M## ##.M#:   ./#M ,M #M ,#$ ",
      "##/         $## #+;#: #### ;#/ M M- @# :",
      "#+ #M@MM###M-;M #:$#-##$H# .#X @ + $#. #",
      "      ######/.: #%=# M#:MM./#.-#  @#: H#",
      "+,.=   @###: /@ %#,@  ##@X #,-#@.##% .@#",
      "#####+;/##/ @##  @#,+       /#M    . X, ",
      "   ;###M#@ M###H .#M-     ,##M  ;@@; ###",
      "   .M#M##H ;####X ,@#######M/ -M###$  -H",
      "    .M###%  X####H  .@@MM@;  ;@#M@      ",
      "      H#M    /@####/      ,++.  / ==-,  ",
      "               ,=/:, .+X@MMH@#H  #####$="
    ]
  };

  const STILL_ALIVE_LYRICS = [
    { text: "Forms FORM-29827281-12:\n", dur: STILL_ALIVE_NOTE_MS.note2_ms, color: 'var(--accent)' },
    { text: "Test Assessment Report\n\n", dur: STILL_ALIVE_NOTE_MS.note2_ms, color: 'var(--accent)' },
    { text: "This was a triumph.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note4_ms+ STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note4_ms + STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "I'm making a note here:\n", dur: 6 * STILL_ALIVE_NOTE_MS.note8_ms + STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "\"HUGE SUCCESS.\"\n", dur: STILL_ALIVE_NOTE_MS.note4_ms + 2 * STILL_ALIVE_NOTE_MS.note8_ms + STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "It's hard to overstate\n", dur: 5 * STILL_ALIVE_NOTE_MS.note8_ms + 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "my satisfaction.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + STILL_ALIVE_NOTE_MS.note4_ms + 2 * STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "Aperture Science:\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'APERTURE' },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "We do what we must\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "because we can.\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms + STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "For the good of all of us.\n", dur: 6 * STILL_ALIVE_NOTE_MS.note8_ms + 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Except the ones who are dead.\n\n", dur: 8 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "But there's no sense crying\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Over every mistake.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note8_ms + 2 *STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "You just keep on trying\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "'Til you run out of cake.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "And the science gets done.\n", dur: 7 * STILL_ALIVE_NOTE_MS.note8_ms, image: 'RADIATION' },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "And you make a neat gun\n", dur: 7 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "For the people who are\n", dur: 6 * STILL_ALIVE_NOTE_MS.note8_ms, image: 'APERTURE' },
    { text: "Still alive.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "Forms FORM-55551-5:\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, color: 'var(--accent)', clear: true },
    { text: "Personal File Addendum:\n\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, color: 'var(--accent)' },
    { text: "Dear <<Subject Name Here>>,\n\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, color: 'var(--accent)' },
    { text: "", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "I'm not even angry...\n", dur: 4 * STILL_ALIVE_NOTE_MS.note8_ms + STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: 5 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "I'm being so sincere right now.\n", dur: STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Even though you broke my heart,\n", dur: 1 * STILL_ALIVE_NOTE_MS.note1_ms + 1 * STILL_ALIVE_NOTE_MS.note2_ms, image: 'HEART' },
    { text: "", dur: 1 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "And killed me.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note4_ms + STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "And tore me to pieces.\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'EXPLOSION' },
    { text: "", dur: 1 * STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "And threw every piece ", dur: 2 * STILL_ALIVE_NOTE_MS.note8_ms + 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "into ", dur: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "a fire.\n", dur: STILL_ALIVE_NOTE_MS.note4dot_ms, image: 'FIRE' },
    { text: "", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "As they burned it hurt because\n", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "I felt so happy for you!\n", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note8_ms, image: 'CHECK' },
    { text: "Now, these points of data\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Make a beautiful line.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "And we're out of beta.\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "We're releasing on time!\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "So I'm GLaD I got burned!\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'EXPLOSION' },
    { text: "Think of all the things we learned!\n", dur: 4 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'ATOM' },
    { text: "For the people who are\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'APERTURE' },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Still alive.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Forms FORM-55551-6:\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, color: 'var(--accent)', clear: true },
    { text: "Personal File Addendum Addendum:\n\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, color: 'var(--accent)' },
    { text: "One last thing:\n\n", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note4dot_ms },
    { text: "Go ahead and leave me...\n", dur: 8 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "I think I'd prefer ", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "to stay ", dur: 3 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "inside...\n", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "", dur: 6 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "Maybe you'll find someone else\n", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "To help you.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: 5 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Maybe Black Mesa?\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'BLACKMESA' },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "THAT WAS A JOKE. ", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms + STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: 5 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "FAT CHANCE.\n", dur: STILL_ALIVE_NOTE_MS.note4_ms + STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "Anyway this cake is great!\n", dur: STILL_ALIVE_NOTE_MS.note1_ms + STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note8_ms, image: 'CAKE' },
    { text: "It's so delicious and moist!\n", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "Look at me: still talking\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, image: 'GLADOS' },
    { text: "When there's science to do!\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, image: 'RADIATION' },
    { text: "When I look out there,\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms, image: 'APERTURE' },
    { text: "It makes me glad I'm not you.\n", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "I've experiments to run.\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, image: 'ATOM' },
    { text: "There is research to be done.\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, image: 'EXPLOSION' },
    { text: "On the people who are\n", dur: STILL_ALIVE_NOTE_MS.note1_ms, image: 'APERTURE' },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Still alive.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "PS: ", dur: 1 * STILL_ALIVE_NOTE_MS.note4_ms, clear: true },
    { text: "And believe me I am\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Still alive.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "PPS: ", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "I'm doing science and I'm\n", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "Still alive.\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "PPPS: ", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "I feel FANTASTIC and I'm\n", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "Still alive.\n\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "FINAL THOUGHT:\n", dur: STILL_ALIVE_NOTE_MS.note2_ms + STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "While you're dying I'll be\n", dur: 3 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "Still alive.\n\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "FINAL THOUGHT PS:\n", dur: STILL_ALIVE_NOTE_MS.note2_ms },
    { text: "And when you're dead I will be\n", dur: STILL_ALIVE_NOTE_MS.note1_ms },
    { text: "Still alive\n\n", dur: 2 * STILL_ALIVE_NOTE_MS.note4_ms },
    { text: "", dur: 5 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "Still alive\n\n", dur: 3 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: 5 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "STILL ALIVE\n", dur: 3 * STILL_ALIVE_NOTE_MS.note8_ms },
    { text: "", dur: 0 },
  
  ];

  const STILL_ALIVE_NOTES = [
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note1_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Cd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note4dot_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C6, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad4, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Ad5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.C5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.F5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G5, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note16_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note16_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.B5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.D5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.E5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd5, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note2_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.A6, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.G6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd6, d: STILL_ALIVE_NOTE_MS.note8_ms },
    { f: STILL_ALIVE_FREQ.Fd6, d: STILL_ALIVE_NOTE_MS.note4_ms },
    { f: 0, d: 2 * STILL_ALIVE_NOTE_MS.note1_ms },
  
  ];

  let stillAliveAudio = null;
  let stillAliveOverlay = null;
  let stillAliveLyricsEl = null;
  let stillAliveArtEl = null;
  let stillAliveSource = null;
  let stillAliveSongPromise = null;

  // the real recording, fetched once; decode per audio context
  function loadStillAliveSong(ctx) {
    if (!stillAliveSongPromise) {
      stillAliveSongPromise = fetchTimed(assetUrl('still-alive.mp3'), {}, 15000)
        .then((r) => {
          if (!r.ok) throw new Error('song');
          return r.arrayBuffer();
        })
        .catch((e) => {
          stillAliveSongPromise = null;
          throw e;
        });
    }
    return stillAliveSongPromise.then((ab) => ctx.decodeAudioData(ab.slice(0)));
  }

  function stillAlive() {
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // no ASCII images on mobile at all: lyrics only, full width
    const onMobile =
      window.innerWidth < 700 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const wide = !onMobile && window.innerWidth >= 550;

    // recording tempo differs from sheet tempo, stretch lyrics to match
    const SONG_SCALE = 0.9968;
    const SONG_OFFSET = -1.844;

    let audio;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio = null;
    }
    stillAliveAudio = audio;

    const terminal = document.querySelector('.terminal');
    terminal.classList.add('stillalive');
    stillAliveOverlay = document.createElement('div');
    stillAliveOverlay.className = 'still-alive-screen';
    terminal.insertBefore(stillAliveOverlay, terminal.firstChild);

    // art is a desktop-only right panel; on mobile it never renders
    stillAliveArtEl = null;
    if (!onMobile) {
      stillAliveArtEl = document.createElement('div');
      stillAliveArtEl.className = 'still-alive-art';
      stillAliveArtEl.style.cssText = wide
        ? 'position:absolute;top:1vh;right:2vw;width:42ch;white-space:pre;font-size:var(--font);line-height:normal;color:var(--accent);pointer-events:none;'
        : 'width:fit-content;margin:0 auto 1vh;white-space:pre;font-size:min(var(--font),2.55vw);line-height:normal;color:var(--accent);pointer-events:none;';
      stillAliveOverlay.appendChild(stillAliveArtEl);
    }

    stillAliveLyricsEl = document.createElement('div');
    stillAliveLyricsEl.className = 'still-alive-lyrics';
    stillAliveLyricsEl.style.cssText = wide
      ? 'width:calc(100% - 48ch);white-space:pre;color:var(--fg);float:left;'
      : 'width:100%;white-space:pre;color:var(--fg);';
    stillAliveOverlay.appendChild(stillAliveLyricsEl);

    stillAliveRunning = true;
    input.disabled = true;
    input.blur();

    // one timeline in ms, shared by lyrics and notes
    // entry time is len * floor(dur / len), like the C player
    const starts = [];
    let off = 0;
    for (const entry of STILL_ALIVE_LYRICS) {
      starts.push(off * SONG_SCALE);
      const t = entry.text || '';
      off += entry.dur > 0 ? (t ? Math.floor(entry.dur / t.length) * t.length : entry.dur) : 0;
    }

    // the last pitched note rings past the final lyric, so the screen
    // stays up until it (plus a fade tail) is done, not until lyrics end
    let lastPitchEnd = 0;
    {
      let t = 0;
      for (const note of STILL_ALIVE_NOTES) {
        t += note.d;
        if (note.f > 0) lastPitchEnd = t;
      }
    }
    const endAtMs = Math.max(off, lastPitchEnd) * SONG_SCALE + 1500;

    let audioT0 = 0;
    let wallT0 = 0;
    let outLagMs = 0;
    let raf = 0;
    let idx = 0;
    let span = null;
    let text = '';
    let dur = 0;
    let shown = 0;
    let endingStart = -1;
    let offTimer = 0;
    let offOverlay = null;
    let useWallClock = false;
    let fallbackTimer = 0;
    let onAudioState = null;

    // text waits out the output latency so it lands when the sound does
    const nowMs = () =>
      stillAliveAudio && !useWallClock
        ? (stillAliveAudio.currentTime - audioT0) * 1000 - outLagMs
        : performance.now() - wallT0;

    // rAF loop on the audio clock: shows whatever is due by now,
    // so dropped frames catch up instead of drifting behind the music
    const tick = () => {
      if (!stillAliveRunning) return;
      const now = nowMs();

      while (idx < STILL_ALIVE_LYRICS.length) {
        const entry = STILL_ALIVE_LYRICS[idx];

        if (span === null) {
          if (starts[idx] > now) break;
          if (entry.clear) {
            stillAliveLyricsEl.textContent = '';
            if (stillAliveArtEl) stillAliveArtEl.textContent = '';
          }
          if (entry.image && stillAliveArtEl) {
            const art = STILL_ALIVE_ART[entry.image];
            if (art) stillAliveArtEl.textContent = art.join('\n');
          }
          text = entry.text || '';
          dur = entry.dur > 0 ? (text ? Math.floor(entry.dur / text.length) * text.length : entry.dur) * SONG_SCALE : 0;
          shown = 0;
          span = document.createElement('span');
          if (entry.color) span.style.color = entry.color;
          stillAliveLyricsEl.appendChild(span);
        }

        const step = text.length ? dur / text.length : 0;
        let due = text.length;
        if (step > 0) {
          due = Math.min(text.length, Math.floor((now - starts[idx]) / step) + 1);
        }
        if (due > shown) {
          span.appendChild(document.createTextNode(text.slice(shown, due)));
          shown = due;
        }

        if (shown >= text.length && now >= starts[idx] + dur) {
          span = null;
          idx++;
          continue;
        }
        break;
      }

      if (idx >= STILL_ALIVE_LYRICS.length) {
        // final chord done: crt powers off, then hand the tab to about:blank
        if (endingStart < 0) {
          if (now < endAtMs) {
            raf = requestAnimationFrame(tick);
            return;
          }
          endingStart = now;
          beginScreenOff();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const startEverything = () => {
      if (!stillAliveRunning) return;

      // both timelines anchored to the same instant
      const anchor = () => {
        audioT0 = stillAliveAudio ? stillAliveAudio.currentTime + 0.15 : 0;
        wallT0 = performance.now() + 150;
        outLagMs =
          stillAliveAudio && typeof stillAliveAudio.outputLatency === 'number'
            ? stillAliveAudio.outputLatency * 1000
            : 0;
      };

      // only if the recording cannot load: sheet notes, softer
      const playNotes = () => {
        let t = 0;
        for (const note of STILL_ALIVE_NOTES) {
          if (!stillAliveRunning) break;
          const when = audioT0 + (t * SONG_SCALE) / 1000;
          if (note.f > 0) {
            try {
              const osc = audio.createOscillator();
              const gain = audio.createGain();
              osc.type = 'square';
              osc.frequency.value = note.f;
              gain.gain.setValueAtTime(0.06, when);
              osc.connect(gain);
              gain.connect(audio.destination);
              osc.start(when);
              osc.stop(when + (note.d * SONG_SCALE) / 1000);
            } catch {}
          }
          t += note.d;
        }
      };

      if (stillAliveAudio && !reduce && !useWallClock) {
        loadStillAliveSong(stillAliveAudio)
          .then((buffer) => {
            if (!stillAliveRunning) return;
            anchor();
            try {
              const src = audio.createBufferSource();
              src.buffer = buffer;
              src.connect(audio.destination);
              if (SONG_OFFSET >= 0) src.start(audioT0, SONG_OFFSET);
              else src.start(audioT0 - SONG_OFFSET, 0);
              stillAliveSource = src;
            } catch {
              playNotes();
            }
            raf = requestAnimationFrame(tick);
          })
          .catch(() => {
            if (!stillAliveRunning) return;
            anchor();
            playNotes();
            raf = requestAnimationFrame(tick);
          });
      } else {
        anchor();
        raf = requestAnimationFrame(tick);
      }
    };

    let started = false;

    function clearAudioListeners() {
      if (stillAliveAudio && onAudioState) {
        try { stillAliveAudio.removeEventListener('statechange', onAudioState); } catch {}
      }
      onAudioState = null;
      window.removeEventListener('pointerdown', onUnlockGesture, true);
      window.removeEventListener('keydown', onUnlockGesture, true);
      window.removeEventListener('touchstart', onUnlockGesture, true);
    }

    function restartWithAudio() {
      if (!stillAliveRunning || !useWallClock || !stillAliveAudio) return;
      if (stillAliveAudio.state !== 'running') return;
      if (endingStart >= 0 || offTimer) return;
      useWallClock = false;
      clearAudioListeners();
      cancelAnimationFrame(raf);
      raf = 0;
      if (stillAliveSource) {
        try { stillAliveSource.stop(); } catch {}
        stillAliveSource = null;
      }
      idx = 0;
      span = null;
      text = '';
      dur = 0;
      shown = 0;
      endingStart = -1;
      if (stillAliveLyricsEl) stillAliveLyricsEl.textContent = '';
      if (stillAliveArtEl) stillAliveArtEl.textContent = '';
      startEverything();
    }

    function syncAudio() {
      if (!stillAliveRunning || !stillAliveAudio) return;
      if (stillAliveAudio.state !== 'running') return;
      if (!started) {
        started = true;
        startEverything();
      } else if (useWallClock) {
        restartWithAudio();
      }
    }

    const startOnce = () => {
      if (started || !stillAliveRunning) return;
      started = true;
      startEverything();
    };

    function onUnlockGesture() {
      if (!stillAliveRunning || !stillAliveAudio || !useWallClock) return;
      let resumed = null;
      try { resumed = stillAliveAudio.resume(); } catch {}
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(syncAudio, () => {});
      } else {
        syncAudio();
      }
    }

    function armAudioUnlock() {
      if (!stillAliveRunning || !stillAliveAudio || !useWallClock) return;
      window.addEventListener('pointerdown', onUnlockGesture, true);
      window.addEventListener('keydown', onUnlockGesture, true);
      window.addEventListener('touchstart', onUnlockGesture, true);
    }

    if (stillAliveAudio) {
      if (stillAliveAudio.state === 'running') {
        startOnce();
      } else {
        onAudioState = syncAudio;
        stillAliveAudio.addEventListener('statechange', onAudioState);
        let resumed = null;
        try { resumed = stillAliveAudio.resume(); } catch {}
        if (resumed && typeof resumed.then === 'function') {
          resumed.then(syncAudio, () => {});
        }
        // autoplay blocked: still run the show silently instead of getting stuck
        fallbackTimer = setTimeout(() => {
          fallbackTimer = 0;
          if (started || !stillAliveRunning) return;
          useWallClock = true;
          startOnce();
          armAudioUnlock();
        }, 350);
      }
    } else {
      startOnce();
    }

    // mirror of screenOn(): window fades out while the beam collapses
    // full screen -> line -> dot, then the tab transfers to about:blank
    function beginScreenOff() {
      cancelAnimationFrame(raf);
      if (stillAliveSource) {
        try { stillAliveSource.stop(); } catch {}
        stillAliveSource = null;
      }
      if (reduce) {
        window.location.href = 'about:blank';
        return;
      }
      terminal.classList.add('crt-out');
      offOverlay = document.createElement('div');
      offOverlay.className = 'crt crt-off-overlay';
      offOverlay.setAttribute('aria-hidden', 'true');
      offOverlay.innerHTML = '<span class="crt-beam crt-beam-off"></span>';
      terminal.appendChild(offOverlay);
      offTimer = setTimeout(() => {
        window.location.href = 'about:blank';
      }, 1150);
    }

    function stop() {
      if (!stillAliveRunning) return;
      stillAliveRunning = false;
      cancelAnimationFrame(raf);
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
      clearAudioListeners();
      if (offTimer) {
        clearTimeout(offTimer);
        offTimer = 0;
      }
      if (offOverlay) {
        offOverlay.remove();
        offOverlay = null;
      }
      terminal.classList.remove('crt-out');
      if (stillAliveSource) {
        try { stillAliveSource.stop(); } catch {}
        stillAliveSource = null;
      }
      if (stillAliveAudio) {
        try { stillAliveAudio.close(); } catch {}
        stillAliveAudio = null;
      }
      if (stillAliveOverlay) {
        stillAliveOverlay.remove();
        stillAliveOverlay = null;
        stillAliveLyricsEl = null;
        stillAliveArtEl = null;
      }
      terminal.classList.remove('stillalive');
      input.disabled = false;
      setTimeout(() => input.focus(), 0);
      window.removeEventListener('keydown', onStopKey, true);
      terminal.removeEventListener('pointerdown', onStopPointer, true);
    }

    const onStopKey = (event) => {
      // event.code covers non-latin layouts where key isn't c/q
      const keyC = event.key === 'c' || event.key === 'C' || event.code === 'KeyC';
      const keyQ = event.key === 'q' || event.key === 'Q' || event.code === 'KeyQ';
      if (event.key === 'Escape' || (event.ctrlKey && keyC) || keyQ) {
        event.preventDefault();
        event.stopPropagation();
        stop();
      }
    };

    const onStopPointer = (event) => {
      stop();
    };

    window.addEventListener('keydown', onStopKey, true);
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      terminal.addEventListener('pointerdown', onStopPointer, true);
    }
  }

// snake

  function snakeGame() {
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      write(msg('snake: animation disabled (prefers-reduced-motion)'));
      return;
    }

    snakeRunning = true;

    const terminalEl = document.querySelector('.terminal');
    const canvas = document.createElement('canvas');
    canvas.className = 'snake-screen';
    terminalEl.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const style = getComputedStyle(terminalEl);
    const fontSize = parseFloat(style.fontSize) || 14;
    const titlebarH = 34;
    const bottomH = 0;
    let width = terminalEl.clientWidth;
    let height = terminalEl.clientHeight - titlebarH - bottomH;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const snakeCellW = charWidth * 1.6; // room for glyph + space
    const cellH = rowHeight;
    let cols = Math.max(6, Math.floor(width / snakeCellW));
    let playRows = Math.max(6, Math.floor(height / cellH));

    // checkerboard board, rendered once so cells are easy to see
    const board = document.createElement('canvas');
    board.width = Math.ceil(cols * snakeCellW * dpr);
    board.height = Math.ceil(playRows * cellH * dpr);
    const bctx = board.getContext('2d');
    bctx.scale(dpr, dpr);
    bctx.fillStyle = '#000';
    bctx.fillRect(0, 0, cols * snakeCellW, playRows * cellH);
    bctx.fillStyle = 'rgba(99, 102, 241, 0.09)';
    for (let y = 0; y < playRows; y++) {
      for (let x = 0; x < cols; x++) {
        if ((x + y) % 2 === 0) bctx.fillRect(x * snakeCellW, y * cellH, snakeCellW, cellH);
      }
    }

    const snakeBody = [
      { x: Math.floor(cols / 2), y: Math.floor(playRows / 2) },
      { x: Math.floor(cols / 2) - 1, y: Math.floor(playRows / 2) },
      { x: Math.floor(cols / 2) - 2, y: Math.floor(playRows / 2) }
    ];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = { x: 0, y: 0 };
    let score = 0;
    let gameOver = false;
    let speed = 65;
    let paused = false;
    let frame = 0;
    let last = 0;
    let lag = 0;

    const chrome = createAppChrome({
      terminal: terminalEl,
      hud: () => {
        const state = paused ? 'paused' : 'running';
        const len = snakeBody.length;
        if (appIsMobile()) {
          return [
            `[S] score ${score}  len ${len}  ${state}`,
            `[S] score ${score}  len ${len}`,
            `[S] score ${score}`,
            `[S] ${score}`
          ];
        }
        return [
          `snake  score ${score}  len ${len}  ${state}`,
          `snake  score ${score}  len ${len}`,
          `snake  score ${score}`,
          `snake  ${score}`
        ];
      },
      shortcuts: () => [
        ['arrows / WASD', 'move'],
        ['space / p', 'pause'],
        ['r', 'restart'],
        ['q / esc / ctrl+c', 'quit']
      ],
      desktopButtons: () => [
        [paused ? '[ run ]' : '[ pause ]', 'pause'],
        ['[ restart ]', 'restart'],
        ['[ quit ]', 'quit']
      ],
      mobileMain: () => [
        [paused ? '[run]' : '[pause]', 'pause'],
        ['[restart]', 'restart'],
        ['[quit]', 'quit']
      ],
      onAction: (action) => {
        if (action === 'pause') {
          paused = !paused;
          lag = 0;
          chrome.toast(paused ? 'paused' : 'running');
          draw();
        } else if (action === 'restart') {
          resetSnake();
          chrome.toast('restarted');
          draw();
        } else if (action === 'quit') {
          stop();
        }
      }
    });

    function resetSnake() {
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(playRows / 2);
      snakeBody.length = 0;
      snakeBody.push(
        { x: cx, y: cy },
        { x: Math.max(0, cx - 1), y: cy },
        { x: Math.max(0, cx - 2), y: cy }
      );
      dir = { x: 1, y: 0 };
      nextDir = { x: 1, y: 0 };
      score = 0;
      gameOver = false;
      paused = false;
      speed = 65;
      lag = 0;
      placeFood();
    }

    function placeFood() {
      let pos;
      do {
        pos = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * playRows) };
      } while (snakeBody.some((s) => s.x === pos.x && s.y === pos.y));
      food = pos;
    }
    placeFood();

    function draw() {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(board, 0, 0, cols * snakeCellW, playRows * cellH);

      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

      ctx.fillStyle = '#f43f5e';
      ctx.font = `${fontSize}px ${style.fontFamily}`;
      ctx.textAlign = 'start';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        '@ ',
        food.x * snakeCellW,
        food.y * cellH + cellH / 2
      );

      const snakeGlyphs = ['L', 'O', '0'];
      snakeBody.forEach((seg, i) => {
        ctx.fillStyle = i === 0 ? '#e9eaff' : '#6366f1';
        ctx.font = `${fontSize}px ${style.fontFamily}`;
        ctx.textAlign = 'start';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          snakeGlyphs[i % snakeGlyphs.length] + ' ',
          seg.x * snakeCellW,
          seg.y * cellH + cellH / 2
        );
      });

      ctx.textAlign = 'start';
      ctx.textBaseline = 'top';
      chrome.render();

      if (gameOver) {
        stop();
        return;
      }
    }

    function update() {
      if (gameOver) return;

      dir = nextDir;
      const head = { x: snakeBody[0].x + dir.x, y: snakeBody[0].y + dir.y };

      if (
        head.x < 0 ||
        head.x >= cols ||
        head.y < 0 ||
        head.y >= playRows ||
        snakeBody.slice(0, -1).some((s) => s.x === head.x && s.y === head.y)
      ) {
        gameOver = true;
        stop();
        write(msg(`snake: game over — score ${score}`));
        return;
      }

      snakeBody.unshift(head);

      if (head.x === food.x && head.y === food.y) {
        score += 1;
        placeFood();
        if (speed > 50) speed -= 3;
      } else {
        snakeBody.pop();
      }

      draw();
    }

    function stop() {
      if (!snakeRunning) return;
      snakeRunning = false;

      cancelAnimationFrame(frame);
      chrome.destroy();
      canvas.remove();
      terminalEl.classList.remove('snake');
      input.disabled = false;

      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);

      setTimeout(() => input.focus(), 0);
    }

    function resizeSnake() {
      const t = document.querySelector('.terminal');
      if (!t) return;
      const nextW = t.clientWidth;
      const nextH = t.clientHeight - titlebarH - bottomH;
      if (Math.abs(nextW - width) <= 1 && Math.abs(nextH - height) <= 1) return;

      width = nextW;
      height = nextH;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.max(6, Math.floor(width / snakeCellW));
      playRows = Math.max(6, Math.floor(height / cellH));

      board.width = Math.ceil(cols * snakeCellW * dpr);
      board.height = Math.ceil(playRows * cellH * dpr);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.fillStyle = '#000';
      bctx.fillRect(0, 0, cols * snakeCellW, playRows * cellH);
      bctx.fillStyle = 'rgba(99, 102, 241, 0.09)';
      for (let y = 0; y < playRows; y++) {
        for (let x = 0; x < cols; x++) {
          if ((x + y) % 2 === 0) bctx.fillRect(x * snakeCellW, y * cellH, snakeCellW, cellH);
        }
      }

      // keep the snake, clamped to the new playfield
      snakeBody.forEach((seg) => {
        seg.x = Math.max(0, Math.min(cols - 1, seg.x));
        seg.y = Math.max(0, Math.min(playRows - 1, seg.y));
      });
      placeFood();
      draw();
    }

    function onResize() {
      resizeSnake();
    }

    function onKey(event) {
      if (gameOver) {
        stop();
        return;
      }

      if (event.ctrlKey && event.key === 'c') {
        event.preventDefault();
        stop();
        return;
      }

      if (event.key === 'ArrowUp' && dir.y === 0) nextDir = { x: 0, y: -1 };
      else if (event.key === 'ArrowDown' && dir.y === 0) nextDir = { x: 0, y: 1 };
      else if (event.key === 'ArrowLeft' && dir.x === 0) nextDir = { x: -1, y: 0 };
      else if (event.key === 'ArrowRight' && dir.x === 0) nextDir = { x: 1, y: 0 };
      else if (event.key === 'w' && dir.y === 0) nextDir = { x: 0, y: -1 };
      else if (event.key === 's' && dir.y === 0) nextDir = { x: 0, y: 1 };
      else if (event.key === 'a' && dir.x === 0) nextDir = { x: -1, y: 0 };
      else if (event.key === 'd' && dir.x === 0) nextDir = { x: 1, y: 0 };
      else if (event.code === 'KeyQ' || event.key === 'Escape' || event.key === 'q' || event.key === 'Q') {
        stop();
        return;
      }
      else if (event.code === 'KeyP' || event.key === 'p' || event.key === 'P' || event.code === 'Space' || event.key === ' ') {
        if (!event.repeat) {
          paused = !paused;
          lag = 0;
          chrome.toast(paused ? 'paused' : 'running');
        }
      }
      else if (event.code === 'KeyR' || event.key === 'r' || event.key === 'R') {
        if (!event.repeat) {
          resetSnake();
          chrome.toast('restarted');
          draw();
        }
      }

      event.preventDefault();
    }

    terminalEl.classList.add('snake');
    input.disabled = true;
    input.blur();

    function loop(now) {
      if (!snakeRunning) return;

      const dt = last ? now - last : 0;
      last = now;

      if (paused) {
        lag = 0;
      } else {
        lag += dt;
        const verticalScale = cellH / snakeCellW;
        const currentDelay = (dir.y !== 0) ? speed * verticalScale : speed;

        while (lag >= currentDelay) {
          update();
          if (!snakeRunning) return;
          lag -= currentDelay;
        }
      }

      if (!snakeRunning) return;
      draw();
      if (!snakeRunning) return;
      frame = requestAnimationFrame(loop);
    }

    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);

    let touchStartX = 0;
    let touchStartY = 0;

    canvas.addEventListener('touchstart', (event) => {
      const touch = event.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      event.preventDefault();
    }, { passive: false });

    canvas.addEventListener('touchend', (event) => {
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      if (Math.max(absDx, absDy) < 25) return;

      if (absDx > absDy) {
        if (dx > 0 && dir.x === 0) nextDir = { x: 1, y: 0 };
        else if (dx < 0 && dir.x === 0) nextDir = { x: -1, y: 0 };
      } else {
        if (dy > 0 && dir.y === 0) nextDir = { x: 0, y: 1 };
        else if (dy < 0 && dir.y === 0) nextDir = { x: 0, y: -1 };
      }

      event.preventDefault();
    }, { passive: false });

    draw();
    frame = requestAnimationFrame(loop);
  }

// tetris

  function tetrisGame() {
    if (busy || modalRunning()) return;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      write(msg('tetris: animation disabled (prefers-reduced-motion)'));
      return;
    }

    tetrisRunning = true;

    const terminalEl = document.querySelector('.terminal');
    const screen = document.createElement('div');
    screen.className = 'tetris-screen';
    screen.setAttribute('aria-hidden', 'true');
    const pre = document.createElement('pre');
    pre.className = 'tetris-text';
    screen.appendChild(pre);
    terminalEl.appendChild(screen);

    let cellPx = (charWidth > 0 ? charWidth : 8) * 2;

    // 10 x 20 visible, plus two hidden rows on top to spawn into
    const COLS = 10;
    const ROWS = 22;
    const VIS = 2;

    const rotateMatrix = (matrix) => {
      const n = matrix.length;
      const out = Array.from({ length: n }, () => Array(n).fill(0));
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) out[x][n - 1 - y] = matrix[y][x];
      }
      return out;
    };

    const BASE = {
      I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
      L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
      O: [[1, 1], [1, 1]],
      S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
      T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
      Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]]
    };
    const COLORS = {
      I: '#818cf8', J: '#6366f1', L: '#a5b4fc', O: '#e9eaff',
      S: '#4f46e5', T: '#c7d2fe', Z: '#9d9bf5'
    };
    const TYPES = Object.keys(BASE);
    const ROTS = {};
    TYPES.forEach((type) => {
      ROTS[type] = [BASE[type]];
      for (let i = 1; i < 4; i++) ROTS[type].push(rotateMatrix(ROTS[type][i - 1]));
    });

    const board = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
    let queue = [];
    let current = null;
    let nextType = null;
    let score = 0;
    let lines = 0;
    let paused = false;
    let gameOver = false;
    let fallAcc = 0;
    let lockTimer = 0;
    let lockResets = 0;
    let heldDown = false;
    let leftHeld = false;
    let rightHeld = false;
    let dasDir = 0;
    let dasAt = 0;
    let dasLast = 0;
    let flashText = '';
    let flashTimer = 0;
    let frame = 0;
    let last = 0;
    let dirty = true;
    let lastLineChars = COLS * 2 + 2;

    const level = () => Math.floor(lines / 10) + 1;
    const matrixOf = (piece) => ROTS[piece.type][piece.rot];

    const chrome = createAppChrome({
      terminal: terminalEl,
      hud: () => {
        const state = paused ? '  paused' : '';
        if (appIsMobile()) {
          return [
            `[T] score ${score}  level ${level()}  lines ${lines}${state}`,
            `[T] score ${score}  level ${level()}  lines ${lines}`,
            `[T] score ${score}  L${level()}  lines ${lines}`,
            `[T] ${score}  L${level()}`,
            `[T] ${score}`
          ];
        }
        return [
          `tetris  score ${score}  level ${level()}  lines ${lines}${state}`,
          `tetris  score ${score}  level ${level()}  lines ${lines}`,
          `tetris  score ${score}  L${level()}  lines ${lines}`,
          `tetris  score ${score}`
        ];
      },
      shortcuts: () => [
        ['arrows / WASD', 'move / spin'],
        ['z', 'spin back'],
        ['space', 'slam'],
        ['p', 'pause'],
        ['q / esc / ctrl+c', 'quit']
      ],
      desktopButtons: () => [
        [paused ? '[ run ]' : '[ pause ]', 'pause'],
        ['[ slam ]', 'slam'],
        ['[ quit ]', 'quit']
      ],
      mobileMain: () => [
        [paused ? '[run]' : '[pause]', 'pause'],
        ['[slam]', 'slam'],
        ['[more]', 'more'],
        ['[quit]', 'quit']
      ],
      mobileExtra: () => [
        ['[spin]', 'spin'],
        ['[left]', 'left'],
        ['[down]', 'down'],
        ['[right]', 'right']
      ],
      onAction: (action) => {
        if (action === 'quit') {
          stop(false);
        } else if (action === 'pause') {
          if (gameOver) return;
          paused = !paused;
          dirty = true;
          chrome.toast(paused ? 'paused' : 'running');
        } else if (action === 'slam') {
          hardDrop();
        } else if (action === 'spin') {
          tryRotate(1);
        } else if (action === 'left') {
          tryMove(-1);
        } else if (action === 'right') {
          tryMove(1);
        } else if (action === 'down' && current && !paused && !gameOver) {
          if (!collides(matrixOf(current), current.x, current.y + 1)) {
            current.y++;
            score++;
            dirty = true;
          }
        }
      }
    });

    function refillBag() {
      queue = [...TYPES];
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    function takeType() {
      if (!queue.length) refillBag();
      return queue.shift();
    }
    function peekType() {
      if (!queue.length) refillBag();
      return queue[0];
    }

    function collides(matrix, px, py) {
      for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
          if (!matrix[y][x]) continue;
          const bx = px + x;
          const by = py + y;
          if (bx < 0 || bx >= COLS || by >= ROWS) return true;
          if (by >= 0 && board[by][bx]) return true;
        }
      }
      return false;
    }

    function grounded() {
      return current && collides(matrixOf(current), current.x, current.y + 1);
    }

    function ghostY() {
      let gy = current.y;
      while (!collides(matrixOf(current), current.x, gy + 1)) gy++;
      return gy;
    }

    function resetLock() {
      if (grounded() && lockResets < 15) {
        lockTimer = 0;
        lockResets++;
      }
    }

    function tryMove(dx) {
      if (!current || paused || gameOver) return;
      if (!collides(matrixOf(current), current.x + dx, current.y)) {
        current.x += dx;
        resetLock();
        dirty = true;
      }
    }

    function tryRotate(dir) {
      if (!current || paused || gameOver || current.type === 'O') return;
      const nextRot = (current.rot + (dir > 0 ? 1 : 3)) % 4;
      const matrix = ROTS[current.type][nextRot];
      const kicks = current.type === 'I'
        ? [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0]]
        : [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]];
      for (const [kx, ky] of kicks) {
        if (!collides(matrix, current.x + kx, current.y + ky)) {
          current.x += kx;
          current.y += ky;
          current.rot = nextRot;
          resetLock();
          dirty = true;
          return;
        }
      }
    }

    function spawnPiece() {
      const type = takeType();
      nextType = peekType();
      const size = BASE[type].length;
      current = {
        type,
        rot: 0,
        x: Math.floor((COLS - size) / 2),
        y: 0
      };
      lockTimer = 0;
      lockResets = 0;
      fallAcc = 0;
      dirty = true;
      if (collides(matrixOf(current), current.x, current.y)) stop(true);
    }

    function clearLines() {
      let count = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every((value) => value)) {
          board.splice(y, 1);
          board.unshift(Array(COLS).fill(''));
          count++;
          y++;
        }
      }
      if (count) {
        score += [0, 100, 200, 300, 400][count] * level();
        lines += count;
        flashText = ['', '', 'double', 'triple', 'tetris'][count] || '';
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => { flashText = ''; dirty = true; }, 1150);
      }
    }

    function lockPiece() {
      const matrix = matrixOf(current);
      for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
          if (matrix[y][x] && current.y + y < VIS) {
            stop(true);
            return;
          }
        }
      }
      for (let y = 0; y < matrix.length; y++) {
        for (let x = 0; x < matrix[y].length; x++) {
          if (matrix[y][x]) board[current.y + y][current.x + x] = current.type;
        }
      }
      clearLines();
      if (!gameOver) spawnPiece();
    }

    function hardDrop() {
      if (!current || paused || gameOver) return;
      const gy = ghostY();
      score += (gy - current.y) * 2;
      current.y = gy;
      lockPiece();
    }

    function stop(over) {
      if (!tetrisRunning) return;
      tetrisRunning = false;
      gameOver = !!over;

      cancelAnimationFrame(frame);
      clearTimeout(flashTimer);
      chrome.destroy();
      screen.remove();
      terminalEl.classList.remove('tetris');
      input.disabled = false;

      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);

      if (over) write(msg(`tetris: game over — score ${score}`));
      setTimeout(() => input.focus(), 0);
    }

    function onResize() {
      const t = document.querySelector('.terminal');
      if (!t) return;
      const nextW = t.clientWidth;
      const nextH = t.clientHeight;
      if (Math.abs(nextW - startW) <= 1 && Math.abs(nextH - startH) <= 1) return;
      startW = nextW;
      startH = nextH;
      // The playfield is a fixed character grid; keep running and refresh the
      // touch cell metric so hit-testing matches the new terminal width.
      const preW = pre.getBoundingClientRect().width;
      if (preW > 0 && lastLineChars > 0) cellPx = (preW / lastLineChars) * 2;
    }

    let startW = terminalEl.clientWidth;
    let startH = terminalEl.clientHeight;

    const border = (text) => `<span class="tk-b">${text}</span>`;

    function cellSpan(cell) {
      let style = '';
      if (cell.bg) style += `background:${cell.bg};`;
      if (cell.color) style += `color:${cell.color};`;
      if (cell.weight) style += 'font-weight:700;';
      if (cell.block) style += 'box-shadow:inset 0 2px 0 rgba(255,255,255,0.18),inset 0 0 0 1px rgba(0,0,0,0.6);';
      const attr = style ? ` style="${style}"` : '';
      return `<span class="${cell.cls}"${attr}>${cell.text}</span>`;
    }

    function shapeBounds(matrix) {
      let minX = matrix[0].length;
      let maxX = -1;
      let minY = matrix.length;
      let maxY = -1;
      matrix.forEach((row, y) => row.forEach((value, x) => {
        if (!value) return;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }));
      return { minX, maxX, minY, maxY };
    }

    function overlayRow(text) {
      const inner = COLS * 2;
      const pad = Math.max(0, Math.floor((inner - text.length) / 2));
      return ' '.repeat(pad) + text + ' '.repeat(Math.max(0, inner - pad - text.length));
    }

    function nextShapeLines() {
      const out = [];
      if (!nextType) return out;
      const bounds = shapeBounds(BASE[nextType]);
      for (let y = bounds.minY; y <= bounds.maxY; y++) {
        let html = '';
        let len = 0;
        for (let x = bounds.minX; x <= bounds.maxX; x++) {
          if (BASE[nextType][y][x]) {
            html += `<span style="background:${COLORS[nextType]};box-shadow:inset 0 2px 0 rgba(255,255,255,0.18),inset 0 0 0 1px rgba(0,0,0,0.6)">  </span>`;
          } else {
            html += '  ';
          }
          len += 2;
        }
        out.push({ html, len });
      }
      return out;
    }

    function render() {
      const visRows = ROWS - VIS;
      const grid = Array.from({ length: visRows }, (_, vy) =>
        Array.from({ length: COLS }, (_, x) => {
          const type = board[vy + VIS][x];
          return type
            ? { text: '  ', cls: 'tk-c', bg: COLORS[type], block: true }
            : { text: '  ', cls: 'tk-e', bg: (x + vy) % 2 === 0 ? 'rgba(99, 102, 241, 0.09)' : null };
        }));

      const put = (matrix, px, py, type, ghost) => {
        for (let y = 0; y < matrix.length; y++) {
          for (let x = 0; x < matrix[y].length; x++) {
            if (!matrix[y][x]) continue;
            const vy = py + y - VIS;
            if (vy < 0 || vy >= visRows) continue;
            grid[vy][px + x] = ghost
              ? { text: '  ', cls: 'tk-c', bg: `${COLORS[type]}59`, block: true }
              : { text: '  ', cls: 'tk-c', bg: COLORS[type], block: true };
          }
        }
      };

      if (current && !gameOver) {
        const gy = ghostY();
        if (gy !== current.y) put(matrixOf(current), current.x, gy, current.type, true);
        put(matrixOf(current), current.x, current.y, current.type, false);
      }

      const bar = '─'.repeat(COLS * 2);
      const linesOut = [`${border('┌' + bar + '┐')}`];
      grid.forEach((row, vy) => {
        if (paused && vy === 9) {
          linesOut.push(`${border('│')}<span class="tk-flash">${overlayRow('paused')}</span>${border('│')}`);
        } else if (!paused && flashText && vy === 10) {
          linesOut.push(`${border('│')}<span class="tk-flash">${overlayRow(flashText)}</span>${border('│')}`);
        } else {
          linesOut.push(`${border('│')}${row.map(cellSpan).join('')}${border('│')}`);
        }
      });
      linesOut.push(border('└' + bar + '┘'));

      // next-piece preview beside the board
      const hud = [];
      const hudText = (text) => hud.push({ html: text, len: text.length });
      hudText(`next ${nextType || ''}`);
      hud.push(...nextShapeLines());

      const hudW = hud.reduce((max, entry) => Math.max(max, entry.len), 0);
      lastLineChars = COLS * 2 + 2 + hudW;
      pre.innerHTML = linesOut.map((line, i) => {
        const entry = hud[i];
        if (!entry) return line;
        return `${line}  ${entry.html}${' '.repeat(Math.max(0, hudW - entry.len))}`;
      }).join('\n');
      chrome.render();
    }

    function onKey(event) {
      if (gameOver) {
        stop(false);
        return;
      }

      const code = event.code || '';
      const keyC = event.key === 'c' || event.key === 'C' || code === 'KeyC';
      const keyQ = event.key === 'q' || event.key === 'Q' || code === 'KeyQ';
      if (event.ctrlKey && keyC) {
        event.preventDefault();
        stop(false);
        return;
      }
      if (event.key === 'Escape' || keyQ) {
        event.preventDefault();
        stop(false);
        return;
      }
      if ((event.key === 'p' || event.key === 'P' || code === 'KeyP') && !event.repeat) {
        event.preventDefault();
        paused = !paused;
        dirty = true;
        chrome.toast(paused ? 'paused' : 'running');
        return;
      }

      const isLeft = event.key === 'ArrowLeft' || code === 'KeyA';
      const isRight = event.key === 'ArrowRight' || code === 'KeyD';
      const isDown = event.key === 'ArrowDown' || code === 'KeyS';
      const isSpinCw = event.key === 'ArrowUp' || code === 'KeyX' || code === 'KeyW';
      const isSpinCcw = code === 'KeyZ';
      const isSlam = event.key === ' ' || code === 'Space';

      if (!isLeft && !isRight && !isDown && !isSpinCw && !isSpinCcw && !isSlam) return;
      event.preventDefault();
      if (paused) return;

      if (isLeft) {
        if (!leftHeld) {
          leftHeld = true;
          tryMove(-1);
          dasDir = -1;
          dasAt = performance.now();
          dasLast = dasAt;
        }
      } else if (isRight) {
        if (!rightHeld) {
          rightHeld = true;
          tryMove(1);
          dasDir = 1;
          dasAt = performance.now();
          dasLast = dasAt;
        }
      } else if (isDown) {
        heldDown = true;
      } else if (isSpinCw) {
        if (!event.repeat) tryRotate(1);
      } else if (isSpinCcw) {
        if (!event.repeat) tryRotate(-1);
      } else if (isSlam) {
        if (!event.repeat) hardDrop();
      }
    }

    function onKeyUp(event) {
      const code = event.code || '';
      if (event.key === 'ArrowDown' || code === 'KeyS') heldDown = false;
      if (event.key === 'ArrowLeft' || code === 'KeyA') {
        leftHeld = false;
        if (rightHeld) {
          dasDir = 1;
          dasAt = performance.now();
          dasLast = dasAt;
        } else {
          dasDir = 0;
        }
      }
      if (event.key === 'ArrowRight' || code === 'KeyD') {
        rightHeld = false;
        if (leftHeld) {
          dasDir = -1;
          dasAt = performance.now();
          dasLast = dasAt;
        } else {
          dasDir = 0;
        }
      }
    }

    // touch: tap or swipe up spins, drag moves, flick down slams
    let pointerId = null;
    let pointerStart = null;
    let pointerLast = null;
    let pointerMoved = false;
    let pointerSpun = false;

    const pointOf = (event) => ({ x: event.clientX, y: event.clientY });

    screen.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary || paused || gameOver) return;
      pointerId = event.pointerId;
      pointerStart = { ...pointOf(event), time: performance.now() };
      pointerLast = pointOf(event);
      pointerMoved = false;
      pointerSpun = false;
      try {
        screen.setPointerCapture(event.pointerId);
      } catch {
        // capture is an optimisation, not a requirement
      }
      event.preventDefault();
    });

    screen.addEventListener('pointermove', (event) => {
      if (event.pointerId !== pointerId || !pointerLast || !pointerStart) return;
      const point = pointOf(event);
      if (Math.max(Math.abs(point.x - pointerStart.x), Math.abs(point.y - pointerStart.y)) > 12) {
        pointerMoved = true;
      }

      const stepX = Math.max(14, cellPx * 0.85);
      let dx = point.x - pointerLast.x;
      while (dx >= stepX) {
        tryMove(1);
        pointerLast.x += stepX;
        dx -= stepX;
      }
      while (dx <= -stepX) {
        tryMove(-1);
        pointerLast.x -= stepX;
        dx += stepX;
      }

      let dy = point.y - pointerLast.y;
      const stepY = Math.max(14, cellPx);
      while (dy >= stepY && current && !collides(matrixOf(current), current.x, current.y + 1)) {
        current.y++;
        score++;
        dirty = true;
        pointerLast.y += stepY;
        dy -= stepY;
      }

      if (!pointerSpun && pointerStart.y - point.y > 70) {
        tryRotate(1);
        pointerSpun = true;
        pointerLast.y = point.y;
      }

      event.preventDefault();
    });

    const endPointer = (event, settle) => {
      if (event.pointerId !== pointerId || !pointerStart) return;
      if (settle && !paused && !gameOver) {
        const point = pointOf(event);
        const duration = performance.now() - pointerStart.time;
        const dy = point.y - pointerStart.y;
        if (!pointerMoved && duration < 350) {
          tryRotate(1);
        } else if (dy > 65 && duration < 450) {
          hardDrop();
        }
      }
      pointerId = null;
      pointerStart = null;
      pointerLast = null;
    };

    screen.addEventListener('pointerup', (event) => endPointer(event, true));
    screen.addEventListener('pointercancel', (event) => endPointer(event, false));

    function loop(now) {
      if (!tetrisRunning) return;

      const dt = Math.min(250, last ? now - last : 0);
      last = now;

      const moveNow = performance.now();
      if (!paused && dasDir && moveNow - dasAt > 140 && moveNow - dasLast >= 35) {
        tryMove(dasDir);
        dasLast = moveNow;
      }

      if (!paused && current && !gameOver) {
        const baseInterval = Math.max(50, 1000 * Math.pow(0.8, level() - 1));
        const interval = heldDown ? Math.max(15, baseInterval / 20) : baseInterval;

        if (grounded()) {
          lockTimer += dt;
          fallAcc = 0;
          if (lockTimer >= 500) lockPiece();
        } else {
          lockTimer = 0;
          lockResets = 0;
          fallAcc += dt;
          // one cell per frame max so holding down drops fast but never teleports
          if (fallAcc >= interval && current && !grounded()) {
            current.y++;
            if (heldDown) score++;
            fallAcc -= interval;
            dirty = true;
          }
          if (grounded()) fallAcc = 0;
        }
      }

      if (!tetrisRunning) return;
      if (dirty) {
        render();
        dirty = false;
      }
      frame = requestAnimationFrame(loop);
    }

    terminalEl.classList.add('tetris');
    input.disabled = true;
    input.blur();

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    spawnPiece();
    render();
    dirty = false;
    const preW = pre.getBoundingClientRect().width;
    if (preW > 0 && lastLineChars > 0) cellPx = (preW / lastLineChars) * 2;
    frame = requestAnimationFrame(loop);
  }

// crt power-on

  function screenOn() {
    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce) {
      write(msg('crt: animation disabled (prefers-reduced-motion)'));
      return;
    }

    const terminal = document.querySelector('.terminal');
    const old = document.getElementById('crt');
    if (old) old.remove();

    // window fades in together with the overlay fade
    terminal.classList.remove('crt-in');
    void terminal.offsetWidth;
    terminal.classList.add('crt-in');
    setTimeout(() => terminal.classList.remove('crt-in'), 1300);

    const overlay = document.createElement('div');
    overlay.id = 'crt';
    overlay.className = 'crt';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = '<span class="crt-beam"></span>';
    terminal.appendChild(overlay);

    overlay.addEventListener('animationend', (event) => {
      if (event.target === overlay) overlay.remove();
    });

    input.blur();
    setTimeout(() => input.focus(), 1100);
  }

// dvd screensaver (idle, or the hidden dvd command)
// logos spawn over time and bounce off the walls and each other

  const saverColors = ['#6366f1', '#e9eaff', '#818cf8', '#c7d2fe', '#a5b4fc'];
  let saverEl = null;
  let saverLogos = [];
  let saverMax = 12;
  let saverOriginal = null;
  let saverCollisions = 0;
  let saverFull = false;
  let saverPending = false;
  let saverRaf = 0;
  let saverLast = 0;
  let idleSince = performance.now();
  let mouseX = 0;
  let mouseY = 0;
  let mouseSeen = false;
  let wakeX = 0;
  let wakeY = 0;

  // mouse shake: rapid back-and-forth wiggling rattles the terminal.
  // plain fast movement in one direction doesn't count; we need repeated
  // direction reversals within a short window.
  let shake = 0;
  let shakeRaf = 0;
  let lastMx = 0;
  let lastMy = 0;
  let lastMt = 0;
  let lastVx = 0;
  let lastVy = 0;
  let reversalWindow = []; // timestamps of recent direction reversals

  function pokeIdle() {
    idleSince = performance.now();
  }

  function shakeLoop() {
    shake *= 0.9;
    if (shake > 0.03) {
      const rx = (Math.random() - 0.5) * shake * 28;
      const ry = (Math.random() - 0.5) * shake * 28;
      const term = document.querySelector('.terminal');
      if (term) {
        term.style.setProperty('--shake-x', `${rx.toFixed(2)}px`);
        term.style.setProperty('--shake-y', `${ry.toFixed(2)}px`);
      }
      shakeRaf = requestAnimationFrame(shakeLoop);
    } else {
      const term = document.querySelector('.terminal');
      if (term) {
        term.style.removeProperty('--shake-x');
        term.style.removeProperty('--shake-y');
      }
      shakeRaf = 0;
    }
  }

  function cycleSaverColor(logo) {
    logo.colorIdx = (logo.colorIdx + 1) % saverColors.length;
    logo.el.style.color = saverColors[logo.colorIdx];
  }

  // every 5 collisions of the original logo, something happens --
  // below the limit a new one joins, at the limit they only leave
  // until just the original is left, then it starts over
  function noteSaverCollision() {
    saverCollisions++;
    if (saverCollisions >= 5) {
      saverCollisions = 0;
      saverPending = true;
    }
  }

  function applySaverPending() {
    if (!saverPending) return;
    saverPending = false;
    if (!saverFull && saverLogos.length >= saverMax) saverFull = true;
    if (!saverFull) {
      spawnSaverLogo(false);
      if (saverLogos.length >= saverMax) saverFull = true;
    } else {
      deleteSaverLogo();
      if (saverLogos.length <= 1) saverFull = false;
    }
  }

  function deleteSaverLogo() {
    const idx = saverLogos.findIndex((l) => l !== saverOriginal);
    if (idx < 0) return;
    const [logo] = saverLogos.splice(idx, 1);
    logo.el.style.opacity = '0';
    setTimeout(() => logo.el.remove(), 500);
  }

  function spawnSaverLogo(atCenter) {
    const el = document.createElement('div');
    el.className = 'dvd-logo';
    el.textContent = 'L00OL';
    saverEl.appendChild(el);

    const logo = {
      el,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      w: el.offsetWidth,
      h: el.offsetHeight,
      colorIdx: Math.floor(Math.random() * saverColors.length)
    };
    el.style.color = saverColors[logo.colorIdx];

    const W = window.innerWidth;
    const H = window.innerHeight;
    const spd = () => 70 + Math.random() * 80;
    const dir = () => (Math.random() < 0.5 ? -1 : 1);

    if (atCenter) {
      logo.x = Math.max(0, (W - logo.w) / 2);
      logo.y = Math.max(0, (H - logo.h) / 2);
      logo.vx = 120;
      logo.vy = 85;
    } else {
      const side = Math.floor(Math.random() * 4);
      if (side === 0) {
        logo.x = 0;
        logo.y = Math.random() * Math.max(0, H - logo.h);
        logo.vx = 110 + Math.random() * 70;
        logo.vy = dir() * spd();
      } else if (side === 1) {
        logo.x = Math.max(0, W - logo.w);
        logo.y = Math.random() * Math.max(0, H - logo.h);
        logo.vx = -(110 + Math.random() * 70);
        logo.vy = dir() * spd();
      } else if (side === 2) {
        logo.x = Math.random() * Math.max(0, W - logo.w);
        logo.y = 0;
        logo.vx = dir() * spd();
        logo.vy = 110 + Math.random() * 70;
      } else {
        logo.x = Math.random() * Math.max(0, W - logo.w);
        logo.y = Math.max(0, H - logo.h);
        logo.vx = dir() * spd();
        logo.vy = -(110 + Math.random() * 70);
      }
    }

    saverLogos.push(logo);
    return logo;
  }

  function startScreensaver() {
    if (busy || modalRunning()) return false;

    const reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return false;

    saverOn = true;
    saverEl = document.createElement('div');
    saverEl.className = 'dvd-saver';
    saverEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(saverEl);
    void saverEl.offsetWidth;
    saverEl.classList.add('on');
    saverLogos = [];

    saverMax = Math.max(
      6,
      Math.min(30, Math.floor((window.innerWidth * window.innerHeight) / 70000))
    );
    saverOriginal = spawnSaverLogo(true);
    saverCollisions = 0;
    saverFull = false;
    saverPending = false;

    wakeX = mouseX;
    wakeY = mouseY;
    saverLast = performance.now();
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;

    const step = (now) => {
      if (!saverOn) return;
      const dt = Math.min(0.05, Math.max(0, (now - saverLast) / 1000));
      saverLast = now;

      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      if (nextW !== viewW || nextH !== viewH) {
        viewW = nextW;
        viewH = nextH;
        for (const l of saverLogos) {
          l.w = l.el.offsetWidth || l.w;
          l.h = l.el.offsetHeight || l.h;
        }
      }

      const maxXOf = (l) => Math.max(0, viewW - l.w);
      const maxYOf = (l) => Math.max(0, viewH - l.h);

      for (const l of saverLogos) {
        l.x += l.vx * dt;
        l.y += l.vy * dt;
        if (l.x < 0) {
          l.x = 0;
          l.vx = Math.abs(l.vx);
          cycleSaverColor(l);
          if (l === saverOriginal) noteSaverCollision();
        } else if (l.x > maxXOf(l)) {
          l.x = maxXOf(l);
          l.vx = -Math.abs(l.vx);
          cycleSaverColor(l);
          if (l === saverOriginal) noteSaverCollision();
        }
        if (l.y < 0) {
          l.y = 0;
          l.vy = Math.abs(l.vy);
          cycleSaverColor(l);
          if (l === saverOriginal) noteSaverCollision();
        } else if (l.y > maxYOf(l)) {
          l.y = maxYOf(l);
          l.vy = -Math.abs(l.vy);
          cycleSaverColor(l);
          if (l === saverOriginal) noteSaverCollision();
        }
      }

      // logos bounce off each other (equal mass: swap velocity along the hit axis)
      for (let i = 0; i < saverLogos.length; i++) {
        for (let j = i + 1; j < saverLogos.length; j++) {
          const a = saverLogos[i];
          const b = saverLogos[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          if (ox <= 0) continue;
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (oy <= 0) continue;

          if (ox < oy) {
            const dir = b.x + b.w / 2 >= a.x + a.w / 2 ? 1 : -1;
            const push = ox / 2 + 0.1;
            a.x -= dir * push;
            b.x += dir * push;
            if ((a.vx - b.vx) * dir > 0) {
              const t = a.vx;
              a.vx = b.vx;
              b.vx = t;
              cycleSaverColor(a);
              cycleSaverColor(b);
              if (a === saverOriginal || b === saverOriginal) noteSaverCollision();
            }
          } else {
            const dir = b.y + b.h / 2 >= a.y + a.h / 2 ? 1 : -1;
            const push = oy / 2 + 0.1;
            a.y -= dir * push;
            b.y += dir * push;
            if ((a.vy - b.vy) * dir > 0) {
              const t = a.vy;
              a.vy = b.vy;
              b.vy = t;
              cycleSaverColor(a);
              cycleSaverColor(b);
              if (a === saverOriginal || b === saverOriginal) noteSaverCollision();
            }
          }
        }
      }

      applySaverPending();

      for (const l of saverLogos) {
        l.x = Math.max(0, Math.min(l.x, maxXOf(l)));
        l.y = Math.max(0, Math.min(l.y, maxYOf(l)));
        l.el.style.transform = `translate(${l.x}px, ${l.y}px)`;
      }

      saverRaf = requestAnimationFrame(step);
    };
    saverRaf = requestAnimationFrame(step);
    return true;
  }

  function stopScreensaver() {
    if (!saverOn) return;
    saverOn = false;
    cancelAnimationFrame(saverRaf);
    const el = saverEl;
    saverEl = null;
    saverLogos = [];
    saverOriginal = null;
    saverCollisions = 0;
    saverFull = false;
    saverPending = false;
    if (el) {
      // fade out, then remove once the transition has finished
      el.classList.remove('on');
      setTimeout(() => el.remove(), 650);
    }
    pokeIdle();
  }

  // the wake key/click is swallowed so it can't submit a half-typed command
  window.addEventListener('keydown', (event) => {
    if (saverOn) {
      stopScreensaver();
      event.preventDefault();
      event.stopPropagation();
    }
    pokeIdle();
  }, true);

  window.addEventListener('pointerdown', (event) => {
    if (saverOn) {
      stopScreensaver();
      event.preventDefault();
      event.stopPropagation();
    }
    pokeIdle();
  }, true);

  window.addEventListener('mousemove', (event) => {
    mouseX = event.clientX;
    mouseY = event.clientY;

    // aggressive mouse shaking rattles the whole terminal.
    // we look for rapid back-and-forth direction reversals (oscillation),
    // not just fast movement in a single direction.
    const now = performance.now();
    const dt = Math.max(1, now - lastMt);
    const vx = (mouseX - lastMx) / dt;
    const vy = (mouseY - lastMy) / dt;
    lastMx = mouseX;
    lastMy = mouseY;
    lastMt = now;

    if (lastMt > 0 && !saverOn) {
      const speed = Math.hypot(vx, vy);
      // only count reversals when moving briskly, then require the
      // direction to have flipped since the last sample
      const flipped =
        speed > 0.35 &&
        ((lastVx > 0 && vx < -0.12) || (lastVx < 0 && vx > 0.12) ||
         (lastVy > 0 && vy < -0.12) || (lastVy < 0 && vy > 0.12));
      if (flipped) {
        const reversalNow = now;
        reversalWindow = reversalWindow.filter((t) => reversalNow - t < 300);
        reversalWindow.push(reversalNow);
        if (reversalWindow.length >= 5) {
          shake = Math.min(1, shake + 0.3);
          reversalWindow = reversalWindow.slice(-2);
          if (!shakeRaf) shakeRaf = requestAnimationFrame(shakeLoop);
        }
      }
      lastVx = vx;
      lastVy = vy;
    }

    if (saverOn) {
      // first tracked position only sets the wake baseline
      if (!mouseSeen) {
        wakeX = mouseX;
        wakeY = mouseY;
      } else if (Math.hypot(mouseX - wakeX, mouseY - wakeY) > 8) {
        stopScreensaver();
      }
    }
    mouseSeen = true;
    pokeIdle();
  });

  window.addEventListener('wheel', () => {
    if (saverOn) stopScreensaver();
    pokeIdle();
  }, { passive: true });

  setInterval(() => {
    if (!saverOn && performance.now() - idleSince >= 30000) startScreensaver();
  }, 1000);

// narrator — the terminal comments on what you're doing

  window.addEventListener('contextmenu', (event) => {
    const target = event.target;
    const onLink = target && target.closest && target.closest('a');
    const selection = window.getSelection && window.getSelection();
    if (onLink || (selection && selection.toString())) return;
    event.preventDefault();
    if (!stillAliveRunning) write(msg('that won\'t do anything.'));
  }, true);

// background

  let backdropAngle = null;

  function drawBackdrop() {
    const canvas = document.getElementById('backdrop');
    if (!canvas || !canvas.getContext) return;

    if (backdropAngle === null) {
      const degrees = 16 + Math.random() * 14;
      const sign = Math.random() < 0.5 ? -1 : 1;
      backdropAngle = (sign * degrees * Math.PI) / 180;
    }

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const size = Math.max(48, Math.min(width, height) * 0.08);
    const charW = size * 0.55;
    const stepY = size * 1.35;
    const family = getComputedStyle(document.body).fontFamily;

    ctx.font = `${size}px ${family}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const radius = Math.hypot(width, height) / 2 + size * 2;
    const repeats = Math.ceil((radius * 2) / (charW * 4)) + 1;
    const rare = Math.random() < 0.0002; // 1 in 5,000
    const text = rare ? 'LOLOL'.repeat(repeats + 1) : 'L' + '00OL'.repeat(repeats);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(backdropAngle);

    for (let y = -radius; y <= radius; y += stepY) {
      const alpha = 0.06 + Math.random() * 0.07;
      ctx.fillStyle = `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
      ctx.fillText(text, -radius, y);
    }

    ctx.restore();
  }

  function showBackdrop() {
    const backdrop = document.getElementById('backdrop');
    if (backdrop) backdrop.classList.add('on');
  }

// autocomplete

  function completeCommand(token) {
    const names = Object.keys(COMMANDS).filter((name) => name.startsWith(token));
    if (!names.length) return token;

    const prefix = commonPrefix(names);
    return names.length === 1 ? prefix + ' ' : prefix;
  }

  function completePath(token) {
    const slash = token.lastIndexOf('/');
    const head = slash >= 0 ? token.slice(0, slash + 1) : '';
    const fragment = slash >= 0 ? token.slice(slash + 1) : token;

    const node = lookup(resolvePath(head || '.'));
    if (!isDir(node)) return token;

    // Use babelEntries for Babel nodes to get proper directory/file listings
    let entries;
    if (node[BABEL_NODE] === true) {
      entries = babelEntries(node);
    } else {
      entries = Object.keys(node).map((name) => ({ name, node: node[name], dir: isDir(node[name]) }));
    }

    const matches = entries
      .filter((e) => e.name.startsWith(fragment))
      .sort((a, b) => byName(a.name, b.name));

    if (!matches.length) return token;

    const prefix = commonPrefix(matches.map((e) => e.name));

    if (matches.length === 1) {
      return head + prefix + (matches[0].dir ? '/' : ' ');
    }

    return head + prefix;
  }

// input

  function completeInput() {
    const value = input.value;
    const space = value.lastIndexOf(' ');
    const completingPath = space !== -1;

    const token = completingPath ? value.slice(space + 1) : value;
    const completed = completingPath ? completePath(token) : completeCommand(token);

    input.value = value.slice(0, completingPath ? space + 1 : 0) + completed;
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function historyPrev() {
    if (!history.length) return;
    if (index === history.length) draft = input.value;
    if (index > 0) index--;

    input.value = history[index];
    input.setSelectionRange(input.value.length, input.value.length);
    scrollToBottom();
  }

  function historyNext() {
    if (!history.length) return;

    if (index < history.length - 1) {
      index++;
      input.value = history[index];
    } else {
      index = history.length;
      input.value = draft;
    }

    input.setSelectionRange(input.value.length, input.value.length);
    scrollToBottom();
  }

  function cancelLine() {
    if (yesStop) {
      yesStop();
      return;
    }

    // fullscreen programs exit on the real keys, so send one
    if (matrixRunning || stillAliveRunning || tetrisRunning || lifeRunning || fractalRunning) {
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true })
      );
      return;
    }

    write(
      `<span class="p">${promptText()}</span>${esc(input.value)}<span class="dim">^C</span>`
    );
    input.value = '';
    index = history.length;
    draft = '';
    scrollToBottom();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (window.__zerozero_is_404) {
      const value = input.value;
      input.value = '';
      const trimmed = value.trim();
      if (trimmed) {
        window.location.replace(`${currentOrigin()}/#${encodeURIComponent(trimmed)}`);
      }
      return;
    }

    // keep the typed command (and history) intact until the pending one finishes
    if (busy || modalRunning()) return;

    const value = input.value;
    input.value = '';

    if (value.trim()) history.push(value.trim());

    try {
      execute(value);
    } catch (error) {
      write(msg(`sh: ${value.trim().split(/\s+/)[0]}: command failed`));
    }

    index = history.length;
    draft = '';
  });

  input.addEventListener('keydown', (event) => {
    konami.push(event.key);
    konami = konami.slice(-10);

    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

    if (konami.join(',') === KONAMI.join(',')) {
      konami = [];
      setEpilogueFlag('konami');
      window.location.replace('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
      return;
    }

    if (event.key === 'PageUp') {
      event.preventDefault();
      scrollBy(Math.max(1, maxRows - 2));
    } else if (event.key === 'PageDown') {
      event.preventDefault();
      scrollBy(-Math.max(1, maxRows - 2));
    } else if (event.ctrlKey && event.key === 'Home') {
      event.preventDefault();
      scrollBy(rows.length);
    } else if (event.ctrlKey && event.key === 'End') {
      event.preventDefault();
      scrollToBottom();
    } else if (event.shiftKey && event.key === 'ArrowUp') {
      event.preventDefault();
      scrollBy(1);
    } else if (event.shiftKey && event.key === 'ArrowDown') {
      event.preventDefault();
      scrollBy(-1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      historyPrev();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      historyNext();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      completeInput();
    } else if (event.key === 'c' && event.ctrlKey) {
      event.preventDefault();
      cancelLine();
    } else if (event.key === 'l' && event.ctrlKey) {
      event.preventDefault();
      rows = [];
      offset = 0;
      render();
    }
  });

  const keybar = document.getElementById('keybar');

  if (keybar) {
    keybar.addEventListener('pointerdown', (event) => {
      const button = event.target.closest && event.target.closest('button[data-key]');
      if (!button) return;

      event.preventDefault();

      const key = button.dataset.key;
      if (key === 'tab') completeInput();
      else if (key === 'up') historyPrev();
      else if (key === 'down') historyNext();
      else if (key === 'ctrl-c') cancelLine();

      input.focus();
    });
  }

  input.addEventListener('input', () => {
    if (offset > 0) scrollToBottom();
  });

  document.querySelector('.terminal').addEventListener('wheel', (event) => {
    if (!rows.length) return;
    event.preventDefault();
    scrollBy(event.deltaY > 0 ? -3 : 3);
  }, { passive: false });

  document.querySelector('.terminal').addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const sel = window.getSelection();
    if (sel && sel.toString()) return;
    input.focus();
  });

  // pointer events, not touch events: every scroll rebuilds the rows, and a
  // touch keeps targeting the row that was just replaced
  let touchId = null;
  let touchStart = 0;
  let touchLines = 0;
  let touchScrolled = false;

  // one line per this many pixels of travel
  const TOUCH_STEP = 20;

  screen.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    if (snakeRunning || matrixRunning || tetrisRunning || lifeRunning || fractalRunning || saverOn || smashing) return;

    touchId = event.pointerId;
    touchStart = event.clientY;
    touchLines = 0;
    touchScrolled = false;
  });

  screen.addEventListener('pointermove', (event) => {
    if (event.pointerId !== touchId) return;

    // take the gesture over only once it is a drag, so taps still hit links
    if (!screen.hasPointerCapture(event.pointerId)) {
      if (Math.abs(event.clientY - touchStart) < 6) return;
      try {
        screen.setPointerCapture(event.pointerId);
      } catch {
        // the capture is an optimisation, not a requirement
      }
    }

    // count the whole swipe, not the last little movement
    const lines = Math.trunc((event.clientY - touchStart) / TOUCH_STEP);
    const delta = lines - touchLines;
    if (!delta) return;

    scrollBy(delta);
    touchLines = lines;
    touchScrolled = true;
  });

  const endTouch = (event, settle) => {
    if (event.pointerId !== touchId) return;

    if (settle) {
      const lines = Math.trunc((event.clientY - touchStart) / TOUCH_STEP);
      const delta = lines - touchLines;
      if (delta) {
        scrollBy(delta);
        touchLines = lines;
        touchScrolled = true;
      }
    }

    if (screen.hasPointerCapture(event.pointerId)) {
      screen.releasePointerCapture(event.pointerId);
    }
    touchId = null;
  };

  screen.addEventListener('pointerup', (event) => endTouch(event, true));
  screen.addEventListener('pointercancel', (event) => endTouch(event, false));

  // a swipe that happens to end on a link must not open it
  screen.addEventListener('click', (event) => {
    if (!touchScrolled) return;
    touchScrolled = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  window.addEventListener('resize', measure);
  window.addEventListener('resize', drawBackdrop);

  window.addEventListener('hashchange', () => {
    const command = hashCommand();
    if (command) execute(command, true);
  });

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => measure()).observe(screen);
  }

  // desktop only: mobile browsers report outer/inner sizes unreliably
  const mobileDevice =
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    window.innerWidth <= 700 ||
    /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(navigator.userAgent);

  let devtoolsOpen = false;
  let devtoolsBase = null;
  let devtoolsToast = null;
  const showDevtoolsToast = () => {
    if (!devtoolsToast) {
      devtoolsToast = document.createElement('div');
      devtoolsToast.textContent = 'no peeking.';
      devtoolsToast.style.cssText =
        'position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:12px;' +
        'text-align:center;background:#0b0b14;color:#a5b4fc;' +
        'font:14px/1.4 monospace;border-top:1px solid #6366f1;';
      document.body.appendChild(devtoolsToast);
    }
    devtoolsToast.style.display = 'block';
  };
  const hideDevtoolsToast = () => {
    if (devtoolsToast) devtoolsToast.style.display = 'none';
  };
  const setDevtools = (open) => {
    if (open === devtoolsOpen) return;
    devtoolsOpen = open;
    if (open) {
      console.log(
        '%c nothing to see here ',
        'background:#6366f1;color:#fff;padding:8px 16px;font-size:20px;font-weight:bold;border:2px solid #fff;'
      );
      showDevtoolsToast();
    } else {
      hideDevtoolsToast();
    }
  };
  const devtoolsCheck = () => {
    if (mobileDevice) return;
    const w = window.outerWidth - window.innerWidth;
    const h = window.outerHeight - window.innerHeight;
    if (devtoolsBase === null) {
      devtoolsBase = { w, h };
      return;
    }
    const wGrew = w - devtoolsBase.w > 50;
    const hGrew = h - devtoolsBase.h > 50;
    // both axes = not devtools
    setDevtools((wGrew || hGrew) && !(wGrew && hGrew));
  };
  devtoolsCheck();
  setInterval(devtoolsCheck, 500);

// throwable window

  const throwTerminal = document.querySelector('.terminal');
  const throwBar = document.querySelector('.titlebar');

  if (throwTerminal && throwBar) {
    const reduceThrow =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tPos = { x: 0, y: 0 };
    const tVel = { x: 0, y: 0 };
    let tRot = 0;
    let tFrame = 0;
    let tFlying = false;
    let tLast = 0;
    let tDrag = null;
    let tPrevX = 0;
    let tPrevY = 0;
    let tRotVel = 0;
    let tPrevVelX = 0;

    // straight is home: spring rot back to 0, kicks from sideways accel
    const stepThrowRot = (dt) => {
      tRotVel += -tRot * 0.014 * dt + (tVel.x - tPrevVelX) * 0.05;
      tPrevVelX = tVel.x;
      tRotVel *= Math.pow(0.9, dt);
      tRot += tRotVel * dt;
      if (tRot > 12) {
        tRot = 12;
        tRotVel = Math.min(0, tRotVel);
      } else if (tRot < -12) {
        tRot = -12;
        tRotVel = Math.max(0, tRotVel);
      }
    };

    const applyThrow = () => {
      throwTerminal.style.transform =
        `translate(${tPos.x}px, ${tPos.y}px) rotate(${tRot}deg)`;
    };

    const stopThrow = () => {
      tFlying = false;
      cancelAnimationFrame(tFrame);
    };

    const dragThrowTick = (now) => {
      if (!tDrag) return;
      const dt = Math.min(3, Math.max(0.1, (now - tLast) / 16.7 || 1));
      tLast = now;
      const kv = 1 - Math.exp(-0.35 * dt);
      tVel.x += ((tPos.x - tPrevX) / dt - tVel.x) * kv;
      tVel.y += ((tPos.y - tPrevY) / dt - tVel.y) * kv;
      tPrevX = tPos.x;
      tPrevY = tPos.y;
      stepThrowRot(dt);
      applyThrow();
      tFrame = requestAnimationFrame(dragThrowTick);
    };

    const bounceThrow = () => {
      const r = throwTerminal.getBoundingClientRect();
      if (throwTerminal.offsetWidth < window.innerWidth) {
        if (r.left < 0) {
          tPos.x += -r.left;
          tVel.x = Math.abs(tVel.x) * 0.9;
        } else if (r.right > window.innerWidth) {
          tPos.x -= r.right - window.innerWidth;
          tVel.x = -Math.abs(tVel.x) * 0.9;
        }
      }
      if (throwTerminal.offsetHeight < window.innerHeight) {
        if (r.top < 0) {
          tPos.y += -r.top;
          tVel.y = Math.abs(tVel.y) * 0.9;
        } else if (r.bottom > window.innerHeight) {
          tPos.y -= r.bottom - window.innerHeight;
          tVel.y = -Math.abs(tVel.y) * 0.9;
        }
      }
    };

    const throwInsidePos = () => {
      const r = throwTerminal.getBoundingClientRect();
      let x = tPos.x;
      let y = tPos.y;
      let outside = false;
      if (throwTerminal.offsetWidth < window.innerWidth) {
        if (r.left < 0) {
          x += -r.left;
          outside = true;
        } else if (r.right > window.innerWidth) {
          x -= r.right - window.innerWidth;
          outside = true;
        }
      }
      if (throwTerminal.offsetHeight < window.innerHeight) {
        if (r.top < 0) {
          y += -r.top;
          outside = true;
        } else if (r.bottom > window.innerHeight) {
          y -= r.bottom - window.innerHeight;
          outside = true;
        }
      }
      return outside ? { x, y } : null;
    };

    const glideInsideThrow = () => {
      const target = throwInsidePos();
      if (!target) return false;
      stopThrow();
      const fromX = tPos.x;
      const fromY = tPos.y;
      const t0 = performance.now();
      const dur = reduceThrow ? 0 : 650;
      tLast = t0;
      const stepIn = (now) => {
        if (tDrag) return;
        const dt = Math.min(3, Math.max(0.1, (now - tLast) / 16.7 || 1));
        tLast = now;
        const t = dur ? Math.min(1, (now - t0) / dur) : 1;
        const e = 1 - Math.pow(1 - t, 3);
        tPos.x = fromX + (target.x - fromX) * e;
        tPos.y = fromY + (target.y - fromY) * e;
        tVel.x = 0;
        tVel.y = 0;
        stepThrowRot(dt);
        applyThrow();
        if (t < 1) {
          tFrame = requestAnimationFrame(stepIn);
          return;
        }
        if (Math.abs(tRot) < 0.08 && Math.abs(tRotVel) < 0.02) {
          tRot = 0;
          tRotVel = 0;
          applyThrow();
          return;
        }
        tFrame = requestAnimationFrame(stepIn);
      };
      tFrame = requestAnimationFrame(stepIn);
      return true;
    };

    const flyThrow = (now) => {
      if (!tFlying) return;
      const dt = Math.min(3, Math.max(0.1, (now - tLast) / 16.7 || 1));
      tLast = now;
      tPos.x += tVel.x * dt;
      tPos.y += tVel.y * dt;
      const damp = Math.pow(0.985, dt);
      tVel.x *= damp;
      tVel.y *= damp;
      stepThrowRot(dt);
      bounceThrow();
      applyThrow();
      if (
        Math.hypot(tVel.x, tVel.y) < 0.35 &&
        Math.abs(tRot) < 0.08 &&
        Math.abs(tRotVel) < 0.02
      ) {
        tFlying = false;
        tRot = 0;
        tRotVel = 0;
        applyThrow();
        return;
      }
      tFrame = requestAnimationFrame(flyThrow);
    };

    const launchThrow = () => {
      const speed = Math.hypot(tVel.x, tVel.y);
      if (speed > 45) {
        tVel.x = (tVel.x / speed) * 45;
        tVel.y = (tVel.y / speed) * 45;
      }
      if (reduceThrow) {
        tVel.x = 0;
        tVel.y = 0;
        tRot = 0;
        tRotVel = 0;
        applyThrow();
        return;
      }
      tPrevVelX = tVel.x;
      tFlying = true;
      tLast = performance.now();
      cancelAnimationFrame(tFrame);
      tFrame = requestAnimationFrame(flyThrow);
    };

    const recenterThrow = () => {
      stopThrow();
      const fromX = tPos.x;
      const fromY = tPos.y;
      const fromR = tRot;
      const t0 = performance.now();
      const dur = reduceThrow ? 0 : 450;
      const step = (now) => {
        const t = dur ? Math.min(1, (now - t0) / dur) : 1;
        const e = 1 - Math.pow(1 - t, 3);
        tPos.x = fromX * (1 - e);
        tPos.y = fromY * (1 - e);
        tRot = fromR * (1 - e);
        applyThrow();
        if (t < 1) {
          tFrame = requestAnimationFrame(step);
        } else {
          tRotVel = 0;
          tPrevVelX = tVel.x;
        }
      };
      tFrame = requestAnimationFrame(step);
    };

    throwBar.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch' || window.innerWidth <= 700) return;
      stopThrow();
      event.preventDefault();
      try {
        throwBar.setPointerCapture(event.pointerId);
      } catch (e) {}
      tDrag = {
        id: event.pointerId,
        startX: event.clientX - tPos.x,
        startY: event.clientY - tPos.y
      };
      tVel.x = 0;
      tVel.y = 0;
      tRotVel = 0;
      tPrevVelX = 0;
      tPrevX = tPos.x;
      tPrevY = tPos.y;
      if (!reduceThrow) {
        tLast = performance.now();
        tFrame = requestAnimationFrame(dragThrowTick);
      }
      document.body.style.cursor = 'grabbing';
    });

    throwBar.addEventListener('pointermove', (event) => {
      if (!tDrag || event.pointerId !== tDrag.id) return;
      tPos.x = event.clientX - tDrag.startX;
      tPos.y = event.clientY - tDrag.startY;
      applyThrow();
    });

    const endThrowDrag = (event) => {
      if (!tDrag || event.pointerId !== tDrag.id) return;
      tDrag = null;
      document.body.style.cursor = '';
      if (!glideInsideThrow()) {
        bounceThrow();
        applyThrow();
        launchThrow();
      }
      if (event.pointerType !== 'touch') setTimeout(() => input.focus(), 0);
    };
    throwBar.addEventListener('pointerup', endThrowDrag);
    throwBar.addEventListener('pointercancel', endThrowDrag);

    throwBar.addEventListener('dblclick', (event) => {
      if (event.pointerType === 'touch' || window.innerWidth <= 700) return;
      event.preventDefault();
      recenterThrow();
    });

    window.addEventListener('resize', () => {
      stopThrow();
      if (!glideInsideThrow()) {
        bounceThrow();
        applyThrow();
      }
    });

    const gripTitle = throwBar.querySelector('.title');
    const syncGrip = () => {
      if (!gripTitle) return;
      throwBar.style.setProperty('--grip-half', `${gripTitle.offsetWidth / 2 + 14}px`);
    };
    syncGrip();
    window.addEventListener('resize', syncGrip);
    if (gripTitle && typeof MutationObserver !== 'undefined') {
      new MutationObserver(syncGrip).observe(gripTitle, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
  }

// boot eggs

  function bootEggs() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const month = now.getMonth() + 1;
    const date = now.getDate();
    const day = now.getDay(); // 0=Sun, 5=Fri
    const ua = navigator.userAgent;
    const width = window.innerWidth;
    const lines = [];

    // Friday the 13th
    if (day === 5 && date === 13) {
      lines.push('<span class="dim">beware the 13th</span>');
    }

    // Time-based
    if (h === 3 && m === 14) {
      lines.push('<span class="dim">3.14159265...</span>');
    } else if (h === 13 && m === 37) {
      lines.push('<span class="a">1337</span>');
    } else if (h === 0 && m === 0) {
      lines.push('<span class="dim">witching hour</span>');
    }

    // Date-based
    if (month === 2 && date === 29) {
      lines.push('<span class="a">leap day</span>');
    } else if (month === 4 && date === 1) {
      lines.push('<span class="dim">april fools!</span>');
    } else if (month === 12 && date === 25) {
      lines.push('<span class="a">merry xmas</span>');
    } else if (month === 10 && date === 31) {
      lines.push('<span class="dim">boo</span>');
    } else if (month === 12 && date === 31) {
      lines.push('<span class="dim">almost midnight</span>');
    } else if (month === 1 && date === 1) {
      lines.push('<span class="a">happy new year</span>');
    }

    // Device-based
    if (/bot|crawler|spider|crawling/i.test(ua)) {
      lines.push('<span class="dim">hi googlebot</span>');
    } else if (/iPad|tablet/i.test(ua)) {
      lines.push('<span class="dim">is that a tablet?</span>');
    } else if (/Mobile|Android/i.test(ua) && width < 320) {
      lines.push('<span class="dim">tiny screen you got there</span>');
    } else if (width > 2000) {
      const terminal = document.querySelector('.terminal');
      const avail = terminal ? Math.max(10, terminal.clientWidth - 40) : 400;
      const word = 'ultrawide';
      const stretched = word.split('').map((c) => c.repeat(5)).join('');
      const fit = Math.max(1, Math.floor(avail / charWidth));
      lines.push(`<span class="dim">${stretched.slice(0, fit)}</span>`);
    }

    return lines;
  }

  measure();
  drawBackdrop();
  syncPrompt();

  // persistent storage: welcome back on repeat visits
  let welcomeBack = false;
  try {
    const stored = parseInt(localStorage.getItem('zerozero.visits') || '0', 10);
    const visits = (Number.isFinite(stored) && stored > 0 ? stored : 0) + 1;
    localStorage.setItem('zerozero.visits', String(visits));
    welcomeBack = visits > 1;
  } catch {
    // localStorage unavailable: treat as first visit
  }

  loadEpilogueFlags();
  epilogueUnlocked = epilogueComplete();

  const initialCommand = hashCommand();
  const eggLines = bootEggs();

  const titleEl = document.querySelector('.title');
  const origTitle = titleEl ? titleEl.textContent : 'zerozero.lol';
  let titleQueue = [];
  if (eggLines.length) {
    titleQueue = eggLines.map((l) => l.replace(/<[^>]+>/g, ''));
  } else if (welcomeBack) {
    titleQueue = ['welcome back.'];
  }
  if (titleQueue.length && titleEl) {
    let idx = 0;
    titleEl.textContent = titleQueue[0];
    const eggTimer = setInterval(() => {
      idx++;
      if (idx >= titleQueue.length) {
        clearInterval(eggTimer);
        titleEl.textContent = origTitle;
      } else {
        titleEl.textContent = titleQueue[idx];
      }
    }, 2500);
  }

  if (window.__zerozero_is_404) {
    write(
      '4  4  000  4  4',
      '4  4 0  00 4  4',
      '4444 0 0 0 4444',
      '   4 00  0    4',
      '   4  000     4',
      '',
      `<span class="p">${promptText()}</span>`
    );
  } else if (initialCommand) {
    write(`<span class="p">${promptText()}</span>${esc(initialCommand)}`);
    setTimeout(() => execute(initialCommand, true), 1500);
  } else if (epilogueUnlocked) {
    showEpilogue();
  } else {
    write(`<span class="p">${promptText()}</span>help`, COMMANDS.help());
  }

  input.focus();

  // caps lock: everything on the site becomes uppercase
  let capsLock = false;
  function applyCaps() {
    document.documentElement.classList.toggle('caps-lock', capsLock);
  }
  window.addEventListener('keydown', (event) => {
    if (event.key === 'CapsLock') capsLock = !capsLock;
    else capsLock = event.getModifierState('CapsLock');
    applyCaps();
  });

  // title eggs: low battery, offline
  const baseTitle = document.title;
  const titleState = { battery: null, offline: null };
  function updateTitle() {
    let t = null;
    if (titleState.offline) t = 'offline.';
    else if (titleState.battery) t = titleState.battery;
    document.title = t || baseTitle;
  }

  if (!navigator.onLine) titleState.offline = true;
  window.addEventListener('offline', () => {
    titleState.offline = true;
    updateTitle();
  });
  window.addEventListener('online', () => {
    titleState.offline = false;
    updateTitle();
  });
  updateTitle();

  if ('getBattery' in navigator) {
    navigator.getBattery().then((battery) => {
      function batteryCheck() {
        titleState.battery =
          !battery.charging && battery.level <= 0.10 ? 'WARNING: low battery' : null;
        updateTitle();
      }
      battery.addEventListener('levelchange', batteryCheck);
      battery.addEventListener('chargingchange', batteryCheck);
      batteryCheck();
    }).catch(() => {});
  }

// printing: silent — only the art reaches the paper

  const reduceMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bootOverlay = document.getElementById('crt');

  if (reduceMotion || !bootOverlay) {
    showBackdrop();
  } else {
    bootOverlay.addEventListener('animationend', (event) => {
      if (event.target !== bootOverlay) return;
      bootOverlay.remove();
      showBackdrop();
    });

    setTimeout(showBackdrop, 1500);
  }

  // drop the boot fade class so replays can run it again
  setTimeout(() => {
    const term = document.querySelector('.terminal');
    if (term) term.classList.remove('crt-in');
  }, 1300);
})();

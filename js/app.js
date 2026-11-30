/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/* Akshara — Telugu Font Studio */
(function () {
  'use strict';

  const FONTS = window.TELUGU_FONTS;
  const PRESETS = window.STYLE_PRESETS;
  const { transliterate, CHEATSHEET } = window.Transliterator;
  const { render } = window.TextRenderer;
  const STORE_KEY = 'akshara:v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------------------------------------------------------- state */
  const DEFAULT_STYLE = {
    size: 56, weight: 400, align: 'center', lineHeight: 1.35, letterSpacing: 0, padding: 40,
    text:   { type: 'solid', c1: '#111111', c2: '#ffd36b', angle: 90 },
    bg:     { type: 'solid', c1: '#ffffff', c2: '#f1f1f1', angle: 135 },
    shadow: { on: false, color: '#000000', blur: 12, x: 0, y: 5 },
    stroke: { on: false, color: '#111111', width: 3 },
    preset: 'classic',
  };
  // Bump when DEFAULT_STYLE changes so everyone gets the new default once.
  const STYLE_VERSION = 2;

  const SAMPLES = {
    telugu: window.SAMPLE_TEXTS,
    phonetic: ['namaskaaram', 'SubhOdayam', 'telugu bhaasha tiyyadanam', 'sankraanti SubhAkAMkShalu', 'dIpAvaLi SubhAkAMkShalu', 'janmadina SubhAkAMkShalu', 'amma prEma', 'jai telugu talli'],
    translate: ['Good morning', 'Happy birthday', 'Happy Diwali', 'I love my mother', 'Welcome to our home', 'Thank you very much'],
  };

  const PLACEHOLDERS = {
    telugu: 'ఇక్కడ తెలుగులో టైప్ చేయండి లేదా పేస్ట్ చేయండి…',
    phonetic: 'Type Telugu sounds in English letters, e.g. namaskaaram, SubhOdayam, telugu',
    translate: 'Type an English sentence, e.g. Good morning, have a nice day',
  };

  const S = {
    mode: 'telugu',
    inputs: { telugu: 'నమస్కారం', phonetic: '', translate: '' },
    text: 'నమస్కారం',
    style: clone(DEFAULT_STYLE),
    favs: [],
    cat: 'All',
    q: '',
    sort: 'default',
    theme: null,
    exp: { format: 'png', scale: 2, canvas: 'auto' },
  };

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved) {
        const keepStyle = saved.styleVersion === STYLE_VERSION;
        Object.assign(S, saved, { style: keepStyle ? deepMerge(clone(DEFAULT_STYLE), saved.style || {}) : clone(DEFAULT_STYLE) });
        S.inputs = Object.assign({ telugu: '', phonetic: '', translate: '' }, saved.inputs || {});
      }
    } catch (e) { /* storage unavailable */ }

    // Shared design link: #d=<base64url json>
    const m = location.hash.match(/^#d=(.+)$/);
    if (m) {
      try {
        const d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
        if (d.t) { S.text = d.t; S.mode = 'telugu'; S.inputs.telugu = d.t; }
        if (d.s) S.style = deepMerge(clone(DEFAULT_STYLE), d.s);
        if (d.f) S.openFont = d.f;
        history.replaceState(null, '', location.pathname + location.search);
      } catch (e) { /* bad link */ }
    }
  }

  let saveTimer;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        const { mode, inputs, text, style, favs, cat, sort, theme, exp } = S;
        localStorage.setItem(STORE_KEY, JSON.stringify({ mode, inputs, text, style, favs, cat, sort, theme, exp, styleVersion: STYLE_VERSION }));
      } catch (e) { /* ignore */ }
    }, 250);
  }

  function deepMerge(a, b) {
    for (const k of Object.keys(b)) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) a[k] = deepMerge(a[k] || {}, b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  const getPath = (o, p) => p.split('.').reduce((x, k) => (x == null ? x : x[k]), o);
  function setPath(o, p, v) {
    const ks = p.split('.'); const last = ks.pop();
    ks.reduce((x, k) => (x[k] = x[k] || {}), o)[last] = v;
  }

  /* ---------------------------------------------------------------- font loading */
  const linkPromises = new Map();
  const fontFailed = new Set();

  function ensureFontCSS(font) {
    if (linkPromises.has(font.id)) return linkPromises.get(font.id);
    const p = font.local ? loadLocalFont(font) : new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = font.url;
      link.onload = () => resolve(true);
      link.onerror = () => resolve(false);
      document.head.appendChild(link);
      setTimeout(() => resolve(false), 12000);
    });
    linkPromises.set(font.id, p);
    return p;
  }

  // Fonts bundled with the app (fonts/*.ttf) are registered with the FontFace API.
  async function loadLocalFont(font) {
    if (!window.FontFace) return false;
    try {
      const face = new FontFace(font.name, `url("${font.local}")`, { weight: '400', style: 'normal', display: 'swap' });
      await face.load();
      document.fonts.add(face);
      return true;
    } catch (e) { return false; }
  }

  async function ensureFont(font, text) {
    const ok = await ensureFontCSS(font);
    const spec = `${S.style.weight} 40px ${font.css}`;
    if (ok) {
      try { await document.fonts.load(spec, text || 'అ'); } catch (e) { /* ignore */ }
    }
    let loaded = false;
    try { loaded = ok && document.fonts.check(spec, 'అ'); } catch (e) { loaded = ok; }
    if (!loaded) fontFailed.add(font.id); else fontFailed.delete(font.id);
    return loaded;
  }

  /* ---------------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------------------------------------------------------------- composer */
  const input = $('#input');

  function setMode(mode) {
    // carry the current Telugu text into the Telugu editor when switching to it
    if (mode === 'telugu' && S.mode !== 'telugu') S.inputs.telugu = S.text;
    S.mode = mode;
    $$('#modeTabs [data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
    input.value = S.inputs[mode] || '';
    input.placeholder = PLACEHOLDERS[mode];
    input.lang = mode === 'telugu' ? 'te' : 'en';
    $('#converted').hidden = mode === 'telugu';
    $('#convertedLabel').textContent = mode === 'phonetic' ? 'Telugu (as you type)' : 'Telugu translation';
    $('#convertedStatus').textContent = '';
    renderSamples();
    if (S.inputs[mode]) onInput(false);
    updateConverted();
    autosize();
    save();
  }

  function renderSamples() {
    const box = $('#samples');
    box.innerHTML = '';
    for (const s of SAMPLES[S.mode]) {
      const b = document.createElement('button');
      b.className = 'chip sample';
      b.textContent = s;
      if (S.mode !== 'translate') b.lang = S.mode === 'telugu' ? 'te' : 'en';
      b.onclick = () => { input.value = s; onInput(true); input.focus(); };
      box.appendChild(b);
    }
  }

  let tTimer, tSeq = 0;
  function onInput(immediate) {
    const v = input.value;
    S.inputs[S.mode] = v;
    $('#charCount').textContent = [...v].length;
    if (S.mode === 'telugu') setText(v);
    else if (S.mode === 'phonetic') setText(transliterate(v));
    else {
      clearTimeout(tTimer);
      if (!v.trim()) { setText(''); $('#convertedStatus').textContent = ''; return; }
      $('#convertedStatus').textContent = 'Translating…';
      tTimer = setTimeout(() => translate(v), immediate ? 0 : 700);
    }
    autosize();
    save();
  }

  async function translate(q) {
    const seq = ++tSeq;
    const status = $('#convertedStatus');
    let src = q.trim();
    if (src.length > 480) { src = src.slice(0, 480); toast('Only the first 480 characters are translated'); }
    try {
      const url = 'https://api.mymemory.translated.net/get?langpair=en|te&q=' + encodeURIComponent(src);
      const res = await fetch(url);
      const j = await res.json();
      if (seq !== tSeq) return;
      if (j.responseStatus !== 200 && j.responseStatus !== '200') throw new Error(j.responseDetails || 'error');
      const tmp = document.createElement('textarea');
      tmp.innerHTML = j.responseData.translatedText;
      setText(tmp.value);
      status.textContent = 'via MyMemory';
    } catch (e) {
      if (seq !== tSeq) return;
      status.textContent = 'Translation service unavailable. Check your connection or try the Phonetic tab.';
    }
  }

  function setText(t) {
    S.text = t;
    updateConverted();
    invalidateAll();
    if (studio.open) scheduleStudio();
    save();
  }

  function updateConverted() {
    $('#convertedText').textContent = S.text || '—';
  }

  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight + 2, 260) + 'px';
  }

  async function copyText(t) {
    if (!t) return toast('Nothing to copy');
    try { await navigator.clipboard.writeText(t); toast('Telugu text copied'); }
    catch (e) { toast('Copy failed, please select and copy manually'); }
  }

  /* ---------------------------------------------------------------- style panel */
  const panel = $('#stylePanel');

  function renderPresets() {
    const box = $('#presets');
    box.innerHTML = '';
    for (const p of PRESETS) {
      const b = document.createElement('button');
      b.className = 'preset';
      b.dataset.id = p.id;
      b.title = p.name;
      const bg = p.bg.type === 'gradient' ? `linear-gradient(${p.bg.angle}deg, ${p.bg.c1}, ${p.bg.c2})`
        : p.bg.type === 'none' ? 'var(--checker)' : p.bg.c1;
      const fg = p.text.type === 'gradient' ? `linear-gradient(${p.text.angle}deg, ${p.text.c1}, ${p.text.c2})` : p.text.c1;
      b.innerHTML = `<span class="pv" style="background:${bg}"><b style="${p.text.type === 'gradient'
        ? `background:${fg};-webkit-background-clip:text;background-clip:text;color:transparent`
        : `color:${fg}`};${p.stroke.on ? `-webkit-text-stroke:1px ${p.stroke.color}` : ''}">అ</b></span><small>${p.name}</small>`;
      b.onclick = () => applyPreset(p);
      box.appendChild(b);
    }
  }

  function applyPreset(p) {
    const keep = { size: S.style.size, weight: S.style.weight, align: S.style.align, lineHeight: S.style.lineHeight, letterSpacing: S.style.letterSpacing, padding: S.style.padding };
    const base = clone(DEFAULT_STYLE);
    S.style = deepMerge(deepMerge(base, keep), clone({ text: p.text, bg: p.bg, shadow: p.shadow, stroke: p.stroke }));
    S.style.preset = p.id;
    syncControls();
    styleChanged(false);
  }

  function randomStyle() {
    const h = Math.floor(Math.random() * 360);
    const dark = Math.random() > 0.4;
    const hsl = (hh, s, l) => hslToHex((hh + 360) % 360, s, l);
    const style = S.style;
    if (dark) {
      style.bg = { type: 'gradient', c1: hsl(h, 65, 12), c2: hsl(h + 40, 60, 24), angle: [135, 160, 180, 45][Math.floor(Math.random() * 4)] };
      style.text = Math.random() > 0.5
        ? { type: 'gradient', c1: hsl(h + 170, 95, 78), c2: hsl(h + 220, 90, 62), angle: 90 }
        : { type: 'solid', c1: hsl(h + 180, 90, 80), c2: style.text.c2, angle: 90 };
      style.shadow = Math.random() > 0.5
        ? { on: true, color: style.text.c1, blur: 22, x: 0, y: 0 }
        : { on: true, color: '#000000', blur: 14, x: 0, y: 6 };
    } else {
      style.bg = Math.random() > 0.5
        ? { type: 'solid', c1: hsl(h, 70, 94), c2: style.bg.c2, angle: 135 }
        : { type: 'gradient', c1: hsl(h, 80, 92), c2: hsl(h + 50, 80, 85), angle: 135 };
      style.text = { type: Math.random() > 0.5 ? 'gradient' : 'solid', c1: hsl(h + 200, 75, 32), c2: hsl(h + 250, 70, 45), angle: 90 };
      style.shadow = { on: Math.random() > 0.5, color: hsl(h, 60, 75), blur: 0, x: 3, y: 4 };
    }
    style.stroke.on = false;
    style.preset = null;
    syncControls();
    styleChanged(false);
  }

  function hslToHex(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }

  function bindControls() {
    $$('[data-bind]', panel).forEach((el) => {
      const path = el.dataset.bind;
      if (el.classList.contains('seg')) {
        $$('button', el).forEach((b) => b.addEventListener('click', () => {
          setPath(S.style, path, b.dataset.val);
          S.style.preset = null;
          syncControls(); styleChanged();
        }));
        return;
      }
      const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, () => {
        let v = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'range' || path === 'weight') v = Number(v);
        setPath(S.style, path, v);
        if (path !== 'size' && path !== 'padding') S.style.preset = null;
        syncControls(); styleChanged();
      });
    });
    $$('[data-swap]', panel).forEach((b) => b.addEventListener('click', () => {
      const o = S.style[b.dataset.swap];
      [o.c1, o.c2] = [o.c2, o.c1];
      syncControls(); styleChanged();
    }));
  }

  function syncControls() {
    $$('[data-bind]', panel).forEach((el) => {
      const v = getPath(S.style, el.dataset.bind);
      if (el.classList.contains('seg')) {
        $$('button', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === String(v))));
      } else if (el.type === 'checkbox') el.checked = !!v;
      else if (document.activeElement !== el || el.type !== 'range') el.value = v;
      if (el.type === 'range') el.style.setProperty('--p', ((v - el.min) / (el.max - el.min) * 100) + '%');
      const out = el.closest('.range') && $('output', el.closest('.range'));
      if (out) out.textContent = v;
      if (el.type === 'color') {
        const span = el.nextElementSibling;
        if (span) span.dataset.hex = String(v).toUpperCase();
      }
    });
    $$('[data-show]', panel).forEach((el) => {
      const expr = el.dataset.show;
      const neg = expr.includes('!=');
      const [path, val] = expr.split(neg ? '!=' : '=');
      const cur = String(getPath(S.style, path));
      el.hidden = neg ? cur === val : cur !== val;
    });
    $$('#presets .preset').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === S.style.preset)));
  }

  function styleChanged() {
    invalidateAll();
    if (studio.open) scheduleStudio();
    save();
  }

  /* ---------------------------------------------------------------- gallery */
  const grid = $('#grid');
  const cards = new Map();  // id → {el, canvas, font}
  const visible = new Set();
  const dirty = new Set();
  let raf = 0;

  function buildGallery() {
    const cats = ['All', 'Display', 'Script', 'Sans', 'Serif', 'Favourites'];
    const chips = $('#catChips');
    for (const c of cats) {
      const b = document.createElement('button');
      b.className = 'chip';
      b.dataset.cat = c;
      b.innerHTML = c === 'Favourites' ? '<svg><use href="#i-heart"/></svg> Favourites' : c;
      b.onclick = () => { S.cat = c; applyFilter(); save(); };
      chips.appendChild(b);
    }

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const id = e.target.dataset.id;
        if (e.isIntersecting) { visible.add(id); dirty.add(id); }
        else visible.delete(id);
      }
      schedule();
    }, { rootMargin: '300px 0px' });

    for (const font of FONTS) {
      const el = document.createElement('article');
      el.className = 'font-card loading';
      el.dataset.id = font.id;
      el.innerHTML = `
        <button class="fc-stage" aria-label="Open ${font.name} in studio"><canvas role="img" aria-label="Preview in ${font.name}"></canvas><span class="fc-open"><svg><use href="#i-expand"/></svg></span></button>
        <div class="fc-downloads">
          <button class="dl-btn act-png" title="Download PNG image with background">PNG</button>
          <button class="dl-btn act-transparent" title="Download PNG image with transparent background">Transparent</button>
          <a class="dl-btn act-font" href="${font.ttf}" target="_blank" rel="noopener" title="Download the ${font.name} font file (.ttf)">Font</a>
        </div>
        <footer>
          <div class="fc-meta"><h3>${font.name}</h3><span class="tag tag-${font.cat.toLowerCase()}">${font.cat}</span><span class="fc-warn" hidden title="Font didn't load, so this preview uses your system Telugu font">offline</span></div>
          <div class="fc-actions">
            <button class="icon-btn sm fav" title="Favourite" aria-label="Favourite ${font.name}"><svg><use href="#i-heart"/></svg></button>
            <button class="icon-btn sm act-copy" title="Copy image" aria-label="Copy image"><svg><use href="#i-image"/></svg></button>
          </div>
        </footer>`;
      const canvas = $('canvas', el);
      $('.fc-stage', el).onclick = () => openStudio(font.id);
      $('.fav', el).onclick = () => toggleFav(font.id);
      $('.act-png', el).onclick = () => quickExport(font, 'png');
      $('.act-transparent', el).onclick = () => quickExport(font, 'transparent');
      $('.act-font', el).onclick = (e) => downloadFont(font, e);
      $('.act-copy', el).onclick = () => quickExport(font, 'copy');
      cards.set(font.id, { el, canvas, font });
      grid.appendChild(el);
      io.observe(el);
    }

    new ResizeObserver(() => invalidateAll()).observe(grid);
    applyFilter();
    syncFavs();
  }

  function applyFilter() {
    const q = S.q.trim().toLowerCase();
    let list = FONTS.filter((f) => {
      if (S.cat === 'Favourites' && !S.favs.includes(f.id)) return false;
      if (S.cat !== 'All' && S.cat !== 'Favourites' && f.cat !== S.cat) return false;
      if (q && !(f.name.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q) || f.note.toLowerCase().includes(q))) return false;
      return true;
    });
    if (S.sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (S.sort === 'fav') list = [...list].sort((a, b) => (S.favs.includes(b.id) - S.favs.includes(a.id)) || a.order - b.order);
    const shown = new Set(list.map((f) => f.id));
    for (const [id, c] of cards) c.el.hidden = !shown.has(id);
    list.forEach((f) => grid.appendChild(cards.get(f.id).el));
    $('#fontCount').textContent = `${list.length} font${list.length === 1 ? '' : 's'}`;
    $('#emptyState').hidden = list.length > 0;
    $$('#catChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === S.cat)));
    $('#sort').value = S.sort;
    invalidateAll();
  }

  function toggleFav(id) {
    const i = S.favs.indexOf(id);
    if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id);
    syncFavs();
    if (S.cat === 'Favourites' || S.sort === 'fav') applyFilter();
    toast(i >= 0 ? 'Removed from favourites' : 'Added to favourites');
    save();
  }

  function syncFavs() {
    for (const [id, c] of cards) $('.fav', c.el).classList.toggle('on', S.favs.includes(id));
    if (studio.open) $('#stFav').classList.toggle('on', S.favs.includes(studioFont().id));
  }

  function invalidateAll() {
    for (const id of cards.keys()) dirty.add(id);
    schedule();
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(flush);
  }

  function flush() {
    raf = 0;
    for (const id of visible) {
      if (!dirty.has(id)) continue;
      dirty.delete(id);
      drawCard(cards.get(id));
    }
  }

  const drawSeq = new Map();
  async function drawCard(card) {
    const seq = (drawSeq.get(card.font.id) || 0) + 1;
    drawSeq.set(card.font.id, seq);
    const loaded = await ensureFont(card.font, S.text);
    if (drawSeq.get(card.font.id) !== seq) return;   // newer draw queued
    const stage = $('.fc-stage', card.el);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = stage.clientWidth || 300;
    const pad = Math.max(16, Math.min(S.style.padding, 36));
    const opts = { text: S.text, font: card.font, style: S.style, scale: dpr, width: Math.round(cssW * dpr), padding: pad };
    const r = render(card.canvas, opts);
    const minH = Math.round(150 * dpr);
    if (r.height < minH) render(card.canvas, Object.assign(opts, { height: minH }));  // fill the preview box
    card.canvas.style.height = (card.canvas.height / dpr) + 'px';
    card.el.classList.remove('loading');
    card.el.classList.toggle('transparent', S.style.bg.type === 'none');
    $('.fc-warn', card.el).hidden = loaded;
  }

  /* ---------------------------------------------------------------- export */
  function exportOptions(font, over = {}) {
    const fmt = over.format || S.exp.format;
    const style = over.transparent ? Object.assign(clone(S.style), { bg: Object.assign(clone(S.style.bg), { type: 'none' }) }) : S.style;
    const o = { text: S.text, font, style, opaque: fmt === 'jpeg' };
    if (S.exp.canvas === 'auto') {
      o.scale = S.exp.scale;
      o.maxWidth = 1100;
    } else {
      const [w, h] = S.exp.canvas.split('x').map(Number);
      o.width = w; o.height = h;
      o.scale = 1;
      o.sizeFactor = w / 520;
      o.padding = Math.max(S.style.padding, 48) * (w / 720);
    }
    return o;
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((res) => canvas.toBlob(res, type, quality));
  }

  async function makeImage(font, forceType, transparent) {
    await ensureFont(font, S.text);
    const c = document.createElement('canvas');
    render(c, exportOptions(font, { format: forceType, transparent }));
    const type = 'image/' + (forceType || S.exp.format);
    const blob = await canvasToBlob(c, type, 0.95);
    return { blob, canvas: c, type };
  }

  function fileName(font, type, suffix = '') {
    const ext = type.split('/')[1].replace('jpeg', 'jpg');
    return `akshara-${font.id}${suffix}-${Date.now().toString(36)}.${ext}`;
  }

  // When hosted as a Claude artifact, downloads go through the host's save API.
  let hostDownloads = null;
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('downloads').then((d) => { hostDownloads = d; }).catch(() => {});
  }

  async function downloadBlob(blob, name) {
    if (hostDownloads) {
      try { await hostDownloads.save({ filename: name, data: blob }); return true; }
      catch (e) { if (!e || e.code !== 'declined') toast('Download isn’t available here'); return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  }

  async function quickExport(font, action) {
    try {
      if (action === 'download') {
        const { blob, type } = await makeImage(font);
        if (await downloadBlob(blob, fileName(font, type))) toast(`Downloaded ${font.name} image`);
      } else if (action === 'png' || action === 'transparent') {
        const t = action === 'transparent';
        const { blob, type } = await makeImage(font, 'png', t);
        if (await downloadBlob(blob, fileName(font, type, t ? '-transparent' : ''))) toast(`Downloaded ${font.name} ${t ? 'transparent PNG' : 'PNG'}`);
      } else if (action === 'copy') {
        await copyImage(font);
      }
    } catch (e) { console.error(e); toast('Something went wrong while making the image'); }
  }

  // "Font" button: download the .ttf file. Falls back to opening the file link.
  async function downloadFont(font, e) {
    if (hostDownloads && !font.local) return;            // inside Claude: let the link open the file
    if (e) e.preventDefault();
    try {
      const res = await fetch(font.ttf);
      if (!res.ok) throw new Error(res.status);
      const blob = await res.blob();
      if (await downloadBlob(blob, font.fileName)) toast(`Downloaded ${font.fileName}`);
    } catch (err) {
      const a = document.createElement('a');
      a.href = font.ttf; a.target = '_blank'; a.rel = 'noopener';
      document.body.appendChild(a); a.click(); a.remove();
    }
  }

  async function copyImage(font) {
    if (!navigator.clipboard || !window.ClipboardItem) return toast('Your browser can’t copy images. Use Download instead.');
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': makeImage(font, 'png').then((r) => r.blob) })]);
      toast('Image copied, ready to paste');
    } catch (e) { toast('Couldn’t copy the image. Use Download instead.'); }
  }

  async function shareImage(font) {
    try {
      const { blob, type } = await makeImage(font);
      const file = new File([blob], fileName(font, type), { type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Telugu text by Akshara', text: S.text });
      } else {
        if (await downloadBlob(blob, file.name)) toast('Sharing isn’t supported here, so the image was downloaded');
      }
    } catch (e) { if (e && e.name !== 'AbortError') toast('Share cancelled'); }
  }

  /* ---------------------------------------------------------------- studio */
  const studio = $('#studio');
  let stFontId = FONTS[0].id;
  let stRaf = 0;
  const studioFont = () => FONTS.find((f) => f.id === stFontId) || FONTS[0];

  function buildStudio() {
    const sel = $('#stFont');
    for (const cat of ['Display', 'Script', 'Sans', 'Serif']) {
      const g = document.createElement('optgroup');
      g.label = cat;
      FONTS.filter((f) => f.cat === cat).forEach((f) => g.appendChild(new Option(f.name, f.id)));
      sel.appendChild(g);
    }
    sel.onchange = () => { stFontId = sel.value; refreshStudio(); };
    $('#stPrev').onclick = () => stepFont(-1);
    $('#stNext').onclick = () => stepFont(1);
    $('#stClose').onclick = () => studio.close();
    $('#stFav').onclick = () => toggleFav(stFontId);
    $('#stDownload').onclick = () => quickExport(studioFont(), 'download');
    $('#stCopyImg').onclick = () => copyImage(studioFont());
    $('#stShare').onclick = () => shareImage(studioFont());
    $('#stCopyText').onclick = () => copyText(S.text);
    $('#stTransparent').onclick = () => quickExport(studioFont(), 'transparent');
    $('#stGetFont').onclick = (e) => downloadFont(studioFont(), e);
    $('#stText').addEventListener('input', (e) => {
      if (S.mode !== 'telugu') setMode('telugu');
      input.value = e.target.value;
      onInput(true);
    });

    const fmt = $('#stFormat'), scl = $('#stScale'), cs = $('#stCanvasSize');
    fmt.value = S.exp.format; scl.value = String(S.exp.scale); cs.value = S.exp.canvas;
    fmt.onchange = () => { S.exp.format = fmt.value; scheduleStudio(); save(); };
    scl.onchange = () => { S.exp.scale = Number(scl.value); scheduleStudio(); save(); };
    cs.onchange = () => { S.exp.canvas = cs.value; scl.disabled = cs.value !== 'auto'; scheduleStudio(); save(); };
    scl.disabled = S.exp.canvas !== 'auto';

    studio.addEventListener('close', () => {
      // put the style panel back in the page
      $('.layout').insertBefore(panel, $('.main-col'));
      panel.classList.remove('in-studio');
      document.body.classList.remove('studio-open');
    });
    studio.addEventListener('click', (e) => { if (e.target === studio) studio.close(); });
  }

  function stepFont(d) {
    const order = [...$('#stFont').options].map((o) => o.value);
    const i = order.indexOf(stFontId);
    stFontId = order[(i + d + order.length) % order.length];
    refreshStudio();
  }

  function openStudio(id) {
    stFontId = id;
    closePanel();
    $('#studioPanelSlot').appendChild(panel);
    panel.classList.add('in-studio');
    document.body.classList.add('studio-open');
    if (!studio.open) studio.showModal();
    refreshStudio();
  }

  function refreshStudio() {
    const f = studioFont();
    $('#stFont').value = f.id;
    if (document.activeElement !== $('#stText')) $('#stText').value = S.text;
    $('#stFav').classList.toggle('on', S.favs.includes(f.id));
    $('#stGetFont').href = f.ttf;
    $('#stGetFont span').textContent = `Font (${f.fileName})`;
    $('#stFontNote').textContent = `${f.cat} · ${f.note}`;
    scheduleStudio();
  }

  function scheduleStudio() {
    if (stRaf) return;
    stRaf = requestAnimationFrame(async () => {
      stRaf = 0;
      const f = studioFont();
      const loaded = await ensureFont(f, S.text);
      const c = $('#stCanvas');
      const r = render(c, exportOptions(f));
      $('#stDims').textContent = `${r.width} × ${r.height} px${loaded ? '' : ' · font offline, using system font'}`;
      c.parentElement.classList.toggle('checker', S.style.bg.type === 'none' && S.exp.format !== 'jpeg');
    });
  }

  /* ---------------------------------------------------------------- mobile panel */
  function openPanel() { panel.classList.add('open'); $('#scrim').hidden = false; }
  function closePanel() { panel.classList.remove('open'); $('#scrim').hidden = true; }

  /* ---------------------------------------------------------------- theme / install / share link */
  function applyTheme() {
    const t = S.theme || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]').content = t === 'light' ? '#f7f5fb' : '#0f0c1d';
  }

  function shareLink() {
    const data = { t: S.text, s: S.style };
    if (studio.open) data.f = stFontId;
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(data)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const url = location.origin + location.pathname + '#d=' + b64;
    navigator.clipboard.writeText(url).then(() => toast('Design link copied'), () => prompt('Copy this link:', url));
  }

  let deferredInstall = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstall = e;
    $('#btnInstall').hidden = false;
  });

  /* ---------------------------------------------------------------- help */
  function buildHelp() {
    const t = $('#cheat');
    t.innerHTML = CHEATSHEET.map(([h, row]) => `<tr><th>${h}</th><td lang="te">${row.split(' · ').map((x) => `<span>${x.replace(/^(\S+)/, '<code>$1</code>')}</span>`).join('')}</td></tr>`).join('');
    $('#btnHelp').onclick = () => $('#help').showModal();
    $('#helpClose').onclick = () => $('#help').close();
    $('#help').addEventListener('click', (e) => { if (e.target.id === 'help') e.target.close(); });
  }

  /* ---------------------------------------------------------------- init */
  function init() {
    load();
    applyTheme();
    renderPresets();
    bindControls();
    syncControls();
    buildGallery();
    buildStudio();
    buildHelp();

    $$('#modeTabs [data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    input.addEventListener('input', () => onInput(false));
    $('#btnClear').onclick = () => { input.value = ''; onInput(true); input.focus(); };
    $('#btnCopyText').onclick = () => copyText(S.text);
    $('#search').addEventListener('input', (e) => { S.q = e.target.value; applyFilter(); });
    $('#sort').addEventListener('change', (e) => { S.sort = e.target.value; applyFilter(); save(); });
    $('#btnReset').onclick = () => { S.style = clone(DEFAULT_STYLE); syncControls(); styleChanged(); toast('Style reset'); };
    $('#btnRandom').onclick = randomStyle;
    $('#btnOpenPanel').onclick = openPanel;
    $('#btnClosePanel').onclick = closePanel;
    $('#scrim').onclick = closePanel;
    $('#btnTheme').onclick = () => {
      S.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(); save();
    };
    $('#btnShareLink').onclick = shareLink;
    $('#btnInstall').onclick = async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice;
      deferredInstall = null;
      $('#btnInstall').hidden = true;
    };

    document.addEventListener('keydown', (e) => {
      const tag = (e.target.tagName || '').toLowerCase();
      const typing = tag === 'textarea' || (tag === 'input' && !['range', 'checkbox', 'color'].includes(e.target.type)) || tag === 'select';
      if (e.key === '/' && !typing && !studio.open) { e.preventDefault(); $('#search').focus(); }
      if (studio.open && !typing && tag !== 'input') {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepFont(-1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepFont(1); }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        quickExport(studio.open ? studioFont() : FONTS.find((f) => cards.get(f.id) && !cards.get(f.id).el.hidden) || FONTS[0], 'download');
      }
    });

    setMode(S.mode);
    if (S.mode === 'telugu' && !input.value) { input.value = S.text; S.inputs.telugu = S.text; }
    $('#charCount').textContent = [...input.value].length;
    autosize();

    if (S.openFont && FONTS.some((f) => f.id === S.openFont)) openStudio(S.openFont);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // redraw once web fonts finish loading
    document.fonts && document.fonts.ready.then(invalidateAll);
  }

  init();
})();

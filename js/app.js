/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/* Akshara — Telugu Font Studio */
(function () {
  'use strict';

  const FONTS = window.TELUGU_FONTS;
  const PRESETS = window.STYLE_PRESETS;
  const TL = window.Transliterator;
  const { transliterate } = TL;
  const { render } = window.TextRenderer;
  const STORE_KEY = 'akshara:v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------------------------------------------------------------- state */
  const DEFAULT_STYLE = {
    size: 56, weight: 400, align: 'center', lineHeight: 1.35, letterSpacing: 0, padding: 40,
    text:   { type: 'solid', c1: '#111111', c2: '#ffd36b', angle: 90 },
    bg:     { type: 'solid', c1: '#e6e6e9', c2: '#f4f4f6', angle: 135 },
    shadow: { on: false, color: '#000000', blur: 12, x: 0, y: 5 },
    stroke: { on: false, color: '#111111', width: 3 },
    preset: 'grey',
  };
  // Bump when DEFAULT_STYLE changes so everyone gets the new default once.
  const STYLE_VERSION = 3;

  // Languages for the From / To dropdowns (codes understood by the MyMemory translation service)
  const LANG_GROUPS = [
    ['Popular', [['en', 'English'], ['te', 'Telugu'], ['hi', 'Hindi']]],
    ['Indian languages', [['ta', 'Tamil'], ['kn', 'Kannada'], ['ml', 'Malayalam'], ['mr', 'Marathi'], ['bn', 'Bengali'],
      ['gu', 'Gujarati'], ['pa', 'Punjabi'], ['or', 'Odia'], ['ur', 'Urdu'], ['ne', 'Nepali'], ['si', 'Sinhala']]],
    ['World languages', [['ar', 'Arabic'], ['zh-CN', 'Chinese (Simplified)'], ['fr', 'French'], ['de', 'German'],
      ['id', 'Indonesian'], ['it', 'Italian'], ['ja', 'Japanese'], ['ko', 'Korean'], ['ms', 'Malay'], ['pt', 'Portuguese'],
      ['ru', 'Russian'], ['es', 'Spanish'], ['th', 'Thai'], ['tr', 'Turkish'], ['vi', 'Vietnamese']]],
  ];
  const LANG_NAME = Object.fromEntries(LANG_GROUPS.flatMap(([, l]) => l));
  const langName = (c) => (c === 'te-type' ? 'Telugu' : LANG_NAME[c] || c);

  const PHONETIC_HINT = 'Type Telugu words in English letters and they turn into Telugu as you type. Words are matched against a Telugu dictionary (appudu → అప్పుడు). Tap any word on the right to pick another spelling. For exact sounds use capitals: A=ఆ, E=ఏ, O=ఓ, T=ట, D=డ, N=ణ, L=ళ, Sh=ష, M=ం.';

  const S = {
    mode: 'phonetic',                       // phonetic | translate | telugu (same language: text used as typed)
    lang: { from: 'en', to: 'te-type' },     // te-type = Telugu by sound, as you type
    inputs: { telugu: 'నమస్కారం', phonetic: 'namaskaaram', translate: '' },
    text: 'నమస్కారం',
    style: clone(DEFAULT_STYLE),
    favs: [],
    cat: 'All',             // Telugu fonts dropdown: All | Display | Script | Sans | Serif | Favourites | font:<id>
    latin: '',              // English fonts dropdown: '' = each Telugu font's own English letters
    q: '',
    sort: 'default',
    theme: null,
    exp: { format: 'png', scale: 2, canvas: 'auto' },
    // Colours section: mode = word | multi ; words = saved colour per word (kept forever)
    colors: { mode: 'word', words: {}, palette: 'rainbow', offset: 0, effect: 'none' },
    // spellings the person picked for typed words (typed lowercase → Telugu), used every time
    choices: {},
  };

  const SWATCHES = ['#ffffff', '#e5293a', '#8b1c22', '#ff9a3c', '#ff6a1a', '#f2c335', '#ffe14d',
                    '#ff5fa2', '#2fbf5f', '#19b3a6', '#2f7cf6', '#9152f7', '#000000'];
  const PALETTES = {
    rainbow:  { name: 'Rainbow',  colors: ['#e5293a', '#ff6a1a', '#f2c335', '#2fbf5f', '#19b3a6', '#2f7cf6', '#9152f7'] },
    festive:  { name: 'Festive',  colors: ['#e5293a', '#f2c335', '#ff6a1a', '#ff5fa2', '#9152f7'] },
    tricolour:{ name: 'Tiranga',  colors: ['#ff9933', '#000080', '#138808'] },
    ocean:    { name: 'Ocean',    colors: ['#2f7cf6', '#19b3a6', '#9152f7', '#0b4f8a'] },
    royal:    { name: 'Royal',    colors: ['#8b1c22', '#c8892b', '#4b1d6b'] },
    candy:    { name: 'Candy',    colors: ['#ff5fa2', '#9152f7', '#2f7cf6', '#ff6a1a'] },
  };

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (saved) {
        // v2 → v3: the plain white default background becomes light grey; everything else is kept
        const v = saved.styleVersion || 1;
        let style = v >= 2 ? deepMerge(clone(DEFAULT_STYLE), saved.style || {}) : clone(DEFAULT_STYLE);
        if (v === 2 && style.bg.type === 'solid' && /^#fff(fff)?$/i.test(style.bg.c1)) {
          style.bg = clone(DEFAULT_STYLE.bg);
          if (style.preset === 'classic') style.preset = 'grey';
        }
        Object.assign(S, saved, { style });
        S.inputs = Object.assign({ telugu: '', phonetic: '', translate: '' }, saved.inputs || {});
        S.colors = Object.assign({ mode: 'word', words: {}, palette: 'rainbow', offset: 0, effect: 'none' }, saved.colors || {});
        if (S.colors.mode !== 'multi') S.colors.mode = 'word';   // "One colour" was removed
        S.choices = Object.assign({}, saved.choices || {});
        if (!saved.lang) S.lang = saved.mode === 'telugu' ? { from: 'te', to: 'te' }
          : saved.mode === 'translate' ? { from: 'en', to: 'te' } : { from: 'en', to: 'te-type' };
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
        if (typeof d.l === 'string') S.latin = d.l;
        if (d.c) S.colors = Object.assign(S.colors, d.c, { words: Object.assign({}, S.colors.words, d.c.words || {}) });
        history.replaceState(null, '', location.pathname + location.search);
      } catch (e) { /* bad link */ }
    }
  }

  let saveTimer;
  function save(now) {
    clearTimeout(saveTimer);
    if (now === true) return writeSave();
    saveTimer = setTimeout(writeSave, 250);
  }
  function writeSave() {
    {
      try {
        const { mode, lang, inputs, text, style, favs, cat, latin, sort, theme, exp, colors, choices } = S;
        localStorage.setItem(STORE_KEY, JSON.stringify({ mode, lang, inputs, text, style, favs, cat, latin, sort, theme, exp, colors, choices, styleVersion: STYLE_VERSION }));
      } catch (e) { /* ignore */ }
    }
  }
  // never lose the last change when the page is closed or reloaded quickly
  window.addEventListener('pagehide', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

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

  /* ---- language bar ---- */
  function fillSelect(sel, extraTop, value) {
    sel.innerHTML = '';
    LANG_GROUPS.forEach(([label, list], gi) => {
      const g = document.createElement('optgroup');
      g.label = label;
      if (gi === 0) extraTop.forEach(([c, n]) => g.appendChild(new Option(n, c)));
      list.forEach(([c, n]) => { if (!extraTop.some(([x]) => x === c)) g.appendChild(new Option(n, c)); });
      sel.appendChild(g);
    });
    sel.value = value;
  }

  function modeFor(from, to) {
    if (from === 'en' && to === 'te-type') return 'phonetic';
    if (from === to) return 'telugu';
    return 'translate';
  }

  function setLang(from, to) {
    if (to === 'te-type' && from !== 'en') to = 'te';
    const mode = modeFor(from, to);
    // carry the Telugu result into the editor when switching to typing Telugu directly
    if (mode === 'telugu' && from === 'te' && S.mode !== 'telugu' && S.text) S.inputs.telugu = S.text;
    S.lang = { from, to };
    S.mode = mode;

    fillSelect($('#fromLang'), [], from);
    fillSelect($('#toLang'), from === 'en' ? [['te-type', 'Telugu'], ['te', 'Telugu (meaning)']] : [], to);

    input.value = S.inputs[mode] || '';
    input.lang = from === 'te-type' ? 'te' : from;
    $('#convertedText').lang = to === 'te-type' ? 'te' : to;
    input.placeholder = mode === 'phonetic' ? 'Type here, e.g. kona seema andaalu'
      : from === 'te' ? 'ఇక్కడ తెలుగులో టైప్ చేయండి…' : `Enter text in ${langName(from)}`;
    $('#inputHint').textContent = mode === 'phonetic' ? PHONETIC_HINT
      : mode === 'telugu' ? (from === 'te' ? 'Type or paste Telugu text directly. Use ⇄ to translate it.' : 'Same language on both sides: your text is used as typed.')
      : `Translates the meaning from ${langName(from)} to ${langName(to)} (needs an internet connection).` +
        (to === 'te' ? '' : ' The font previews are Telugu fonts, so other scripts show in your device’s font.');
    $('#convertedStatus').textContent = '';
    if (S.inputs[mode]) onInput(true);
    updateConverted();
    save();
  }

  // Kept for internal callers: phonetic → English→Telugu, telugu → Telugu→Telugu, translate → current pair
  function setMode(mode) {
    if (mode === 'phonetic') setLang('en', 'te-type');
    else if (mode === 'telugu') setLang('te', 'te');
    else setLang(S.lang.from === S.lang.to ? 'en' : S.lang.from, S.lang.to === 'te-type' ? 'te' : S.lang.to);
  }

  function swapLanguages() {
    const { from, to } = S.lang;
    if (S.mode === 'phonetic') {                 // English sounds → Telugu  ⇒  Telugu → English (meaning)
      S.inputs.translate = S.text;
      setLang('te', 'en');
    } else if (S.mode === 'telugu') {
      if (from === 'te') setLang('en', 'te-type');
      else setLang(from, 'te');
    } else {                                     // like Google Translate: swap sides, result becomes the input
      if (S.text) S.inputs.translate = S.text;
      setLang(to, from);
    }
    input.focus();
  }

  let tTimer, tSeq = 0;
  function onInput(immediate) {
    const v = input.value;
    S.inputs[S.mode] = v;
    if (S.mode === 'telugu') setText(v);
    else if (S.mode === 'phonetic') setText(transliterate(v, { choices: S.choices }));
    else {
      clearTimeout(tTimer);
      if (!v.trim()) { setText(''); $('#convertedStatus').textContent = ''; return; }
      $('#convertedStatus').textContent = 'Translating…';
      tTimer = setTimeout(() => translate(v), immediate ? 0 : 700);
      updateConverted();
    }
    save();
  }

  async function translate(q) {
    const seq = ++tSeq;
    const status = $('#convertedStatus');
    let src = q.trim();
    if (src.length > 480) { src = src.slice(0, 480); toast('Only the first 480 characters are translated'); }
    try {
      const pair = `${S.lang.from}|${S.lang.to === 'te-type' ? 'te' : S.lang.to}`;
      const url = 'https://api.mymemory.translated.net/get?langpair=' + encodeURIComponent(pair) + '&q=' + encodeURIComponent(src);
      const res = await fetch(url);
      const j = await res.json();
      if (seq !== tSeq) return;
      if (j.responseStatus !== 200 && j.responseStatus !== '200') throw new Error(j.responseDetails || 'error');
      const tmp = document.createElement('textarea');
      tmp.innerHTML = j.responseData.translatedText;
      setText(tmp.value);
      status.textContent = `${langName(S.lang.from)} → ${langName(S.lang.to)} · via MyMemory`;
    } catch (e) {
      if (seq !== tSeq) return;
      status.textContent = 'Translation unavailable right now. Check your connection and try again.';
    }
  }

  function setText(t) {
    S.text = t;
    updateConverted();
    renderColourRows();
    invalidateAll();
    if (studio.open) scheduleStudio();
    save();
  }

  function updateConverted() {
    const out = $('#convertedText');
    closeWordMenu();
    if (S.mode === 'phonetic' && S.inputs.phonetic) {
      // each converted word is a button: tap it to pick another spelling
      out.innerHTML = '';
      for (const t of TL.transliterateTokens(S.inputs.phonetic, { choices: S.choices })) {
        if (t.typed) {
          const b = document.createElement('button');
          b.className = 'tword' + (S.choices[t.typed.toLowerCase()] ? ' chosen' : '');
          b.textContent = t.text;
          b.dataset.typed = t.typed;
          b.title = 'Tap to choose another spelling';
          out.appendChild(b);
        } else out.appendChild(document.createTextNode(t.text));
      }
    } else {
      out.textContent = S.text || '';
    }
    // small line under the result: what you typed (hidden when typing Telugu directly)
    $('#outSource').textContent = S.mode === 'telugu' ? '' : (S.inputs[S.mode] || '');
  }

  /* ---- "pick another spelling" menu ---- */
  function closeWordMenu() {
    const m = $('#wordMenu');
    if (m) m.remove();
  }

  function openWordMenu(btn) {
    closeWordMenu();
    const typed = btn.dataset.typed;
    const lower = typed.toLowerCase();
    const alts = TL.alternatives(typed, { choices: S.choices });
    const menu = document.createElement('div');
    menu.id = 'wordMenu';
    menu.className = 'word-menu';
    menu.setAttribute('role', 'menu');
    const TAGS = { yours: 'your pick', common: 'common', dictionary: 'dictionary', letters: 'as typed' };
    menu.innerHTML = `<div class="wm-head"><span>${escapeHTML(typed)}</span><small>Choose the right spelling. It's remembered for next time.</small></div>` +
      alts.map((a) => `<button role="menuitem" class="wm-item${a.text === btn.textContent ? ' current' : ''}" data-v="${escapeHTML(a.text)}"><b lang="te">${escapeHTML(a.text)}</b><small>${TAGS[a.tag]}</small></button>`).join('') +
      (S.choices[lower] ? '<button role="menuitem" class="wm-reset" data-reset="1">Forget my choice</button>' : '');
    const pane = btn.closest('.pane-out');
    pane.appendChild(menu);
    const pr = pane.getBoundingClientRect(), br = btn.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(br.left - pr.left, pr.width - menu.offsetWidth - 8)) + 'px';
    menu.style.top = (br.bottom - pr.top + 6) + 'px';
    menu.addEventListener('click', (e) => {
      const it = e.target.closest('button');
      if (!it) return;
      if (it.dataset.reset) { delete S.choices[lower]; toast('Choice forgotten'); }
      else { S.choices[lower] = it.dataset.v; toast(`Saved: ${typed} → ${it.dataset.v}`); }
      save();
      onInput(true);
    });
    const first = $('.wm-item', menu);
    if (first) first.focus();
  }

  // Load the Telugu word lists: common words first (small), then the full dictionary in the background.
  async function loadLexicon() {
    const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const common = await get('data/lexicon-common.json');
    if (common) { TL.setLexicon(common); if (S.mode === 'phonetic') onInput(true); }
    const later = window.requestIdleCallback || ((f) => setTimeout(f, 1500));
    later(async () => {
      const extra = await get('data/lexicon-extra.json');
      if (extra) { TL.setLexicon(undefined, extra); if (S.mode === 'phonetic') onInput(true); }
    });
  }

  async function copyText(t) {
    if (!t) return toast('Nothing to copy');
    try { await navigator.clipboard.writeText(t); toast('Telugu text copied'); }
    catch (e) { toast('Copy failed, please select and copy manually'); }
  }

  /* ---------------------------------------------------------------- colours (per word) */
  const escapeHTML = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function uniqueWords() {
    const seen = new Set();
    for (const w of (S.text || '').split(/\s+/)) if (w) seen.add(w);
    return [...seen];
  }

  // Colour used for a word in "Colour per word" mode (saved colour, else the main text colour)
  const wordColour = (w) => S.colors.words[w] || S.style.text.c1;

  // Per-word colour function for the renderer (null colour = use the main text fill).
  function colorFn() {
    const c = S.colors;
    if (c.mode === 'word') return (w) => c.words[w] || null;
    if (c.mode === 'multi') {
      const pal = (PALETTES[c.palette] || PALETTES.rainbow).colors;
      return (w, i) => pal[(i + c.offset) % pal.length];
    }
    return null;
  }

  function swatchRow(label, current, key, small) {
    const isPreset = SWATCHES.includes(String(current).toLowerCase());
    return `<div class="colour-row" data-key="${escapeHTML(key)}">
      <div class="word${small ? ' small' : ''}" lang="te" title="${escapeHTML(label)}">${escapeHTML(label)}</div>
      <div class="swatches">
        ${SWATCHES.map((c) => `<button class="swatch" style="--c:${c}" data-c="${c}" aria-label="${c}" aria-pressed="${String(current).toLowerCase() === c}"></button>`).join('')}
        <label class="swatch-custom" title="Custom colour" style="--c:${current}"${!isPreset ? ' data-active="1"' : ''}>
          <input type="color" value="${current}" aria-label="Custom colour for ${escapeHTML(label)}"><i></i>
        </label>
      </div>
    </div>`;
  }

  let lastRowsKey = '';
  function renderColourRows(force) {
    const box = $('#colourRows');
    const c = S.colors;
    const words = uniqueWords();
    const key = c.mode + '|' + c.palette + '|' + words.join('\u0001') + '|' + JSON.stringify(c.words) + '|' + S.style.text.c1;
    if (!force && key === lastRowsKey) return;
    lastRowsKey = key;

    $$('#colourModes [data-cmode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cmode === c.mode)));
    $('#btnResetWordColours').hidden = c.mode !== 'word' || !Object.keys(c.words).length;

    if (c.mode === 'word') {
      box.innerHTML = words.length
        ? words.slice(0, 60).map((w) => swatchRow(w, wordColour(w), w)).join('') +
          (words.length > 60 ? '<p class="hint">Showing the first 60 words.</p>' : '')
        : '<p class="hint">Type some text above to colour each word.</p>';
    } else {
      box.innerHTML = '<div class="swatches">' + Object.entries(PALETTES).map(([id, p]) =>
        `<button class="palette" data-pal="${id}" aria-pressed="${id === c.palette}"><i>${p.colors.map((x) => `<b style="background:${x}"></b>`).join('')}</i>${p.name}</button>`
      ).join('') + `<button class="btn sm" id="btnShuffle"><svg><use href="#i-dice"/></svg><span>Shuffle</span></button></div>`;
    }
  }

  function setRowColour(key, colour) {
    if (key === '*') {
      S.style.text.type = 'solid';
      S.style.text.c1 = colour;
      S.style.preset = null;
      syncControls();
    } else {
      S.colors.words[key] = colour;
    }
    renderColourRows(true);
    styleChanged();
  }

  function applyEffect(name) {
    const st = S.style;
    const firstColour = S.colors.mode === 'word' ? wordColour(uniqueWords()[0] || '') : st.text.c1;
    const E = {
      none:    { shadow: { on: false }, stroke: { on: false } },
      shadow:  { shadow: { on: true, color: '#555555', blur: 10, x: 0, y: 5 }, stroke: { on: false } },
      glow:    { shadow: { on: true, color: firstColour === '#ffffff' ? '#ffd36b' : firstColour, blur: 24, x: 0, y: 0 }, stroke: { on: false } },
      outline: { shadow: { on: false }, stroke: { on: true, color: '#000000', width: 3 } },
      '3d':    { shadow: { on: true, color: '#000000', blur: 0, x: 4, y: 5 }, stroke: { on: false } },
      sticker: { shadow: { on: true, color: '#000000', blur: 0, x: 4, y: 5 }, stroke: { on: true, color: '#ffffff', width: 6 } },
    }[name];
    if (!E) return;
    st.shadow = Object.assign({}, st.shadow, E.shadow);
    st.stroke = Object.assign({}, st.stroke, E.stroke);
    S.colors.effect = name;
    syncControls();
    styleChanged();
  }

  // Reflect shadow/outline changes made in the Style panel in the Effect dropdown
  function syncEffect() {
    const sel = $('#effectSel');
    if (!sel) return;
    const st = S.style;
    let v = S.colors.effect;
    if (!st.shadow.on && !st.stroke.on) v = 'none';
    else if (v === 'none') v = 'custom';
    sel.value = v;
  }

  function buildColours() {
    $$('#colourModes [data-cmode]').forEach((b) => b.addEventListener('click', () => {
      S.colors.mode = b.dataset.cmode;
      renderColourRows(true);
      styleChanged();
    }));
    const box = $('#colourRows');
    box.addEventListener('click', (e) => {
      const sw = e.target.closest('.swatch');
      if (sw) return setRowColour(sw.closest('.colour-row').dataset.key, sw.dataset.c);
      const pal = e.target.closest('.palette');
      if (pal) { S.colors.palette = pal.dataset.pal; S.colors.offset = 0; renderColourRows(true); return styleChanged(); }
      if (e.target.closest('#btnShuffle')) { S.colors.offset = (S.colors.offset + 1) % 12; return styleChanged(); }
    });
    box.addEventListener('input', (e) => {
      if (e.target.type !== 'color') return;
      const row = e.target.closest('.colour-row');
      const key = row.dataset.key;
      // live update without rebuilding the row (keeps the native picker open)
      if (key === '*') { S.style.text.type = 'solid'; S.style.text.c1 = e.target.value; S.style.preset = null; syncControls(); }
      else S.colors.words[key] = e.target.value;
      e.target.parentElement.style.setProperty('--c', e.target.value);
      $$('.swatch', row).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === e.target.value.toLowerCase())));
      styleChanged();
    });
    box.addEventListener('change', (e) => { if (e.target.type === 'color') renderColourRows(true); });
    $('#btnResetWordColours').onclick = () => {
      for (const w of uniqueWords()) delete S.colors.words[w];
      renderColourRows(true); styleChanged(); toast('Word colours reset');
    };
    $('#effectSel').addEventListener('change', (e) => applyEffect(e.target.value));
    renderColourRows(true);
    syncEffect();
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
    S.colors.effect = 'custom';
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
    syncEffect();
    renderColourRows();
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
    buildFontPickers();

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
          <div class="fc-meta"><h3>${font.name}</h3><span class="tag tag-${font.cat.toLowerCase()}">${font.cat}</span><span class="tag tag-en fc-en" hidden></span><span class="fc-warn" hidden title="Font didn't load, so this preview uses your system Telugu font">offline</span></div>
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

  /* ---- Telugu fonts / English fonts dropdowns ---- */
  const CATS = ['Display', 'Script', 'Sans', 'Serif'];

  function renderTeluguSelect() {
    const sel = $('#teluguFontSel');
    const count = (c) => FONTS.filter((f) => f.cat === c).length;
    const groups = `<optgroup label="Collections">
        <option value="All">All Telugu fonts (${FONTS.length})</option>
        ${CATS.map((c) => `<option value="${c}">${c} fonts (${count(c)})</option>`).join('')}
        <option value="Favourites">♥ My favourites (${S.favs.length})</option>
      </optgroup>
      <optgroup label="Single font">
        ${FONTS.map((f) => `<option value="font:${f.id}">${f.name}</option>`).join('')}
      </optgroup>`;
    sel.innerHTML = groups;
    sel.value = S.cat;
    if (sel.value !== S.cat) { S.cat = 'All'; sel.value = 'All'; }
    sel.closest('.picker-card').classList.toggle('active', S.cat !== 'All');
  }

  function renderEnglishSelect() {
    const sel = $('#englishFontSel');
    sel.innerHTML = '<option value="">Choose English style…</option>' + (window.ENGLISH_FONTS || []).map(([g, list]) =>
      `<optgroup label="${g}">${list.map((f) => `<option value="${f.name}">${f.name}</option>`).join('')}</optgroup>`).join('');
    sel.value = S.latin;
    if (sel.value !== S.latin) { S.latin = ''; sel.value = ''; }
    sel.closest('.picker-card').classList.toggle('active', !!S.latin);
  }

  const englishFont = () => S.latin && (window.ENGLISH_FONTS || []).flatMap(([, l]) => l).find((f) => f.name === S.latin);
  const latinCss = () => { const f = englishFont(); return f ? f.css : ''; };

  const latinLoads = new Map();
  function ensureLatin() {
    const f = englishFont();
    if (!f) return Promise.resolve(true);
    if (!latinLoads.has(f.name)) {
      latinLoads.set(f.name, new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet'; link.href = f.url;
        link.onload = () => document.fonts.load(`400 40px ${f.css}`, 'AaBbGg 0123').then(() => resolve(true), () => resolve(false));
        link.onerror = () => resolve(false);
        document.head.appendChild(link);
        setTimeout(() => resolve(false), 12000);
      }));
    }
    return latinLoads.get(f.name);
  }

  function buildFontPickers() {
    renderTeluguSelect();
    renderEnglishSelect();
    $('#teluguFontSel').addEventListener('change', (e) => {
      S.cat = e.target.value;
      e.target.closest('.picker-card').classList.toggle('active', S.cat !== 'All');
      applyFilter(); save();
    });
    $('#englishFontSel').addEventListener('change', async (e) => {
      S.latin = e.target.value;
      e.target.closest('.picker-card').classList.toggle('active', !!S.latin);
      save();
      await ensureLatin();
      invalidateAll();
      if (studio.open) scheduleStudio();
      if (S.latin) toast(`English letters and numbers now use ${S.latin}`);
    });
    ensureLatin().then(invalidateAll);
  }

  function applyFilter() {
    const q = S.q.trim().toLowerCase();
    let list = FONTS.filter((f) => {
      if (S.cat.startsWith('font:')) return f.id === S.cat.slice(5);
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
    if ($('#teluguFontSel').value !== S.cat) $('#teluguFontSel').value = S.cat;
    $('#sort').value = S.sort;
    invalidateAll();
  }

  function toggleFav(id) {
    const i = S.favs.indexOf(id);
    if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id);
    syncFavs();
    renderTeluguSelect();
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
    const [loaded] = await Promise.all([ensureFont(card.font, S.text), ensureLatin()]);
    if (drawSeq.get(card.font.id) !== seq) return;   // newer draw queued
    const stage = $('.fc-stage', card.el);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = stage.clientWidth || 300;
    const pad = Math.max(16, Math.min(S.style.padding, 36));
    const opts = { text: S.text, font: card.font, style: S.style, scale: dpr, width: Math.round(cssW * dpr), padding: pad, colorFor: colorFn(), latin: latinCss() };
    const r = render(card.canvas, opts);
    const minH = Math.round(150 * dpr);
    if (r.height < minH) render(card.canvas, Object.assign(opts, { height: minH }));  // fill the preview box
    card.canvas.style.height = (card.canvas.height / dpr) + 'px';
    card.el.classList.remove('loading');
    card.el.classList.toggle('transparent', S.style.bg.type === 'none');
    $('.fc-warn', card.el).hidden = loaded;
    const en = $('.fc-en', card.el);
    en.hidden = !S.latin;
    if (S.latin) { en.textContent = '+ ' + S.latin; en.title = 'English letters and numbers use ' + S.latin; }
  }

  /* ---------------------------------------------------------------- export */
  function exportOptions(font, over = {}) {
    const fmt = over.format || S.exp.format;
    const style = over.transparent ? Object.assign(clone(S.style), { bg: Object.assign(clone(S.style.bg), { type: 'none' }) }) : S.style;
    const o = { text: S.text, font, style, opaque: fmt === 'jpeg', colorFor: colorFn(), latin: latinCss() };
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
    await Promise.all([ensureFont(font, S.text), ensureLatin()]);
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
      const [loaded] = await Promise.all([ensureFont(f, S.text), ensureLatin()]);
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
    const used = {};
    for (const w of uniqueWords()) if (S.colors.words[w]) used[w] = S.colors.words[w];
    const data = { t: S.text, s: S.style, l: S.latin, c: { mode: S.colors.mode, palette: S.colors.palette, offset: S.colors.offset, words: used } };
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

  /* ---------------------------------------------------------------- init */
  function init() {
    load();
    applyTheme();
    renderPresets();
    bindControls();
    syncControls();
    buildGallery();
    buildStudio();
    buildColours();

    $('#fromLang').addEventListener('change', (e) => {
      const from = e.target.value;
      let to = S.lang.to;
      if (from === 'en' && to === 'te') to = 'te-type';      // English → Telugu defaults to typing by sound
      setLang(from, to);
    });
    $('#toLang').addEventListener('change', (e) => setLang(S.lang.from, e.target.value));
    $('#btnSwap').onclick = swapLanguages;
    $('#convertedText').addEventListener('click', (e) => {
      const b = e.target.closest('.tword');
      if (b) openWordMenu(b);
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#wordMenu') && !e.target.closest('.tword')) closeWordMenu();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWordMenu(); });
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

    setLang(S.lang.from, S.lang.to);
    if (S.mode === 'telugu' && !input.value) { input.value = S.text; S.inputs.telugu = S.text; }
    loadLexicon();

    if (S.openFont && FONTS.some((f) => f.id === S.openFont)) openStudio(S.openFont);

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // redraw once web fonts finish loading
    document.fonts && document.fonts.ready.then(invalidateAll);
  }

  init();
})();

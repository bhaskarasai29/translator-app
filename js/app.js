/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/* Akshara — Telugu Font Studio */
(function () {
  'use strict';

  const FONTS = window.TELUGU_FONTS;                       // Telugu fonts
  FONTS.forEach((f) => { f.script = 'te'; });
  const EN_CATS = ['Sans', 'Serif', 'Display', 'Handwriting', 'Mono'];
  const EN_FONTS = (window.ENGLISH_FONT_ROWS || []).map(([name, ci, w, path, featured], i) => ({   // English fonts
    id: 'en-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name, cat: EN_CATS[ci], w, featured: !!featured, order: i, script: 'en',
    note: EN_CATS[ci] === 'Mono' ? 'Monospace' : EN_CATS[ci],
    css: `"${name}"`,
    url: 'https://fonts.googleapis.com/css2?family=' + name.replace(/ /g, '+') +
         (w.length > 1 || w[0] !== 400 ? ':wght@' + w.join(';') : '') + '&display=swap',
    ttf: 'https://raw.githubusercontent.com/google/fonts/main/' + encodeURI(path).replace(/,/g, '%2C'),
    page: 'https://fonts.google.com/specimen/' + name.replace(/ /g, '+'),
    fileName: name.replace(/\s+/g, '') + '.ttf',
  }));
  const FONT_BY_ID = new Map([...FONTS, ...EN_FONTS].map((f) => [f.id, f]));
  const PAGE_SIZE = 36;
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

  // "Your text" dropdowns: English and Telugu on both sides
  // "Your text" dropdowns: every language the translation service handles
  const LANG_GROUPS = [
    ['Popular', [['en', 'English'], ['te', 'Telugu'], ['hi', 'Hindi']]],
    ['Indian languages', [['as', 'Assamese'], ['bn', 'Bengali'], ['gu', 'Gujarati'], ['kn', 'Kannada'], ['ml', 'Malayalam'],
      ['mr', 'Marathi'], ['ne', 'Nepali'], ['or', 'Odia'], ['pa', 'Punjabi'], ['sa', 'Sanskrit'], ['sd', 'Sindhi'],
      ['si', 'Sinhala'], ['ta', 'Tamil'], ['ur', 'Urdu']]],
    ['World languages', [['af', 'Afrikaans'], ['sq', 'Albanian'], ['am', 'Amharic'], ['ar', 'Arabic'], ['hy', 'Armenian'],
      ['az', 'Azerbaijani'], ['eu', 'Basque'], ['be', 'Belarusian'], ['bs', 'Bosnian'], ['bg', 'Bulgarian'], ['my', 'Burmese'],
      ['ca', 'Catalan'], ['zh-CN', 'Chinese (Simplified)'], ['zh-TW', 'Chinese (Traditional)'], ['hr', 'Croatian'], ['cs', 'Czech'],
      ['da', 'Danish'], ['nl', 'Dutch'], ['et', 'Estonian'], ['tl', 'Filipino'], ['fi', 'Finnish'], ['fr', 'French'],
      ['gl', 'Galician'], ['ka', 'Georgian'], ['de', 'German'], ['el', 'Greek'], ['ha', 'Hausa'], ['he', 'Hebrew'],
      ['hu', 'Hungarian'], ['is', 'Icelandic'], ['ig', 'Igbo'], ['id', 'Indonesian'], ['ga', 'Irish'], ['it', 'Italian'],
      ['ja', 'Japanese'], ['kk', 'Kazakh'], ['km', 'Khmer'], ['ko', 'Korean'], ['ku', 'Kurdish'], ['ky', 'Kyrgyz'],
      ['lo', 'Lao'], ['lv', 'Latvian'], ['lt', 'Lithuanian'], ['mk', 'Macedonian'], ['mg', 'Malagasy'], ['ms', 'Malay'],
      ['mt', 'Maltese'], ['mn', 'Mongolian'], ['no', 'Norwegian'], ['ps', 'Pashto'], ['fa', 'Persian'], ['pl', 'Polish'],
      ['pt', 'Portuguese'], ['ro', 'Romanian'], ['ru', 'Russian'], ['sr', 'Serbian'], ['sk', 'Slovak'], ['sl', 'Slovenian'],
      ['so', 'Somali'], ['es', 'Spanish'], ['sw', 'Swahili'], ['sv', 'Swedish'], ['tg', 'Tajik'], ['th', 'Thai'],
      ['tr', 'Turkish'], ['uk', 'Ukrainian'], ['uz', 'Uzbek'], ['vi', 'Vietnamese'], ['cy', 'Welsh'], ['xh', 'Xhosa'],
      ['yo', 'Yoruba'], ['zu', 'Zulu']]],
  ];
  const LANG_NAME = Object.fromEntries(LANG_GROUPS.flatMap(([, l]) => l));
  const langName = (c) => (c === 'te-meaning' ? 'Telugu' : LANG_NAME[c] || c);
  // languages written in English (Latin) letters: the English fonts show them fully
  const LATIN = new Set(['en', 'af', 'sq', 'az', 'eu', 'bs', 'ca', 'hr', 'cs', 'da', 'nl', 'et', 'tl', 'fi', 'fr', 'gl', 'de',
    'ha', 'hu', 'is', 'ig', 'id', 'ga', 'it', 'ku', 'lv', 'lt', 'mg', 'ms', 'mt', 'no', 'pl', 'pt', 'ro', 'sk', 'sl', 'so',
    'es', 'sw', 'sv', 'tr', 'uz', 'vi', 'cy', 'xh', 'yo', 'zu']);

  const PHONETIC_HINT = 'Type Telugu words in English letters and they turn into Telugu as you type. Words are matched against a Telugu dictionary (appudu → అప్పుడు). Tap any word on the right to pick another spelling. For exact sounds use capitals: A=ఆ, E=ఏ, O=ఓ, T=ట, D=డ, N=ణ, L=ళ, Sh=ష, M=ం.';

  const S = {
    mode: 'phonetic',                       // phonetic (en→te by sound) | telugu (te→te) | english (en→en) | translate (te→en)
    lang: { from: 'en', to: 'te' },
    inputs: { telugu: 'నమస్కారం', phonetic: 'namaskaaram', translate: '', english: 'Hello' },
    text: 'నమస్కారం',
    style: clone(DEFAULT_STYLE),
    favs: [],
    cat: 'All',             // Telugu fonts dropdown: All | Display | Script | Sans | Serif | Favourites | font:<id>
    enCat: 'All',           // English fonts dropdown: All | Sans | Serif | Display | Handwriting | Mono | Favourites | font:<id>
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
        S.inputs = Object.assign({ telugu: '', phonetic: '', translate: '', english: '' }, saved.inputs || {});
        S.colors = Object.assign({ mode: 'word', words: {}, palette: 'rainbow', offset: 0, effect: 'none' }, saved.colors || {});
        if (S.colors.mode !== 'multi') S.colors.mode = 'word';   // "One colour" was removed
        S.choices = Object.assign({}, saved.choices || {});
        // only English / Telugu now: map anything older onto them
        const ok = (c) => (c === 'te-type' ? 'te' : LANG_NAME[c] || c === 'te-meaning' ? c : null);
        const lf = saved.lang && ok(saved.lang.from), lt = saved.lang && ok(saved.lang.to);
        S.lang = lf && lt ? { from: lf, to: lt } : saved.mode === 'telugu' ? { from: 'te', to: 'te' } : { from: 'en', to: 'te' };
        S.mode = modeFor(S.lang.from, S.lang.to);
      }
    } catch (e) { /* storage unavailable */ }

    // Shared design link: #d=<base64url json>
    const m = location.hash.match(/^#d=(.+)$/);
    if (m) {
      try {
        const d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')))));
        if (d.t) {
          const en = !/[\u0C00-\u0C7F]/.test(d.t);
          S.text = d.t; S.lang = en ? { from: 'en', to: 'en' } : { from: 'te', to: 'te' };
          S.mode = en ? 'english' : 'telugu'; S.inputs[S.mode] = d.t;
        }
        if (d.s) S.style = deepMerge(clone(DEFAULT_STYLE), d.s);
        if (d.f) S.openFont = d.f;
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
        const { mode, lang, inputs, text, style, favs, cat, enCat, sort, theme, exp, colors, choices } = S;
        localStorage.setItem(STORE_KEY, JSON.stringify({ mode, lang, inputs, text, style, favs, cat, enCat, sort, theme, exp, colors, choices, styleVersion: STYLE_VERSION }));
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
    const sample = font.script === 'en' ? 'Aa' : 'అ';
    if (ok) {
      try { await document.fonts.load(spec, text || sample); } catch (e) { /* ignore */ }
    }
    let loaded = false;
    try { loaded = ok && document.fonts.check(spec, sample); } catch (e) { loaded = ok; }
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
  // Right-hand side Telugu (by sound or meaning) → Telugu fonts; any other language → English fonts.
  const workScript = () => (S.lang.to === 'te' || S.lang.to === 'te-meaning' ? 'te' : 'en');

  function modeFor(from, to) {
    if (from === 'en' && to === 'te') return 'phonetic';        // English letters → Telugu by sound
    if (from === to) return from === 'te' ? 'telugu' : 'english'; // same language: text used as typed
    return 'translate';                                         // everything else: translate the meaning
  }

  function fillLangSelect(sel, extraTop, value) {
    sel.innerHTML = LANG_GROUPS.map(([label, list], gi) => `<optgroup label="${label}">${
      (gi === 0 ? extraTop : []).map(([c, n]) => `<option value="${c}">${n}</option>`).join('') +
      list.filter(([c]) => !(gi === 0 && extraTop.some(([x]) => x === c))).map(([c, n]) => `<option value="${c}">${n}</option>`).join('')
    }</optgroup>`).join('');
    sel.value = value;
  }

  function setLang(from, to) {
    if (to === 'te-meaning' && from !== 'en') to = 'te';
    const prevScript = workScript();
    const mode = modeFor(from, to);
    // carry the Telugu result into the editor when switching to typing Telugu directly
    if (mode === 'telugu' && S.mode !== 'telugu' && S.text && /[\u0C00-\u0C7F]/.test(S.text)) S.inputs.telugu = S.text;
    S.lang = { from, to };
    S.mode = mode;

    fillLangSelect($('#fromLang'), [['en', 'English'], ['te', 'Telugu']], from);
    fillLangSelect($('#toLang'), from === 'en'
      ? [['te', 'Telugu'], ['te-meaning', 'Telugu (translate)'], ['en', 'English']]
      : [['te', 'Telugu'], ['en', 'English']], to);

    input.value = S.inputs[mode] || '';
    input.lang = from;
    $('#convertedText').lang = to === 'te-meaning' ? 'te' : to;
    input.placeholder = mode === 'phonetic' ? 'Type here, e.g. kona seema andaalu'
      : from === 'te' ? 'ఇక్కడ తెలుగులో టైప్ చేయండి…' : `Type ${langName(from)} text here`;
    const fontNote = workScript() === 'te' ? ' The gallery shows Telugu fonts.'
      : LATIN.has(to) ? ' The gallery shows English fonts.'
      : ` The gallery shows English fonts; ${langName(to)} letters appear in your device’s font.`;
    $('#inputHint').textContent = mode === 'phonetic' ? PHONETIC_HINT
      : mode === 'telugu' ? 'Type or paste Telugu text. The gallery below shows Telugu fonts only.'
      : mode === 'english' ? `Type ${langName(from)} text; it is used as typed.` + fontNote
      : `Translates the meaning from ${langName(from)} to ${langName(to)} (needs an internet connection).` + fontNote;
    $('#convertedStatus').textContent = '';
    if (S.inputs[mode]) onInput(true); else setText('');
    updateConverted();
    if (prevScript !== workScript()) onScriptChange();
    save();
  }

  function setMode(mode) {
    const pairs = { phonetic: ['en', 'te'], telugu: ['te', 'te'], english: ['en', 'en'], translate: ['te', 'en'] };
    setLang(...(pairs[mode] || pairs.phonetic));
  }

  // Like Google Translate: swap the languages and move the result into the input.
  function swapLanguages() {
    const { from, to } = S.lang;
    if (S.mode === 'phonetic') { S.inputs.translate = S.text; setLang('te', 'en'); }   // Telugu result → English meaning
    else if (S.mode === 'telugu') setLang('en', 'en');
    else if (S.mode === 'english') setLang('te', 'te');
    else {
      if (S.text) S.inputs.translate = S.text;
      setLang(to === 'te-meaning' ? 'te' : to, from);
    }
    input.focus();
  }

  let tTimer, tSeq = 0;
  function onInput(immediate) {
    const v = input.value;
    setAlt(null);
    S.inputs[S.mode] = v;
    if (S.mode === 'telugu' || S.mode === 'english') setText(v);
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
      const pair = `${S.lang.from}|${S.lang.to === 'te-meaning' ? 'te' : S.lang.to}`;
      const url = 'https://api.mymemory.translated.net/get?langpair=' + encodeURIComponent(pair) + '&q=' + encodeURIComponent(src);
      const res = await fetch(url);
      const j = await res.json();
      if (seq !== tSeq) return;
      if (j.responseStatus !== 200 && j.responseStatus !== '200') throw new Error(j.responseDetails || 'error');
      const tmp = document.createElement('textarea');
      tmp.innerHTML = j.responseData.translatedText;
      let out = tmp.value.trim();
      let alt = null;
      let note = `${langName(S.lang.from)} → ${langName(S.lang.to)} · via MyMemory`;
      if (S.lang.from === 'en' && S.lang.to === 'te-meaning') {
        // Names have no "meaning": translation services may return a longer phrase
        // (Ramakrishna → రామకృష్ణ పరమహంస). For short name-like input, show it by sound instead.
        const sound = transliterate(src, { choices: S.choices });
        const words = src.split(/\s+/).filter(Boolean);
        const tWords = out.split(/\s+/).filter(Boolean).length;
        const capitalised = words.every((w) => /^[A-Z][A-Za-z'.-]*$/.test(w));
        const nameLike = words.length <= 3 && tWords > words.length && (capitalised || words.length === 1);
        if (nameLike && sound && sound !== out) {
          alt = { text: out, label: 'Translation:' };
          out = sound;
          note = 'Looks like a name, so it is shown by sound';
        } else if (sound && sound !== out && words.length <= 3 &&
                   words.every((w) => TL.isKnownWord(w))) {   // names or Telugu words typed in English
          alt = { text: sound, label: 'By sound:' };
        }
      }
      setText(out);
      setAlt(alt);
      status.textContent = note;
    } catch (e) {
      if (seq !== tSeq) return;
      status.textContent = 'Translation unavailable right now. Check your connection and try again.';
    }
  }

  // A second version of the result (translation ↔ by sound) the person can switch to with one tap.
  let altResult = null;
  function setAlt(alt) {
    altResult = alt;
    $('#altLine').hidden = !alt;
    if (alt) { $('#altLabel').textContent = alt.label; $('#altBtn').textContent = alt.text; }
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
    $('#outSource').textContent = S.mode === 'telugu' || S.mode === 'english' ? '' : (S.inputs[S.mode] || '');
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

  // Load the Telugu word list (common words, ranked by how often they are used).
  async function loadLexicon() {
    const get = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const common = await get('data/lexicon-common.json');
    if (common) { TL.setLexicon(common); if (S.mode === 'phonetic') onInput(true); }
  }

  async function copyText(t) {
    if (!t) return toast('Nothing to copy');
    if (androidApp && androidApp.copyText) { androidApp.copyText(t); return toast('Text copied'); }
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

  /* ---- Colour per word: select one word, several words or the whole sentence, then pick a colour ---- */
  const allWords = () => (S.text || '').split(/\s+/).filter(Boolean);
  let selIdx = new Set();          // indices into allWords() (not saved)
  let selAnchor = null;
  let lastWordsSig = '';

  function bgCss() {
    const bg = S.style.bg;
    if (bg.type === 'gradient') return `linear-gradient(${bg.angle}deg, ${bg.c1}, ${bg.c2})`;
    if (bg.type === 'none') return 'var(--checker)';
    return bg.c1;
  }

  function selectedWords() {
    const words = allWords();
    return [...selIdx].sort((x, y) => x - y).map((i) => words[i]).filter(Boolean);
  }

  function selectionLabel() {
    const n = selIdx.size, total = allWords().length;
    if (!n) return 'Nothing selected: colour goes to the whole sentence';
    if (n === total) return 'Whole sentence selected';
    return `${n} word${n === 1 ? '' : 's'} selected`;
  }

  // Current colour of the selection (or of the whole sentence), if it is all one colour
  function selectionColour() {
    const ws = selIdx.size ? selectedWords() : allWords();
    const cols = new Set(ws.map((w) => wordColour(w).toLowerCase()));
    return cols.size === 1 ? [...cols][0] : null;
  }

  let lastRowsKey = '';
  function renderColourRows(force) {
    const box = $('#colourRows');
    const c = S.colors;
    const words = allWords();
    const sig = words.join('\u0001');
    if (sig !== lastWordsSig) { selIdx = new Set(); selAnchor = null; lastWordsSig = sig; }
    const key = c.mode + '|' + c.palette + '|' + sig + '|' + JSON.stringify(c.words) + '|' + S.style.text.c1 + '|' + bgCss() + '|' + [...selIdx].join(',');
    if (!force && key === lastRowsKey) return;
    lastRowsKey = key;

    $$('#colourModes [data-cmode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cmode === c.mode)));
    $('#btnResetWordColours').hidden = c.mode !== 'word' || !Object.keys(c.words).length;

    if (c.mode === 'word') {
      if (!words.length) { box.innerHTML = '<p class="hint">Type some text above, then select words here to colour them.</p>'; return; }
      const cur = selectionColour() || '#000000';
      box.innerHTML = `
        <div class="sel-bar">
          <span class="sel-help">Tap words to select them, or drag across words to select a phrase. Then pick a colour.</span>
          <span class="sel-actions">
            <button class="btn sm" id="btnSelAll">Select whole sentence</button>
            <button class="btn ghost sm" id="btnSelNone">Clear selection</button>
          </span>
        </div>
        <div class="sentence" id="sentence" style="background:${bgCss()}" lang="te">${
          words.map((w, i) => `<button class="wchip${selIdx.has(i) ? ' sel' : ''}" data-i="${i}" style="color:${escapeHTML(wordColour(w))}">${escapeHTML(w)}</button>`).join(' ')
        }</div>
        ${swatchRow(selectionLabel(), cur, '__sel__', true).replace('aria-pressed="' + cur + '"', '')}`;
      if (!selectionColour()) $$('.colour-row[data-key="__sel__"] .swatch', box).forEach((b) => b.setAttribute('aria-pressed', 'false'));
    } else {
      box.innerHTML = '<div class="swatches">' + Object.entries(PALETTES).map(([id, p]) =>
        `<button class="palette" data-pal="${id}" aria-pressed="${id === c.palette}"><i>${p.colors.map((x) => `<b style="background:${x}"></b>`).join('')}</i>${p.name}</button>`
      ).join('') + `<button class="btn sm" id="btnShuffle"><svg><use href="#i-dice"/></svg><span>Shuffle</span></button></div>`;
    }
  }

  // repaint selection highlight without rebuilding (used while dragging)
  function paintSelection() {
    $$('#sentence .wchip').forEach((b) => b.classList.toggle('sel', selIdx.has(Number(b.dataset.i))));
    const lab = $('.colour-row[data-key="__sel__"] .word');
    if (lab) lab.textContent = selectionLabel();
  }

  function setRowColour(key, colour) {
    if (key === '*') {
      S.style.text.type = 'solid';
      S.style.text.c1 = colour;
      S.style.preset = null;
      syncControls();
    } else if (key === '__sel__') {
      const ws = selIdx.size ? selectedWords() : allWords();
      for (const w of ws) S.colors.words[w] = colour;
      if (!selIdx.size) toast('Colour applied to the whole sentence');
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
    // word selection: tap toggles, drag selects a range, Shift-click extends from the last word
    let drag = null;
    const chipAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('#sentence .wchip'); };
    box.addEventListener('pointerdown', (e) => {
      const chip = e.target.closest('#sentence .wchip');
      if (!chip || e.button > 0) return;
      e.preventDefault();
      drag = { start: Number(chip.dataset.i), moved: false, base: new Set(selIdx) };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const chip = chipAt(e.clientX, e.clientY);
      if (!chip) return;
      const j = Number(chip.dataset.i);
      if (j === drag.start && !drag.moved) return;
      drag.moved = true;
      const [lo, hi] = [Math.min(drag.start, j), Math.max(drag.start, j)];
      selIdx = new Set(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k));
      paintSelection();
    });
    window.addEventListener('pointerup', (e) => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.moved) {
        const i = d.start;
        if (e.shiftKey && selAnchor !== null) {
          const [lo, hi] = [Math.min(selAnchor, i), Math.max(selAnchor, i)];
          selIdx = new Set(Array.from({ length: hi - lo + 1 }, (_, k) => lo + k));
        } else if (selIdx.has(i)) selIdx.delete(i);
        else selIdx.add(i);
        selAnchor = i;
      } else selAnchor = d.start;
      renderColourRows(true);
    });
    window.addEventListener('pointercancel', () => { drag = null; });

    box.addEventListener('click', (e) => {
      if (e.target.closest('#btnSelAll')) { selIdx = new Set(allWords().map((_, i) => i)); return renderColourRows(true); }
      if (e.target.closest('#btnSelNone')) { selIdx = new Set(); return renderColourRows(true); }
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
      else if (key === '__sel__') {
        for (const w of (selIdx.size ? selectedWords() : allWords())) S.colors.words[w] = e.target.value;
        $$('#sentence .wchip').forEach((b) => { if (!selIdx.size || selIdx.has(Number(b.dataset.i))) b.style.color = e.target.value; });
      }
      else S.colors.words[key] = e.target.value;
      e.target.parentElement.style.setProperty('--c', e.target.value);
      $$('.swatch', row).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === e.target.value.toLowerCase())));
      styleChanged();
    });
    box.addEventListener('change', (e) => { if (e.target.type === 'color') renderColourRows(true); });
    $('#btnResetWordColours').onclick = () => {
      for (const w of allWords()) delete S.colors.words[w];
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

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const id = e.target.dataset.id;
      if (e.isIntersecting && e.target.isConnected) { visible.add(id); dirty.add(id); }
      else visible.delete(id);
    }
    schedule();
  }, { rootMargin: '300px 0px' });
  let pageLimit = PAGE_SIZE;

  function createCard(font) {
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
        <div class="fc-meta"><h3>${font.name}</h3><span class="tag tag-${font.cat.toLowerCase()}">${font.cat}</span><span class="fc-warn" hidden title="Font didn't load, so this preview uses a fallback font">offline</span></div>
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
    $('.fav', el).classList.toggle('on', S.favs.includes(font.id));
    const card = { el, canvas, font };
    cards.set(font.id, card);
    return card;
  }

  function buildGallery() {
    buildFontPickers();
    $('#btnMore').onclick = () => { pageLimit += PAGE_SIZE; applyFilter(true); };
    new ResizeObserver(() => invalidateAll()).observe(grid);
    applyFilter();
  }

  /* ---- Telugu fonts / English fonts pickers: only the one you're working in is active ---- */
  const TE_CATS = ['Display', 'Script', 'Sans', 'Serif'];
  const activeFonts = () => (workScript() === 'en' ? EN_FONTS : FONTS);
  const activeCat = () => (workScript() === 'en' ? S.enCat : S.cat);
  const setActiveCat = (v) => { if (workScript() === 'en') S.enCat = v; else S.cat = v; };

  function pickerOptions(list, cats, allLabel) {
    const favCount = list.filter((f) => S.favs.includes(f.id)).length;
    const count = (c) => list.filter((f) => f.cat === c).length;
    return `<optgroup label="Collections">
        <option value="All">${allLabel} (${list.length.toLocaleString('en-IN')})</option>
        ${cats.map((c) => `<option value="${c}">${c === 'Mono' ? 'Monospace' : c} fonts (${count(c).toLocaleString('en-IN')})</option>`).join('')}
        <option value="Favourites">♥ My favourites (${favCount})</option>
      </optgroup>
      <optgroup label="Single font">${list.map((f) => `<option value="font:${f.id}">${f.name}</option>`).join('')}</optgroup>`;
  }

  function renderPickers() {
    const te = $('#teluguFontSel'), en = $('#englishFontSel');
    te.innerHTML = pickerOptions(FONTS, TE_CATS, 'All Telugu fonts');
    en.innerHTML = pickerOptions(EN_FONTS, EN_CATS, 'All English fonts');
    te.value = S.cat; if (te.value !== S.cat) { S.cat = 'All'; te.value = 'All'; }
    en.value = S.enCat; if (en.value !== S.enCat) { S.enCat = 'All'; en.value = 'All'; }
    syncPickers();
  }

  // The picker you're not working in is dimmed and switched off until you click it.
  function syncPickers() {
    const scr = workScript();
    for (const [sel, which] of [['#teluguFontSel', 'te'], ['#englishFontSel', 'en']]) {
      const card = $(sel).closest('.picker-card');
      const on = scr === which;
      card.classList.toggle('inactive', !on);
      card.classList.toggle('active', on);
      $(sel).disabled = !on;
      $('.picker-lock', card).hidden = on;
    }
    $('#search').placeholder = `Search ${scr === 'en' ? 'English' : 'Telugu'} fonts  ( / )`;
  }

  function buildFontPickers() {
    renderPickers();
    for (const sel of ['#teluguFontSel', '#englishFontSel']) {
      $(sel).addEventListener('change', (e) => { setActiveCat(e.target.value); pageLimit = PAGE_SIZE; applyFilter(); save(); });
    }
    // clicking the switched-off picker switches what you're working on
    $$('.picker-card').forEach((card) => card.addEventListener('click', () => {
      if (!card.classList.contains('inactive')) return;
      const want = card.dataset.script;
      if (want === 'en') setLang(S.lang.from, 'en'); else setLang(S.lang.from, 'te');
      toast(want === 'en' ? 'Now working in English: English fonts only' : 'Now working in Telugu: Telugu fonts only');
    }));
  }

  // Called when the right-hand language switches between Telugu and English.
  function onScriptChange() {
    pageLimit = PAGE_SIZE;
    $('#search').value = S.q = '';
    syncPickers();
    applyFilter();
    if (studio.open) studio.close();
  }

  function applyFilter(keepScroll) {
    const q = S.q.trim().toLowerCase();
    const cat = activeCat();
    let list = activeFonts().filter((f) => {
      if (q) return f.name.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q);   // search looks through all fonts
      if (cat.startsWith('font:')) return f.id === cat.slice(5);
      if (cat === 'Favourites' && !S.favs.includes(f.id)) return false;
      if (cat !== 'All' && cat !== 'Favourites' && f.cat !== cat) return false;
      if (q && !(f.name.toLowerCase().includes(q) || f.cat.toLowerCase().includes(q) || (f.note || '').toLowerCase().includes(q))) return false;
      return true;
    });
    if (S.sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (S.sort === 'fav') list = [...list].sort((a, b) => (S.favs.includes(b.id) - S.favs.includes(a.id)) || a.order - b.order);
    const shownList = list.slice(0, pageLimit);
    const shown = new Set(shownList.map((f) => f.id));
    for (const el of [...grid.children]) {
      if (!shown.has(el.dataset.id)) { io.unobserve(el); visible.delete(el.dataset.id); el.remove(); }
    }
    for (const f of shownList) {
      const card = cards.get(f.id) || createCard(f);
      grid.appendChild(card.el);
      io.observe(card.el);
    }
    const n = list.length.toLocaleString('en-IN');
    $('#fontCount').textContent = `${n} ${workScript() === 'en' ? 'English' : 'Telugu'} font${list.length === 1 ? '' : 's'}`;
    $('#emptyState').hidden = list.length > 0;
    const more = $('#btnMore');
    more.hidden = list.length <= pageLimit;
    more.textContent = `Show more fonts (showing ${shownList.length.toLocaleString('en-IN')} of ${n})`;
    const sel = workScript() === 'en' ? $('#englishFontSel') : $('#teluguFontSel');
    if (sel.value !== cat) sel.value = cat;
    $('#sort').value = S.sort;
    if (!keepScroll) invalidateAll(); else schedule();
  }

  function toggleFav(id) {
    const i = S.favs.indexOf(id);
    if (i >= 0) S.favs.splice(i, 1); else S.favs.push(id);
    syncFavs();
    const keepTe = S.cat, keepEn = S.enCat;
    renderPickers(); S.cat = keepTe; S.enCat = keepEn;
    if (activeCat() === 'Favourites' || S.sort === 'fav') applyFilter();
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
    const opts = { text: S.text, font: card.font, style: S.style, scale: dpr, width: Math.round(cssW * dpr), padding: pad, colorFor: colorFn(), placeholder: placeholderText() };
    const r = render(card.canvas, opts);
    const minH = Math.round(150 * dpr);
    if (r.height < minH) render(card.canvas, Object.assign(opts, { height: minH }));  // fill the preview box
    card.canvas.style.height = (card.canvas.height / dpr) + 'px';
    card.el.classList.remove('loading');
    card.el.classList.toggle('transparent', S.style.bg.type === 'none');
    $('.fc-warn', card.el).hidden = loaded;
  }

  const placeholderText = () => (workScript() === 'en' ? 'Hello' : 'నమస్కారం');

  /* ---------------------------------------------------------------- export */
  function exportOptions(font, over = {}) {
    const fmt = over.format || S.exp.format;
    const style = over.transparent ? Object.assign(clone(S.style), { bg: Object.assign(clone(S.style.bg), { type: 'none' }) }) : S.style;
    const o = { text: S.text, font, style, opaque: fmt === 'jpeg', colorFor: colorFn(), placeholder: placeholderText() };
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

  // Inside the Akshara Android app, files are saved to Downloads/Akshara through the app.
  const androidApp = window.AksharaAndroid && typeof window.AksharaAndroid.saveFile === 'function' ? window.AksharaAndroid : null;
  const blobToBase64 = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

  // Big files (videos) go to the Android app in 512 KB pieces so memory never runs out.
  async function saveToAndroid(blob, name) {
    const mime = blob.type || '';
    if (typeof androidApp.beginFile === 'function' && blob.size > 512 * 1024) {
      const id = androidApp.beginFile(name, mime);
    if (!id) throw new Error('could not start the file');
      const CHUNK = 512 * 1024;   // each piece is base64-decoded on its own by the app
      for (let i = 0; i < blob.size; i += CHUNK) {
        if (!androidApp.appendFile(id, await blobToBase64(blob.slice(i, i + CHUNK)))) throw new Error('append failed');
      }
      androidApp.finishFile(id);
    } else {
      androidApp.saveFile(await blobToBase64(blob), name, mime);
    }
  }

  async function downloadBlob(blob, name) {
    if (androidApp) {
      try {
        await saveToAndroid(blob, name);                                         // the app shows its own message
        if (androidApp.onDownload) androidApp.onDownload();                     // lets the app show an occasional ad
        return false;
      }
      catch (e) { toast('Couldn’t save the file'); return false; }
    }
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
    if (hostDownloads && !font.local && !androidApp) return;   // inside Claude: let the link open the file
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
  function fillStudioFonts() {
    const sel = $('#stFont');
    const list = activeFonts();
    const cats = workScript() === 'en' ? EN_CATS : TE_CATS;
    sel.innerHTML = cats.map((c) => `<optgroup label="${c === 'Mono' ? 'Monospace' : c}">${
      list.filter((f) => f.cat === c).map((f) => `<option value="${f.id}">${f.name}</option>`).join('')}</optgroup>`).join('');
  }
  let stRaf = 0;
  const studioFont = () => FONT_BY_ID.get(stFontId) || activeFonts()[0];

  function buildStudio() {
    const sel = $('#stFont');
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
      const want = workScript() === 'en' ? 'english' : 'telugu';
      if (S.mode !== want) setMode(want);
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
    // step through the fonts in the gallery's current order (filters and sort applied)
    const inGrid = [...grid.children].map((el) => el.dataset.id);
    const order = inGrid.includes(stFontId) ? inGrid : [...$('#stFont').options].map((o) => o.value);
    const i = order.indexOf(stFontId);
    stFontId = order[(i + d + order.length) % order.length];
    refreshStudio();
  }

  function openStudio(id) {
    stFontId = id;
    fillStudioFonts();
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
    const bar = t === 'light' ? '#f7f5fb' : '#0f0c1d';
    document.querySelector('meta[name="theme-color"]').content = bar;
    const app = window.AksharaAndroid;
    if (app && typeof app.setSystemBars === 'function') app.setSystemBars(bar, t === 'light');
  }

  function shareLink() {
    const used = {};
    for (const w of uniqueWords()) if (S.colors.words[w]) used[w] = S.colors.words[w];
    const data = { t: S.text, s: S.style, c: { mode: S.colors.mode, palette: S.colors.palette, offset: S.colors.offset, words: used } };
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

  /* ---------------------------------------------------------------- about / Android app state */
  // The Android app reports its state (ads, purchase, privacy options) through window.aksharaAndroidState.
  const AND = { adFree: false, price: '', ads: false, privacyOptions: false, version: '' };

  function renderAndroidState() {
    const inApp = !!(window.AksharaAndroid && window.AksharaAndroid.isApp);
    $('#aboutApp').hidden = !inApp;
    if (!inApp) return;
    const label = AND.price ? `Remove ads · ${AND.price}` : 'Remove ads';
    for (const id of ['#btnRemoveAds', '#aboutRemoveAds']) {
      const b = $(id);
      b.hidden = AND.adFree || !AND.ads;
      b.textContent = label;
    }
    $('#adStatus').textContent = AND.adFree ? 'Ad-free: thank you for supporting Akshara!' : 'Ads help keep Akshara free.';
    $('#aboutPrivacyOptions').hidden = !AND.privacyOptions;
    if (AND.version) $('#appVersion').textContent = 'Android ' + AND.version;
  }

  window.aksharaAndroidState = (state) => {
    try { Object.assign(AND, typeof state === 'string' ? JSON.parse(state) : state); } catch (e) { /* ignore */ }
    renderAndroidState();
  };

  function buildAbout() {
    const dlg = $('#about');
    const open = () => { renderAndroidState(); dlg.showModal(); };
    $('#btnAbout').onclick = open;
    $('#btnAboutFoot').onclick = open;
    $('#aboutClose').onclick = () => dlg.close();
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    const buy = () => { if (window.AksharaAndroid && window.AksharaAndroid.buyRemoveAds) window.AksharaAndroid.buyRemoveAds(); };
    $('#btnRemoveAds').onclick = buy;
    $('#aboutRemoveAds').onclick = buy;
    $('#aboutPrivacyOptions').onclick = () => { if (window.AksharaAndroid && window.AksharaAndroid.showPrivacyOptions) window.AksharaAndroid.showPrivacyOptions(); };
    if (window.AksharaAndroid && window.AksharaAndroid.getState) window.aksharaAndroidState(window.AksharaAndroid.getState());
    renderAndroidState();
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
    buildColours();
    buildAbout();

    $('#fromLang').addEventListener('change', (e) => setLang(e.target.value, S.lang.to));
    $('#toLang').addEventListener('change', (e) => setLang(S.lang.from, e.target.value));
    $('#btnSwap').onclick = swapLanguages;
    $('#altBtn').onclick = () => {
      if (!altResult) return;
      const current = S.text;
      const label = altResult.label === 'By sound:' ? 'Translation:' : 'By sound:';
      setText(altResult.text);
      setAlt({ text: current, label });
    };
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
    $('#search').addEventListener('input', (e) => { S.q = e.target.value; pageLimit = PAGE_SIZE; applyFilter(); });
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
        const first = grid.firstElementChild && FONT_BY_ID.get(grid.firstElementChild.dataset.id);
        quickExport(studio.open ? studioFont() : first || activeFonts()[0], 'download');
      }
    });

    setLang(S.lang.from, S.lang.to);
    syncPickers();
    applyFilter();
    loadLexicon();

    if (S.openFont && FONT_BY_ID.has(S.openFont)) openStudio(S.openFont);

    if (androidApp) document.documentElement.classList.add('in-android-app');
    if (!androidApp && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // redraw once web fonts finish loading
    document.fonts && document.fonts.ready.then(invalidateAll);
  }

  init();

  // Shared with the Photo & Video tab (js/media.js)
  window.AksharaApp = {
    FONTS, EN_FONTS, FONT_BY_ID, ensureFont, toast, downloadBlob,
    toTelugu: (t) => transliterate(t, { choices: S.choices }),
    getText: () => S.text,
  };
})();

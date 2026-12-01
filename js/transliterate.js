/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/*
 * English (phonetic) → Telugu transliterator.
 * Works fully offline. Scheme is close to Lekhini / RTS:
 *   namaskaaram → నమస్కారం   telugu → తెలుగు   kRShNa → కృష్ణ
 * Case matters for retroflex letters: t త / T ట, d ద / D డ, n న / N ణ, l ల / L ళ, s స / S శ / Sh ష
 * Use "_" to break a combination (k_h → క్హ) or to keep a final consonant (nam_ → నమ్).
 */
(function (global) {
  'use strict';

  const VIRAMA = '్';
  const ANUSVARA = 'ం';

  // roman → [independent vowel, vowel sign]
  const VOWELS = {
    a: ['అ', ''],
    aa: ['ఆ', 'ా'], A: ['ఆ', 'ా'],
    i: ['ఇ', 'ి'],
    ii: ['ఈ', 'ీ'], ee: ['ఈ', 'ీ'], I: ['ఈ', 'ీ'],
    u: ['ఉ', 'ు'],
    uu: ['ఊ', 'ూ'], oo: ['ఊ', 'ూ'], U: ['ఊ', 'ూ'],
    R: ['ఋ', 'ృ'], RR: ['ౠ', 'ౄ'],
    e: ['ఎ', 'ె'],
    E: ['ఏ', 'ే'], ae: ['ఏ', 'ే'],
    ai: ['ఐ', 'ై'],
    o: ['ఒ', 'ొ'],
    O: ['ఓ', 'ో'],
    au: ['ఔ', 'ౌ'], ou: ['ఔ', 'ౌ'],
  };

  const CONSONANTS = {
    ksh: 'క్ష', x: 'క్ష',
    jn: 'జ్ఞ',
    kh: 'ఖ', k: 'క', q: 'క',
    gh: 'ఘ', g: 'గ',
    '~m': 'ఙ', '~n': 'ఞ', '~r': 'ఱ',
    chh: 'ఛ', ch: 'చ', c: 'చ',
    jh: 'ఝ', j: 'జ', z: 'జ',
    Th: 'ఠ', T: 'ట', Dh: 'ఢ', D: 'డ', N: 'ణ',
    th: 'థ', t: 'త', dh: 'ధ', d: 'ద', n: 'న',
    ph: 'ఫ', f: 'ఫ', p: 'ప',
    bh: 'భ', b: 'బ', m: 'మ',
    y: 'య', r: 'ర', l: 'ల', L: 'ళ', v: 'వ', w: 'వ',
    Sh: 'ష', sh: 'శ', S: 'శ', s: 'స', h: 'హ',
  };

  const MODIFIERS = { M: ANUSVARA, H: 'ః', '~M': 'ఁ' };

  // Letters whose uppercase has no special meaning → treat as lowercase.
  const FOLD = new Set('BCFGJKPQVWXYZ'.split(''));

  // Nasals that become anusvara (ం) before these consonants are NOT converted.
  const NO_ANUSVARA_AFTER = {
    n: new Set(['n', 'm', 'y', 'r', 'l', 'v', 'w', 'L', 'N', '~r']),
    m: new Set(['m', 'n', 'y', 'r', 'l', 'v', 'w', 'L', 'N', '~r']),
  };

  const KEYS = [
    ...Object.keys(VOWELS).map((k) => [k, 'v']),
    ...Object.keys(CONSONANTS).map((k) => [k, 'c']),
    ...Object.keys(MODIFIERS).map((k) => [k, 'm']),
  ].sort((a, b) => b[0].length - a[0].length);

  function fold(str) {
    let out = '';
    for (const ch of str) out += FOLD.has(ch) ? ch.toLowerCase() : ch;
    return out;
  }

  function matchAt(src, i) {
    for (const [key, type] of KEYS) {
      if (src.startsWith(key, i)) return { key, type, len: key.length };
    }
    return null;
  }

  const isLetter = (ch) => !!ch && /[A-Za-z~]/.test(ch);

  /* ---------- sounds-alike keys (used to match casual typing against a Telugu word list) ---------- */

  const C2R = { // consonant → how people casually type it
    'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'n', 'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'n',
    'ట': 't', 'ఠ': 'th', 'డ': 'd', 'ఢ': 'dh', 'ణ': 'n', 'త': 't', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
    'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm', 'య': 'y', 'ర': 'r', 'ఱ': 'r', 'ల': 'l', 'ళ': 'l',
    'వ': 'v', 'శ': 'sh', 'ష': 'sh', 'స': 's', 'హ': 'h',
  };
  const V2R = { 'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo', 'ఋ': 'ru', 'ౠ': 'roo',
    'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au' };
  const S2R = { 'ా': 'aa', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo', 'ృ': 'ru', 'ౄ': 'roo',
    'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au' };

  /** Telugu word → how people usually type it in English letters (lowercase, lossy). */
  function teluguToCasual(word, opts = {}) {
    let out = '';
    const chars = [...word.normalize('NFC').replace(/[\u200c\u200d]/g, '')];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], next = chars[i + 1];
      if (C2R[ch]) {
        out += C2R[ch];
        if (next === VIRAMA) { i++; continue; }
        if (S2R[next]) { out += next === 'ృ' && opts.ri ? 'ri' : S2R[next]; i++; continue; }
        out += 'a';
      } else if (V2R[ch]) out += V2R[ch];
      else if (ch === ANUSVARA) out += /^[pbm]/.test(C2R[next] || '') || !next ? 'm' : 'n';
      else if (ch === 'ః') out += 'h';
      else if (ch === 'ఁ') { /* skip */ }
      else out += ch;
    }
    return out;
  }

  function baseKey(roman) {
    return roman.toLowerCase()
      .replace(/x/g, 'ks').replace(/w/g, 'v').replace(/f/g, 'p').replace(/z/g, 'j').replace(/q/g, 'k')
      .replace(/chh|ch/g, 'c').replace(/sh/g, 's')
      .replace(/([kgtdpbcj])h/g, '$1')                          // aspiration is rarely typed
      .replace(/[nm](?=[bcdgjklmnprstvyh])/g, 'M').replace(/m$/, 'M'); // ం / n / m before consonants
  }
  /** Loose key: ignores vowel length too (kona = కోన = కొన). */
  function looseKey(roman) {
    return baseKey(roman).replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/ae/g, 'e')
      .replace(/([aeiou])\1+/g, '$1');
  }
  /** Strict key: keeps explicitly long vowels (aa, ee, oo) apart from short ones. */
  function strictKey(roman) {
    return baseKey(roman).replace(/aa/g, 'A').replace(/ee|ii/g, 'I').replace(/oo|uu/g, 'U').replace(/ae/g, 'e')
      .replace(/([aeiou])\1+/g, '$1');
  }

  /* ---------- Telugu word lists (loaded on demand) ---------- */
  // COMMON: looseKey → real words, most common first (from a frequency list)
  // EXTRA:  looseKey → other dictionary words (no frequency; used only when no common word fits)
  let COMMON = null, EXTRA = null, COMMONSET = null, EXTRASET = null;
  function toSet(index) { const s = new Set(); for (const k in index) for (const w of index[k]) s.add(w); return s; }
  function setLexicon(common, extra) {
    if (common !== undefined) { COMMON = common; COMMONSET = common ? toSet(common) : null; }
    if (extra !== undefined) { EXTRA = extra; EXTRASET = extra ? toSet(extra) : null; }
  }
  const hasLexicon = () => !!(COMMON || EXTRA);

  function distance(a, b) {               // Levenshtein, on code points
    a = [...a]; b = [...b];
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const t = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
        prev = t;
      }
    }
    return d[b.length];
  }

  // Words whose typed form also keeps the explicitly long vowels (aa, ee, oo) come first.
  function rank(list, word) {
    const sk = strictKey(word);
    const exact = list.filter((w) => strictKey(teluguToCasual(w)) === sk || strictKey(teluguToCasual(w, { ri: true })) === sk);
    return [...exact, ...list.filter((w) => !exact.includes(w))];
  }

  /** Real-word candidates for a typed (lowercase) word: { common: [...], extra: [...] }, best first. */
  function candidates(word) {
    const key = looseKey(word);
    const strict = core(applyEndingRules(word.toLowerCase()));
    const common = COMMON ? rank(COMMON[key] || [], word) : [];
    let extra = EXTRA ? rank(EXTRA[key] || [], word) : [];
    extra = extra.map((w, i) => [w, i, distance(w, strict)]).sort((a, b) => a[2] - b[2] || a[1] - b[1]).map((x) => x[0]);
    return { common, extra, strict };
  }

  /** Pick the best Telugu word for a casual lowercase word, or null to fall back to the letter rules. */
  function bestWord(word) {
    if (!hasLexicon()) return null;
    const { common, extra, strict } = candidates(word);
    if (COMMONSET && COMMONSET.has(strict)) return strict;          // what you typed is already a common word
    if (common.length) return common[0];                            // most common word that sounds the same
    if (EXTRASET && EXTRASET.has(strict)) return strict;
    if (extra.length) return extra[0];
    return null;
  }

  /* ---------- smart layer: common words + spelling rules for casual (lowercase) typing ---------- */

  const dict = () => global.TELUGU_WORDS || {};

  // Endings that are almost always retroflex ḍ in Telugu when typed with a plain "d".
  function applyEndingRules(w) {
    if (w.length >= 5 && /udu$/.test(w)) return w.slice(0, -3) + 'uDu';      // appudu, raamudu, devudu → ుడు
    if (w.length >= 6 && /aadu$/.test(w)) return w.slice(0, -4) + 'aaDu';    // cheppaadu, vachaadu → ాడు
    if (w.length >= 6 && /ledh?u$/.test(w)) return w.replace(/ledh?u$/, 'lEdu'); // cheppaledu, raaledu → లేదు
    if (w.length >= 5 && /esh$/.test(w)) return w.slice(0, -3) + 'ESh';      // naresh, mahesh → ేష్
    if (w.length >= 5 && /ish$/.test(w)) return w.slice(0, -3) + 'ISh';      // satish, harish → ీష్
    return w;
  }

  // One word of letters → Telugu. Capitals mean "exact sounds", so only all-lowercase words
  // (or a phone's automatic capital on the first letter) use the word list and ending rules.
  function convertWord(word, opts) {
    if (opts.smartWords !== false) {
      const lower = word.toLowerCase();
      // A capital only on the first letter is name / sentence capitalisation (Ramakrishna, Tirupati),
      // not an exact-sound letter, so the word is treated like lowercase typing.
      const casual = word === lower || (word.length > 1 && word.slice(1) === lower.slice(1));
      if (casual) {
        const own = opts.choices;                                   // words the person picked themselves
        if (own && Object.prototype.hasOwnProperty.call(own, lower)) return own[lower];
        const d = dict();
        if (Object.prototype.hasOwnProperty.call(d, lower)) return d[lower];
        if (opts.lexicon !== false) {
          const best = bestWord(lower);
          if (best) return best;
        }
        const joined = splitCompound(lower, opts);                   // ramakrishna = rama + krishna
        if (joined) return joined;
        return core(applyEndingRules(lower), opts);
      }
    }
    return core(word, opts);
  }

  // A known word, from the word list or the Telugu dictionary (no guessing).
  function knownWord(w, opts) {
    const d = dict();
    if (opts.choices && Object.prototype.hasOwnProperty.call(opts.choices, w)) return opts.choices[w];
    if (Object.prototype.hasOwnProperty.call(d, w)) return d[w];
    if (opts.lexicon !== false && w.length >= 4) return bestWord(w);
    return null;
  }

  // Two known words written together: ramakrishna → rama + krishna → రామకృష్ణ.
  function splitCompound(w, opts) {
    if (w.length < 6) return null;
    for (let i = w.length - 3; i >= 3; i--) {          // prefer the longest first part
      const left = w.slice(0, i), right = w.slice(i);
      const a = knownWord(left, opts);
      if (!a) continue;
      const b = knownWord(right, opts) || (right.length >= 4 && Object.prototype.hasOwnProperty.call(dict(), right) ? dict()[right] : null);
      if (b) return a + b;
    }
    return null;
  }

  /**
   * @param {string} input   roman text (Telugu characters already present are kept as-is)
   * @param {{smartNasal?: boolean, smartWords?: boolean}} opts
   */
  function transliterate(input, opts = {}) {
    return String(input).replace(/[A-Za-z~_]+/g, (w) => convertWord(w, opts));
  }

  /** Same as transliterate, but returns pieces: [{ text, typed? }] — typed is set for converted words. */
  function transliterateTokens(input, opts = {}) {
    const out = [];
    String(input).split(/([A-Za-z~_]+)/).forEach((part, i) => {
      if (!part) return;
      if (i % 2) out.push({ text: convertWord(part, opts), typed: part });
      else out.push({ text: part });
    });
    return out;
  }

  /** Every sensible Telugu spelling for a typed word (for the "pick another spelling" menu). */
  function alternatives(word, opts = {}) {
    const lower = word.toLowerCase();
    const seen = new Set(), list = [];
    const add = (w, tag) => { if (w && !seen.has(w)) { seen.add(w); list.push({ text: w, tag }); } };
    if (opts.choices && opts.choices[lower]) add(opts.choices[lower], 'yours');
    const d = dict();
    if (Object.prototype.hasOwnProperty.call(d, lower)) add(d[lower], 'common');
    const c = candidates(lower);
    c.common.slice(0, 6).forEach((w) => add(w, 'common'));
    c.extra.slice(0, 4).forEach((w) => add(w, 'dictionary'));
    add(core(word), 'letters');                    // exactly as typed, letter by letter
    add(core(applyEndingRules(lower)), 'letters');
    return list;
  }

  /* ---------- core letter-by-letter engine ---------- */
  function core(input, opts = {}) {
    const smart = opts.smartNasal !== false;
    const src = fold(input);
    let out = '';
    let prevCons = false;
    let i = 0;

    while (i < src.length) {
      const ch = src[i];

      if (ch === '_') { // explicit separator
        if (prevCons && !isLetter(src[i + 1])) out += VIRAMA;
        if (!isLetter(src[i + 1])) prevCons = false;
        i++;
        continue;
      }

      let m = matchAt(src, i);
      // M / H only act as ం / ః right after a vowel; elsewhere they are plain m / h.
      if (m && m.type === 'm' && (m.key === 'M' || m.key === 'H') &&
          (prevCons || !/[ఀ-౿]$/.test(out))) {
        m = { key: m.key.toLowerCase(), type: 'c', len: 1 };
      }
      if (!m) {
        if (prevCons) out += VIRAMA;
        prevCons = false;
        out += ch;
        i++;
        continue;
      }

      if (m.type === 'c') {
        // Smart nasal: n/m before a consonant → ం ; word-final m → ం
        if (smart && (m.key === 'n' || m.key === 'm') && !prevCons && out && !/\s$/.test(out)) {
          const next = matchAt(src, i + 1);
          const atWordEnd = !isLetter(src[i + 1]) && src[i + 1] !== '_';
          if ((next && next.type === 'c' && !NO_ANUSVARA_AFTER[m.key].has(next.key)) ||
              (m.key === 'm' && atWordEnd)) {
            out += ANUSVARA;
            prevCons = false;
            i += m.len;
            continue;
          }
        }
        if (prevCons) out += VIRAMA;
        out += CONSONANTS[m.key];
        prevCons = true;
      } else if (m.type === 'v') {
        const [indep, sign] = VOWELS[m.key];
        out += prevCons ? sign : indep;
        prevCons = false;
      } else {
        out += MODIFIERS[m.key];
        prevCons = false;
      }
      i += m.len;
    }
    if (prevCons) out += VIRAMA;
    return out;
  }

  const CHEATSHEET = [
    ['Vowels', 'a అ · aa/A ఆ · i ఇ · ee/I ఈ · u ఉ · oo/U ఊ · e ఎ · E ఏ · ai ఐ · o ఒ · O ఓ · au ఔ · R ఋ'],
    ['Consonants', 'k క · kh ఖ · g గ · gh ఘ · ch చ · chh ఛ · j జ · jh ఝ · T ట · Th ఠ · D డ · Dh ఢ · N ణ'],
    ['', 't త · th థ · d ద · dh ధ · n న · p ప · ph/f ఫ · b బ · bh భ · m మ · y య · r ర · l ల · L ళ · v వ'],
    ['', 'S/sh శ · Sh ష · s స · h హ · x/ksh క్ష · jn జ్ఞ · ~r ఱ'],
    ['Signs', 'M ం · H ః · ~M ఁ · _ breaks a combination (nam_ → నమ్)'],
    ['Examples', 'namaskaaram నమస్కారం · telugu తెలుగు · appudu అప్పుడు · kRShNa కృష్ణ'],
  ];

  const isKnownWord = (w) => !!knownWord(String(w).toLowerCase(), {});
  const api = { transliterate, transliterateTokens, alternatives, isKnownWord, CHEATSHEET, core, teluguToCasual, looseKey, strictKey, setLexicon, hasLexicon, candidates, bestWord, applyEndingRules };
  global.Transliterator = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

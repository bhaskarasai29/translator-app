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

  /* ---------- smart layer: common words + spelling rules for casual (lowercase) typing ---------- */

  const dict = () => global.TELUGU_WORDS || {};

  // Endings that are almost always retroflex ḍ in Telugu when typed with a plain "d".
  function applyEndingRules(w) {
    if (w.length >= 5 && /udu$/.test(w)) return w.slice(0, -3) + 'uDu';      // appudu, raamudu, devudu → ుడు
    if (w.length >= 6 && /aadu$/.test(w)) return w.slice(0, -4) + 'aaDu';    // cheppaadu, vachaadu → ాడు
    if (w.length >= 6 && /ledh?u$/.test(w)) return w.replace(/ledh?u$/, 'lEdu'); // cheppaledu, raaledu → లేదు
    return w;
  }

  // One word of letters → Telugu. Capitals mean "exact sounds", so only all-lowercase words
  // (or a phone's automatic capital on the first letter) use the word list and ending rules.
  function convertWord(word, opts) {
    if (opts.smartWords !== false) {
      const lower = word.toLowerCase();
      const casual = word === lower || (word.length > 1 && word.slice(1) === lower.slice(1));
      if (casual) {
        const d = dict();
        if (Object.prototype.hasOwnProperty.call(d, lower)) return d[lower];
        if (word === lower) return core(applyEndingRules(lower), opts);
      }
    }
    return core(word, opts);
  }

  /**
   * @param {string} input   roman text (Telugu characters already present are kept as-is)
   * @param {{smartNasal?: boolean, smartWords?: boolean}} opts
   */
  function transliterate(input, opts = {}) {
    return String(input).replace(/[A-Za-z~_]+/g, (w) => convertWord(w, opts));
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

  global.Transliterator = { transliterate, CHEATSHEET, core };
  if (typeof module !== 'undefined') module.exports = { transliterate, CHEATSHEET, core };
})(typeof window !== 'undefined' ? window : globalThis);

/*! Akshara — Telugu Font Studio | Copyright (c) 2026 brotherstwin. All rights reserved. */
/*
 * Telugu fonts. Most come from Google Fonts (SIL Open Font License 1.1).
 * Fonts with `local` ship with the app in /fonts and load from that file.
 * They're free for personal and commercial use, and they load on demand from fonts.googleapis.com.
 * w = weights requested from Google Fonts (only weights the family actually has).
 */
window.TELUGU_FONTS = [
  { name: 'Ramabhadra',           cat: 'Display', w: [400], note: 'Heavy headline font for posters & banners' },
  { name: 'Ponnala',              cat: 'Display', w: [400], note: 'Rounded, friendly display letters' },
  { name: 'Gidugu',               cat: 'Display', w: [400], note: 'Bold calligraphic display' },
  { name: 'Timmana',              cat: 'Display', w: [400], note: 'Tall condensed display' },
  { name: 'Ravi Prakash',         cat: 'Display', w: [400], note: 'Playful brush-style display' },
  { name: 'Lakki Reddy',          cat: 'Display', w: [400], note: 'Decorative headline font' },
  { name: 'Gurajada',             cat: 'Display', w: [400], note: 'Hand-drawn feel for titles' },
  { name: 'Baloo Tammudu 2',      cat: 'Display', w: [400, 500, 600, 700, 800], note: 'Chunky & round, great for social posts' },
  { name: 'Sirivennela',          cat: 'Script',  w: [400], note: 'Flowing script for headings' },
  { name: 'Akaya Telivigala',     cat: 'Script',  w: [400], note: 'Fun, quirky script' },
  { name: 'Suguna',               cat: 'Script',  w: [400], note: 'Light handwritten style', local: 'fonts/suguna.ttf' },
  { name: 'Mandali',              cat: 'Sans',    w: [400], note: 'Clean news-style text font' },
  { name: 'NTR',                  cat: 'Sans',    w: [400], note: 'Strong, readable sans' },
  { name: 'Mallanna',             cat: 'Sans',    w: [400], note: 'Light, open sans' },
  { name: 'Tenali Ramakrishna',   cat: 'Sans',    w: [400], note: 'Narrow sans for headlines' },
  { name: 'Dhurjati',             cat: 'Sans',    w: [400], note: 'Monoline sans' },
  { name: 'Chathura',             cat: 'Sans',    w: [100, 300, 400, 700, 800], note: 'Ultra-condensed, five weights' },
  { name: 'Noto Sans Telugu',     cat: 'Sans',    w: [300, 400, 500, 600, 700, 800], note: 'Google’s workhorse UI font' },
  { name: 'Hind Guntur',          cat: 'Sans',    w: [300, 400, 500, 600, 700], note: 'Modern sans for UI & print' },
  { name: 'Anek Telugu',          cat: 'Sans',    w: [300, 400, 500, 600, 700, 800], note: 'Contemporary sans family' },
  { name: 'Peddana',              cat: 'Serif',   w: [400], note: 'Classic book-style serif' },
  { name: 'Suranna',              cat: 'Serif',   w: [400], note: 'Traditional print serif' },
  { name: 'Suravaram',            cat: 'Serif',   w: [400], note: 'Elegant serif for body text' },
  { name: 'Ramaraja',             cat: 'Serif',   w: [400], note: 'Stately serif for titles' },
  { name: 'Sree Krushnadevaraya', cat: 'Serif',   w: [400], note: 'Old-style literary serif' },
  { name: 'Noto Serif Telugu',    cat: 'Serif',   w: [300, 400, 500, 600, 700, 800], note: 'Refined serif with many weights' },
  { name: 'Tiro Telugu',          cat: 'Serif',   w: [400], note: 'Calligraphic serif by Tiro Typeworks' },
];

/* Official TTF files in Google's font repository (github.com/google/fonts), used by the "Font" button. */
const GOOGLE_TTF = {
  'Ramabhadra': 'ramabhadra/Ramabhadra-Regular.ttf',
  'Ponnala': 'ponnala/Ponnala-Regular.ttf',
  'Gidugu': 'gidugu/Gidugu-Regular.ttf',
  'Timmana': 'timmana/Timmana-Regular.ttf',
  'Ravi Prakash': 'raviprakash/RaviPrakash-Regular.ttf',
  'Lakki Reddy': 'lakkireddy/LakkiReddy-Regular.ttf',
  'Gurajada': 'gurajada/Gurajada-Regular.ttf',
  'Baloo Tammudu 2': 'balootammudu2/BalooTammudu2[wght].ttf',
  'Sirivennela': 'sirivennela/Sirivennela-Regular.ttf',
  'Akaya Telivigala': 'akayatelivigala/AkayaTelivigala-Regular.ttf',
  'Mandali': 'mandali/Mandali-Regular.ttf',
  'NTR': 'ntr/NTR-Regular.ttf',
  'Mallanna': 'mallanna/Mallanna-Regular.ttf',
  'Tenali Ramakrishna': 'tenaliramakrishna/TenaliRamakrishna-Regular.ttf',
  'Dhurjati': 'dhurjati/Dhurjati-Regular.ttf',
  'Chathura': 'chathura/Chathura-Regular.ttf',
  'Noto Sans Telugu': 'notosanstelugu/NotoSansTelugu[wdth,wght].ttf',
  'Hind Guntur': 'hindguntur/HindGuntur-Regular.ttf',
  'Anek Telugu': 'anektelugu/AnekTelugu[wdth,wght].ttf',
  'Peddana': 'peddana/Peddana-Regular.ttf',
  'Suranna': 'suranna/Suranna-Regular.ttf',
  'Suravaram': 'suravaram/Suravaram-Regular.ttf',
  'Ramaraja': 'ramaraja/Ramaraja-Regular.ttf',
  'Sree Krushnadevaraya': 'sreekrushnadevaraya/SreeKrushnadevaraya-Regular.ttf',
  'Noto Serif Telugu': 'notoseriftelugu/NotoSerifTelugu[wght].ttf',
  'Tiro Telugu': 'tirotelugu/TiroTelugu-Regular.ttf',
};

window.TELUGU_FONTS.forEach((f, i) => {
  f.id = f.name.toLowerCase().replace(/\s+/g, '-');
  f.order = i;
  f.css = `"${f.name}"`;
  f.fileName = f.name.replace(/\s+/g, '') + '.ttf';
  if (f.local) {
    f.page = f.local;   // "Get this font" downloads the bundled file
    f.ttf = f.local;
  } else {
    f.ttf = 'https://raw.githubusercontent.com/google/fonts/main/ofl/' + encodeURI(GOOGLE_TTF[f.name]).replace(/,/g, '%2C');
    f.url = 'https://fonts.googleapis.com/css2?family=' + f.name.replace(/ /g, '+') +
            (f.w.length > 1 ? ':wght@' + f.w.join(';') : '') + '&display=swap';
    f.page = 'https://fonts.google.com/specimen/' + f.name.replace(/ /g, '+');
  }
});

/* Style presets (colour themes). Every field is optional and is merged over the current style. */
window.STYLE_PRESETS = [
  { id: 'grey',     name: 'Light Grey',   text: { type: 'solid', c1: '#111111' }, bg: { type: 'solid', c1: '#e6e6e9' }, shadow: { on: false }, stroke: { on: false } },
  { id: 'classic',  name: 'Classic',      text: { type: 'solid', c1: '#111111' }, bg: { type: 'solid', c1: '#ffffff' }, shadow: { on: false }, stroke: { on: false } },
  { id: 'gold',     name: 'Royal Gold',   text: { type: 'gradient', c1: '#fff1a8', c2: '#c8892b', angle: 90 }, bg: { type: 'gradient', c1: '#140d2e', c2: '#2b1a55', angle: 135 }, shadow: { on: true, color: '#000000', blur: 18, x: 0, y: 6 }, stroke: { on: false } },
  { id: 'sankranti',name: 'Sankranti',    text: { type: 'solid', c1: '#ffffff' }, bg: { type: 'gradient', c1: '#ff9f43', c2: '#ee3d6e', angle: 135 }, shadow: { on: true, color: '#5a1022', blur: 12, x: 0, y: 5 }, stroke: { on: false } },
  { id: 'neon',     name: 'Neon Night',   text: { type: 'solid', c1: '#7df9ff' }, bg: { type: 'solid', c1: '#07020f' }, shadow: { on: true, color: '#00e5ff', blur: 28, x: 0, y: 0 }, stroke: { on: false } },
  { id: 'temple',   name: 'Temple Red',   text: { type: 'solid', c1: '#ffd36b' }, bg: { type: 'gradient', c1: '#8b0f0f', c2: '#4a0606', angle: 180 }, shadow: { on: true, color: '#2a0000', blur: 10, x: 3, y: 4 }, stroke: { on: true, color: '#3b0000', width: 2 } },
  { id: 'peacock',  name: 'Peacock',      text: { type: 'gradient', c1: '#7cf0d1', c2: '#4cc9f0', angle: 0 }, bg: { type: 'gradient', c1: '#00323d', c2: '#0b5e47', angle: 160 }, shadow: { on: true, color: '#001a1f', blur: 14, x: 0, y: 6 }, stroke: { on: false } },
  { id: 'sticker',  name: 'Sticker',      text: { type: 'solid', c1: '#ffe14d' }, bg: { type: 'none' }, shadow: { on: true, color: '#000000', blur: 0, x: 5, y: 6 }, stroke: { on: true, color: '#111111', width: 6 } },
  { id: 'paper',    name: 'Old Paper',    text: { type: 'solid', c1: '#3b2614' }, bg: { type: 'solid', c1: '#f4ead5' }, shadow: { on: false }, stroke: { on: false } },
  { id: 'rose',     name: 'Rose',         text: { type: 'gradient', c1: '#ff4d8d', c2: '#8a2be2', angle: 90 }, bg: { type: 'solid', c1: '#fff0f5' }, shadow: { on: false }, stroke: { on: false } },
  { id: 'ugadi',    name: 'Ugadi',        text: { type: 'solid', c1: '#1f5f2b' }, bg: { type: 'gradient', c1: '#fffbe0', c2: '#d9f2c4', angle: 135 }, shadow: { on: true, color: '#9ccc65', blur: 0, x: 3, y: 3 }, stroke: { on: false } },
  { id: 'fire',     name: 'Fire',         text: { type: 'gradient', c1: '#ffe259', c2: '#ff512f', angle: 270 }, bg: { type: 'solid', c1: '#160a05' }, shadow: { on: true, color: '#ff3d00', blur: 24, x: 0, y: 0 }, stroke: { on: false } },
  { id: 'ink',      name: 'Ink Outline',  text: { type: 'solid', c1: '#ffffff' }, bg: { type: 'solid', c1: '#ffffff' }, shadow: { on: false }, stroke: { on: true, color: '#1d3557', width: 3 } },
];

/* English fonts (Google Fonts, SIL OFL) for English letters and numbers mixed into Telugu text. */
window.ENGLISH_FONTS = [
  ['Clean', [['Poppins', [400, 700]], ['Montserrat', [400, 700]], ['Inter', [400, 700]], ['Roboto', [400, 700]],
             ['Open Sans', [400, 700]], ['Lato', [400, 700]], ['Nunito', [400, 700]], ['Raleway', [400, 700]]]],
  ['Bold & tall', [['Oswald', [400, 700]], ['Bebas Neue', [400]], ['Anton', [400]], ['Archivo Black', [400]]]],
  ['Elegant serif', [['Playfair Display', [400, 700]], ['Merriweather', [400, 700]], ['Lora', [400, 700]],
             ['Roboto Slab', [400, 700]], ['Cinzel', [400, 700]], ['Abril Fatface', [400]]]],
  ['Handwriting', [['Dancing Script', [400, 700]], ['Great Vibes', [400]], ['Pacifico', [400]], ['Lobster', [400]],
             ['Caveat', [400, 700]], ['Satisfy', [400]], ['Kaushan Script', [400]], ['Sacramento', [400]]]],
  ['Fun', [['Righteous', [400]], ['Bangers', [400]], ['Permanent Marker', [400]], ['Fredoka', [400, 700]],
             ['Monoton', [400]], ['Press Start 2P', [400]]]],
].map(([group, list]) => [group, list.map(([name, w]) => ({
  name, w, css: `"${name}"`,
  url: 'https://fonts.googleapis.com/css2?family=' + name.replace(/ /g, '+') + (w.length > 1 ? ':wght@' + w.join(';') : '') + '&display=swap',
}))]);

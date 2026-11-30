# Akshara: Telugu Font Studio

© 2026 **brotherstwin**. All rights reserved.

A fast, installable web app for making stylish Telugu text. Type in Telugu, type Telugu sounds in English letters, or translate an English sentence. Your text is previewed live in **26 free Telugu fonts**, with full control over colours, gradients, glow, outline and layout. You can then download a high-resolution image.

No build step, no server and no tracking. It's plain HTML, CSS and JavaScript.

## Features

| | |
|---|---|
| **Your text dashboard** | Google-Translate-style **From / To** dropdowns with 29 languages (English, Telugu, Hindi, Tamil, Kannada, Malayalam, Marathi, Bengali… plus world languages). **English → Telugu** types by sound as you type (`kona seema andaalu` → కోన సీమ అందాలు, offline). **English → Telugu (meaning)** and every other pair translate the meaning via MyMemory (needs internet). **Telugu → Telugu** lets you type or paste Telugu directly. ⇄ swaps the languages and moves the result into the input |
| **27 fonts** | Suguna (bundled in `fonts/`) plus every Telugu family on Google Fonts (Ramabhadra, Ponnala, Gidugu, Mandali, NTR, Sirivennela, Suranna, Tiro Telugu, Noto…). The Google fonts are under the SIL OFL, so they're free for personal & commercial use. Fonts load lazily as you scroll. |
| **Colours per word** | Below the text box: **Colour per word** (pick a colour for each word, remembered every time you use that word) or **Multi-colour** (Rainbow, Festive, Tiranga, Ocean, Royal, Candy palettes + shuffle). Effects: shadow, glow, outline, 3D, sticker |
| **Colours** | 12 colour themes (Royal Gold, Sankranti, Neon Night, Temple Red, Peacock, Sticker, Ugadi…) · solid or gradient text · solid / gradient / transparent background · 🎲 random palettes |
| **Effects** | Shadow or neon glow (colour, blur, offset) · outline (colour, width) · size, weight, alignment, line height, letter spacing, padding |
| **Font pickers** | **తెలుగు Telugu fonts**: choose a collection with counts (All 27, Display 8, Script 3, Sans 9, Serif 7, favourites) or a single font. **English fonts**: pick one of 32 English styles (Poppins, Playfair Display, Lobster, Dancing Script, Bebas Neue…) for English letters and numbers mixed into your Telugu text |
| **Quick downloads** | Every font card has **PNG** (image with background), **Transparent** (PNG without background) and **Font** (the .ttf file) buttons |
| **Studio** | Click any font to open it big. Switch fonts with ← →, then export **PNG / JPG / WEBP** at 1×–4×, or fixed sizes: Instagram square, WhatsApp/Instagram story, YouTube wide, banner |
| **Share** | Copy the image to the clipboard, share via the phone share sheet, copy the Telugu text, or copy a **link to your exact design** |
| **App feel** | Installable PWA (works offline after first visit), dark/light mode, favourites, search, filters, keyboard shortcuts, responsive mobile layout with a bottom-sheet style panel |

Previews and exports use the same canvas renderer, so the image you download looks exactly like the preview.

## Run locally

```bash
git clone https://github.com/bhaskarasai29/translator-app.git
cd translator-app
python3 -m http.server 8080      # or: npx serve .
# open http://localhost:8080
```

You can also open `index.html` straight from the file system, but the offline/PWA install only works over `http://localhost` or `https://`.

## Deploy (free)

**GitHub Pages:** repo **Settings → Pages → Source: Deploy from a branch → `main` / root**. Your app will be live at `https://bhaskarasai29.github.io/translator-app/`.

Netlify, Vercel and Cloudflare Pages also work: drag-and-drop the folder, with no build command.

## Project structure

```
index.html              App markup + icon sprite
css/styles.css          Design system, dark/light themes, responsive layout
js/fonts.js             Font list, colour themes, sample phrases  ← add fonts / themes here
js/dictionary.js        Common words typed casually → correct spelling  ← add words here
js/transliterate.js     Offline English → Telugu phonetic engine
js/render.js            Canvas text renderer (previews + exports)
js/app.js               State, UI, gallery, studio, export, sharing
sw.js                   Service worker (offline shell + font cache)
manifest.webmanifest    PWA manifest
icons/                  App icons
fonts/                  Bundled font files (Suguna)
```

## Customise

- **Add a colour theme:** add an entry to `STYLE_PRESETS` in `js/fonts.js`.
- **Add a Google font:** add `{ name, cat, w, note }` to `TELUGU_FONTS`. `name` must match the Google Fonts family name exactly, and `w` lists the weights it has.
- **Add your own font file:** put the `.ttf` in `fonts/`, then add `{ name, cat, w: [400], note, local: 'fonts/yourfont.ttf' }`. It must be a **Unicode** Telugu font. Old non-Unicode fonts (AMS, Anu, Gist/ISFOC) map Telugu letters onto English keys and will show garbled text. Also add the file to `SHELL` in `sw.js` so it works offline.
- **Rebrand:** change the colours in the `:root` block of `css/styles.css` and the name in `index.html` / `manifest.webmanifest`.

## Phonetic typing cheat sheet

| Type | Get | Type | Get | Type | Get |
|---|---|---|---|---|---|
| a / aa | అ / ఆ | i / ee | ఇ / ఈ | u / oo | ఉ / ఊ |
| e / E | ఎ / ఏ | o / O | ఒ / ఓ | ai / au | ఐ / ఔ |
| t / T | త / ట | d / D | ద / డ | n / N | న / ణ |
| l / L | ల / ళ | sh / Sh | శ / ష | ksh / jn | క్ష / జ్ఞ |
| M | ం | H | ః | R | ఋ (kR → కృ) |

**Dictionary matching:** every lowercase word you type is matched against ~126,000 real Telugu words (`data/`). If what you typed is already a real word it is kept; otherwise the most common word that sounds the same is used (appudu → అప్పుడు, kona → కోన). Tap any word in the result to pick another spelling, and your choice is remembered. On the 5,000 most-used Telugu words this gets **98.9%** right (the letter rules alone got 50.7%).

**Smart spelling:** all-lowercase words are also checked against a hand-made list of 440+ common words in `js/dictionary.js` (appudu → అప్పుడు, chaala → చాలా, vaadu → వాడు). Common endings are fixed too: `-udu` → ుడు, `-aadu` → ాడు, `-ledu` → లేదు. Add a capital anywhere in a word to skip this and type exact sounds. To add your own words, edit `js/dictionary.js`.

Before a consonant, `n` or `m` becomes ం automatically (andaru → అందరు), and so does an `m` at the end of a word (namaskaaram → నమస్కారం). Type `_` to break a combination or keep a final consonant (`nam_` → నమ్).

## Copyright & licence

© 2026 **brotherstwin**. All rights reserved.

The app's source code, design, graphics and icons belong to brotherstwin. They may not be copied, modified, redistributed or used in other projects without written permission. See [`LICENSE`](LICENSE) for the full terms.

Anyone may use the published app, and the images people create with it are theirs.

Third-party parts keep their own licences:
- Google Fonts families: SIL Open Font License 1.1, by their respective designers.
- `fonts/suguna.ttf`: by its original authors. The file has no licence information embedded, so check its terms before commercial use.
- Telugu word lists in `data/`: FrequencyWords (CC BY-SA 4.0) and the Hunspell te_IN dictionary (GPL v2+). See `data/README.md`.
- Translation: [MyMemory](https://mymemory.translated.net/) free API (anonymous use is limited to about 5,000 characters/day).

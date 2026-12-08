# Akshara: Telugu Font Studio

© 2026 **brotherstwin**. All rights reserved.

A fast, installable web app for making stylish Telugu text. Type in Telugu, type Telugu sounds in English letters, or translate an English sentence. Your text is previewed live in **26 free Telugu fonts**, with full control over colours, gradients, glow, outline and layout. You can then download a high-resolution image.

No build step, no server and no tracking. It's plain HTML, CSS and JavaScript.

## Features

| | |
|---|---|
| **Your text dashboard** | **From / To** dropdowns with 88 languages (English, Telugu, Hindi, all major Indian languages and world languages). **English → Telugu** types by sound (`kona seema andaalu` → కోన సీమ అందాలు, offline); **English → Telugu (meaning)** and every other pair translate the meaning (MyMemory, needs internet); the same language on both sides uses your text as typed. ⇄ swaps languages and moves the result into the input. Telugu on the right shows Telugu fonts; any other language shows English fonts |
| **Photo & Video captions** | A second tab beside *Your text*. Upload a photo or video, add as many Telugu / English captions as you like (type in English letters → తెలుగు, or paste Telugu), pick any Telugu or featured English font, size, colour, box (none / dark / light / colour), outline, shadow, bold, drag captions into place on the picture, and for videos set when each caption shows. **Download photo** (PNG / JPG, up to 4096 px) or **Download video** (H.264 MP4 where the device supports it, otherwise WebM, up to 1920 px, original sound kept). Everything happens on the device; nothing is uploaded |
| **27 Telugu fonts** | **Akshara Sanna** (a thin, airy style bundled with the app) plus every Telugu family on Google Fonts (Ramabhadra, Ponnala, Gidugu, Mandali, NTR, Sirivennela, Suranna, Tiro Telugu, Noto…). The Google fonts are under the SIL OFL, so they're free for personal & commercial use. Fonts load lazily as you scroll. |
| **Colours per word** | Below the text box your sentence appears as tappable words. Tap words, drag across a phrase, or press **Select whole sentence**, then pick one colour (13 swatches + custom) for everything selected. Nothing selected = the whole sentence. Word colours are remembered for next time. **Multi-colour** applies palettes (Rainbow, Festive, Tiranga, Ocean, Royal, Candy) with shuffle. Effects: shadow, glow, outline, 3D, sticker |
| **Earning (Android)** | Small AdMob banner + an occasional full-screen ad after downloads (at most every 3rd download, 2 minutes apart), Google's consent form where required, and a one-time **Remove ads** purchase via Google Play |
| **Colours** | 12 colour themes (Royal Gold, Sankranti, Neon Night, Temple Red, Peacock, Sticker, Ugadi…) · solid or gradient text · solid / gradient / transparent background · 🎲 random palettes |
| **Effects** | Shadow or neon glow (colour, blur, offset) · outline (colour, width) · size, weight, alignment, line height, letter spacing, padding |
| **Font pickers** | **తెలుగు Telugu fonts** (27) and **English fonts** (all 1,386 English families on Google Fonts; fonts that contain Telugu letters are left out). Pick a collection with counts or a single font. You work in one script at a time: the right-hand language decides which gallery you see, and the other picker is dimmed and switched off until you click it, so English fonts never touch Telugu words and the other way round. English gallery loads 36 at a time with *Show more* |
| **Quick downloads** | Every font card has **PNG** (image with background), **Transparent** (PNG without background) and **Font** (the .ttf file) buttons |
| **Studio** | Click any font to open it big. Switch fonts with ← →, then export **PNG / JPG / WEBP** at 1×–4×, or fixed sizes: Instagram square, WhatsApp/Instagram story, YouTube wide, banner |
| **Share** | Copy the image to the clipboard, share via the phone share sheet, copy the Telugu text, or copy a **link to your exact design** |
| **App feel** | Installable PWA (works offline after first visit), dark/light mode, favourites, search, filters, keyboard shortcuts, responsive mobile layout with a bottom-sheet style panel |

Previews and exports use the same canvas renderer, so the image you download looks exactly like the preview.

## Google Play

The app is ready for the Play Store. It's **free with Google AdMob ads**, and a one-time **Remove ads** purchase (product id `remove_ads`) turns them off. **[PLAY_STORE.md](PLAY_STORE.md)** is the step-by-step guide: accounts, GitHub secrets, listing text, data safety, content rating and release. The privacy policy is in [PRIVACY.md](PRIVACY.md), and the feature graphic is `store/feature-graphic.png`.

## Android app (APK)

The `android/` folder is an Android Studio project that wraps the app as **Akshara**. The whole web app is copied inside the APK when it's built, so it works offline. Translation and Google Fonts still need internet. Images and fonts are saved to **Downloads/Akshara** on the phone.

**Download the APK:** every push to `main` builds it on GitHub (`.github/workflows/android-apk.yml`). Get `Akshara.apk` from [Releases → Akshara APK](https://github.com/bhaskarasai29/translator-app/releases/tag/akshara-apk). Builds are signed with the sideload key in `android/keystore/`, so a new build installs over the old one. This key is fine for personal use; for the Play Store, use a private key kept in GitHub secrets.

**Build it yourself instead:**
1. Install [Android Studio](https://developer.android.com/studio).
2. Choose **File → Open**, then pick the `android` folder and wait for Gradle sync to finish.
3. For a quick test build: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. You'll find it at `android/app/build/outputs/apk/debug/app-debug.apk`.
4. For a build to share: **Build → Generate Signed App Bundle / APK… → APK**. Create your own key and keep it safe, because every future update must be signed with the same key.

**Install on a phone:** copy the APK over, open it, and allow *Install unknown apps* when asked.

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
js/fonts.js             Telugu font list and colour themes  ← add fonts / themes here
js/english-fonts.js     All English Google Fonts families (generated from github.com/google/fonts)
js/dictionary.js        Common words typed casually → correct spelling  ← add words here
js/transliterate.js     Offline English → Telugu phonetic engine
js/render.js            Canvas text renderer (previews + exports)
js/app.js               State, UI, gallery, studio, export, sharing
sw.js                   Service worker (offline shell + font cache)
manifest.webmanifest    PWA manifest
icons/                  App icons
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

**Dictionary matching:** every lowercase word you type is matched against about 11,000 common Telugu words (`data/`). If what you typed is already a real word it is kept; otherwise the most common word that sounds the same is used (appudu → అప్పుడు, kona → కోన). Tap any word in the result to pick another spelling, and your choice is remembered. On the 5,000 most-used Telugu words this gets **98.9%** right (the letter rules alone got 50.7%).

**Smart spelling:** all-lowercase words are also checked against a hand-made list of 440+ common words in `js/dictionary.js` (appudu → అప్పుడు, chaala → చాలా, vaadu → వాడు). Common endings are fixed too: `-udu` → ుడు, `-aadu` → ాడు, `-ledu` → లేదు. Add a capital anywhere in a word to skip this and type exact sounds. To add your own words, edit `js/dictionary.js`.

Before a consonant, `n` or `m` becomes ం automatically (andaru → అందరు), and so does an `m` at the end of a word (namaskaaram → నమస్కారం). Type `_` to break a combination or keep a final consonant (`nam_` → నమ్).

## Copyright & licence

© 2026 **brotherstwin**. All rights reserved.

The app's source code, design, graphics and icons belong to brotherstwin. They may not be copied, modified, redistributed or used in other projects without written permission. See [`LICENSE`](LICENSE) for the full terms.

Anyone may use the published app, and the images people create with it are theirs.

Third-party parts keep their own licences:
- Google Fonts families: SIL Open Font License 1.1, by their respective designers.
- Akshara Sanna (`fonts/AksharaSanna-Regular.ttf`): widened and resized from Chathura Light (Copyright 2009 The Chathura Project Authors), SIL OFL 1.1. See `fonts/OFL-AksharaSanna.txt`.
- Telugu word list in `data/`: adapted from FrequencyWords (CC BY-SA 4.0). See `data/README.md`.
- Translation: [MyMemory](https://mymemory.translated.net/) free API (anonymous use is limited to about 5,000 characters/day).

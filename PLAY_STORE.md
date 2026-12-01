# Publishing Akshara on Google Play

Everything you need to fill in on [Google Play Console](https://play.google.com/console), in order.

---

## 1. One-time setup

1. **Google Play developer account:** <https://play.google.com/console/signup>. There's a one-time US$25 fee and an identity check.
2. **AdMob account:** <https://admob.google.com>. Add an app (**Android**, name *Akshara*), then create two ad units: **Banner** and **Interstitial**. Copy three IDs:
   - App ID: `ca-app-pub-XXXXXXXX~YYYYYYYY`
   - Banner ad unit ID: `ca-app-pub-XXXXXXXX/1111111111`
   - Interstitial ad unit ID: `ca-app-pub-XXXXXXXX/2222222222`
3. **GitHub secrets:** in **Settings → Secrets and variables → Actions → New repository secret**, add:

   | Name | Value |
   |---|---|
   | `AKSHARA_UPLOAD_KEYSTORE_BASE64` | the text in `akshara-upload.jks.base64.txt` (sent to you privately) |
   | `AKSHARA_UPLOAD_PASSWORD` | the upload key password (sent to you privately) |
   | `ADMOB_APP_ID` | your AdMob App ID |
   | `ADMOB_BANNER_ID` | your Banner ad unit ID |
   | `ADMOB_INTERSTITIAL_ID` | your Interstitial ad unit ID |

4. **Start a build:** in **Actions → Build Akshara APK → Run workflow**. After about 2 minutes, **Releases → Akshara** has `Akshara.aab` (for Play) and `Akshara.apk` (for your phone).

> **Keep the upload key safe** (`akshara-upload.jks` and its password). Store both in Google Drive or a password manager. Play App Signing keeps the real signing key at Google. If you lose the upload key, you can ask Google to reset it.

---

## 2. Create the app

**Play Console → Create app**
- App name: **Akshara – Telugu Font Studio**
- Default language: English (India) – en-IN
- App or game: **App** · Free or paid: **Free**

## 3. Store listing

**App name** (max 30): `Akshara – Telugu Font Studio`

**Short description** (max 80):
`Stylish Telugu text in 26 fonts. Type in English, colour each word, save HD PNG.`

**Full description:**
```
Akshara turns your words into beautiful Telugu text images in seconds.

✍️ TYPE THE EASY WAY
• Type Telugu sounds in English letters: "kona seema andaalu" → కోన సీమ అందాలు
• Smart Telugu dictionary fixes common words automatically (appudu → అప్పుడు)
• Tap any word to pick another spelling, and Akshara remembers it
• Or type / paste Telugu directly
• Translate between Telugu, English and 85+ languages

🎨 FONTS & COLOURS
• 26 Telugu fonts + 1,300+ English fonts
• Colour each word separately, or the whole sentence in one colour
• Multi-colour palettes: Rainbow, Festive, Tiranga, Ocean, Royal, Candy
• Gradients, glow, shadow, outline, 3D and sticker effects
• 13 ready-made colour themes and a light grey canvas

📥 SAVE & SHARE
• Download HD PNG, or transparent PNG for videos and photos
• Square post, WhatsApp/Instagram story, YouTube and banner sizes
• Download the font file itself

Perfect for festival wishes (Sankranti, Ugadi, Diwali), birthday greetings, Instagram reels, YouTube thumbnails, posters and status updates.

Typing works offline. Translation and font previews need internet.
Free with ads. Remove ads with a one-time purchase.
```

**Category:** Art & Design · **Tags:** Design, Photography, Productivity
**Contact email:** your email · **Website:** <https://github.com/bhaskarasai29/translator-app>

**Graphics:**
- App icon 512×512: `icons/icon-512.png`
- Feature graphic 1024×500: `store/feature-graphic.png`
- Phone screenshots (2–8, at least 1080 px): take them on your phone. Good choices are typing kona seema andaalu, the Telugu font gallery, colour per word, and the studio with download options.

## 4. App content (Policy section)

| Item | Answer |
|---|---|
| **Privacy policy** | <https://github.com/bhaskarasai29/translator-app/blob/main/PRIVACY.md> |
| **Ads** | **Yes**, my app contains ads |
| **App access** | All functionality is available without special access |
| **Content rating** | Questionnaire category **Utility, Productivity, Communication or Other**. Answer **No** to violence, sexuality, drugs, gambling and similar. In-app purchases: **Yes**. Users interacting: **No**. Expected rating: Everyone / 3+ |
| **Target audience** | **13–15, 16–17, 18 and over** (not under 13) |
| **News app** | No |
| **Government app** | No |
| **Financial features** | None |
| **Health** | None |

### Data safety

- Does your app collect or share any of the required user data types? **Yes**
- Is all user data encrypted in transit? **Yes**
- Can users request data deletion? Data isn't linked to an account. Answer **No**, and explain that data stays on the device and is deleted by uninstalling the app.

| Data type | Collected | Shared | Optional | Purpose |
|---|---|---|---|---|
| **Device or other IDs** (advertising ID) | Yes (by AdMob) | Yes (Google, advertising) | No | Advertising or marketing, Analytics, Fraud prevention |
| **Approximate location** (from IP, by AdMob) | Yes | Yes | No | Advertising or marketing |
| **App interactions** (ad interactions) | Yes | Yes | No | Advertising, Analytics |
| **Crash logs / Diagnostics** (AdMob SDK) | Yes | No | No | Analytics |
| **Purchase history** (Remove ads) | Yes | No | Yes | App functionality |
| **Other user-generated content** (text sent for translation) | Yes, processed ephemerally | No (service provider) | Yes | App functionality |

Check these against Google's own guidance for its libraries before you submit:
- [AdMob data disclosure](https://developers.google.com/admob/android/privacy/play-data-disclosure)
- [Play Billing](https://developer.android.com/google/play/billing)

## 5. "Remove ads" product

**Monetise → Products → In-app products → Create product**
- Product ID: **`remove_ads`** (must be exactly this)
- Name: Remove ads · Description: Remove all ads from Akshara forever
- Price: for example ₹99, then **Activate**

Testing: add your Gmail under **Settings → License testing**, so test purchases aren't charged.

## 6. Release

1. **Testing → Internal testing → Create release**: upload `Akshara.aab`, accept **Play App Signing**, then add yourself as a tester.
2. Install from the internal test link. Check that ads show and that **Remove ads** works.
3. **New personal developer accounts** must run a **closed test with at least 12 testers for 14 days** before production. Ask friends and family to join.
4. **Production → Create release**: upload the same AAB, then **Send for review**. The first review usually takes a few days.

## 7. AdMob after publishing

- In AdMob, link the app to its Play Store listing and finish **app verification**.
- Add an **app-ads.txt** file on your website (the "Website" in your Play listing). AdMob shows the exact line to add.
- Payment: AdMob pays monthly once your balance reaches the payment threshold for your currency ([thresholds](https://support.google.com/admob/answer/2772208)). Before that, verify your identity and address, choose a payment method and add your tax info in AdMob.

## 8. Every update

Push to `main`. GitHub builds a new `Akshara.aab` with a higher version number automatically. Upload it to a new Play release.

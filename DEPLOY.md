# Publishing Recall Independently & To App Stores

Recall runs **100% free with zero API keys**—everything works locally in the browser using built-in extraction, search, speech-to-text, and `localStorage`.

## 1. Host independently for free (no API key needed!)
Because Recall no longer requires a server-side API key, you can deploy the built `dist/` folder to any free static host:

- **Netlify / Vercel / Cloudflare Pages (fastest, always on):**
  - Connect your GitHub repo.
  - **Build command:** `npm run build`
  - **Output directory:** `dist`
  - **Environment variables:** *None needed!*
- **Render / Railway (Node server):**
  - **Build command:** `npm run build`
  - **Start command:** `npx tsx server.ts`
  - **Environment variables:** *None needed!*

## 2. Install immediately (no App Store wait)
- **iPhone / iPad (Safari):** Open your live URL → **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open your live URL → **Install app**.
- **Desktop (Chrome / Edge):** Click **Install** in the address bar (or inside Recall **Settings → Install on your device**).

## 3. Publish to Apple App Store & Google Play (Capacitor)
1. Optionally set `server.url` in `capacitor.config.json` to your live HTTPS URL (or remove `server.url` to bundle `dist/` completely inside the phone app for 100% offline use!).
2. Run locally:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
   npm run build
   npx cap add ios
   npx cap add android
   npx cap sync
   ```
3. Open Xcode (`npx cap open ios`) to submit via your **Apple Developer** account ($99/yr), or Android Studio (`npx cap open android`) to build an `.aab` and submit via **Google Play Console** ($25 one-time).

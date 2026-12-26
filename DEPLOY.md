# Publishing Recall Independently & To App Stores

Recall is ready to run as an installable standalone app (**PWA**) and is pre-configured for **Capacitor** mobile builds.

## 1. Host independently (your own domain & URL)
1. Push this repo to **GitHub**.
2. Connect the repo to **Render**, **Railway**, or **Google Cloud Run**.
3. Configure:
   - **Build command:** `npm run build`
   - **Start command:** `npx tsx server.ts`
   - **Environment variable:** `GEMINI_API_KEY=<your key from Google AI Studio>`
4. Copy your new live URL (for example `https://recall.yourdomain.com`).

## 2. Install immediately (no App Store wait)
- **iPhone / iPad (Safari):** Open your live URL → **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open your live URL → **Install app**.
- **Desktop (Chrome / Edge):** Click **Install** in the address bar (or inside Recall **Settings → Install Recall App**).

## 3. Publish to Apple App Store & Google Play (Capacitor)
Once your independent backend URL is live:
1. Replace `server.url` in `capacitor.config.json` with your live HTTPS URL (so the mobile app calls your server-side `/api/*` Gemini routes without putting your API key inside the phone app).
2. Run locally:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
   npm run build
   npx cap add ios
   npx cap add android
   npx cap sync
   ```
3. Open Xcode (`npx cap open ios`) to archive and submit via your **Apple Developer** account ($99/yr), or Android Studio (`npx cap open android`) to build an `.aab` and submit via your **Google Play Console** account ($25 one-time).

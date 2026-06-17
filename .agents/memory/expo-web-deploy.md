---
name: Expo artifact deploys as Expo Go preview by default
description: How to make a Replit Expo artifact publish as a real browser website instead of an Expo Go QR landing page
---

# Expo artifact production deploy = Expo Go preview by default

The Replit `expo` artifact's production deploy is built to serve an **Expo Go preview**: a landing page with a QR code + native iOS/Android manifests/bundles. Opening the published `.replit.app` URL (on desktop OR mobile) shows "Download Expo Go / Scan QR Code" — it does NOT open the app in the browser.

**Why this surprises users:** they expect the published URL to be a normal website. The default Expo scaffold's `scripts/build.js` downloads native bundles and `server/serve.js` serves a QR landing-page template — there is no web build involved.

**How to convert to a real browser website (web export):**
1. `app.json` → add to `expo.web`: `"bundler": "metro"`, `"output": "single"` (SPA).
2. `scripts/build.js` → replace native-bundle logic with `expo export --platform web --output-dir dist` (set `NODE_ENV=production`).
3. `server/serve.js` → serve `dist/` statically with SPA fallback to `index.html` for any non-file path. Wrap `decodeURIComponent(url.pathname)` in try/catch → return 400 (malformed `%` sequences otherwise crash the Node process).
4. `services/api.ts` (API base resolution) → on web in production (`Platform.OS==="web" && NODE_ENV==="production"`) use `window.location.origin`, so `/api` routes through the shared proxy to the api-server on the same domain. Keep `EXPO_PUBLIC_DOMAIN` for dev-web (dev preview runs on the separate `*.expo.*` domain where relative `/api` would NOT route).
5. `artifact.toml` production build/run already call the `build`/`serve` npm scripts — no toml change needed. `dist/` is already gitignored.

**Why the dev preview still works after this:** the dev workflow runs `expo start` (unchanged); only the production build/serve pipeline changed.

**Caveat:** `expo export --platform web` takes longer than the 2-min bash tool limit — run it detached/background or just trust it after confirming it starts bundling. It produces `dist/index.html` + `_expo/static/js/web/entry-*.js`.

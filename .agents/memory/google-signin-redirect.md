---
name: Google sign-in redirect_uri on Replit Expo web
description: Why Google OAuth fails with redirect_uri_mismatch in this Expo web app and how to resolve it (config, not code).
---

# Google sign-in `redirect_uri_mismatch`

The mobile app uses `expo-auth-session/providers/google` (`GoogleSignInButton.tsx`) with `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. On **web**, the generated `redirect_uri` is the browser origin.

**Non-obvious quirk:** inside the Replit workspace the app runs at the **`.picard.replit.dev`** origin *without* the `expo.` subdomain (even though Metro/the dev domain is `*.expo.picard.replit.dev`). That bare origin (no trailing slash) is what Google receives.

**Why it fails:** `Error 400: redirect_uri_mismatch` is a Google Cloud Console config issue, not a code bug. The origin must be registered on the OAuth 2.0 **Web** client under BOTH *Authorized JavaScript origins* and *Authorized redirect URIs*.

**How to apply / fix:**
- Get the exact value at runtime — the button logs `[google-signin] redirect_uri = ...` to the console on press, and surfaces it in the error message. Do not hardcode/guess it; the dev preview origin changes per repl session.
- Register that origin in Google Cloud Console → APIs & Services → Credentials → the Web OAuth client. Wait ~5 min.
- **Deploy caveat:** published apps use a different domain (`.replit.app` / custom domain). Google sign-in breaks again on prod until the production origin is also added to the same two fields.
- No code change is needed; the code already handles the token once Google accepts the redirect.

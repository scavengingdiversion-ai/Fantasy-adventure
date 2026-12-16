# Fantasy Adventure

A mobile-friendly pixel-art endless platformer built with Canvas, Vite and Capacitor. Platforms, coins and slime enemies are procedurally generated as the player runs.

## Features
- Start menu with a persistent personal-best distance record (saved on the device).
- Double-tap a direction to sprint at full speed for as long as that direction is held.
- On-screen movement, jump and slime attack controls.

## Play locally
1. Install Node.js 20 or newer.
2. Run `npm install`
3. Run `npm run dev` (or `npm run start`) and open the local URL.

## Build an Android APK
Run:
```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```
The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

## GitHub Actions
The included workflow builds the debug APK on every push to `main` and uploads it as an artifact. Open the repository's **Actions** tab, select the latest run, and download `fantasy-adventure-debug-apk`.

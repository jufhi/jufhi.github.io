# Өрнек · 2048

An offline, single-player 4×4 merging puzzle with original vector compositions
inspired by the Kazakh qoshqar-muiz (ram's horn) ornament. The 2 tile starts with
one curl; equal tiles merge into increasingly detailed patterns. Numbers remain
visible as rank cues. The eleven main steps end at 2048; play continues beyond it.

Controls: swipe, arrow keys or WASD. Includes score/best score, one-step undo,
confirmed restart, a persistent collection, optional synthesized audio, automatic
save/resume and reduced-motion support. No ads, purchases, accounts or analytics.

Serve the repository and open `/ornek/play/`. Assets and fonts are local. Progress
is stored on this device in `ornek.save.v1`. Clearing application data removes it.

Checks:

- `node ornek/tools/test-logic.cjs`
- `BASE_URL=http://127.0.0.1:3004 node ornek/tools/test-browser.cjs`

The browser check needs Playwright/Chromium; `PLAYWRIGHT_MODULE` and
`CHROMIUM_PATH` can select an existing installation.

Android: see `android-app/README.md`. The `Ornek Android build` workflow produces
an installable test APK with its own package ID, `com.spinletgames.ornek`.

# Өрнек · 2048

An offline, single-player 4×4 merging puzzle using adapted Kazakh ornament
references. The first stages show one horn, paired horns, a cutout medallion and
a closed ornament. Values 32 and 64 join pairs of those compositions. From 128 onward, large
individual horn medallions replace recursive copies to remain readable on phones. The selected
reference silhouettes are retained at the early milestones, with a short blend
from the two incoming pieces. Numbers and the familiar 2048 colours remain visible.
The eleven main steps end at 2048; play continues beyond it.

The source artwork and attribution are documented in `art-source/README.md`.
Stage names describe game compositions rather than historical classifications.
`tools/make-ornaments.cjs` converts the two source atlases into 30 local
alpha masks. Rendering stays bounded on phones even at higher ranks.
`tools/make-brand.cjs` uses the closed ornament for the launcher and splash.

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

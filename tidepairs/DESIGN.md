# Pearl Lagoon — Tide Pairs

The December 2026 visual update uses a painted teal reef, warm porcelain tiles,
pearl and coral collectibles, restrained brass details and a shared shell emblem.
Menu, level map, gameplay, helper labels, dialogs, native launcher icons and
launch screens use the same palette. Existing level identifiers and saves remain compatible.

The two generated art assets are packaged locally in `play/art/` (about 1 MB
combined). Nothing is fetched from an image service while playing. The atlas is
loaded once before the canvas sprites are built; existing vector artwork is the
fallback when it cannot load. The twenty kind indices retain their original meaning.
The atlas row gutters are explicit in `creatures.js` to avoid neighbouring sprites.

`tools/make-pearl-brand.cjs` renders the shared `play/art/emblem.svg` for the
native launcher and launch screens. It needs Playwright and Chromium; existing
installations may be supplied with `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`.

Validation:

- `node tidepairs/tools/check-levels.js`: all 160 levels remain solvable.
- `node tidepairs/tools/check-design.cjs`: real touch matching, hints, leave
  confirmation, victory, next level, twenty distinct icons and failed-atlas fallback.
  Uses `BASE_URL` (default `http://127.0.0.1:3000`) and optional `SCREENSHOT_DIR`.
  Covers Russian and English, small phones, tablet and landscape layouts.

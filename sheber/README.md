# Шебер · мастерская узоров

An offline merge puzzle about a Kazakh ornament workshop, separate from Ornek 2048.
Drag matching pieces together on a 5×5 board, or select them with two taps. Different
pieces swap positions; empty cells accept moves. Keyboard users can navigate with
arrows and select with Enter/Space. Seven stages run from a single horn motif through
a paired motif, patterned strip, panel and cushion to two sizes of rug.

Free deterministic production supplies pieces without energy, waiting or ads.
Three concurrent orders consume exact required items and reward coins and thread.
The first 18 briefs form a progression; later commissions reuse them at higher tiers.
Three tool upgrades improve production. Five workshop upgrades visibly add finished
textiles, raise order coin rewards and unlock four selectable palettes. The collection
shows all stages. Dismantling returns thread and prevents a full-board dead end.
One-step undo includes production, merges, swaps, dismantling, upgrades and delivery.

Progress and undo are saved locally under `sheber.save.v1`. Sound is optional and off
by default. Reduced motion is supported. Storage failures show a visible warning.
Reset requires confirmation. There are no accounts, purchases, tracking or external
runtime resources. This is a test build; it has not been tested on physical phones.

Serve the repo and open `/sheber/play/`. Checks:

```
node sheber/tools/test-logic.cjs
BASE_URL=http://127.0.0.1:3004 node sheber/tools/test-browser.cjs
```

The browser check and branding script accept `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`.
The warm theme uses a scrolling viewport inside the system safe area; dialogs also
respect all four insets. Capacitor SystemBars supplies Android inset variables,
with browser `env(safe-area-inset-*)` as fallback. APK builds are manual only.
The Android workflow builds package `com.spinletgames.sheber` independently of the
other games. See `android-app/README.md` for local build requirements.

Art sources and adaptation notes: [art-source/README.md](art-source/README.md).

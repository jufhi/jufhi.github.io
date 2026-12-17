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
Reset requires confirmation. No account, ads or tracking are needed. The whole
game works offline. This build has not been tested on physical phones.

## Optional dyes

On Google Play, create one **non-consumable** one-time product
`sheber_steppe_dyes` (Краски степи) for package `com.spinletgames.sheber`.
Set localized Play prices and enable it for the test track before testing
purchase, pending, cancellation and restoration with a license tester.
The only offer lives in Palette. Players can preview all three colors first.
All four original colors remain free and cosmetic choices never change rewards.

The client uses Capacitor with cordova-plugin-purchase. The displayed price
comes from the current Play offer. Ownership uses local Play transactions,
without a remote receipt validator. Only the preferred color name is stored
in `sheber.dye`. When Play cannot confirm ownership the game falls back to the
free color. Reopening the app or restoring purchases will check Play again.
The browser check below simulates billing and does not make a purchase.

Serve the repo and open `/sheber/play/`. Checks:

```
node sheber/tools/test-logic.cjs
BASE_URL=http://127.0.0.1:3004 node sheber/tools/test-browser.cjs
BASE_URL=http://127.0.0.1:3004 node sheber/tools/test-dyes.cjs
```

The browser check and branding script accept `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`.
The warm theme uses a scrolling viewport inside the system safe area; dialogs also
respect all four insets. Capacitor SystemBars supplies Android inset variables,
with browser `env(safe-area-inset-*)` as fallback. APK builds are manual only.
The Android workflow builds package `com.spinletgames.sheber` independently of the
other games. See `android-app/README.md` for local build requirements.

Art sources and adaptation notes: [art-source/README.md](art-source/README.md).

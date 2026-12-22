// Renders tools/art.html into PNG files: icon, Android launcher icons and splash, Play feature graphics.
// Needs a local web server at the repo root:  python3 -m http.server 8765   then  node frostfit/tools/make-art.js
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const BASE = 'http://localhost:8765/frostfit/tools/art.html';
const OUT = process.argv[2] || path.join(ROOT, 'listing-art');

async function render(page, query, file) {
  await page.goto(BASE + '?' + query);
  await page.waitForFunction(() => document.title === 'ready');
  const c = await page.$('#c');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await c.screenshot({ path: file, omitBackground: true });
}

(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({ viewport: { width: 1400, height: 1400 }, deviceScaleFactor: 1 });
  await render(page, 'icon&size=1024', path.join(ROOT, 'icon.png'));
  await render(page, 'icon&size=512', path.join(OUT, 'icon_512.png'));
  await render(page, 'fg=en', path.join(OUT, 'en', 'feature_graphic.png'));
  await render(page, 'fg=ru', path.join(OUT, 'ru', 'feature_graphic.png'));
  const res = path.join(ROOT, 'android-app/android/app/src/main/res');
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    await render(page, `icon&size=${Math.round(48 * k)}`, path.join(res, `mipmap-${d}/ic_launcher.png`));
    await render(page, `icon&size=${Math.round(48 * k)}`, path.join(res, `mipmap-${d}/ic_launcher_round.png`));
    await render(page, `icon&fgpad&size=${Math.round(108 * k)}`, path.join(res, `mipmap-${d}/ic_launcher_foreground.png`));
    const p = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] }[d];
    await render(page, `splash&w=${p[0]}&h=${p[1]}`, path.join(res, `drawable-port-${d}/splash.png`));
    await render(page, `splash&w=${p[1]}&h=${p[0]}`, path.join(res, `drawable-land-${d}/splash.png`));
  }
  await render(page, 'splash&w=480&h=320', path.join(res, 'drawable/splash.png'));
  await b.close();
  console.log('done');
})();

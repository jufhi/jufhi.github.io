// Renders tools/art.html with Playwright and writes the icon, Android launcher icons,
// splash screens and the Play feature graphics. Run from the repo root:
//   python3 -m http.server 8765 &   then   node tidepairs/tools/make-art.js
// Resizing uses Python Pillow (python3 -c ...) so no extra npm packages are needed.
'use strict';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..');
const RES = path.join(ROOT, 'android-app/android/app/src/main/res');
const OUT = process.argv[2] || path.join(ROOT, 'store');
const BASE = 'http://localhost:8765/tidepairs/tools/art.html';

async function render(page, q, w, h, file, transparent) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(BASE + '?' + q + '&w=' + w + '&h=' + h);
  await page.waitForSelector('body[data-done]');
  await page.locator('canvas').screenshot({ path: file, omitBackground: !!transparent });
}
function resize(src, dst, w, h, round) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  execFileSync('python3', ['-c', `
import sys
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGBA').resize((int(sys.argv[3]), int(sys.argv[4])), Image.LANCZOS)
if sys.argv[5] == '1':
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse((0, 0, im.size[0]-1, im.size[1]-1), fill=255); im.putalpha(m)
im.save(sys.argv[2])`, src, dst, String(w), String(h), round ? '1' : '0']);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage();
  const tmp = fs.mkdtempSync('/tmp/tide-art-');
  await render(p, 'what=icon', 512, 512, path.join(ROOT, 'icon.png'));
  await render(p, 'what=icon', 1024, 1024, path.join(tmp, 'icon1024.png'));
  await render(p, 'what=fg', 432, 432, path.join(tmp, 'fg.png'), true);
  await render(p, 'what=feature&lang=en', 1024, 500, path.join(OUT, 'feature_graphic_en.png'));
  await render(p, 'what=feature&lang=ru', 1024, 500, path.join(OUT, 'feature_graphic_ru.png'));
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    resize(path.join(tmp, 'icon1024.png'), path.join(RES, 'mipmap-' + d, 'ic_launcher.png'), 48 * k, 48 * k);
    resize(path.join(tmp, 'icon1024.png'), path.join(RES, 'mipmap-' + d, 'ic_launcher_round.png'), 48 * k, 48 * k, true);
    resize(path.join(tmp, 'fg.png'), path.join(RES, 'mipmap-' + d, 'ic_launcher_foreground.png'), 108 * k, 108 * k);
  }
  const splash = { 'drawable': [480, 320], 'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
    'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280], 'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800],
    'drawable-port-xhdpi': [720, 1280], 'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920] };
  for (const [dir, [w, h]] of Object.entries(splash)) {
    fs.mkdirSync(path.join(RES, dir), { recursive: true });
    await render(p, 'what=splash', w, h, path.join(RES, dir, 'splash.png'));
  }
  await b.close();
  console.log('art done');
})();

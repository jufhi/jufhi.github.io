// Takes gameplay shots and frames them as 1080x1920 Play Store screenshots (EN and RU).
// Run from the repo root with a static server on :8765:  node tidepairs/tools/make-screens.js <outdir>
'use strict';
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = process.argv[2] || path.join(__dirname, '..', 'store');
const GAME = 'http://localhost:8765/tidepairs/play/index.html';
const FRAME = 'http://localhost:8765/tidepairs/tools/frame.html';
const RAW = path.join(__dirname, '..', '.store-tmp'); // served by the local server, deleted at the end
const CAPS = {
  en: [['Find the pairs', 'and connect them with a line'], ['20 cute sea friends', 'fish, crabs, octopuses and more'],
    ['Currents and rocks', 'every chapter adds a new twist'], ['160 levels', '8 ocean worlds to explore'], ['Helpers on hand', 'hint, shuffle and freeze time']],
  ru: [['Находите пары', 'и соединяйте их линией'], ['20 морских жителей', 'рыбки, крабы, осьминоги и другие'],
    ['Течения и камни', 'в каждой главе что-то новое'], ['160 уровней', '8 морских миров'], ['Помощники рядом', 'подсказка, перемешивание и заморозка']],
};
(async () => {
  fs.mkdirSync(RAW, { recursive: true });
  const b = await chromium.launch();
  for (const lang of ['en', 'ru']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, locale: lang === 'ru' ? 'ru-RU' : 'en-US' });
    const p = await ctx.newPage();
    const save = { unlocked: 23, coins: 340, stars: [3, 3, 2, 3, 3, 3, 2, 3, 3, 1, 3, 3, 2, 3, 3, 3, 2, 3, 3, 2, 3, 3], sound: false,
      tips: { rules: 1, timer: 1, down: 1, rock: 1, side: 1, shell: 1, split: 1, b_hint: 1, b_shuffle: 1, b_freeze: 1 }, boosters: { hint: 3, shuffle: 2, freeze: 1 } };
    await p.addInitScript((s) => { localStorage.setItem('tide.save', s); localStorage.setItem('tide.noAds', '1'); }, JSON.stringify(save));
    const raw = [];
    const shot = async (name) => { const f = 'raw_' + lang + '_' + name + '.png'; await p.screenshot({ path: path.join(RAW, f) }); raw.push(f); };
    const level = async (n, pairs, pause) => {
      await p.goto(GAME + '?level=' + n); await p.waitForTimeout(500);
      if (pairs) { await p.evaluate((k) => TideGame.autoplay(k), pairs); await p.waitForTimeout(700); }
      await p.evaluate(() => { TideGame.state.combo = 0; TideGame.longestMatch(); });
      await p.waitForTimeout(pause || 90);
    };
    await level(8, 0); await shot('1');
    await level(16, 1); await shot('2');
    await level(50, 2); await shot('3');
    await p.goto(GAME); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('map').scrollTop = 0); await p.waitForTimeout(200); await shot('4');
    await p.goto(GAME + '?level=20'); await p.waitForTimeout(500); await p.evaluate(() => TideGame.autoplay(1)); await p.waitForTimeout(1000);
    await p.click('#boosters .boost:nth-child(1)'); await p.waitForTimeout(500); await shot('5');
    await ctx.close();
    const fctx = await b.newContext({ viewport: { width: 1080, height: 1920 } });
    const fp = await fctx.newPage();
    for (let i = 0; i < 5; i++) {
      const [t, s] = CAPS[lang][i];
      await fp.goto(FRAME + '?t=' + encodeURIComponent(t) + '&s=' + encodeURIComponent(s) + '&img=' + encodeURIComponent('/tidepairs/.store-tmp/' + raw[i]));
      await fp.waitForSelector('body[data-done]');
      fs.mkdirSync(path.join(OUT, lang), { recursive: true });
      await fp.screenshot({ path: path.join(OUT, lang, 'screenshot_' + (i + 1) + '.png') });
    }
    await fctx.close();
  }
  await b.close();
  fs.rmSync(RAW, { recursive: true, force: true });
  console.log('screens done');
})();

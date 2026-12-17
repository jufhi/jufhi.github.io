// Same local server and Playwright environment as test-combat.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 }, locale: 'ru-RU', isMobile: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.__freeze = true;
      localStorage.setItem('grim.save.v1', JSON.stringify({ tut: true, unlocked: 12, sound: false }));
    });
    await page.goto((process.env.BASE_URL || 'http://127.0.0.1:3002') + '/grimdelve/play/');
    await page.waitForFunction(() => window.GD);
    await page.click('#guardians');
    const entries = page.locator('.guardian-grid button');
    assert.equal(await entries.count(), 12);
    await entries.last().click();
    assert.equal(await page.locator('#guardian-facts strong').textContent(), 'Кузнец бездны');
    assert.equal(await page.evaluate(() => GD.save.depth), 1, 'Reading the guide must not switch depth');
    await page.click('#closeset');
    await page.evaluate(() => {
      const ok = (expr, msg) => { if (!expr) throw Error(msg); };
      window.encounter = depth => {
        GD.goMenu(); delete GD.save.activeRun; GD.save.depth = depth; GD.startRun();
        const r = GD.run;
        r.layer = 4; r.layerT = 0; r.spawnT = 300; r.weapons = [];
        GD.update(.01);
        const p = r.player, b = r.boss;
        Object.assign(b, { x: p.x - 16, y: p.y + 108, recovery: 0 });
        for (let y=30; y<=37; y++) for (let x=30; x<=33; x++) r.tiles[y*64+x] = 0;
        r.shake = 0; document.getElementById('bigmsg').classList.remove('show');
        return r;
      };
      const names = new Set(), moves = new Set();
      for (let depth = 1; depth <= GD_DATA.DEPTHS.length; depth++) {
        const r = encounter(depth), e = r.boss, spec = GD_BOSSES.get(depth);
        names.add(GD_BOSSES.name(depth, 'ru'));
        ok(GD_BOSSES.name(depth, 'en') !== spec.ru, 'Missing localized name');
        for (const f of [0,1]) ok(GD_BOSSES.sprite(depth, f).width === 48, 'Sprite size');
        r.tiles.fill(0);
        for (const move of [...spec.cycle, spec.rage]) {
          if (move === spec.rage) e.hp = e.max * .4;
          e.recovery = 0; GD.update(.01);
          const cast = e.cast;
          ok(cast?.move === move && cast.left >= 1, 'Missing warning for ' + move);
          moves.add(move);
          const copy = RunSnapshot.decode(RunSnapshot.encode(r), 4096, 12);
          ok(copy.boss.cast.move === move && copy.boss.cast.left === cast.left, 'Lost warning on resume');
          const hp = r.player.hp;
          GD.update(cast.left - .01);
          ok(r.player.hp === hp && !r.foes.length, 'Premature damage');
          GD.update(.02);
          if (move === 'fan' || move === 'nova') ok(r.foes.length > 0, 'Missing bolts');
          if (move === 'brood') ok(r.enemies.length > 1, 'Missing summons');
          if (move === 'fork') ok(r.player.hp === hp, 'Gap did not protect player');
          if (['hammer','lance','cross','surge','claw','bloom','quake'].includes(move)) ok(r.player.hp < hp, 'Missed ' + move);
          r.player.hp = 100; r.player.inv = 0; r.enemies = [e]; r.foes = []; GD.update(.2);
        }
      }
      ok(names.size === 12 && moves.size === 11, 'Incomplete roster or patterns');
      const r = encounter(2);
      delete r.boss.recovery; // legacy snapshot
      GD.update(.1);
      ok(!r.boss.cast, 'Legacy boss should allow time to move');
      r.boss.recovery = 0; GD.update(.01);
      r.player.x += 70; GD.update(1.4);
      ok(r.player.hp === 100, 'Beam tracked after warning');
      const cover = encounter(2);
      cover.tiles.fill(6, 33*64, 34*64);
      GD.update(.01);
      ok(!cover.boss.cast, 'Attack started through cover');
      const volley = encounter(1);
      GD.update(.01); GD.update(1.26);
      volley.tiles.fill(6, 33*64, 34*64);
      for (let i = 0; i < 20; i++) GD.update(.05);
      ok(volley.player.hp === 100, 'A bolt crossed the wall');
      const late = encounter(12);
      late.t = 360; late.spawnT = 0;
      GD.update(.01);
      ok(late.enemies.length === 2 && late.spawnT > 1, 'Late wave obscures boss');
    });
    if (process.env.SHOT_DIR) {
      for (const depth of [1, 10, 12]) {
        await page.setViewportSize(depth === 10 ? { width: 320, height: 568 } : { width: 360, height: 740 });
        await page.evaluate(depth => {
          const r = encounter(depth);
          GD.update(.01); GD.update(.65); r.shake = 0;
        }, depth);
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'boss-' + depth + '.png') });
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS 12 guardians, 11 patterns, snapshots, warning times, cover and dodging');
  } finally { await browser.close(); }
})();

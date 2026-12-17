// Run against a local server with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM_PATH as needed.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');

function verifyCombat() {
  const a = window.__evo, { recipes, active } = GD_EVOLUTIONS;
  const check = (ok, msg) => { if (!ok) throw Error(msg); };
  for (const id of Object.keys(GD_DATA.WEAPONS)) {
    const perk = recipes[id].perk, perks = { [perk]: 1 };
    check(GD_DATA.PERKS[perk] && !active({id, lvl:2}, perks) && !active({id, lvl:5}, {}) &&
      active({id, lvl:3}, perks) && active({id, lvl:5, oc:true}, perks), id + ' recipe');
  }
  function fixture(id, wall = false) {
    const r = a.newRun(1);
    r.tiles.fill(0); r.hp.fill(0);
    if (wall) for (let j=0; j<64; j++) { r.tiles[j*64+6]=6; r.hp[j*64+6]=Infinity; }
    Object.assign(r.player, {x:144, y:336, fx:1, fy:0});
    r.stats.crit=0; r.stats.might=1;
    r.weapons=[{id, lvl:3, t:0, ang:0, aim:0}];
    r.perkPicks[recipes[id].perk]=1;
    return r;
  }
  function enemy(x, y = 336, type = 'mite') {
    const e = GD.spawn(type, x, y); e.hp=e.max=1000; return e;
  }
  for (const wall of [false, true]) {
    let r=fixture('pick', wall);
    r.weapons[0].lvl=5;
    const target=enemy(240), side=enemy(260,357);
    a.updateWeapons(.001); a.updateShots(.46);
    check(r.shots.filter(s=>s.shard).length===6, 'two shards per pick');
    a.updateShots(.15);
    check(wall ? target.hp===1000 && side.hp===1000 && r.shots.every(s=>s.x<192) : side.hp<1000, 'pick wall');

    r=fixture('rivet', wall); enemy(170);
    let e=enemy(235, 367);
    a.updateWeapons(.001); a.updateShots(.08);
    check(wall ? e.hp===1000 : e.hp<1000, 'rivet ricochet');

    r=fixture('bolt', wall); enemy(170);
    e=enemy(230); a.updateWeapons(.001);
    check(wall ? e.hp===1000 : r.zaps.some(z=>z.color===recipes.bolt.color) && e.hp<970, 'fork');

    r=fixture('flame', wall); r.weapons[0].aim=Math.PI; enemy(116);
    e=enemy(230);
    for(let i=0;i<4;i++) a.updateWeapons(.15);
    check(e.hp===1000, 'flame early');
    a.updateWeapons(.15);
    check(wall ? e.hp===1000 : e.hp<1000, 'flame nova');

    r=fixture('wisp', wall); e=enemy(164, 371); a.updateWeapons(.001);
    check(wall ? e.hp===1000 : e.hp<1000 && e.cd.web>0, 'moth beam through wall or missing endpoint');

    r=fixture('dyna', wall); enemy(172);
    a.updateWeapons(.001);
    e=enemy(226); a.updateShots(.6); a.updateShots(.6);
    const afterBlast=e.hp;
    for(let i=0;i<3;i++) a.updateShots(.36);
    check(wall ? e.hp===1000 : e.hp<afterBlast && !r.shots.length, 'spores');

    r=fixture('quake', wall); a.updateWeapons(.001);
    e=enemy(230); a.updateShots(.2); check(e.hp===1000, 'early echo');
    a.updateShots(.3); check(wall ? e.hp===1000 : e.hp<1000 && e.kx>0, 'echo');

    r=fixture('spikes', wall); r.player.x=182; e=enemy(217,336,'bat');
    a.updateWeapons(.001); a.updateShots(.01);
    check(wall ? e.hp===1000 : e.hp<1000 && e.kx>0, 'airborne spikes');
  }
  const r=fixture('quake');
  a.updateWeapons(.001);
  const restored=RunSnapshot.decode(RunSnapshot.encode(r),4096,GD_DATA.DEPTHS.length);
  check(active(restored.weapons[0],restored.perkPicks) && restored.shots[1].delay>0,'resume echo');
  const s=fixture('pick'), far=enemy(250);
  s.shots=[{kind:'rivet',shard:true,x:144,y:336,vx:280,vy:0,life:.27,dmg:7,ang:0}];
  a.updateShots(.6);
  check(far.hp===1000 && s.shots.length===0,'shard exceeded range on long frame');
  const old=RunSnapshot.decode(RunSnapshot.encode(s),4096,GD_DATA.DEPTHS.length);
  check(active(old.weapons[0],old.perkPicks),'evolve existing run without new save fields');
  s.perkPicks={}; s.weapons[0].lvl=5; s.weapons[0].oc=true;
  a.updateWeapons(.001); a.updateShots(.5);
  check(s.shots.every(shot=>!shot.shard && shot.kind==='pick'),'mastery alone granted evolution');
}

(async () => {
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox']});
  try {
    for (const [locale,width,height] of [['ru-RU',360,740],['en-US',320,568]]) {
      const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale});
      const errors=[]; p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>{ window.__freeze=true; localStorage.setItem('grim.save.v1',JSON.stringify({tut:true,sound:false})); });
      await p.route('**/grimdelve/play/game.js',async route=>{
        const req=await route.fetch(), js=await req.text(), at=js.lastIndexOf('})();');
        await route.fulfill({response:req,body:js.slice(0,at)+'window.__evo={newRun,updateWeapons,updateShots,openLevelUp,openPause};'+js.slice(at)});
      });
      await p.goto((process.env.BASE_URL || 'http://127.0.0.1:3002')+'/grimdelve/play/');
      await p.evaluate(()=>GD.startRun());
      if(width===360) await p.evaluate(verifyCombat);
      await p.evaluate(()=>{
        const r=__evo.newRun(1);
        r.weapons=['pick','wisp'].map(id=>({id,lvl:3,t:0,ang:0,aim:0}));
        r.perkPicks={magnet:1}; r.perks={magnet:1}; r.level=9;
        r.choice={kind:'level',options:[
          {kind:'p',id:'hone',lvl:1,r:1},{kind:'w',id:'bolt',lvl:1,r:1},{kind:'p',id:'regen',lvl:1,r:0}
        ]};
        __evo.openLevelUp('level',true,true);
      });
      const fits=()=>p.evaluate(()=>[...document.querySelectorAll('.ucard,.evo-row,.evo-hint,#modalcard')].every(n=>n.scrollWidth<=n.clientWidth+1));
      assert(await fits()); assert.equal(await p.locator('.evo-hint.ready').count(),1);
      if(process.env.SHOTS && width===360) { await p.waitForTimeout(700); await p.screenshot({path:process.env.SHOTS+'/evolution.png'}); }
      await p.locator('.ucard').first().tap();
      await p.evaluate(()=>__evo.openPause());
      assert(await fits()); assert.equal(await p.locator('.evo-row.ready').count(),2);
      assert.match(await p.locator('.evo-guide').innerText(), width===360?/Раскол/:/Splinter/);
      if(process.env.SHOTS && width===360) { await p.waitForTimeout(400); await p.screenshot({path:process.env.SHOTS+'/evolution-pause.png'}); }
      if(width===320) {
        await p.locator('#resumebtn').tap();
        await p.evaluate(()=>{
          GD.run.weapons.push({id:'quake',lvl:4,t:1},{id:'rivet',lvl:2,t:1});
          Object.assign(GD.run.perkPicks,{boots:1,gear:1}); __evo.openPause();
        });
        await p.waitForTimeout(250);
        assert(await fits());
        assert(await p.locator('#resumebtn').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight));
      }
      assert.deepEqual(errors,[]); await p.close();
    }
    console.log('OK: all 8 evolutions, walls, snapshot, RU/EN cards and pause.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});

/* Run against a local server at BASE_URL (default http://127.0.0.1:3002).
   Requires Playwright; PLAYWRIGHT_MODULE / CHROMIUM_PATH may override its installation. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox']});
 try {
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:'ru-RU'});const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/grimdelve/play/game.js',async route=>{
  let s=fs.readFileSync(path.join(__dirname,'../play/game.js'),'utf8');const at=s.lastIndexOf('})();');
  s=s.slice(0,at)+`window.__gd={get run(){return run},get save(){return save},newRun,genMap,updateWeapons,updateShots,updateFx,spawnEnemy,explode,lineClear,checkpointRun,enterLayer,spawnBoss,endRun,spawner,refreshMenu,pause(){paused=true},resume(){paused=false}};\n`+s.slice(at);
  await route.fulfill({contentType:'application/javascript',body:s});
 });
 await p.goto((process.env.BASE_URL || 'http://127.0.0.1:3002')+'/grimdelve/play/');
 await p.locator('#playbtn').tap();if(await p.locator('#tutok').isVisible())await p.locator('#tutok').tap();
 const checks=await p.evaluate(()=>{
  const a=__gd,D=GD_DATA; a.pause();const passed=[];
  const ok=(v,msg)=>{if(!v)throw new Error(msg)};
  function fixture(wall=true){a.newRun(1);a.pause();const r=a.run;r.tiles.fill(0);r.hp.fill(0);r.enemies=[];r.shots=[];r.foes=[];r.weapons=[];r.player.x=144;r.player.y=336;r.player.fx=1;r.player.fy=0;r.player.hp=100;r.player.inv=0;r.stats.crit=0;r.stats.might=1;
   if(wall)for(let y=0;y<64;y++){r.tiles[y*64+6]=6;r.hp[y*64+6]=Infinity;}
   return r;
  }
  function enemy(x,y=336){const e=a.spawnEnemy('mite',x,y);e.hp=e.max=1000;return e;}
  for(const id of ['flame','wisp','quake','bolt']){
   let r=fixture(),e=enemy(id==='wisp'?220:240);r.weapons=[{id,lvl:5,t:0,aim:0,ang:0}];a.updateWeapons(.001);ok(e.hp===1000,id+' damage crossed wall');
   r=fixture(false);e=enemy(id==='wisp'?220:210);r.weapons=[{id,lvl:5,t:0,aim:0,ang:0}];a.updateWeapons(.001);ok(e.hp<1000,id+' must damage visible enemy');
  }
  passed.push('flame, moths, quake and lightning respect walls and still damage exposed enemies');
  let r=fixture(),first=enemy(160,380),hidden=enemy(240,380);r.weapons=[{id:'bolt',lvl:5,t:0}];a.updateWeapons(.01);ok(first.hp<1000&&hidden.hp===1000,'chain lightning crossed wall');
  passed.push('each lightning jump has its own visibility check');
  for(const kind of ['pick','rivet']){
   r=fixture();let e=enemy(240);r.shots=[{kind,x:144,y:336,vx:1000,vy:0,life:1,back:false,spin:0,dmg:30,hit:kind==='pick'?new Set():undefined}];a.updateShots(.2);ok(e.hp===1000,kind+' tunneled through wall');ok(!r.shots.length||r.shots[0].x<192,kind+' position crossed wall');
   r=fixture(false);e=enemy(200);r.shots=[{kind,x:144,y:336,vx:1000,vy:0,life:1,back:false,spin:0,dmg:30,hit:kind==='pick'?new Set():undefined}];a.updateShots(.2);ok(e.hp<1000,kind+' skipped enemy during long frame');
  }
  r=fixture();r.player.x=260;r.shots=[{kind:'pick',x:144,y:336,vx:1000,vy:0,life:1,back:true,spin:0,dmg:30,hit:new Set()}];a.updateShots(.3);ok(r.shots.length===0,'returning pick crossed wall');
  passed.push('fast and returning shots cannot tunnel through walls; swept hits catch enemies');
  r=fixture();let e=enemy(210);r.shots=[{kind:'spike',x:180,y:336,r:38,life:4,max:4,dmg:20}];a.updateShots(.01);ok(e.hp===1000,'spike damage leaked');r.tiles.fill(0);a.updateShots(.01);ok(e.hp<1000,'spike stopped damaging in open corridor');
  r=fixture();e=enemy(240);r.shots=[{kind:'dyna',x:144,y:336,sx:144,sy:336,tx:250,ty:336,t:0,dur:.55,fuse:0,dmg:40,radius:100}];a.updateShots(.55);ok(r.shots[0].x<192,'dynamite flew through wall');a.updateShots(.01);ok(e.hp===1000,'dynamite blast crossed wall');
  passed.push('spikes and thrown dynamite respect cover');
  r=fixture();e=enemy(240);const i=10*64+6,j=10*64+7;r.tiles[i]=1;r.hp[i]=1;r.tiles[j]=2;r.hp[j]=22;a.explode(170,336,130,100,'player');ok(r.tiles[i]===0,'blast must still mine exposed rock');ok(r.hp[j]===22&&e.hp===1000,'same blast pierced newly destroyed wall');r.tiles.fill(0);a.explode(170,336,130,100,'player');ok(e.hp<1000,'next blast must use newly opened corridor');
  passed.push('blast breaks first rock layer without damaging through it in the same explosion');
  r=fixture();r.player.x=240;r.foes=[{x:144,y:336,vx:1000,vy:0,life:1,dmg:9}];a.updateShots(.2);ok(r.player.hp===100,'enemy shot crossed wall');
  r=fixture(false);r.player.x=240;r.foes=[{x:144,y:336,vx:1000,vy:0,life:1,dmg:9}];a.updateShots(.2);ok(r.player.hp===91,'enemy shot skipped exposed player');
  passed.push('enemy projectiles obey the same cover rules');
  ok(D.DEPTHS.length===12,'expected twelve depths');const names=new Set(),palettes=new Set();
  for(let d=1;d<=12;d++){
   names.add(D.DEPTHS[d-1].name.ru);palettes.add(D.DEPTHS[d-1].accent);a.newRun(d);a.pause();ok(Number.isFinite(a.run.eventT),'event timer missing');
   const e=a.spawnEnemy('mite',144,336);ok(Math.abs(e.hp-11*(1+.5*(d-1))*1.05)<1e-8,'health scaling');
   for(let layer=1;layer<=4;layer++)for(let seed=1;seed<=12;seed++){
    const m=a.genMap(d,seed,layer);ok(m.tiles[32*64+32]===0,'blocked player spawn');ok(m.tiles.filter(t=>t===8).length>=5,`missing objective depth ${d} layer ${layer}`);for(let x=0;x<64;x++)ok(m.tiles[x]===6&&m.tiles[63*64+x]===6,'unsealed map border');
   }
   for(let layer=2;layer<=4;layer++){a.enterLayer(layer);ok(a.run.layer===layer,'layer transition');}
   a.spawnBoss();ok(a.run.boss&&a.run.boss.hp>0,'missing boss');
  }
  ok(names.size===12&&palettes.size===12,'duplicate biome');
  r=fixture(false);r.spawnT=0;a.spawner(.01);ok(Math.abs(r.spawnT-1.15/1.06)<1e-9,'spawn frequency tuning');
  passed.push('12 depths, 48 layers, 576 generated maps, objectives, scaling and bosses');
  a.newRun(3);a.pause();a.run.tiles.fill(0);a.run.t=25;
  const random=Math.random;
  try {
   Math.random=()=>.99; // repeatedly choose the signature foe
   for(let k=0;k<3;k++){a.run.spawnT=0;a.spawner(.01);}
   ok(a.run.enemies.filter(e=>e.type==='shroom').length===1,'early healers should not sustain each other');
  } finally {Math.random=random;}
  passed.push('one healer at a time in the opening fungal chamber');
  a.save.unlocked=6;a.save.depth=6;a.newRun(6);a.endRun(true);ok(a.save.unlocked===7,'sixth-depth victory must unlock seventh');
  a.save.unlocked=12;a.save.depth=12;a.newRun(12);a.endRun(true);ok(a.save.unlocked===12,'final victory unlocked invalid depth');
  passed.push('campaign unlocks beyond old ending and stops at depth twelve');
  a.newRun(7);a.pause();const target=a.spawnEnemy('mite',a.run.player.x+40,a.run.player.y);a.run.shots.push({kind:'pick',x:a.run.player.x+20,y:a.run.player.y,vx:100,vy:0,life:.4,back:false,spin:0,dmg:20,hit:new Set([target])});a.checkpointRun();
  return passed;
 });
 await p.reload();await p.locator('#playbtn').tap();await p.waitForSelector('#resumebtn');
 assert(await p.evaluate(()=>__gd.run.depth===7&&__gd.run.shots[0].hit.has(__gd.run.enemies[0])));
 await p.locator('#resumebtn').tap();await p.waitForTimeout(700);assert.deepEqual(errors,[]);checks.push('reload with flying pick resumes without crashing or losing hit history');
 // An existing save that already cleared the original final depth migrates automatically.
 await p.evaluate(()=>{const s=__gd.save;s.unlocked=6;s.depth=6;s.best={6:{won:true,t:360}};delete s.activeRun;localStorage.setItem('grim.save.v1',JSON.stringify(s));});
 // pagehide would checkpoint the fixture again; progress migration is independent of its run snapshot.
 await p.reload();assert.equal(await p.evaluate(()=>__gd.save.unlocked),7);checks.push('old final-depth winners can access new content');
 console.log(JSON.stringify({ok:true,checks,errors},null,2));
 if(process.env.SCREENSHOT){await p.evaluate(()=>{__gd.save.unlocked=12;__gd.save.depth=12;__gd.refreshMenu()});await p.screenshot({path:process.env.SCREENSHOT});}
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

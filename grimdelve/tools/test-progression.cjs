const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});const results=[];
try{for(const [width,height] of [[320,568],[360,640],[390,844],[667,375]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:'ru-RU'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/grimdelve/play/game.js',async route=>{let s=fs.readFileSync(path.join(__dirname,'../play/game.js'),'utf8');const at=s.lastIndexOf('})();');s=s.slice(0,at)+`window.__gd={get run(){return run},get save(){return save},get paused(){return paused},newRun,genMap,breakTile,endRun,renderForge,showScreen,openLevelUp,closeModal,updateHud,showBig,toast,checkpointRun,openPause,pause(){paused=true},game(){mode='game';showScreen(null);$('hud').classList.remove('hidden');Ads.hideBanner();paused=true;}};\n`+s.slice(at);await route.fulfill({contentType:'application/javascript',body:s});});
 await p.goto((process.env.BASE_URL||'http://127.0.0.1:3002')+'/grimdelve/play/');await p.waitForTimeout(250);
 await p.locator('#forgebtn').tap();
 assert.equal(await p.locator('.forge-row').count(),7);
 await p.locator('[data-skill="pick"] .target').tap();assert.equal(await p.evaluate(()=>__gd.save.forgeTarget),'pick');
 const accounting=await p.evaluate(()=>{const a=__gd,E=GD_ECONOMY,f=GD_DATA.FORGE.find(x=>x.id==='pick');a.save.gold=10000;a.save.resources=E.bag();a.renderForge();const cannot=!E.canBuy(a.save,f);const cost=E.recipe(f,0);a.save.resources={iron:cost.iron,crystal:cost.crystal,ember:cost.ember};a.renderForge();return{cannot,cost};});assert(accounting.cannot);
 await p.locator('[data-skill="pick"] .upgrade').tap();assert.equal(await p.evaluate(()=>__gd.save.forge.pick),1);assert.equal(await p.evaluate(()=>__gd.save.resources.iron),0);
 // Every row remains readable and its controls stay inside the scroll container.
 const overflow=await p.evaluate(()=>{const bad=[];for(const e of document.querySelectorAll('#forge .forge-row,#forge .forge-actions,#forge .resource-chip')){const r=e.getBoundingClientRect();if(r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+3)bad.push([e.className,r.width,e.scrollWidth,e.clientWidth]);}return bad;});assert.deepEqual(overflow,[]);
 if(process.env.SCREENSHOT_DIR){fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`forge-${width}.png`)});}
 const result=await p.evaluate(async()=>{const a=__gd,E=GD_ECONOMY;const ok=(v,msg)=>{if(!v)throw new Error(msg)};a.newRun(1);a.game();a.save.resources=E.bag();
  for(const [id,m] of Object.entries(E.MATERIALS)){const i=30*64+30;a.run.tiles[i]=m.tile;a.run.hp[i]=30;a.breakTile(i,true);ok(a.run.cargo[id]>0,'mining '+id);}
  const cargo=JSON.stringify(a.run.cargo);a.endRun(false);a.endRun(false);ok(JSON.stringify(a.save.resources)===cargo,'resources banked twice or lost on defeat');await new Promise(r=>setTimeout(r,450));a.closeModal();
  a.newRun(1);a.game();a.run.weapons=['pick','rivet','flame','bolt'].map(id=>({id,lvl:5,oc:true,t:99,aim:0}));a.run.perkPicks={beard:5,boots:5,might:5,gear:5};a.run.perks={beard:1,boots:1,might:1,gear:1};a.run.player.hp=1;a.run.gold=0;const rerolls=a.run.rerolls;
  for(let i=0;i<10;i++)a.openLevelUp(i%2?'chest':'level');ok(a.run.gold===150,'overflow gold');ok(a.run.player.hp===a.run.stats.maxHp,'overflow healing cap');ok(!a.paused,'maxed loadout paused');ok(document.querySelector('#modal').classList.contains('hidden'),'meal modal shown');ok(!a.run.choice,'meal choice persisted');ok(a.run.rerolls===rerolls,'consumed reroll at cap');
  // Legacy saves may already contain the meal modal: settle it without showing it again.
  a.run.choice={kind:'level',options:[{kind:'heal',r:0}]};a.openLevelUp('level',true,true);ok(a.run.gold===165&&!a.paused&&!a.run.choice,'legacy meal recovery');
  a.pause();a.run.gold=999999;a.run.cargo={iron:99999,crystal:99999,ember:99999};a.run.boss={hp:100,max:100};document.querySelector('#bossbar').classList.remove('hidden');document.querySelector('#bossname').textContent='Камнезубая праматерь';a.updateHud();a.showBig('Подъёмник прибыл! Бегите к нему!',20000);
  const selectors=['.hud-left','.hud-right','.timer-wrap','#cargo-hud','#bossbar','#bigmsg','#loadbar'];const rects=selectors.map(s=>({s,r:document.querySelector(s).getBoundingClientRect()}));
  for(const {s,r} of rects){ok(r.left>=-1&&r.right<=innerWidth+1,s+' outside viewport');}
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];ok(!(Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1),a.s+' overlaps '+b.s);}
  // Render the resource marks next to the player for visual inspection.
  for(let j=0;j<4;j++){const i=30*64+30+j;a.run.tiles[i]=[4,9,5,8][j];a.run.hp[i]=30;}
  return {cargo:JSON.parse(cargo),maxedRewards:165};
 });
 await p.waitForTimeout(120);
 if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`hud-${width}.png`)});
 await p.evaluate(()=>{const a=__gd;a.run.weapons[0].oc=false;a.openLevelUp('level');a.toast('Недоступно сейчас. Попробуйте позже.');});
 assert.equal(await p.locator('.ucard').count(),1);assert(await p.locator('.modal-note').isVisible());assert.equal(await p.locator('#toast').evaluate(e=>getComputedStyle(e).visibility),'hidden');
 assert(await p.locator('.ucard').evaluate(e=>e.scrollWidth<=e.clientWidth+2));await p.locator('.ucard').tap();assert.equal(await p.evaluate(()=>__gd.run.weapons[0].oc),true);
 // Snapshot cargo survives reload as an unfinished run, without being banked again.
 await p.evaluate(()=>{const a=__gd;a.newRun(7);a.pause();a.run.cargo={iron:9,crystal:4,ember:2};a.checkpointRun();});await p.reload();await p.locator('#playbtn').tap();await p.waitForSelector('#resumebtn');assert.deepEqual(await p.evaluate(()=>__gd.run.cargo),{iron:9,crystal:4,ember:2});
 assert.deepEqual(errors,[]);results.push({width,height,ok:true,...result});await ctx.close();
}console.log(JSON.stringify(results,null,2));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

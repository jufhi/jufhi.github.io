// Browser regression check for the Pearl Lagoon interface, using real touch input.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.BASE_URL||'http://127.0.0.1:3000',out=process.env.SCREENSHOT_DIR;
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const results=[];
try{for(const [width,height,locale] of [[320,568,'ru-RU'],[390,844,'ru-RU'],[667,375,'ru-RU'],[768,1024,'ru-RU'],[320,568,'en-US'],[390,844,'en-US']]){
 const ctx=await browser.newContext({viewport:{width,height},locale,isMobile:true,hasTouch:true,deviceScaleFactor:2}),p=await ctx.newPage(),errors=[],failed=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push(r.url())});
 await p.addInitScript(()=>{const d=new Date();localStorage.setItem('tide.save',JSON.stringify({unlocked:160,coins:340,stars:Array(159).fill(3),sound:false,boosters:{hint:3,shuffle:3,freeze:3},tips:{rules:1,timer:1,down:1,rock:1,side:1,shell:1,split:1,puffer:1,tide:1,b_hint:1,b_shuffle:1,b_freeze:1}}));localStorage.setItem('tide.retention',JSON.stringify({last:d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),music:false,vibro:false}));localStorage.setItem('tide.noAds','1');});
 const goto=async q=>{await p.goto(base+'/tidepairs/play/'+(q||''));await p.waitForFunction(()=>window.TideGame);await p.waitForTimeout(650)};
 const shot=async name=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`${name}-${width}-${locale}.png`)});}};
 const inside=async selectors=>{const bad=await p.evaluate(ss=>ss.flatMap(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return r.width&&r.height&&(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)?[{s,x:r.x,y:r.y,w:r.width,h:r.height}]:[]}),selectors);assert.deepEqual(bad,[],'controls must stay inside viewport');};
 await goto();await p.evaluate(()=>document.querySelector('#map').scrollTop=0);await inside(['.menu-top','#play','#map','.lagoon-intro']);await shot('menu');
 await p.locator('#settings').tap();await inside(['#settings-modal .card']);await p.locator('#set-close').tap();
 // The new asset decodes before sprites are built. Every icon renders and stays distinct.
 const art=await p.evaluate(()=>{const signatures=[];for(let i=0;i<20;i++){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');TideArt.draw(x,i,48,48,90);const a=x.getImageData(0,0,96,96).data;let pixels=0;for(let j=3;j<a.length;j+=4)if(a[j]>80)pixels++;signatures.push({pixels,url:c.toDataURL()});}return{distinct:new Set(signatures.map(s=>s.url)).size,pixels:signatures.map(s=>s.pixels)};});assert.equal(art.distinct,20);assert(art.pixels.every(n=>n>1000));
 for(const level of [8,80,160]){
  await goto('?level='+level);await inside(['.topbar','#board-frame','#boosters','.game-caption']);
  const geometry=await p.evaluate(()=>{const selectors=['.topbar','#board-frame','#boosters'];const rs=selectors.map(s=>({s,r:document.querySelector(s).getBoundingClientRect()}));return rs.flatMap((a,i)=>rs.slice(i+1).filter(b=>Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left)>1&&Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top)>1).map(b=>[a.s,b.s]));});assert.deepEqual(geometry,[]);
  const points=await p.evaluate(()=>{const b=TideGame.state.board,pair=TideLogic.findPair(b),r=document.querySelector('#board').getBoundingClientRect(),tw=Math.round(r.width/(b.cols+.9)),th=Math.floor(tw*1.14);return {before:TideLogic.tilesLeft(b),points:pair.map(i=>({x:r.left+(r.width-tw*b.cols)/2+(i%b.cols+.5)*tw,y:r.top+(r.height-th*b.rows)/2+(Math.floor(i/b.cols)+.5)*th}))};});
  await p.touchscreen.tap(points.points[0].x,points.points[0].y);assert((await p.evaluate(()=>TideGame.state.sel))>=0);await p.touchscreen.tap(points.points[1].x,points.points[1].y);await p.waitForTimeout(500);assert.equal(await p.evaluate(()=>TideLogic.tilesLeft(TideGame.state.board)),points.before-2);
  await p.locator('.boost').first().tap();assert(await p.evaluate(()=>!!TideGame.state.hint));
  await shot('game-'+level);
  await p.locator('#back').tap();await p.waitForSelector('.rt-ov');await inside(['.rt-card']);await p.locator('[data-a="no"]').tap();assert.equal(await p.locator('#game.active').count(),1);
 }
 await goto('?level=1');await p.evaluate(()=>TideGame.autoplay());await p.waitForSelector('#modal:not(.hidden)');await inside(['#modal .card']);await shot('win');await p.locator('#modal-main').tap();await p.waitForFunction(()=>TideGame.state.idx===1);
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);results.push({width,height,locale,ok:true,icons:20,levels:[8,80,160],checks:['touch matching','hint','leave confirmation','victory and next level','bounds','asset loading']});await ctx.close();
}
// A failed optional atlas must preserve playable fallback artwork, rather than stall startup.
const p=await browser.newPage();await p.route('**/art/collectibles.webp',r=>r.abort());await p.goto(base+'/tidepairs/play/?level=1');await p.waitForFunction(()=>window.TideGame);assert(await p.locator('#tip').isVisible());await p.close();
console.log(JSON.stringify({results,fallback:true},null,2));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});

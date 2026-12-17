const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {SheberLogic:L}=require('../play/logic.js');
const base=(process.env.BASE_URL||'http://127.0.0.1:3004')+'/sheber/play/',out=process.env.QA_DIR||'/tmp/sheber-qa';
fs.mkdirSync(out,{recursive:true});
const read=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('sheber.save.v1')));
const cell=(p,i)=>p.locator('.cell[data-index="'+i+'"]');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}),report=[];
try{
 for(const [width,height] of [[320,568],[360,640],[390,844],[667,375],[768,1024]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<500});const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await p.goto(base);await p.evaluate(()=>document.fonts.ready);assert.equal(await p.locator('.cell').count(),25);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await p.locator('#selection strong').textContent(),L.names[2]);
  await cell(p,0).tap();await cell(p,1).tap();let s=await read(p);assert.equal(s.board[1],2);assert.equal(s.board[0],0);
  assert.equal(await p.locator('#selection strong').textContent(),L.names[3]);
  assert.equal(await p.locator('[data-order="0"].new-order-ready').count(),1);
  await p.locator('[data-order="0"]').tap();await p.locator('[data-action="deliver"]').tap();s=await read(p);assert.equal(s.coins,8);assert.equal(s.delivered,1);
  await p.locator('#undo').tap();s=await read(p);assert.equal(s.coins,0);assert.equal(s.board[1],2);
  await p.locator('#produce').tap();s=await read(p);assert.equal(s.board[0],1);
  // Actual touch dragging through Chromium's input pipeline.
  await cell(p,0).scrollIntoViewIfNeeded();const a=await cell(p,0).boundingBox(),b=await cell(p,2).boundingBox();const cdp=await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2}]});
  for(let i=1;i<=5;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+a.width/2+(b.x-a.x)*i/5,y:a.y+a.height/2}]});await p.waitForTimeout(30);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});s=await read(p);assert.equal(s.board[0],0);assert.equal(s.board[2],1);assert(await p.locator('#ghost').isHidden());
  // Keyboard selection moves the item back to an empty cell.
  await cell(p,2).focus();await p.keyboard.press('Enter');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.keyboard.press('Enter');s=await read(p);assert.equal(s.board[0],1);assert.equal(s.board[2],0);
  const saved=JSON.stringify(s);await p.reload();assert.equal(JSON.stringify(await read(p)),saved);
  for(const id of ['tools-open','collection-open','palette-open','room-open','help']){
   await p.locator('#'+id).tap();assert(await p.locator('#dialog').isVisible());const box=await p.locator('#dialog').boundingBox();assert(box.x>=0&&box.x+box.width<=width+1&&box.height<=height);assert(await p.locator('#dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));await p.locator('#dialog-close').tap();
  }
  await p.locator('#help').tap();await p.locator('[data-action="ask-reset"]').tap();await p.locator('[data-action="close"]').tap();assert.equal(JSON.stringify(await read(p)),saved);
  await p.screenshot({path:path.join(out,'play-'+width+'.png'),fullPage:true});assert.deepEqual(errors,[]);report.push({width,height,ok:true});await ctx.close();console.log('PASS viewport',width,height);
 }
 async function fixture(state,extra){const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await ctx.addInitScript(s=>{if(sessionStorage.seeded)return;sessionStorage.seeded='1';localStorage.setItem('sheber.save.v1',JSON.stringify(s));},state);if(extra)await ctx.addInitScript(extra);const p=await ctx.newPage();await p.goto(base);return {ctx,p};}
 let s=L.fresh();Object.assign(s,{board:Array(25).fill(7),discovered:7});let {ctx,p}=await fixture(s);assert(await p.locator('#produce').isDisabled());await cell(p,0).click();await p.locator('#recycle').click();await p.locator('[data-action="recycle"]').click();assert.equal((await read(p)).thread,2);assert(await p.locator('#produce').isEnabled());await p.locator('#undo').click();assert.deepEqual((await read(p)).board,s.board);await ctx.close();
 s=L.fresh();Object.assign(s,{coins:1200,thread:100,discovered:7,board:[1,1,2,3,4,2,3,4,5,6,1,2,0,6,7,0,3,0,5,0,0,0,0,0,0]});({ctx,p}=await fixture(s));
 await p.locator('#tools-open').click();for(let i=0;i<3;i++)await p.locator('[data-action="upgrade-tool"]').click();assert.equal((await read(p)).tool,3);assert.equal(await p.locator('[data-action="upgrade-tool"]').count(),0);await p.locator('#dialog-close').click();
 await p.locator('#room-open').click();for(let i=0;i<3;i++)await p.locator('[data-action="upgrade-room"]').click();assert.equal((await read(p)).room,3);await p.locator('#dialog-close').click();assert.equal(await p.locator('#decor .room-rug').count(),1);
 await p.locator('#palette-open').click();await p.locator('[data-pigment="2"]').click();assert.equal((await read(p)).pigment,2);assert(await p.locator('[data-pigment="3"]').isDisabled());await p.locator('#dialog-close').click();await p.screenshot({path:path.join(out,'workshop-progress.png'),fullPage:true});
 const stable=JSON.stringify(await read(p));await p.reload();assert.equal(JSON.stringify(await read(p)),stable);await ctx.close();
 ctx=await browser.newContext({viewport:{width:320,height:568}});await ctx.addInitScript(()=>{Storage.prototype.getItem=function(){throw new Error('unavailable')};Storage.prototype.setItem=function(){throw new Error('unavailable')};});p=await ctx.newPage();await p.goto(base);assert(await p.locator('#save-warning').isVisible());await p.locator('#produce').click();assert.equal(await p.locator('.cell.filled').count(),3);await ctx.close();
 fs.writeFileSync(path.join(out,'browser.json'),JSON.stringify({viewports:report,checks:['tap merge','touch drag','keyboard move','order delivery and undo','reload','modal layouts','reset cancellation','full-board recovery','tool/room upgrades','palette unlocks','reduced motion','storage unavailable']},null,2));
 console.log('PASS: interaction, persistence, economy UI, recovery, accessibility preferences and storage fallback.');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

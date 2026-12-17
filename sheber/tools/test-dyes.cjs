// Exercise the actual palette and persistence with a simulated Google Play bridge.
// No payments, test IDs or fake prices are loaded by the game.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const url = (process.env.BASE_URL || 'http://127.0.0.1:3004')+'/sheber/play/';
function mockPlay() {
  const callbacks = {}, platform = 'android-playstore';
  const listeners = new Proxy({}, {get: (_, event) => fn => {callbacks[event] = fn; return listeners;}});
  const store = {
    register(products) { window.id = products[0].id; },
    localTransactions: [],
    getAdapter: () => ({ready:true}),
    get: () => ({
      canPurchase:true,
      getOffer: () => ({pricingPhases:[{price:window.price}],order:async () => {
        window.orders++;
        return {code:6};
      }})
    }),
    initialize:async () => {callbacks.receiptsReady();},
    when: () => listeners,
    restorePurchases:async () => window.receive('approved')
  };
  window.orders=0;
  window.Capacitor = {getPlatform:()=> 'android'};
  window.CdvPurchase = {store, Platform:{GOOGLE_PLAY:platform}, ProductType:{NON_CONSUMABLE:'non consumable'},
    TransactionState:{APPROVED:'approved',FINISHED:'finished'}, ErrorCode:{PAYMENT_CANCELLED:6}};
  window.receive = function(state, id=window.id) {
    const tx={platform,products:[{id}],state,isPending:state==='pending',
      verify(){callbacks.verified({sourceReceipt:{transactions:[tx]},finish(){
        tx.state='finished';callbacks.finished(tx);
      }});}};
    store.localTransactions=[tx];
    callbacks.receiptUpdated();
    if(state==='approved')callbacks.approved(tx);
  };
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try {
    const p=await browser.newPage({viewport:{width:320,height:568}});
    p.setDefaultTimeout(4000);
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    async function palette(){
      await p.click('#palette-open');
      assert.equal(await p.locator('[data-pigment]').count(),4);
      await p.click('[data-action="dyes"]');
      assert(await p.locator('#dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
    }
    const buy=p.locator('[data-action="buy-dyes"]'),apply=p.locator('[data-action="apply-dye"]');
    await p.goto(url);await palette();
    assert.equal(await buy.count(),0);
    await p.click('[data-sample="2"]');
    assert.equal(await apply.count(),0);
    await p.click('[data-action="palette"]');
    await p.click('[data-pigment="0"]');
    const before=await p.evaluate(()=>localStorage.getItem('sheber.save.v1'));
    await p.addInitScript(mockPlay);await p.reload();await palette();
    assert.equal(await buy.count(),0);
    await p.evaluate(()=>{window.price='100 ₸';window.receive('approved','other');});
    assert.equal(await apply.count(),0);assert.match(await buy.textContent(),/100 ₸/);
    await buy.click();assert.equal(await p.evaluate(()=>window.orders),1);
    assert.match(await p.locator('#shop-note').textContent(),/отменена/);
    await p.evaluate(()=>window.receive('pending'));
    assert.equal(await apply.count(),0);assert.equal(await buy.count(),0);
    await p.evaluate(()=>window.receive('approved'));
    assert.equal(await p.evaluate(()=>window.CdvPurchase.store.localTransactions[0].state),'finished');
    await p.click('[data-sample="2"]');await apply.click();
    const cloth=()=>p.evaluate(()=>document.documentElement.style.getPropertyValue('--cloth'));
    assert.equal(await cloth(),'#126595');
    assert.equal(await p.evaluate(()=>localStorage.getItem('sheber.save.v1')),before);
    await p.reload();await palette();
    assert.equal(await apply.count(),0);
    await p.click('[data-action="restore-dyes"]');
    assert.equal(await cloth(),'#126595');assert.equal(await buy.count(),0);
    await p.click('[data-action="palette"]');await p.click('[data-pigment="0"]');
    assert.equal(await cloth(),'#27685f');assert.deepEqual(errors,[]);
    console.log('PASS: free palette, unavailable store, real-price gate, cancellation, pending, wrong product, acknowledgement, restore, game save unchanged.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

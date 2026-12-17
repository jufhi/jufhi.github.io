/* Ads, consent and the "Remove ads" purchase.
   In the Android app (Capacitor) it uses the AdMob plugin and Google Play Billing
   (cordova-plugin-purchase). In a browser it shows clearly marked test stand-ins so the
   placements can be seen and tried. Everything here fails soft: a missing plugin or a
   failed ad never blocks the game. */
(function (root) {
  'use strict';

  // ---- configuration ----
  // Grimdelve has no AdMob app of its own yet, so these are Google's public TEST units.
  // Replace them with the Grimdelve units from AdMob and set useTestAds to false for release.
  const CONFIG = {
    useTestAds: true,
    android: {
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
    removeAdsProduct: 'remove_ads',
    // Retain previously purchased, pending consumables. No new orders for packs.
    coinPacks: [{ id: 'gold_small', coins: 1500 }, { id: 'gold_medium', coins: 5000 }, { id: 'gold_large', coins: 14000 }],
  };

  const cap = root.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const AdMob = native && cap.Plugins ? cap.Plugins.AdMob : null;

  const state = {
    noAds: false,
    price: '',
  };
  try { state.noAds = localStorage.getItem('grim.noAds') === '1'; } catch (e) { /* ignore */ }
  const listeners = [];
  function changed() { listeners.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); }

  function setNoAds(v) {
    state.noAds = v;
    try { localStorage.setItem('grim.noAds', v ? '1' : '0'); } catch (e) { /* ignore */ }
    changed();
  }

  // ---- web stand-ins ----
  function webOverlay() {
    return new Promise((resolve) => {
      const ru = (navigator.language || '').toLowerCase().startsWith('ru');
      const el = document.createElement('div');
      el.className = 'ad-stub';
      const secs = 5;
      el.innerHTML = '<div class="ad-stub-box"><div class="ad-stub-tag">' + (ru ? 'ТЕСТ' : 'TEST') + '</div>' +
        '<div class="ad-stub-title">' + (ru ? 'Здесь будет видео за награду' : 'A rewarded video plays here') + '</div>' +
        '<div class="ad-stub-count">' + secs + '</div>' +
        '<button class="btn ghost ad-stub-close">' + (ru ? 'Закрыть' : 'Close') + '</button></div>';
      document.body.appendChild(el);
      let left = secs;
      const count = el.querySelector('.ad-stub-count');
      const btn = el.querySelector('.ad-stub-close');
      let done = false;
      const timer = setInterval(() => {
        left--;
        count.textContent = left > 0 ? left : '✓';
        if (left <= 0) { clearInterval(timer); done = true; }
      }, 1000);
      btn.onclick = () => { clearInterval(timer); el.remove(); resolve(done); };
    });
  }

  // ---- AdMob ----
  // Load advertising only when a free player explicitly opts in.
  let initialized = false;
  async function init() {
    if (initialized) return;
    await AdMob.initialize({ initializeForTesting: CONFIG.useTestAds });
    initialized = true;
  }

  async function consent() {
    let info = await AdMob.requestConsentInfo();
    if (info?.status === 'REQUIRED') {
      if (!info.isConsentFormAvailable) return false;
      info = await AdMob.showConsentForm();
    }
    return info?.canRequestAds === true;
  }

  const duck = (on) => { try { if (root.Retention) root.Retention.duck(on); } catch (e) { /* ignore */ } };

  let showing = false;
  async function showRewarded(active = () => true) {
    if (showing || !active()) return false;
    if (state.noAds) return true;
    showing = true;
    duck(true);
    try {
      if (!native) return await webOverlay();
      if (!AdMob) return false;
      await init();
      if (!active() || !(await consent()) || !active()) return false;
      if (state.noAds) return true;
      await AdMob.prepareRewardVideoAd({ adId: CONFIG.android.rewarded, isTesting: CONFIG.useTestAds });
      if (!active()) return false;
      if (state.noAds) return true;
      const reward = await AdMob.showRewardVideoAd();
      return reward?.amount > 0;
    } catch (e) {
      return false;
    } finally {
      showing = false;
      duck(false);
    }
  }

  async function privacySettings() {
    if (!AdMob) return false;
    try {
      await init();
      await AdMob.requestConsentInfo();
      await AdMob.showPrivacyOptionsForm();
      return true;
    } catch (e) { return false; }
  }

  // ---- Purchases (Google Play Billing via cordova-plugin-purchase) ----
  // The permanent entitlement is the only product available for new orders.
  const coinListeners = [];
  const packOf = (id) => CONFIG.coinPacks.find((p) => p.id === id);
  function alreadyGranted(id) {
    try {
      const k = 'iap.granted', list = JSON.parse(localStorage.getItem(k) || '[]');
      if (list.includes(id)) return true;
      list.push(id); localStorage.setItem(k, JSON.stringify(list.slice(-200)));
    } catch (e) { /* storage blocked: grant anyway */ }
    return false;
  }
  let storeStarted = false;
  function syncOwnership() {
    const store = root.CdvPurchase?.store;
    if (!state.noAds && store?.owned(CONFIG.removeAdsProduct)) setNoAds(true);
  }
  function initStore() {
    const P = root.CdvPurchase;
    if (!P?.store || !native || storeStarted) return;
    storeStarted = true;
    const { store, ProductType, Platform } = P;
    store.register([{ id: CONFIG.removeAdsProduct, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY }]
      .concat(CONFIG.coinPacks.map((p) => ({ id: p.id, type: ProductType.CONSUMABLE, platform: Platform.GOOGLE_PLAY }))));
    store.when()
      .receiptsReady(syncOwnership)
      .receiptUpdated(syncOwnership)
      .productUpdated((p) => {
        const offer = p.getOffer && p.getOffer();
        const price = offer && offer.pricingPhases && offer.pricingPhases[0] ? offer.pricingPhases[0].price : '';
        if (p.id === CONFIG.removeAdsProduct) { state.price = typeof price === 'string' ? price.trim() : ''; if (p.owned) setNoAds(true); }
        changed();
      })
      .approved((t) => t.verify())
      .verified((r) => r.finish())
      .finished((t) => {
        (t.products || []).forEach((x) => {
          if (x.id === CONFIG.removeAdsProduct) setNoAds(true);
          const pack = packOf(x.id);
          // a consumable is delivered once per transaction, even if the store reports it again
          if (pack && !alreadyGranted(t.transactionId || (x.id + ':' + Date.now()))) coinListeners.forEach((f) => { try { f(pack.coins, pack.id); } catch (e) { /* ignore */ } });
        });
      });
    store.initialize([Platform.GOOGLE_PLAY]).catch(() => { state.price = ''; changed(); });
    changed();
  }
  let purchasing = false;
  async function order(id) {
    const P = root.CdvPurchase;
    if (!P || !native || state.noAds || !state.price || purchasing) return 'unavailable';
    const p = P.store.get(id, P.Platform.GOOGLE_PLAY);
    const offer = p && p.getOffer();
    if (!offer || p.owned || offer.pricingPhases?.[0]?.price?.trim() !== state.price) return 'unavailable';
    purchasing = true;
    try {
      const err = await offer.order();
      return err ? 'failed' : 'ok';
    } finally { purchasing = false; }
  }
  const buyRemoveAds = () => order(CONFIG.removeAdsProduct);
  async function restore() {
    const P = root.CdvPurchase;
    if (!P || !native) return;
    try { await P.store.restorePurchases(); syncOwnership(); } catch (e) { /* ignore */ }
  }

  // CdvPurchase may attach its store on the next task after deviceready.
  function scheduleStore() {
    if (!native || storeStarted) return;
    for (const delay of [0, 250, 1500]) setTimeout(initStore, delay);
  }
  document.addEventListener('deviceready', scheduleStore, false);
  document.addEventListener('resume', scheduleStore, false);
  scheduleStore();

  root.GrimAds = {
    native: native,
    get noAds() { return state.noAds; },
    get price() { return state.price; },
    canBuy: () => storeStarted,
    hasPrivacySettings: () => !!AdMob,
    showRewarded, privacySettings, buyRemoveAds, restore,
    onCoins: (f) => coinListeners.push(f),
    onChange: (f) => listeners.push(f),
  };
})(this);

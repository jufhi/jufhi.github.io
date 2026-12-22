/* Optional rewarded video and the permanent video-free bonus purchase.
   In the Android app (Capacitor) it uses the AdMob plugin and Google Play Billing
   (cordova-plugin-purchase). In a browser it shows clearly marked test stand-ins so the
   placements can be seen and tried. Everything here fails soft: a missing plugin or a
   failed ad never blocks the game. */
(function (root) {
  'use strict';

  // ---- configuration ----
  // Frostfit needs its own AdMob app and units. Until they exist these are Google's public
  // TEST units, which always show test ads. Replace them (and the app ID in AndroidManifest.xml)
  // with the Frostfit reward unit from AdMob, then set useTestAds to false for the release build.
  const CONFIG = {
    useTestAds: true,
    android: {
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
    removeAdsProduct: 'remove_ads',
    // Legacy consumables remain registered only to deliver pending transactions.
    coinPacks: [{ id: 'coins_small', coins: 500 }, { id: 'coins_medium', coins: 1500 }, { id: 'coins_large', coins: 4000 }],
  };

  const cap = root.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const AdMob = native && cap.Plugins ? cap.Plugins.AdMob : null;

  const state = {
    noAds: false,
    price: '',
  };
  try { state.noAds = localStorage.getItem('frost.noAds') === '1'; } catch (e) { /* ignore */ }
  const listeners = [];
  function changed() { listeners.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); }

  function setNoAds(v) {
    if (state.noAds === v) return;
    state.noAds = v;
    try { localStorage.setItem('frost.noAds', v ? '1' : '0'); } catch (e) { /* ignore */ }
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

  // Only initialize ads after the first explicit request. Owners skip the SDK entirely.
  const duck = (on) => { try { if (root.Retention) root.Retention.duck(on); } catch (e) { /* ignore */ } };
  let initialized = false;
  let showing = false;
  async function showRewarded(active = () => true) {
    if (showing || !active()) return false;
    if (state.noAds) return true;
    showing = true;
    duck(true);
    try {
      if (!native) return await webOverlay();
      if (!AdMob) return false;
      if (!initialized) {
        await AdMob.initialize({ initializeForTesting: CONFIG.useTestAds });
        if (!active()) return false;
        let info = await AdMob.requestConsentInfo();
        if (!active()) return false;
        if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await AdMob.showConsentForm();
        if (info?.canRequestAds !== true || info.status === 'REQUIRED') return false;
        initialized = true;
      }
      if (!active()) return false;
      if (state.noAds) return true;
      await AdMob.prepareRewardVideoAd({ adId: CONFIG.android.rewarded, isTesting: CONFIG.useTestAds });
      if (!active()) return false;
      if (state.noAds) return true;
      const result = await AdMob.showRewardVideoAd();
      return !!result && result.amount > 0;
    } catch (e) {
      return false;
    } finally {
      duck(false);
      showing = false;
    }
  }

  async function privacySettings() {
    if (!AdMob) return false;
    try {
      if (!initialized) {
        await AdMob.initialize({ initializeForTesting: CONFIG.useTestAds });
        await AdMob.requestConsentInfo();
      }
      await AdMob.showPrivacyOptionsForm();
      initialized = false;
      return true;
    } catch (e) { return false; }
  }

  // ---- Purchases (Google Play Billing via cordova-plugin-purchase) ----
  let storeStarted = false;
  let purchasing = false;
  function syncOwnership() {
    const store = root.CdvPurchase?.store;
    if (store?.owned?.(CONFIG.removeAdsProduct)) setNoAds(true);
  }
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
  function initStore() {
    const P = root.CdvPurchase;
    if (!native || storeStarted || !P?.store) return;
    storeStarted = true;
    const { store, ProductType, Platform } = P;
    store.register([{ id: CONFIG.removeAdsProduct, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY }]
      .concat(CONFIG.coinPacks.map((p) => ({ id: p.id, type: ProductType.CONSUMABLE, platform: Platform.GOOGLE_PLAY }))));
    store.when()
      .receiptsReady(syncOwnership)
      .receiptUpdated(syncOwnership)
      .productUpdated((p) => {
        const offer = p.getOffer && p.getOffer();
        const price = offer?.pricingPhases?.[0]?.price?.trim() || '';
        if (p.id !== CONFIG.removeAdsProduct) return;
        if (p.owned) setNoAds(true);
        if (state.price !== price) { state.price = price; changed(); }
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
    Promise.resolve(store.initialize([Platform.GOOGLE_PLAY])).then(syncOwnership).catch(() => {});
    changed();
  }
  async function buyRemoveAds() {
    const P = root.CdvPurchase;
    if (!storeStarted || !P || state.noAds || purchasing || !state.price) return 'unavailable';
    purchasing = true;
    try {
      const product = P.store.get(CONFIG.removeAdsProduct, P.Platform.GOOGLE_PLAY);
      const offer = product?.getOffer();
      if (!offer || offer.pricingPhases?.[0]?.price?.trim() !== state.price || product.owned) return 'unavailable';
      const err = await offer.order();
      return err ? 'failed' : 'ok';
    } catch (e) { return 'failed'; }
    finally { purchasing = false; }
  }
  async function restore() {
    const P = root.CdvPurchase;
    if (!storeStarted || !P) return false;
    try {
      const err = await P.store.restorePurchases();
      syncOwnership();
      return !err;
    } catch (e) { return false; }
  }

  // The plugin may attach its store just after Cordova's deviceready event.
  function startStore(attempt = 0) {
    if (!native || storeStarted) return;
    if (root.CdvPurchase?.store) initStore();
    else if (attempt < 10) setTimeout(() => startStore(attempt + 1), 200);
  }
  document.addEventListener('deviceready', () => setTimeout(startStore, 0), { once: true });
  setTimeout(startStore, 0);
  root.FrostAds = {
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

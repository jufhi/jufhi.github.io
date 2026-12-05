/* Ads, consent and the "Remove ads" purchase.
   In the Android app (Capacitor) it uses the AdMob plugin and Google Play Billing
   (cordova-plugin-purchase). In a browser it shows clearly marked test stand-ins so the
   placements can be seen and tried. Everything here fails soft: a missing plugin or a
   failed ad never blocks the game. */
(function (root) {
  'use strict';

  // ---- configuration ----
  // Frostfit needs its own AdMob app and units. Until they exist these are Google's public
  // TEST units, which always show test ads. Replace them (and the app ID in AndroidManifest.xml)
  // with the Frostfit units from AdMob, then set useTestAds to false for the release build.
  const CONFIG = {
    useTestAds: true,
    android: {
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
    },
    removeAdsProduct: 'remove_ads',
    // Consumable packs: create managed products with these ids in Play Console (prices are set there).
    coinPacks: [{ id: 'coins_small', coins: 500 }, { id: 'coins_medium', coins: 1500 }, { id: 'coins_large', coins: 4000 }],
    // Interstitial rules
    firstInterstitialLevel: 7, // no interstitials before this level number
    levelsBetween: 3, // at most one interstitial every N finished levels
    minSecondsBetween: 90, // and never more often than this
  };

  const cap = root.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const AdMob = native && cap.Plugins ? cap.Plugins.AdMob : null;

  const state = {
    noAds: false,
    levelsSince: 0,
    lastShown: 0,
    bannerOn: false,
    ready: false,
    price: '',
  };
  try { state.noAds = localStorage.getItem('frost.noAds') === '1'; } catch (e) { /* ignore */ }
  const listeners = [];
  function changed() { listeners.forEach((f) => { try { f(); } catch (e) { /* ignore */ } }); }

  function setNoAds(v) {
    state.noAds = v;
    try { localStorage.setItem('frost.noAds', v ? '1' : '0'); } catch (e) { /* ignore */ }
    if (v) hideBanner();
    changed();
  }

  // ---- web stand-ins ----
  function webOverlay(kind) {
    return new Promise((resolve) => {
      const ru = (navigator.language || '').toLowerCase().startsWith('ru');
      const el = document.createElement('div');
      el.className = 'ad-stub';
      const secs = kind === 'rewarded' ? 5 : 3;
      el.innerHTML = '<div class="ad-stub-box"><div class="ad-stub-tag">' + (ru ? 'ТЕСТ' : 'TEST') + '</div>' +
        '<div class="ad-stub-title">' + (kind === 'rewarded'
          ? (ru ? 'Здесь будет видео за награду' : 'A rewarded video plays here')
          : (ru ? 'Здесь будет межстраничная реклама' : 'An interstitial ad shows here')) + '</div>' +
        '<div class="ad-stub-count">' + secs + '</div>' +
        '<button class="btn ghost ad-stub-close" disabled>' + (ru ? 'Закрыть' : 'Close') + '</button></div>';
      document.body.appendChild(el);
      let left = secs;
      const count = el.querySelector('.ad-stub-count');
      const btn = el.querySelector('.ad-stub-close');
      let done = false;
      const timer = setInterval(() => {
        left--;
        count.textContent = left > 0 ? left : '✓';
        if (left <= 0) { clearInterval(timer); done = true; btn.disabled = false; }
      }, 1000);
      btn.onclick = () => { clearInterval(timer); el.remove(); resolve(done); };
    });
  }

  // ---- AdMob ----
  let sdkOk = false; // true once MobileAds.initialize has finished
  async function init() {
    if (!AdMob) { state.ready = true; return; }
    try {
      await AdMob.initialize({ initializeForTesting: CONFIG.useTestAds });
      sdkOk = true;
      const info = await AdMob.requestConsentInfo();
      if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
    } catch (e) { /* consent or init failed: ads may still work non-personalized */ }
    state.ready = true;
    // Adaptive banners differ in height (about 50-90 dp); the layout reads it from --banner-h.
    try {
      AdMob.addListener('bannerAdSizeChanged', (s) => {
        if (s && s.height > 0) document.documentElement.style.setProperty('--banner-h', s.height + 'px');
      });
    } catch (e) { /* older plugin: keep the default */ }
    prepareInterstitial();
    prepareRewarded();
  }

  let interReady = false, rewardReady = false;
  async function prepareInterstitial() {
    if (!AdMob || state.noAds || !sdkOk) return;
    try { await AdMob.prepareInterstitial({ adId: CONFIG.android.interstitial, isTesting: CONFIG.useTestAds }); interReady = true; } catch (e) { interReady = false; }
  }
  async function prepareRewarded() {
    if (!AdMob || !sdkOk) return;
    try { await AdMob.prepareRewardVideoAd({ adId: CONFIG.android.rewarded, isTesting: CONFIG.useTestAds }); rewardReady = true; } catch (e) { rewardReady = false; }
  }

  // Call when a level ends (won or lost). Shows an interstitial if the rules allow.
  async function levelFinished(levelNumber) {
    if (state.noAds) return;
    state.levelsSince++;
    const now = Date.now();
    if (levelNumber < CONFIG.firstInterstitialLevel) return;
    if (state.levelsSince < CONFIG.levelsBetween) return;
    if (now - state.lastShown < CONFIG.minSecondsBetween * 1000) return;
    if (AdMob && !interReady) { prepareInterstitial(); return; }
    // Count the break before showing, so a second call while the ad is open does nothing.
    state.levelsSince = 0;
    state.lastShown = now;
    duck(true);
    if (AdMob) {
      try { await initDone; await AdMob.showInterstitial(); } catch (e) { /* ignore */ }
      interReady = false;
      prepareInterstitial();
    } else {
      await webOverlay('interstitial');
    }
    duck(false);
    state.lastShown = Date.now();
  }

  // Shows a rewarded video. Resolves true only if the player earned the reward.
  const duck = (on) => { try { if (root.Retention) root.Retention.duck(on); } catch (e) { /* ignore */ } };

  async function showRewarded() {
    let earned = false;
    duck(true);
    if (AdMob) await initDone;
    if (AdMob && !sdkOk) {
      earned = false; // ads SDK failed to start: no video, no reward
    } else if (AdMob) {
      if (!rewardReady) await prepareRewarded();
      try {
        const res = await AdMob.showRewardVideoAd();
        earned = !!res;
      } catch (e) { earned = false; }
      rewardReady = false;
      prepareRewarded();
    } else {
      earned = await webOverlay('rewarded');
    }
    // A rewarded view also counts as a break, so no interstitial right after it.
    state.lastShown = Date.now();
    state.levelsSince = 0;
    duck(false);
    return earned;
  }

  async function showBanner() {
    if (state.noAds || state.bannerOn) return;
    state.bannerOn = true;
    if (AdMob) {
      await initDone;
      if (!state.bannerOn || state.noAds) return; // hidden again while we waited
      if (!sdkOk) { state.bannerOn = false; return; }
      try {
        await AdMob.showBanner({ adId: CONFIG.android.banner, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: CONFIG.useTestAds });
        // The real banner floats over the WebView, so reserve room for it like the web stand-in does.
        document.body.classList.add('has-banner', 'native-banner');
      } catch (e) { state.bannerOn = false; }
    } else {
      document.body.classList.add('has-banner');
    }
  }
  async function hideBanner() {
    if (!state.bannerOn) return;
    state.bannerOn = false;
    if (AdMob) { try { await initDone; await AdMob.removeBanner(); } catch (e) { /* ignore */ } }
    document.body.classList.remove('has-banner');
  }

  async function privacySettings() {
    if (!AdMob) return false;
    try { await initDone; await AdMob.showConsentForm(); return true; } catch (e) { return false; }
  }

  // ---- Purchases (Google Play Billing via cordova-plugin-purchase) ----
  // "Remove ads" is bought once; coin packs are consumable and can be bought again.
  const coinPrice = {};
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
    if (!P || !native) return;
    const { store, ProductType, Platform } = P;
    store.register([{ id: CONFIG.removeAdsProduct, type: ProductType.NON_CONSUMABLE, platform: Platform.GOOGLE_PLAY }]
      .concat(CONFIG.coinPacks.map((p) => ({ id: p.id, type: ProductType.CONSUMABLE, platform: Platform.GOOGLE_PLAY }))));
    store.when()
      .productUpdated((p) => {
        const offer = p.getOffer && p.getOffer();
        const price = offer && offer.pricingPhases && offer.pricingPhases[0] ? offer.pricingPhases[0].price : '';
        if (p.id === CONFIG.removeAdsProduct) { state.price = price; if (p.owned) setNoAds(true); }
        else if (packOf(p.id)) coinPrice[p.id] = price;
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
    store.initialize([Platform.GOOGLE_PLAY]);
  }
  async function order(id) {
    const P = root.CdvPurchase;
    if (!P || !native) return 'unavailable';
    const p = P.store.get(id, P.Platform.GOOGLE_PLAY);
    const offer = p && p.getOffer();
    if (!offer) return 'unavailable';
    const err = await offer.order();
    return err ? 'failed' : 'ok';
  }
  const buyRemoveAds = () => order(CONFIG.removeAdsProduct);
  const buyCoins = (id) => order(id);
  const coinPacks = () => CONFIG.coinPacks.map((p) => ({ id: p.id, coins: p.coins, price: coinPrice[p.id] || '' }));
  async function restore() {
    const P = root.CdvPurchase;
    if (!P || !native) return;
    try { await P.store.restorePurchases(); } catch (e) { /* ignore */ }
  }

  document.addEventListener('deviceready', initStore, false);
  // Every native ad call waits for this: the SDK crashes the app if a banner is
  // requested before MobileAds.initialize has finished.
  const initDone = init();

  root.FrostAds = {
    native: native,
    get noAds() { return state.noAds; },
    get price() { return state.price; },
    canBuy: () => !!(root.CdvPurchase && native),
    hasPrivacySettings: () => !!AdMob,
    levelFinished, showRewarded, showBanner, hideBanner, privacySettings, buyRemoveAds, restore,
    buyCoins, coinPacks, onCoins: (f) => coinListeners.push(f),
    onChange: (f) => listeners.push(f),
    _debugSetNoAds: setNoAds,
  };
})(this);

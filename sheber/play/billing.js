/* Local Google Play receipts only. An order returning successfully is not an entitlement. */
(function (root) {
  'use strict';
  const id = 'sheber_steppe_dyes';
  const unavailable = 'Набор пока недоступен в Google Play.';
  let sdk, store, ready = false, notify = () => {}, feedback = '';
  let owned = false, pending = false, busy = false, offer, price = '';

  function matches(tx) {
    return tx.platform === sdk.Platform.GOOGLE_PLAY &&
      tx.products.some(p => p.id === id) && !tx.isConsumed;
  }
  function refresh() {
    const transactions = store.localTransactions.filter(matches);
    const { APPROVED, FINISHED } = sdk.TransactionState;
    owned = transactions.some(t => !t.isPending && (t.state === APPROVED || t.state === FINISHED));
    pending = !owned && transactions.some(t => t.isPending);
    const product = ready && store.get(id, sdk.Platform.GOOGLE_PLAY);
    offer = product && product.canPurchase && !owned && !pending ? product.getOffer() : undefined;
    price = offer?.pricingPhases?.[0]?.price?.trim() || '';
    notify();
  }

  async function start() {
    if (store || !root.CdvPurchase?.store || root.Capacitor?.getPlatform?.() !== 'android') return;
    sdk = root.CdvPurchase;
    store = sdk.store;
    const platform = sdk.Platform.GOOGLE_PLAY;
    try {
      store.register([{id, platform, type: sdk.ProductType.NON_CONSUMABLE}]);
      store.when().productUpdated(refresh).receiptUpdated(refresh).receiptsReady(refresh)
        .approved(tx => { if (matches(tx) && !tx.isPending) tx.verify(); })
        .verified(receipt => {
          if (receipt.sourceReceipt.transactions.some(matches)) receipt.finish();
        }).finished(refresh);
      await store.initialize([platform]);
      ready = !!store.getAdapter(platform)?.ready;
      refresh();
    } catch { feedback = unavailable; notify(); }
  }
  function init(onChange) {
    notify = onChange;
    document.addEventListener('deviceready', () => setTimeout(start, 0), {once:true});
    root.addEventListener('load', () => setTimeout(start, 0), {once:true});
    start();
  }
  async function request(restore) {
    if (!ready || busy || owned || (!restore && (!offer || !price || pending))) return;
    busy = true;
    feedback = '';
    notify();
    try {
      const error = restore ? await store.restorePurchases() : await offer.order();
      if (error) {
        feedback = Number(error.code) === sdk.ErrorCode.PAYMENT_CANCELLED ?
          'Покупка отменена.' : 'Google Play недоступен. Попробуйте позже.';
      } else {
        feedback = restore ? 'Google Play не нашёл покупку в этом аккаунте.' : 'Ожидаем подтверждения Google Play.';
      }
    } catch { feedback = 'Не удалось связаться с Google Play.'; }
    finally { busy = false; refresh(); }
  }

  root.SheberBilling = {
    init, buy: () => request(false), restore: () => request(true),
    get supported() { return ready; },
    get price() { return price; },
    get owned() { return owned; },
    get busy() { return busy; },
    get pending() { return pending; },
    get message() {
      if (owned) return 'Набор открыт.';
      if (pending) return 'Платёж ожидает подтверждения Google Play.';
      if (busy) return 'Связь с Google Play…';
      return feedback || (price ? 'Один платёж за все три оттенка.' : unavailable);
    }
  };
})(window);

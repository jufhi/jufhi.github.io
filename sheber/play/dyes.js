/* One optional pack. The saved swatch is a preference, never proof of purchase. */
(function () {
'use strict';
const A = SheberArt;
const pack = [
  {name:'Шалфей', cloth:'#436745', ink:'#ffe6a2'},
  {name:'Ирис', cloth:'#604080', ink:'#ffd7ca'},
  {name:'Лазурь', cloth:'#126595', ink:'#e4f6ff'}
];
const key = 'sheber.dye';
let selected = -1, sample = 0;
try {
  const name = localStorage.getItem(key);
  selected = pack.findIndex(p => p.name === name);
  if (selected >= 0) sample = selected;
} catch {}
const billing = SheberBilling;
function current() { return billing.owned ? pack[selected] : undefined; }
function choose(i) {
  if (i !== -1 && (!pack[i] || !billing.owned)) return;
  selected = i;
  try {
    if (i === -1) localStorage.removeItem(key);
    else localStorage.setItem(key, pack[i].name);
  } catch {}
}
const colors = p => 'style="--cloth:'+p.cloth+';--ink:'+p.ink+'"';
function entry() {
  const dots = pack.map(p=>'<i style="background:'+p.cloth+'"></i>').join('');
  return '<button class="dye-link" data-action="dyes"><span>'+dots+'</span><span><b>Краски степи</b><small>'+
    (billing.owned ? 'Мой набор' : 'Три цвета · примерить')+'</small></span>'+A.icon('arrow')+'</button>';
}
function view() {
  const buttons = pack.map((p,i) =>
    '<button class="dye" data-sample="'+i+'" aria-pressed="'+(sample===i)+'" '+colors(p)+'>'+
    A.piece(5)+p.name+'</button>').join('');
  let action = '';
  if (billing.owned) {
    action = '<button class="primary" data-action="apply-dye">Выбрать «'+pack[sample].name+'»</button>';
  } else if (billing.price && !billing.pending) {
    action = '<button class="primary" data-action="buy-dyes" '+(billing.busy?'disabled':'')+'>Купить три цвета · <span id="dye-price"></span></button>';
  }
  const restore = billing.supported && !billing.owned ?
    '<button class="restore" data-action="restore-dyes" '+(billing.busy?'disabled':'')+'>Восстановить покупку</button>' : '';
  return '<div class="samples" '+colors(pack[sample])+'>'+[3,4,6].map(A.piece).join('')+'</div>'+
    '<div class="dyes">'+buttons+'</div>'+
    '<p>Выберите оттенок для примерки. Набор меняет только внешний вид изделий. Все заказы и улучшения доступны бесплатно.</p>'+
    '<div role="status" class="shop-note" id="shop-note"></div>'+action+restore+
    '<button class="secondary" data-action="palette">К основной палитре</button>';
}
window.SheberDyes = {current, choose, choosePreview(){choose(sample);}, entry, view, preview(i){ if(pack[i]) sample=i; }, billing};
})();

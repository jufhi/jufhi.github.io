(function(){
'use strict';
const L=SheberLogic,A=SheberArt,D=SheberDyes,$=id=>document.getElementById(id),KEY='sheber.save.v1';
let state=L.fresh(),selected=-1,modal=null,drag=null,toastTimer,audio,storageFailed=false;
try{const raw=localStorage.getItem(KEY);if(raw){const restored=L.restore(raw);if(restored)state=restored;else storageWarning('Сохранение не удалось прочитать. Новая мастерская будет сохранена после первого действия.');}}catch{storageWarning();}
function storageWarning(message){storageFailed=true;$('save-warning').hidden=false;$('save-warning').textContent=message||'Не удаётся сохранить игру на устройстве. Прогресс доступен до закрытия игры.';}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));if(storageFailed){storageFailed=false;$('save-warning').hidden=true;}}catch{storageWarning();}}
function say(message){$('hint').textContent=message;}
function toast(message){clearTimeout(toastTimer);say(message);$('hint').classList.add('notice');toastTimer=setTimeout(()=>$('hint').classList.remove('notice'),2600);}
function chime(kind){if(!state.sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();const start=audio.currentTime,notes=kind==='deliver'?[523,659,784]:kind==='merge'?[392,587]:[330];notes.forEach((freq,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,start+i*.07);g.gain.linearRampToValueAtTime(.045,start+i*.07+.01);g.gain.exponentialRampToValueAtTime(.001,start+i*.07+.22);o.connect(g).connect(audio.destination);o.start(start+i*.07);o.stop(start+i*.07+.23);});}catch{}}
const fmt=n=>new Intl.NumberFormat('ru-RU',{notation:n>=10000?'compact':'standard',maximumFractionDigits:1}).format(n);
const cost=(coins,thread)=>'<span class="cost">'+A.icon('coin')+coins+' <span>·</span> '+A.icon('thread')+thread+'</span>';
function decor(){return (state.room>=1?'<div class="room-panel">'+A.piece(4)+'</div>':'')+(state.room>=2?'<div class="room-cushion">'+A.piece(5)+'</div>':'')+(state.room>=3?'<div class="room-rug">'+A.piece(6)+'</div>':'')+(state.room>=4?'<div class="room-grand">'+A.piece(7)+'</div>':'')+(state.room>=5?'<div class="room-banner">'+A.piece(3)+'</div>':'');}
function showRecipe(){
 const line=$('selection'),rank=selected>=0?state.board[selected]:state.discovered;
 $('recycle').hidden=selected<0;
 if(rank===L.MAX){
  line.removeAttribute('aria-label');
  const ready=state.orders.filter(id=>L.matching(state,L.order(id))).length;
  line.textContent=selected>=0?L.names[rank]+' · готовое изделие':ready?'Готовые заказы · '+ready:'Коллекция собрана · '+L.MAX+' из '+L.MAX;
  return;
 }
 const tile=r=>'<span class="sample-piece" aria-hidden="true">'+A.piece(r)+'</span>';
 const count='Открыто '+state.discovered+'/'+L.MAX;
 line.setAttribute('aria-label',L.names[rank]+' плюс '+L.names[rank]+' даёт '+L.names[rank+1]+(selected<0?'. '+count:''));
 line.innerHTML=tile(rank)+'<b>+</b>'+tile(rank)+'<b>→</b>'+tile(rank+1)+'<strong>'+L.names[rank+1]+'</strong>'+
  (selected<0?'<span class="discovery-count">'+count+'</span>':'');
}
function render(pop=-1){
 const p=D.current()||L.palettes[state.pigment];document.documentElement.style.setProperty('--cloth',p.cloth);document.documentElement.style.setProperty('--ink',p.ink);
 $('coins').innerHTML=A.icon('coin')+fmt(state.coins);$('coins').setAttribute('aria-label',state.coins+' монет');$('thread').innerHTML=A.icon('thread')+fmt(state.thread);$('thread').setAttribute('aria-label',state.thread+' нитей');
 $('room-count').textContent=state.room+'/5';$('studio-title').textContent=['Первые узоры','Своя мастерская','Дом становится теплее','Место для гостей','Узоры рассказывают','Мастерская расцвела'][state.room];$('decor').innerHTML=decor();document.querySelector('.studio').classList.toggle('room-final',state.room===5);
 $('delivered').textContent=state.delivered+' выполнено';
 $('orders').innerHTML=state.orders.map((id,slot)=>{const o=L.order(id),ready=!!L.matching(state,o),counts={};return '<button class="order '+(ready?'ready':'')+'" data-order="'+slot+'" aria-label="'+o.title+'. '+o.needs.map(r=>L.names[r]).join(', ')+'. '+(ready?'Можно отдать':'Посмотреть заказ')+'"><span class="order-client">'+o.client+'</span><strong class="order-name">'+o.title+'</strong><span class="order-needs">'+o.needs.map(r=>{counts[r]=(counts[r]||0)+1;const have=state.board.filter(n=>n===r).length>=counts[r];return '<span class="need '+(have?'done':'')+'">'+A.piece(r)+'</span>';}).join('')+'</span><span class="order-bottom"><span class="reward">'+A.icon('coin')+L.reward(state,o)+'</span><span class="order-action">'+(ready?'Отдать '+A.icon('arrow'):'Собрать')+'</span></span></button>';}).join('');
 $('board').innerHTML=state.board.map((r,i)=>'<button class="cell '+(r?'filled ':'')+(selected===i?'selected ':'')+(selected>=0&&selected!==i&&r&&r<7&&r===state.board[selected]?'match ':'')+(pop===i?'merge-pop':'')+'" data-index="'+i+'" aria-label="Ячейка '+(i+1)+(r?': '+L.names[r]+', ступень '+r:': пусто')+'" aria-pressed="'+(selected===i)+'">'+(r?A.piece(r)+'<span class="rank">'+r+'</span>':'')+'</button>').join('');
 const free=state.board.filter(r=>!r).length;$('space').textContent=free+' свободно';$('produce').disabled=!free;$('producer-detail').textContent=free?'Бесплатно · без ожидания':'Стол заполнен';$('next-piece').innerHTML=A.piece(L.nextRank(state));$('undo').disabled=!state.previous;
 showRecipe();
 $('board').classList.toggle('first-pair',state.tutorial&&selected<0&&state.board.filter(r=>r===1).length===2);
 $('sound').innerHTML=A.icon(state.sound?'sound':'muted');$('sound').setAttribute('aria-label',state.sound?'Выключить звук':'Включить звук');$('sound').setAttribute('aria-pressed',String(state.sound));
 if(!free)say('Стол заполнен. Соедините пару, отдайте заказ или разберите выбранную заготовку.');
}
function commit(next,message,kind='move',pop=-1){if(!next)return false;state=next;selected=-1;save();render(pop);say(message);chime(kind);return true;}
function activate(i){
 if(selected<0){if(state.board[i]){selected=i;render();say('Теперь выберите такой же узор для слияния или свободную ячейку.');}return;}
 if(selected===i){selected=-1;render();return;}
 actMove(selected,i);
}
function actMove(from,to){const rank=state.board[from],merge=rank===state.board[to];const next=L.move(state,from,to);if(!next){if(merge&&rank===7)say('Это готовый ковёр. Отдайте его по заказу или сохраните на столе.');return;}
 const unlocked=next.discovered>state.discovered;
 commit(next,merge?'Готово: '+L.names[rank+1]+'.':(state.board[to]?'Заготовки поменялись местами.':'Заготовка перемещена.'),merge?'merge':'move',merge?to:-1);
 if(unlocked){
  const slot=state.orders.findIndex(id=>L.matching(state,L.order(id))?.includes(to));
  if(slot>=0)$('orders').children[slot].classList.add('new-order-ready');
  toast('Новый узор «'+L.names[rank+1]+'»'+(slot>=0?' · заказ готов!':'!'));
 }
}
function open(kind,arg){modal={kind,arg};drawModal();$('dialog').scrollTop=0;if(!$('dialog').open)$('dialog').showModal();}
function close(){$('dialog').close();modal=null;}
function modalBase(title,kicker,body){$('dialog-title').textContent=title;$('dialog-kicker').textContent=kicker;$('dialog-body').innerHTML=body;}
function drawModal(){
 if(!modal)return;const {kind,arg}=modal;
 if(kind==='order'){
  const o=L.order(state.orders[arg]),used={},ready=!!L.matching(state,o);
  modalBase(o.title,'ЗАКАЗ · '+o.client.toUpperCase(),'<p>Соберите изделия на рабочем столе. При сдаче они будут переданы заказчику.</p><div class="order-detail">'+o.needs.map(r=>{used[r]=(used[r]||0)+1;const have=state.board.filter(n=>n===r).length>=used[r];return '<div>'+A.piece(r)+'<strong>'+L.names[r]+'</strong><p class="'+(have?'have':'')+'">'+(have?'Готово ✓':'Ступень '+r)+'</p></div>';}).join('')+'</div><p style="text-align:center">Награда</p>'+cost(L.reward(state,o),o.thread)+'<button class="primary" data-action="deliver" '+(!ready?'disabled':'')+'>Отдать заказ</button>'+(!ready?'<button class="secondary" data-action="close">К рабочему столу</button>':''));
 }else if(kind==='tool'){
  const u=L.tools[state.tool];modalBase('Инструменты','МАСТЕРСТВО · '+state.tool+'/3','<p>Лучшие инструменты создают более сложные заготовки. Нити и монеты приносит выполнение заказов; нити также можно получить при разборе.</p><div class="upgrade-card"><div class="level">'+(u?'СЛЕДУЮЩЕЕ УЛУЧШЕНИЕ':'ВСЁ ГОТОВО')+'</div><h3>'+(u?u.name:'Ткацкий станок мастера')+'</h3><p>'+(u?u.detail:'Заготовки создаются сразу на второй или третьей ступени. Можно заняться большими изделиями.')+'</p>'+(u?cost(u.coins,u.thread)+'<button class="primary" data-action="upgrade-tool" '+(state.coins<u.coins||state.thread<u.thread?'disabled':'')+'>Улучшить инструменты</button>':'')+'</div><p>Сейчас: '+['три завитка и один парный мотив на каждые четыре заготовки.','завитки и парные мотивы поровну.','два парных мотива, один завиток и одна полоса на каждые четыре заготовки.','парные мотивы и полосы поровну.'][state.tool]+'</p>');
 }else if(kind==='room'){
  const u=L.rooms[state.room];modalBase('Ваша мастерская','ДОМ, СОБРАННЫЙ СВОИМИ РУКАМИ','<div class="modal-scene"><div id="decor-modal">'+decor()+'</div></div><p>Каждое улучшение украшает мастерскую и добавляет 10% к базовой награде за заказы. Сейчас бонус: '+state.room*10+'%.</p><div class="upgrade-card"><div class="level">ОБУСТРОЕНО '+state.room+' ИЗ 5</div><h3>'+(u?u.name:'Мастерская расцвела')+'</h3><p>'+(u?u.detail:'Все украшения открыты. Продолжайте выполнять заказы и собирать изделия в любимых цветах.')+'</p>'+(u?cost(u.coins,u.thread)+'<button class="primary" data-action="upgrade-room" '+(state.coins<u.coins||state.thread<u.thread?'disabled':'')+'>Украсить мастерскую</button>':'')+'</div>');
 }else if(kind==='collection'){
  modalBase('От завитка до ковра','КОЛЛЕКЦИЯ · '+state.discovered+'/7','<p>Две одинаковые заготовки создают следующую ступень. Готовый большой ковёр — последняя стадия цепочки.</p><div class="chain">'+L.names.slice(1).map((name,i)=>'<div class="chain-item '+(i+1>state.discovered?'locked':'')+'">'+A.piece(i+1)+'<strong>'+name+'</strong><small>'+(i+1>state.discovered?'Ещё не открыт':'Ступень '+(i+1))+'</small></div>').join('')+'</div><p>Орнаменты вдохновлены казахским ою-өрнек. Цепочка слияний — игровая условность, а не инструкция по изготовлению традиционных изделий.</p>');
 }else if(kind==='palette'){
  const baseActive=!D.current();
  const colors=L.palettes.map((p,i)=>{
   const active=baseActive&&state.pigment===i,locked=state.room<p.unlock;
   return '<button class="swatch '+(active?'active':'')+'" style="--cloth:'+p.cloth+';--ink:'+p.ink+'" data-pigment="'+i+'" '+(locked?'disabled':'')+'>'+A.piece(5)+'<strong>'+p.name+'</strong><small>'+(locked?'Мастерская '+p.unlock+'/5':active?'Выбрано ✓':'Выбрать')+'</small></button>';
  }).join('');
  modalBase('Цвета мастерской','ПАЛИТРА','<p>Эти четыре цвета открываются бесплатно по мере обустройства мастерской.</p><div class="swatches">'+colors+'</div>'+D.entry());
 }else if(kind==='dyes'){
  modalBase('Краски степи',D.billing.owned?'МОЯ ПАЛИТРА':'РАЗОВАЯ ПОКУПКА',D.view());
  $('shop-note').textContent=D.billing.message;
  if($('dye-price'))$('dye-price').textContent=D.billing.price;
 }else if(kind==='recycle'){
  if(!state.board[arg])return close();modalBase('Разобрать заготовку?','МАТЕРИАЛЫ ВЕРНУТСЯ В РАБОТУ','<div class="mini-demo">'+A.piece(state.board[arg])+'</div><p>«'+L.names[state.board[arg]]+'» исчезнет со стола. Вы получите '+(state.board[arg]>=4?2:1)+' нити. Это действие можно отменить сразу после разбора.</p><button class="primary" data-action="recycle">Разобрать</button><button class="secondary" data-action="close">Оставить</button>');
 }else if(kind==='reset'){
  modalBase('Начать заново?','НОВАЯ МАСТЕРСКАЯ','<p>Все изделия, заказы, монеты и улучшения этой игры будут сброшены. Это действие нельзя отменить.</p><button class="primary" data-action="reset">Да, начать заново</button><button class="secondary" data-action="close">Сохранить мастерскую</button>');
 }else if(kind==='exit'){
  modalBase('Выйти из мастерской?','ДО СКОРОЙ ВСТРЕЧИ','<p>'+(storageFailed?'Сохранение сейчас недоступно. При выходе прогресс может потеряться.':'Ваш прогресс сохранён. Вы продолжите с этого места.')+'</p><button class="primary" data-action="exit">Выйти</button><button class="secondary" data-action="close">Остаться</button>');
 }else{
  modalBase('Маленький узор. Большая история.','ДОБРО ПОЖАЛОВАТЬ В «ШЕБЕР»','<div class="mini-demo">'+A.piece(1)+'<span>+</span>'+A.piece(1)+A.icon('arrow')+A.piece(2)+'</div><p><b>1.</b> Перетащите узор на такой же — или нажмите на оба по очереди. На пустую клетку можно переместить изделие, разные изделия меняются местами.</p><p><b>2.</b> Кнопка «Вырезать узор» создаёт бесплатные заготовки. Подбирайте изделия для заказов сверху.</p><p><b>3.</b> За заказы получайте монеты и нити. Улучшайте инструменты и украшайте мастерскую.</p><p>Если стол заполнен, соедините пару, сдайте заказ или выберите заготовку и нажмите «Разобрать». Стрелка рядом с созданием отменяет последнее действие, включая сдачу заказа.</p><button class="primary" data-action="close">К мастерской</button><button class="secondary" data-action="ask-reset">Начать заново…</button>');
 }
}
$('dialog-body').addEventListener('click',e=>{
 const sample=e.target.closest('[data-sample]');
 if(sample){D.preview(Number(sample.dataset.sample));drawModal();$('dialog-body').querySelector('[aria-pressed=true]').focus({preventScroll:true});return;}
 const sw=e.target.closest('[data-pigment]');if(sw){const i=Number(sw.dataset.pigment);if(state.room>=L.palettes[i].unlock){D.choose(-1);state.pigment=i;save();render();drawModal();}return;}
 const button=e.target.closest('[data-action]');if(!button||button.disabled||!modal)return;const action=button.dataset.action,arg=modal.arg;
 if(action==='close')close();
 else if(action==='palette'||action==='dyes')open(action);
 else if(action==='apply-dye'&&D.billing.owned){D.choosePreview();render();close();}
 else if(action==='buy-dyes')D.billing.buy();
 else if(action==='restore-dyes')D.billing.restore();
 else if(action==='deliver'){const o=L.order(state.orders[arg]),coins=L.reward(state,o);if(commit(L.deliver(state,arg),o.client+' благодарит за работу. Новый заказ уже на столе.','deliver')){close();toast('Заказ выполнен · +'+coins+' монет · +'+o.thread+' нитей');}}
 else if(action.startsWith('upgrade-')){const kind=action.slice(8);if(commit(L.upgrade(state,kind),kind==='room'?'Мастерская стала уютнее.':'Инструменты улучшены.','deliver')){drawModal();toast(kind==='room'?'Новое украшение в мастерской':'Инструменты улучшены');}}
 else if(action==='recycle'){commit(L.recycle(state,arg),'Нити возвращены в мастерскую.');close();}
 else if(action==='ask-reset')open('reset');
 else if(action==='reset'){state=L.fresh();selected=-1;save();render();close();say('Начните с двух завитков на столе.');}
 else if(action==='exit'){save();window.Capacitor?.Plugins?.App?.exitApp();}
});
$('produce').addEventListener('click',()=>{const rank=L.nextRank(state);if(commit(L.produce(state),'Добавлено: '+L.names[rank]+'. Соедините одинаковые заготовки.','create')){const free=state.board.filter(r=>!r).length;if(!free)say('Стол заполнен. Соедините пару, сдайте заказ или разберите заготовку.');}});
$('undo').addEventListener('click',()=>commit(L.undo(state),'Последнее действие отменено.'));
$('recycle').addEventListener('click',()=>{if(selected>=0)open('recycle',selected);});
$('orders').addEventListener('click',e=>{const b=e.target.closest('[data-order]');if(b)open('order',Number(b.dataset.order));});
for(const [id,kind] of [['tools-open','tool'],['room-open','room'],['collection-open','collection'],['palette-open','palette'],['help','help']])$(id).addEventListener('click',()=>open(kind));
$('sound').addEventListener('click',()=>{state.sound=!state.sound;save();render();chime('merge');});
$('dialog-close').addEventListener('click',close);$('dialog').addEventListener('cancel',()=>{modal=null;});$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){const r=$('dialog').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
const board=$('board');
board.addEventListener('pointerdown',e=>{const c=e.target.closest('.cell');if(!c||e.button!==0||drag)return;const i=Number(c.dataset.index);drag={id:e.pointerId,index:i,x:e.clientX,y:e.clientY,moved:false};board.setPointerCapture(e.pointerId);});
board.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||!state.board[drag.index])return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){drag.moved=true;$('ghost').innerHTML=A.piece(state.board[drag.index]);$('ghost').hidden=false;board.querySelector('[data-index="'+drag.index+'"]').classList.add('drag-origin');}if(drag.moved){$('ghost').style.left=e.clientX+'px';$('ghost').style.top=e.clientY+'px';}});
function clearDrag(){if(drag&&board.hasPointerCapture(drag.id))board.releasePointerCapture(drag.id);drag=null;$('ghost').hidden=true;board.querySelector('.drag-origin')?.classList.remove('drag-origin');}
board.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag,target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell');clearDrag();if(!target||!board.contains(target))return;const i=Number(target.dataset.index);if(d.moved){if(i!==d.index)actMove(d.index,i);}else if(i===d.index)activate(i);});
board.addEventListener('pointercancel',clearDrag);board.addEventListener('lostpointercapture',()=>{if(drag)clearDrag();});
board.addEventListener('click',e=>{if(e.detail===0){const c=e.target.closest('.cell');if(c){const i=Number(c.dataset.index);activate(i);board.querySelector('[data-index="'+i+'"]').focus();}}});
board.addEventListener('keydown',e=>{const c=e.target.closest('.cell');if(!c)return;const i=Number(c.dataset.index),delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];if(delta){e.preventDefault();board.querySelector('[data-index="'+Math.max(0,Math.min(24,i+delta))+'"]').focus();}else if(e.key==='Escape'){selected=-1;render();board.querySelector('[data-index="'+i+'"]').focus();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearDrag();save();audio?.suspend();}});window.addEventListener('pagehide',save);
$('brand').innerHTML=A.glyph(2);$('help').innerHTML=A.icon('help');$('undo').innerHTML=A.icon('undo');$('dialog-close').innerHTML=A.icon('close');$('producer-icon').innerHTML=A.icon('scissors');
$('tools-open').innerHTML=A.icon('scissors')+'Инструменты';$('collection-open').innerHTML=A.icon('book')+'Коллекция';$('palette-open').innerHTML=A.icon('leaf')+'Палитра';
render();
D.billing.init(()=>{
 if(!drag)render();
 if($('dialog').open&&['palette','dyes'].includes(modal?.kind))drawModal();
});
try{window.Capacitor?.Plugins?.App?.addListener('backButton',()=>{if($('dialog').open)close();else{save();open('exit');}});}catch{}
})();

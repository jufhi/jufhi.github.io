(function(){
'use strict';
const L=OrnekLogic,A=OrnekArt,$=id=>document.getElementById(id),KEY='ornek.save.v1';
const seed=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];};
let raw=null;try{raw=localStorage.getItem(KEY);}catch{}
let data=L.restore(raw)||{version:1,game:L.fresh(seed()),previous:null,best:0,discovered:1,sound:false};
data.discovered=Math.max(data.discovered,...data.game.board);
let busy=false,motionTimer=null,queued=null,dialogKind='',audio=null,storageFailed=false,pointer=null,tipTimer=null;
const fmt=n=>n.toLocaleString('ru-RU');
$('brand-mark').innerHTML=A.svg(4);$('intro-art').innerHTML=A.svg(4);
$('slots').innerHTML=Array.from({length:16},()=>'<span class="slot"></span>').join('');
function save(){try{localStorage.setItem(KEY,JSON.stringify(data));storageFailed=false;}catch{storageFailed=true;}if(storageFailed){$('tipline').textContent='Хранилище недоступно. Партия сохранится только пока открыта игра.';$('tipline').classList.add('storage-note');}}
function announce(s){$('announcement').textContent=s;}
function sound(merge){
 if(!data.sound)return;
 try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;
 (merge?[392,523,659]:[262]).forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=f;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(0,t+i*.045);g.gain.linearRampToValueAtTime(.045,t+i*.045+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.045+.22);o.start(t+i*.045);o.stop(t+i*.045+.23);});
 }catch{}
}
function soundButton(){const on=data.sound;$('sound').setAttribute('aria-pressed',String(on));$('sound').setAttribute('aria-label',on?'Выключить звук':'Включить звук');$('sound').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/>'+(on?'<path d="M17 8q5 4 0 8"/>':'<path d="m17 9 5 6m0-6-5 6"/>')+'</svg>';}
function render(spawn=-1,merged=[]){
 const board=data.game.board,layer=$('tiles');layer.innerHTML='';
 for(let i=0;i<16;i++)if(board[i]){
  const rank=board[i],[bg,fg]=A.palette(rank),el=document.createElement('div');el.className='tile'+(rank>13?' high':'')+(i===spawn?' new':'')+(merged.includes(i)?' merged':'');el.dataset.index=i;el.style.cssText='--r:'+Math.floor(i/4)+';--c:'+i%4+';--tile:'+bg+';--fg:'+fg;
  el.setAttribute('role','img');el.setAttribute('aria-label',L.value(rank)+' — '+A.name(rank)+', строка '+(Math.floor(i/4)+1)+', столбец '+(i%4+1));
  el.innerHTML=A.svg(rank)+'<span class="value">'+fmt(L.value(rank))+'</span>';layer.appendChild(el);
 }
 const top=Math.max(...board),next=Math.min(top+1,L.MAX_RANK);
 $('score').textContent=fmt(data.game.score);$('best').textContent=fmt(data.best);$('moves').textContent=fmt(data.game.moves);
 $('target').textContent=fmt(L.value(next));$('next-symbol').innerHTML=A.svg(next);$('rank-caption').textContent=A.name(top)+' · '+fmt(L.value(top));$('collection-count').textContent=data.discovered+'/'+Math.max(11,data.discovered);
 $('undo').disabled=!data.previous;save();
}
function closeDialog(){if($('dialog').open)$('dialog').close();dialogKind='';$('board').focus({preventScroll:true});}
function showDialog(kind,kicker,title,html,buttons,rank){
 dialogKind=kind;$('dialog-kicker').textContent=kicker;$('dialog-title').textContent=title;$('dialog-body').innerHTML=html;$('dialog-art').innerHTML=rank?A.svg(rank):'';
 $('dialog-close').hidden=kind==='win'||kind==='over';$('dialog-actions').innerHTML='';
 for(const b of buttons){const el=document.createElement('button');el.textContent=b.label;if(b.secondary)el.className='secondary';el.onclick=b.action;$('dialog-actions').appendChild(el);}
 if(!$('dialog').open)$('dialog').showModal();
}
function checkEnd(){
 if($('dialog').open)return;
 if(Math.max(...data.game.board)>=11&&!data.game.acknowledged){
  showDialog('win','ВАШ ПЕРВЫЙ 2048','Узор сложился!', '<p>Вы собрали большой өрнек. Он уже в вашей коллекции.</p><p>Продолжайте: впереди <strong>4096, 8192</strong> и новые композиции.</p>',[{label:'Продолжить игру',action:()=>{data.game.acknowledged=true;save();closeDialog();checkEnd();}}],11);return;
 }
 if(!L.canMove(data.game.board)){
  const buttons=[];if(data.previous)buttons.push({label:'Отменить последний ход',action:()=>{closeDialog();undo();}});buttons.push({label:'Новая партия',action:newGame,secondary:!!data.previous});
  showDialog('over','ПАРТИЯ ЗАВЕРШЕНА','Каждый узор — опыт','<p>Ходов больше нет. Ваш счёт: <strong>'+fmt(data.game.score)+'</strong>.</p><p>Открытые орнаменты и рекорд останутся с вами.</p>',buttons,Math.max(...data.game.board));
 }
}
function finish(){
 clearTimeout(motionTimer);motionTimer=null;if(!busy)return;busy=false;const effects=queued;queued=null;render(effects.spawn,effects.merged);checkEnd();
}
function move(direction){
 if(busy||$('dialog').open)return;
 const previous=data.game,result=L.turn(previous,direction);if(!result.move.changed){if(!L.canMove(previous.board))checkEnd();return;}
 data.previous=JSON.parse(JSON.stringify(previous));data.game=result.state;data.best=Math.max(data.best,data.game.score);const oldTop=data.discovered;data.discovered=Math.max(data.discovered,...data.game.board);
 // Persist before animation: backgrounding or killing the app never replays a move.
 save();busy=true;queued={spawn:result.spawn,merged:result.move.merged};
 for(const m of result.move.motions){const el=$('tiles').querySelector('[data-index="'+m.from+'"]');if(el){el.style.setProperty('--r',Math.floor(m.to/4));el.style.setProperty('--c',m.to%4);}}
 if(data.discovered>oldTop&&!storageFailed){clearTimeout(tipTimer);$('tipline').textContent='Открыт узор «'+A.name(data.discovered)+'». Он уже в коллекции.';tipTimer=setTimeout(()=>{if(!storageFailed)$('tipline').textContent='Смахните, чтобы соединить одинаковые узоры';},2600);}
 sound(result.move.gain>0);if(result.move.gain){$('gain').textContent='+'+fmt(result.move.gain);$('gain').classList.remove('show');void $('gain').offsetWidth;$('gain').classList.add('show');}
 announce((data.discovered>oldTop?'Открыт узор «'+A.name(data.discovered)+'». ':'')+'Счёт '+fmt(data.game.score));
 motionTimer=setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?5:155);
}
function undo(){if(busy||!data.previous||$('dialog').open)return;const acknowledged=data.game.acknowledged;data.game=data.previous;data.game.acknowledged=data.game.acknowledged||acknowledged;data.previous=null;save();render();announce('Ход отменён');checkEnd();}
function newGame(){clearTimeout(motionTimer);busy=false;queued=null;closeDialog();data.game=L.fresh(seed());data.previous=null;data.discovered=Math.max(data.discovered,...data.game.board);save();render();announce('Новая партия');}
function restart(){if(busy)return;showDialog('restart','НАЧАТЬ ЗАНОВО','Новая партия?','<p>Текущее поле будет сброшено. Рекорд и коллекция орнаментов сохранятся.</p>',[{label:'Продолжить текущую',action:closeDialog},{label:'Начать новую',secondary:true,action:newGame}],2);}
function collection(){
 if(busy)return;let html='<p>Соединяйте одинаковые узоры и открывайте более сложные.<br>Открыто '+data.discovered+' из '+Math.max(11,data.discovered)+' основных ступеней.</p><div class="collection-grid">';
 for(let r=1;r<=Math.max(11,Math.min(30,data.discovered+1));r++){const open=r<=data.discovered,[bg,fg]=A.palette(r);html+='<div class="collectible'+(!open?' locked':'')+'" style="--tile:'+bg+';--fg:'+fg+'">'+(open?A.svg(r):'<span class="lock" aria-hidden="true">◇</span>')+'<b>'+fmt(L.value(r))+'</b><small>'+(open?A.name(r):'Ещё не открыт')+'</small></div>';}
 showDialog('collection','ОРНАМЕНТЫ СТЕПИ','Ваша коллекция',html+'</div>',[{label:'К игре',action:closeDialog}]);
}
function help(){if(busy)return;showDialog('help','ПРОСТОЕ ДВИЖЕНИЕ · НОВЫЙ УЗОР','Как играть','<div class="recipe"><span class="sample">'+A.svg(1)+'</span> + <span class="sample">'+A.svg(1)+'</span> → <span class="sample">'+A.svg(2)+'</span></div><p>Смахивайте по полю <strong>вверх, вниз, влево или вправо</strong>. Все фишки сдвинутся в выбранную сторону.</p><p>Две одинаковые фишки соединяются в одну сложнее: <strong>2 + 2 → 4 → 8 → … → 2048</strong>. За ход каждая фишка сливается только один раз.</p><p>После успешного хода появляется новая фишка. Оставляйте свободное место! На компьютере работают стрелки и WASD.</p><p>Партия сохраняется автоматически. Кнопка «Отменить» возвращает один последний ход.</p>',[{label:'Понятно, играем',action:closeDialog}],4);}
function about(){if(busy)return;showDialog('about','ӨРНЕК — «УЗОР»','Мотивы степи','<p>В основе фишек — образцы казахского <strong>ою-өрнек</strong>: парные завитки, медальон и замкнутый узор. Контуры немного адаптированы для маленького экрана.</p><p>Две одинаковые фишки соединяются в более сложный узор. Его число удваивается: 2, 4, 8 и дальше. Названия ступеней описывают игровые композиции.</p><p>Соберите свой өрнек — от одного завитка до большого медальона.</p>',[{label:'К игре',action:closeDialog}],11);}
$('sound').onclick=()=>{data.sound=!data.sound;soundButton();save();if(data.sound)sound(true);};$('undo').onclick=undo;$('restart').onclick=restart;$('collection').onclick=collection;$('help').onclick=help;$('about').onclick=about;document.querySelector('.brand').onclick=e=>{e.preventDefault();about();};
$('dialog-close').onclick=closeDialog;$('dialog').addEventListener('cancel',e=>{e.preventDefault();if(!['win','over'].includes(dialogKind))closeDialog();});
$('board').addEventListener('pointerdown',e=>{if(!e.isPrimary||busy||$('dialog').open||e.button!==0)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};$('board').setPointerCapture(e.pointerId);});
$('board').addEventListener('pointerup',e=>{if(!pointer||e.pointerId!==pointer.id)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;if($('board').hasPointerCapture(e.pointerId))$('board').releasePointerCapture(e.pointerId);if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');});
$('board').addEventListener('pointercancel',()=>{pointer=null;});$('board').addEventListener('lostpointercapture',()=>{pointer=null;});
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||$('dialog').open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down',ф:'left',в:'right',ц:'up',ы:'down'}[e.key];if(d){e.preventDefault();move(d);}});
addEventListener('pagehide',()=>{finish();save();});document.addEventListener('visibilitychange',()=>{if(document.hidden){finish();save();pointer=null;}});
const cap=window.Capacitor;if(cap&&cap.isNativePlatform&&cap.isNativePlatform()&&cap.Plugins.App){cap.Plugins.App.addListener('backButton',()=>{if($('dialog').open){if(!['win','over'].includes(dialogKind)){closeDialog();return;}}finish();save();cap.Plugins.App.minimizeApp();});}
soundButton();render();checkEnd();
})();

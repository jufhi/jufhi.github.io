/* Original cut-felt compositions inspired by Kazakh qoshqar-muiz (ram's horn).
 * Closed, tapered silhouettes keep the curls legible on small phone tiles.
 * Stage names describe these game compositions, not historical classifications.
 */
(function(root){
'use strict';
const names=['Один рог','Парные рога','Встречные рога','Четыре стороны','Степной цветок','Рогатый ромб','Крылья степи','Резной медальон','Восьмилучник','Золотой венец','Большой өрнек'];
const colors=[['#f3e7cc','#315d52'],['#d6b482','#553c2c'],['#b65c40','#fff0ce'],['#b58a37','#fff3ce'],['#468573','#fff1cc'],['#216878','#fff0ba'],['#354d83','#f5dfb0'],['#70435b','#ffe3b8'],['#793d32','#ffe0a1'],['#203f37','#f5d38a'],['#d9b96b','#304d3d']];
const name=r=>names[r-1]||'Өрнек · '+r;
const palette=r=>colors[(Math.max(1,r)-1)%colors.length];
const path=d=>'<path d="'+d+'"/>';
const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
// A broad outer horn narrows into its inward curl. The opening is real negative
// space, so the same artwork works on any tile colour without masks or SVG IDs.
const horn=path('M0 0C-6-12-29-10-29-29C-29-43-9-47-3-33C2-22-10-15-17-22C-23-28-16-36-11-31C-9-27-14-25-15-28C-16-21-6-22-7-30C-8-37-21-37-22-29C-23-18-7-20 0-11Z');
const pair=horn+group('scale(-1 1)',horn);
const leaf=path('M0 0C-12-11-11-24 0-34C11-24 12-11 0 0ZM0-8C4-16 4-22 0-27C-4-22-4-16 0-8Z');
const diamond=(size,inside=0)=>path('M0 '+(-size)+' '+size+' 0 0 '+size+' '+(-size)+' 0Z'+(inside?'M0 '+(-inside)+' '+(-inside)+' 0 0 '+inside+' '+inside+' 0Z':''));
function radial(body,count,angle=0){let s='';for(let i=0;i<count;i++)s+=group('rotate('+(angle+i*360/count)+')',body);return s;}
function framediamond(size,width){return diamond(size,size-width);}
function pattern(rank){
 const r=Math.max(1,Math.min(30,Math.trunc(rank)||1));
 let motif='';
 if(r===1)motif=group('translate(19 24) scale(1.55)',horn);
 if(r===2)motif=group('translate(0 29) scale(1.35)',pair)+group('translate(0 35)',diamond(5));
 if(r===3)motif=radial(pair,2)+diamond(7);
 if(r===4)motif=radial(group('translate(0 -5) scale(.82)',pair),4)+diamond(7);
 if(r===5)motif=radial(group('rotate(45) scale(.67)',pair),4)+radial(group('translate(0 -18) scale(.67)',leaf),4)+diamond(8,3);
 if(r===6)motif=framediamond(45,4)+radial(group('translate(0 -4) scale(.65)',pair),4)+radial(group('translate(0 -38)',diamond(4)),4)+diamond(10,4);
 if(r===7){
  const wing=group('translate(0 8) rotate(90) scale(1 .9)',pair)+group('translate(21 0) rotate(90) scale(.5)',leaf);
  motif=wing+group('scale(-1 1)',wing)+radial(group('translate(0 -12) scale(.72)',leaf),2)+diamond(12,5);
 }
 if(r===8)motif='<ellipse rx="33" ry="45" fill="none" stroke="currentColor" stroke-width="3.5"/>'+radial(group('translate(0 -3) scale(.83)',pair),2)+radial(group('translate(0 -40)',diamond(6,2.5)),2,90)+diamond(11,5);
 if(r===9)motif=radial(group('translate(0 -13) scale(.37 .66)',pair),8,22.5)+radial(group('translate(0 -36)',diamond(4)),8,22.5)+diamond(13,7)+diamond(3);
 if(r===10){
  // An open fan-shaped crown contrasts with the circular 512 rosette.
  for(const angle of [-72,-36,0,36,72])motif+=group('translate(0 24) rotate('+angle+') translate(0 -21) scale(.4 .9)',pair);
  motif+=group('translate(0 27)',path('M-30-4Q0 9 30-4L24 8Q0 18-24 8Z'))+group('translate(0 25)',diamond(7,3));
  motif=group('scale(.82)',motif);
 }
 if(r>=11){
  // A carpet-like medallion: horn rosette, corner curls, and four pointed finials.
  motif='<path d="M0-47 13-32 33-33 32-13 47 0 32 13 33 33 13 32 0 47-13 32-33 33-32 13-47 0-32-13-33-33-13-32Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'+radial(group('rotate(45) translate(0 -5) scale(.61)',pair),4)+radial(group('translate(0 -33) scale(.23)',pair),4)+radial(group('translate(27 27)',diamond(3)),4)+diamond(9,4);
  if(r>11){
   const tier=r-12;
   // Further ranks change the centre and border, without cramming ever more
   // tiny curls into the same space. Numbers remain the exact rank cue.
   motif+=radial(group('translate(0 -28) '+(tier%2?'rotate(45) ':'')+'scale(.13)',pair),4,tier%2?0:45);
   motif+=radial(group('translate(0 -'+(36+Math.floor(tier/4))+')',diamond(1.8)),4+tier%4*4,22.5);
  }
 }
 return '<g fill="currentColor" fill-rule="evenodd" transform="translate(50 50)">'+motif+'</g>';
}
function svg(rank){return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+pattern(rank)+'</svg>';}
root.OrnekArt={names,name,palette,pattern,svg};
})(this);

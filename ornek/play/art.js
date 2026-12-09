/* Original geometric compositions inspired by Kazakh qoshqar-muiz (ram's horn). */
(function(root){
'use strict';
const names=['Завиток','Пара завитков','Четыре луча','Двойной рог','Цветок степи','Розетка','Крылатый узор','Медальон','Звезда степи','Золотой венец','Большой өрнек'];
const colors=[['#f3e7cc','#416258'],['#e9d6af','#79502f'],['#cc7956','#fff0d2'],['#c09b4d','#fff3ce'],['#538779','#eff5d3'],['#2c6266','#e9d7a4'],['#3a536a','#ecdbb7'],['#765765','#ffe6c1'],['#744c3f','#f2d79b'],['#294d46','#efd69a'],['#d4b66e','#3c4d3c']];
const name=r=>names[r-1]||'Өрнек · '+r;
const palette=r=>colors[(Math.max(1,r)-1)%colors.length];
function pattern(rank){
 const r=Math.max(1,Math.min(30,rank)),lw=r<5?4.5:r<9?3:2.5;
 const horn='<path d="M50 50C40 46 30 38 32 27C34 15 49 15 49 26C49 33 40 33 40 27"/>';
 const branch='<path d="M50 48C62 45 70 34 67 25C64 15 52 18 54 27C55 32 61 31 62 27"/>';
 let h='<g fill="none" stroke="currentColor" stroke-width="'+lw+'" stroke-linecap="round" stroke-linejoin="round">';
 if(r===1)h+='<path d="M27 79C49 62 44 49 33 39C19 26 27 10 42 11C62 11 65 34 50 43C39 49 29 40 35 31" transform="translate(10 -1)"/>';
 else if(r===2)h+=horn+'<g transform="translate(100 0) scale(-1 1)">'+horn+'</g><path d="M50 49V75M44 69l6 6 6-6"/>';
 else {
  const count=4,scale=r===3?.85:r<6?.87:.73;
  for(let i=0;i<count;i++)h+='<g transform="rotate('+i*90+' 50 50) translate('+(50-50*scale)+' '+(50-50*scale)+') scale('+scale+')">'+horn+(r>=4?branch:'')+'</g>';
  if(r>=5)h+='<path d="m50 37 13 13-13 13-13-13z"/>';
  if(r>=6)for(let i=0;i<4;i++)h+='<path d="M50 9 57 16 50 23 43 16Z" transform="rotate('+(45+i*90)+' 50 50)"/>';
  if(r>=7)h+='<path d="M50 5 95 50 50 95 5 50Z" stroke-width="1.5"/>';
  if(r>=8)for(let i=0;i<4;i++)h+='<path d="M42 7Q50 0 58 7M43 10l7 5 7-5" transform="rotate('+i*90+' 50 50)" stroke-width="2"/>';
  if(r>=9)h+='<path d="m50 42 8 8-8 8-8-8z" fill="currentColor" stroke="none"/>';
  if(r>=10)for(let i=0;i<8;i++)h+='<circle cx="50" cy="20" r="1.5" fill="currentColor" stroke="none" transform="rotate('+(22.5+i*45)+' 50 50)"/>';
  if(r>=11)h+='<circle cx="50" cy="50" r="46" stroke-width="1.1"/><circle cx="50" cy="50" r="42" stroke-width=".7" stroke-dasharray="1 3"/>';
  if(r>11)for(let i=0;i<r-8;i++)h+='<path d="m50 25 2 3-2 3-2-3z" stroke-width=".8" transform="rotate('+(i*360/(r-8))+' 50 50)"/>';
 }
 return h+'</g>';
}
function svg(rank){return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+pattern(rank)+'</svg>';}
root.OrnekArt={names,name,palette,pattern,svg};
})(this);

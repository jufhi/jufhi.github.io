/* Original horn ornaments. Every stage contains two transformed copies of the
 * previous one. Raster masks retain that construction without an exponentially
 * growing SVG tree on a phone. tools/make-ornaments.cjs builds the masks. */
(function(root){
'use strict';
const names=['Завиток','Парные рога','Встречные пары','Розетка','Парная розетка','Медальон','Парный медальон','Большой медальон','Парный венец','Большой венец','Большой өрнек'];
// The familiar 2048 progression; dark ink keeps the lighter gold tiles readable.
const colors=[['#eee4da','#776e65'],['#ede0c8','#776e65'],['#f2b179','#65432e'],['#f59563','#5b3325'],['#f67c5f','#4f2c24'],['#f65e3b','#43241c'],['#edcf72','#665024'],['#edcc61','#60491e'],['#edc850','#59421a'],['#edc53f','#533b16'],['#edc22e','#493211']];
const name=r=>names[r-1]||'Өрнек · '+r;
const palette=r=>colors[(Math.max(1,r)-1)%colors.length];
const horn='<path d="M0 0C-6-12-29-10-29-29C-29-43-9-47-3-33C2-22-10-15-17-22C-23-28-16-36-11-31C-9-27-14-25-15-28C-16-21-6-22-7-30C-8-37-21-37-22-29C-23-18-7-20 0-11Z"/>';
const seed='<g transform="translate(19 24) scale(1.55)">'+horn+'</g>';
const initial=[null,null,
 [[1,0,0,1,-19,10],[-1,0,0,1,19,10]],
 [[.64,0,0,.64,0,-20],[-.64,0,0,-.64,0,20]],
 [[.94,0,0,.94,0,0],[0,.94,-.94,0,0,0]],
 [[.52,0,0,.52,-24,0],[.52,0,0,.52,24,0]]
];
const rankOf=r=>Math.max(1,Math.min(30,Math.trunc(r)||1));
function joins(rank){const r=rankOf(rank);if(r===1)return [];if(initial[r])return initial[r];return r%2?[[.52,0,0,.52,-24,0],[.52,0,0,.52,24,0]]:[[.96,0,0,.96,0,0],[0,.96,-.96,0,0,0]];}
function bridge(rank){return rank>=5&&rank%2?'<path d="M-6 0 0-5 6 0 0 5ZM-3 0 0 2 3 0 0-2Z" fill-rule="evenodd"/>':'';}
let serial=0;
const asset=r=>'ornaments/'+String(r).padStart(2,'0')+'.png';
// Build-time vector version for the native logo. Do not expand it to rank 30:
// gameplay uses the bounded two-image representation in svg() instead.
function pattern(rank){
 const r=Math.min(11,rankOf(rank)),prefix='ornek-vector-'+(++serial)+'-',defs=['<g id="'+prefix+'1">'+seed+'</g>'];
 for(let n=2;n<=r;n++)defs.push('<g id="'+prefix+n+'">'+joins(n).map(t=>'<use href="#'+prefix+(n-1)+'" transform="matrix('+t.join(' ')+')"/>').join('')+bridge(n)+'</g>');
 return '<defs>'+defs.join('')+'</defs><g fill="currentColor" transform="translate(50 50)"><use href="#'+prefix+r+'"/></g>';
}
function svg(rank){
 const r=rankOf(rank),id='ornek-mask-'+(++serial),previous=r===1?1:r-1;
 const piece='<rect x="-50" y="-50" width="100" height="100" mask="url(#'+id+')"/>';
 const body=r===1?piece:joins(r).map((t,i)=>'<g class="orn-part part-'+i+'" style="--assembly:matrix('+t.join(',')+')" transform="matrix('+t.join(' ')+')">'+piece+'</g>').join('')+bridge(r);
 return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><mask id="'+id+'" x="-50" y="-50" width="100" height="100" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="'+asset(previous)+'" x="-50" y="-50" width="100" height="100"/></mask></defs><g class="orn-root" fill="currentColor" transform="translate(50 50)">'+body+'</g></svg>';
}
root.OrnekArt={names,name,palette,pattern,svg,seed,joins,asset,bridge};
})(this);

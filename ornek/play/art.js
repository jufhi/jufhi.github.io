/* Selected reference silhouettes anchor the early ranks. High ranks use large
 * individual motifs. Local alpha masks keep rendering bounded on phones.
 * See art-source/README.md for the source images and limited cleanup. */
(function(root){
'use strict';
const names=['Один завиток','Парные завитки','Медальон','Замкнутый узор','Парный узор','Четырёхчастный узор','Ромб с завитками','Квадратный медальон','Крест с завитками','Восьмигранный медальон','Звёздный венец','Округлый венец'];
// The familiar 2048 progression; dark ink keeps the lighter gold tiles readable.
const colors=[['#eee4da','#776e65'],['#ede0c8','#776e65'],['#f2b179','#65432e'],['#f59563','#5b3325'],['#f67c5f','#4f2c24'],['#f65e3b','#43241c'],['#edcf72','#665024'],['#edcc61','#60491e'],['#edc850','#59421a'],['#edc53f','#533b16'],['#edc22e','#493211']];
const name=r=>names[r-1]||'Өрнек · '+r;
const palette=r=>colors[(Math.max(1,r)-1)%colors.length];
const initial=[null,null,
 [[1,0,0,1,-25,0],[-1,0,0,1,25,0]],
 [[.8,0,0,.8,0,-17],[-.8,0,0,-.8,0,17]],
 [[.9,0,0,.9,0,0],[0,.9,-.9,0,0,0]],
 [[.52,0,0,.52,-24,0],[.52,0,0,.52,24,0]]
];
const rankOf=r=>Math.max(1,Math.min(30,Math.trunc(r)||1));
function joins(rank){const r=rankOf(rank);if(r===1)return [];if(initial[r])return initial[r];return r%2?[[.52,0,0,.52,-24,0],[.52,0,0,.52,24,0]]:[[.96,0,0,.96,0,0],[0,.96,-.96,0,0,0]];}
function bridge(rank){return rank>=5&&rank%2?'<path d="M-6 0 0-5 6 0 0 5ZM-3 0 0 2 3 0 0-2Z" fill-rule="evenodd"/>':'';}
let serial=0;
const asset=r=>'ornaments/'+String(r).padStart(2,'0')+'.png';
function svg(rank){
 const r=rankOf(rank),id='ornek-mask-'+(++serial),previous=r===1?1:r-1;
 const piece='<rect x="-50" y="-50" width="100" height="100" mask="url(#'+id+')"/>';
 const adapted=r===2||r===3||r===4||r>=7;
 const pieces=joins(r).map((t,i)=>'<g class="orn-part part-'+i+(adapted?' orn-input':'')+'" style="--assembly:matrix('+t.join(',')+')" transform="matrix('+t.join(' ')+')">'+piece+'</g>').join('');
 const finalId=id+'-final';
 const finalMask=adapted?'<mask id="'+finalId+'" x="-50" y="-50" width="100" height="100" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="'+asset(r)+'" x="-50" y="-50" width="100" height="100"/></mask>':'';
 const body=r===1?piece:pieces+(adapted?'<rect class="orn-result" x="-50" y="-50" width="100" height="100" mask="url(#'+finalId+')"/>':bridge(r));
 return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><mask id="'+id+'" x="-50" y="-50" width="100" height="100" maskUnits="userSpaceOnUse" style="mask-type:alpha"><image href="'+asset(previous)+'" x="-50" y="-50" width="100" height="100"/></mask>'+finalMask+'</defs><g class="orn-root" fill="currentColor" transform="translate(50 50)">'+body+'</g></svg>';
}
root.OrnekArt={names,name,palette,svg,joins,asset,bridge};
})(this);

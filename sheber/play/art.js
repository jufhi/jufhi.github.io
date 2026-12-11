(function(root){
'use strict';
const glyph=(n,cls='')=>'<i class="glyph '+cls+'" style="--glyph:url(ornaments/'+String(n).padStart(2,'0')+'.png)"></i>';
function piece(rank){
 const g=rank===1?glyph(1):rank===2?glyph(2):rank===3?glyph(2)+glyph(2)+glyph(2):rank===4?glyph(7):rank===5?glyph(8):rank===6?glyph(8)+glyph(8):glyph(11)+glyph(11);
 return '<span class="craft craft-'+rank+'" aria-hidden="true"><span class="fabric">'+g+'</span></span>';
}
const icons={
 coin:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M15 9c-4-3-8 2-3 3s1 6-3 3"/>',
 thread:'<path d="M6 4h12M6 20h12M8 4v16M16 4v16M8 7l8 3-8 3 8 3"/>',
 scissors:'<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m9 8 11 12M9 16 20 4"/>',
 home:'<path d="m3 11 9-8 9 8M5 10v11h14V10M9 21v-7h6v7"/>',
 book:'<path d="M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3ZM12 6v16"/>',
 undo:'<path d="m8 5-5 5 5 5M3 10h11a6 6 0 0 1 0 12"/>',
 sound:'<path d="M4 9h4l5-5v16l-5-5H4ZM17 8q5 4 0 8"/>',
 muted:'<path d="M4 9h4l5-5v16l-5-5H4ZM17 9l5 6M22 9l-5 6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 8c0-4 8-3 6 1-1 2-3 1-3 5M12 17v1"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 leaf:'<path d="M20 3C6 2 2 9 5 16s17 4 15-13ZM5 20 16 8"/>',
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>'
};
function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||icons.leaf)+'</svg>';}
root.SheberArt={piece,glyph,icon};
})(globalThis);

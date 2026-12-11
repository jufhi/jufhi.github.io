const assert=require('node:assert/strict');
const {SheberLogic:L}=require('../play/logic.js');
const mass=s=>s.board.reduce((sum,r)=>sum+(r?2**(r-1):0),0);
let s=L.fresh();assert(L.valid(s));assert.deepEqual(L.restore(JSON.stringify(s)),s);
let n=L.move(s,0,1);assert.equal(n.board[1],2);assert.equal(n.board[0],0);assert.equal(mass(n),mass(s));assert.equal(n.discovered,2);assert.equal(n.crafted[2],1);assert.deepEqual(L.undo(n),s);
assert.equal(L.move(s,0,0),null);assert.equal(L.move(s,-1,3),null);assert.equal(L.move(s,0,25),null);assert.equal(L.move(s,2,3),null);
s=L.deliver(n,0);assert.equal(s.coins,8);assert.equal(s.thread,1);assert.equal(s.delivered,1);assert.deepEqual(s.orders,[3,1,2]);assert.equal(s.board[1],0);assert.equal(L.deliver(s,0),null);assert.deepEqual(L.undo(s).board,n.board);assert.equal(L.undo(s).coins,0);
s=L.fresh();s.board[2]=3;n=L.move(s,0,2);assert.equal(n.board[0],3);assert.equal(n.board[2],1);assert.equal(mass(s),mass(n));
// A duplicate requirement must consume two different items.
s=L.fresh();s.orders=[6,7,8];s.nextOrder=9;s.board=Array(25).fill(0);s.board[0]=5;s.discovered=5;assert.equal(L.matching(s,L.order(6)),null);s.board[1]=5;assert.deepEqual(L.matching(s,L.order(6)),[0,1]);n=L.deliver(s,0);assert.equal(mass(n),0);
// Full boards have a recovery path; the final rank never overflows.
s=L.fresh();s.board=Array(25).fill(7);s.discovered=7;assert.equal(L.produce(s),null);assert.equal(L.move(s,0,1),null);n=L.recycle(s,0);assert.equal(n.thread,2);assert.equal(n.board[0],0);assert(L.produce(n));assert.deepEqual(L.undo(n).board,s.board);
// Upgrades charge both currencies once, and cannot exceed their final tier.
s=L.fresh();s.coins=10000;s.thread=1000;for(const kind of ['tool','room']){const specs=kind==='tool'?L.tools:L.rooms;for(const spec of specs){const before=s;s=L.upgrade(s,kind);assert.equal(s.coins,before.coins-spec.coins);assert.equal(s.thread,before.thread-spec.thread);assert(L.valid(s));}assert.equal(L.upgrade(s,kind),null);}assert.equal(L.upgrade(s,'coins'),null);assert.equal(L.upgrade(L.fresh(),'tool'),null);
for(let tool=0;tool<4;tool++){s=L.fresh();s.tool=tool;s.board.fill(0);let total=0;for(let i=0;i<4;i++){n=L.produce(s);total+=mass(n)-mass(s);s=n;}assert.equal(total,[5,6,9,12][tool]);}
// Every story order is reachable with free production; upgrade resources are earned.
s=L.fresh();let actions=0;
function ensure(rank,reserved=[]){let i=s.board.findIndex((r,i)=>r===rank&&!reserved.includes(i));if(i>=0)return i;
 if(rank===1){for(let tries=0;tries<4;tries++){const next=L.produce(s);assert(next,'Production must have a free slot');s=next;actions++;i=s.board.findIndex((r,i)=>r===1&&!reserved.includes(i));if(i>=0)return i;}}
 const a=ensure(rank-1,reserved),b=ensure(rank-1,[...reserved,a]);s=L.move(s,a,b);actions++;return b;
}
for(let id=0;id<36;id++){
 const slot=s.orders.indexOf(id);assert(slot>=0);const o=L.order(id),reserved=[];for(const rank of o.needs)reserved.push(ensure(rank,reserved));assert(L.matching(s,o));s=L.deliver(s,slot);assert(L.valid(s));
}
assert.equal(s.delivered,36);assert(s.coins>L.tools.reduce((n,u)=>n+u.coins,0)+L.rooms.reduce((n,u)=>n+u.coins,0));assert(s.thread>L.tools.reduce((n,u)=>n+u.thread,0)+L.rooms.reduce((n,u)=>n+u.thread,0));
// Random moves preserve material; saving and reloading keeps undo and production.
let seed=457;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
for(let i=0;i<4000;i++){s=L.fresh();s.board=Array.from({length:25},()=>random(8));s.discovered=7;const a=random(25),b=random(25),before=JSON.stringify(s);n=L.move(s,a,b);assert.equal(JSON.stringify(s),before);if(n){assert.equal(mass(n),mass(s));assert(L.valid(n));assert.deepEqual(L.restore(JSON.stringify(n)),n);}}
for(const bad of [null,'{}','[]','broken',JSON.stringify({...L.fresh(),board:[1]}),JSON.stringify({...L.fresh(),coins:-1}),JSON.stringify({...L.fresh(),pigment:3}),JSON.stringify({...L.fresh(),orders:[0,0,1]})])assert.equal(L.restore(bad),null);
console.log('PASS: merge conservation, swapping, final rank, duplicate order requirements, rewards and undo, full-board recovery, upgrades, 36 reachable orders ('+actions+' actions), 4000 randomized moves, save validation.');

const assert=require('node:assert/strict'),L=require('../play/logic.js');
const board=row=>[...row,...Array(12).fill(0)];
const original=board([1,1,1,1]),m=L.slide(original,'left');assert.deepEqual(m.board.slice(0,4),[2,2,0,0]);assert.equal(m.gain,8);assert.deepEqual(original,board([1,1,1,1]));
assert.deepEqual(L.slide(board([1,1,2,0]),'left').board.slice(0,4),[2,2,0,0],'a newly merged tile cannot merge again');
assert.deepEqual(L.slide(board([2,2,2,0]),'right').board.slice(0,4),[0,0,2,3]);
const vertical=Array(16).fill(0);vertical[0]=vertical[4]=vertical[8]=vertical[12]=1;
assert.deepEqual(L.slide(vertical,'down').board.filter((_,i)=>i%4===0),[0,0,2,2]);assert.deepEqual(L.slide(vertical,'up').board.filter((_,i)=>i%4===0),[2,2,0,0]);
const stuck=[1,2,1,2,2,1,2,1,1,2,1,2,2,1,2,1];assert(!L.canMove(stuck));assert(L.canMove(stuck.map((v,i)=>i===1?1:v)));
const state={board:board([1,2,3,4]),seed:123,score:50,moves:8,acknowledged:false};assert.equal(L.turn(state,'left').state,state,'a no-op must not spawn or change RNG');
const moved=L.turn(state,'down');assert.equal(moved.state.moves,9);assert.equal(moved.state.score,50);assert.deepEqual(L.turn(state,'down'),moved,'deterministic turn for undo/reload');
const sum=b=>b.reduce((n,r)=>n+L.value(r),0);
for(let seed=0;seed<2000;seed++){
 let rand=seed,b=[];for(let i=0;i<16;i++){const n=L.next(rand);rand=n.seed;b.push(Math.floor(n.number*8));}
 for(const d of ['left','right','up','down']){const s=L.slide(b,d);assert.equal(sum(s.board),sum(b));assert.equal(s.motions.length,b.filter(Boolean).length);assert.equal(s.board.filter(Boolean).length,b.filter(Boolean).length-s.merged.length);assert.equal(s.gain,s.merged.reduce((n,i)=>n+L.value(s.board[i]),0));}
 const a=L.spawn(b,seed);if(b.includes(0)){assert([2,4].includes(sum(a.board)-sum(b)));assert.equal(b[a.index],0);}else assert.equal(a.index,-1);
}
assert.equal(L.fresh(123).board.filter(Boolean).length,2);
const saved={version:1,game:state,previous:null,best:10,discovered:1,sound:true};const restored=L.restore(JSON.stringify(saved));assert.equal(restored.best,50);assert.equal(restored.discovered,4);
for(const raw of ['{oops','null','{}',JSON.stringify({...saved,version:2}),JSON.stringify({...saved,game:{...state,board:[1]}}),JSON.stringify({...saved,game:{...state,seed:-1}}),JSON.stringify({...saved,game:{...state,score:Infinity}})])assert.equal(L.restore(raw),null);
console.log('PASS: single merge, all directions, no-op, game over, deterministic spawning, 8000 conservation checks, validated saves');

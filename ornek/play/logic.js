/* Pure, deterministic 2048 rules. A cell stores its rank: 1 = 2, 2 = 4. */
(function(root){
'use strict';
const SIZE=4, MAX_RANK=30;
const value=rank=>rank ? 2**rank : 0;
const validBoard=b=>Array.isArray(b)&&b.length===16&&b.every(n=>Number.isInteger(n)&&n>=0&&n<=MAX_RANK);
function next(seed){const s=(Math.imul(seed>>>0,1664525)+1013904223)>>>0;return {seed:s,number:s/4294967296};}
function spawn(board,seed){
 const out=board.slice(),empty=out.flatMap((n,i)=>n===0?[i]:[]);
 if(!empty.length)return {board:out,seed,index:-1};
 const a=next(seed),b=next(a.seed),index=empty[Math.floor(a.number*empty.length)];
 out[index]=b.number<.9?1:2;return {board:out,seed:b.seed,index};
}
function slide(board,direction){
 if(!validBoard(board)||!['left','right','up','down'].includes(direction))throw new Error('Invalid move');
 const out=Array(16).fill(0),motions=[],merged=[];let gain=0;
 for(let lane=0;lane<4;lane++){
  const ids=Array.from({length:4},(_,i)=>direction==='left'?lane*4+i:direction==='right'?lane*4+3-i:direction==='up'?i*4+lane:(3-i)*4+lane);
  const pieces=ids.filter(i=>board[i]>0);let target=0;
  for(let j=0;j<pieces.length;j++){
   const from=pieces[j],rank=board[from],to=ids[target++];
   if(j+1<pieces.length&&board[pieces[j+1]]===rank&&rank<MAX_RANK){
    out[to]=rank+1;gain+=value(rank+1);merged.push(to);
    motions.push({from,to,rank},{from:pieces[++j],to,rank});
   }else{out[to]=rank;motions.push({from,to,rank});}
  }
 }
 return {board:out,gain,merged,motions,changed:out.some((n,i)=>n!==board[i])};
}
function canMove(b){return b.some(n=>!n)||b.some((n,i)=>n<MAX_RANK&&((i%4<3&&b[i+1]===n)||(i<12&&b[i+4]===n)));}
function fresh(seed){let a=spawn(Array(16).fill(0),seed),b=spawn(a.board,a.seed);return {board:b.board,seed:b.seed,score:0,moves:0,acknowledged:false};}
function turn(state,direction){const m=slide(state.board,direction);if(!m.changed)return {state,move:m,spawn:-1};const s=spawn(m.board,state.seed);return {state:{...state,board:s.board,seed:s.seed,score:state.score+m.gain,moves:state.moves+1},move:m,spawn:s.index};}
function validState(s){return s&&validBoard(s.board)&&s.board.some(Boolean)&&Number.isSafeInteger(s.score)&&s.score>=0&&Number.isSafeInteger(s.moves)&&s.moves>=0&&Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=4294967295&&typeof s.acknowledged==='boolean';}
function restore(raw){
 try{const s=typeof raw==='string'?JSON.parse(raw):raw;if(!s||s.version!==1||!validState(s.game))return null;
 return {version:1,game:{board:s.game.board.slice(),seed:s.game.seed,score:s.game.score,moves:s.game.moves,acknowledged:s.game.acknowledged},previous:validState(s.previous)?s.previous:null,best:Math.max(s.game.score,Number.isSafeInteger(s.best)&&s.best>=0?s.best:0),discovered:Math.max(...s.game.board,Number.isInteger(s.discovered)&&s.discovered<=MAX_RANK?s.discovered:1),sound:s.sound===true};
 }catch{return null;}
}
const api={SIZE,MAX_RANK,value,validBoard,next,spawn,slide,canMove,fresh,turn,restore};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OrnekLogic=api;
})(this);

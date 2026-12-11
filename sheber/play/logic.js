(function(root){
'use strict';
const SIZE=25,MAX=7;
const names=['','Завиток','Парный мотив','Узорная полоса','Панно','Подушка','Сырмақ','Большой ковёр'];
const briefs=[
 ['Первый стежок','Айша',[2]],['Край для пояса','Дана',[3]],['Подарок соседям','Ерлан',[3,2]],
 ['Панно у окна','Айша',[4]],['Узор для домбры','Алия',[3,3]],['Уютный уголок','Дана',[5]],
 ['Пара подушек','Ерлан',[5,5]],['Сырмақ для дома','Айша',[6]],['Отделка юрты','Алия',[4,3]],
 ['Приданое мастерицы','Дана',[6,5]],['Праздничный ковёр','Ерлан',[7]],['Тёплая гостиная','Айша',[6,4]],
 ['Цвета степи','Алия',[5,4]],['Семейный подарок','Дана',[7,5]],['Два сырмака','Ерлан',[6,6]],
 ['Гости на Наурыз','Айша',[7,6]],['Выставка узоров','Алия',[7,4]],['Мастер своего дела','Дана',[7,7]]];
const tools=[{coins:24,thread:2,name:'Острые ножницы',detail:'Каждая вторая заготовка — парный мотив.'},{coins:100,thread:5,name:'Шаблоны мастера',detail:'Парные мотивы чаще; каждая четвёртая заготовка — полоса.'},{coins:280,thread:10,name:'Ткацкий станок',detail:'Создаёт только парные мотивы и полосы.'}];
const rooms=[{coins:20,thread:2,name:'Первое панно',detail:'Панно украсит стену. Откроется терракотовый цвет.'},{coins:65,thread:4,name:'Мягкие подушки',detail:'Подушки появятся у сундука.'},{coins:140,thread:6,name:'Сырмақ у очага',detail:'Ковёр займёт центр мастерской. Откроется синий цвет.'},{coins:260,thread:9,name:'Выставка мастера',detail:'Стены украсят большие узорные полотна.'},{coins:420,thread:12,name:'Праздничная юрта',detail:'Завершите мастерскую. Откроется гранатовый цвет.'}];
const palettes=[{name:'Бирюза',cloth:'#27685f',ink:'#f4dba9',unlock:0},{name:'Терракота',cloth:'#ac4d36',ink:'#ffe0a6',unlock:1},{name:'Индиго',cloth:'#354e78',ink:'#e8d8b8',unlock:3},{name:'Гранат',cloth:'#733c4c',ink:'#f4ce8a',unlock:5}];
const integer=(n,min=0,max=1e9)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function order(id){const b=briefs[id%briefs.length],cycle=Math.floor(id/briefs.length),needs=cycle?b[2].map(r=>Math.min(MAX,r+Math.min(cycle,3))):b[2];const effort=needs.reduce((sum,r)=>sum+2**(r-1),0);return {id,title:b[0],client:b[1],needs,coins:effort*4,thread:Math.max(1,Math.ceil(effort/16))};}
function fresh(){return {version:1,board:[1,1,0,0,0,...Array(20).fill(0)],coins:0,thread:0,tool:0,room:0,pigment:0,produced:0,delivered:0,nextOrder:3,orders:[0,1,2],discovered:1,crafted:Array(8).fill(0),sound:false,tutorial:true,previous:null};}
function valid(s){return !!s&&s.version===1&&Array.isArray(s.board)&&s.board.length===SIZE&&s.board.every(n=>integer(n,0,MAX))&&['coins','thread','produced','delivered'].every(k=>integer(s[k]))&&integer(s.nextOrder,3,1e8)&&Array.isArray(s.orders)&&s.orders.length===3&&new Set(s.orders).size===3&&s.orders.every(n=>integer(n,0,s.nextOrder-1))&&integer(s.tool,0,3)&&integer(s.room,0,5)&&integer(s.pigment,0,3)&&palettes[s.pigment].unlock<=s.room&&integer(s.discovered,1,MAX)&&s.discovered>=Math.max(...s.board)&&Array.isArray(s.crafted)&&s.crafted.length===8&&s.crafted.every(n=>integer(n))&&typeof s.sound==='boolean'&&typeof s.tutorial==='boolean';}
function snapshot(s){const {previous,...rest}=s;return JSON.parse(JSON.stringify(rest));}
function restore(raw){try{const s=typeof raw==='string'?JSON.parse(raw):raw;if(!valid(s))return null;const out=snapshot(s);out.previous=valid(s.previous)?snapshot(s.previous):null;return out;}catch{return null;}}
function begin(s){const n=snapshot(s);n.previous=snapshot(s);return n;}
function nextRank(s){const patterns=[[1,1,1,2],[1,2,1,2],[2,2,1,3],[2,3,2,3]];return patterns[s.tool][s.produced%4];}
function produce(s){const i=s.board.indexOf(0);if(i<0)return null;const n=begin(s),r=nextRank(s);n.board[i]=r;n.produced++;n.discovered=Math.max(n.discovered,r);return n;}
function move(s,a,b){if(!integer(a,0,24)||!integer(b,0,24)||a===b||!s.board[a])return null;const n=begin(s),r=s.board[a];if(r===s.board[b]){if(r===MAX)return null;n.board[b]=r+1;n.board[a]=0;n.discovered=Math.max(n.discovered,r+1);n.crafted[r+1]++;n.tutorial=false;}else{n.board[a]=s.board[b];n.board[b]=r;}return n;}
function matching(s,o){const used=[];for(const rank of o.needs){const i=s.board.findIndex((r,i)=>r===rank&&!used.includes(i));if(i<0)return null;used.push(i);}return used;}
function reward(s,o){return Math.floor(o.coins*(1+s.room*.1));}
function deliver(s,slot){if(!integer(slot,0,2))return null;const o=order(s.orders[slot]),indices=matching(s,o);if(!indices)return null;const n=begin(s);for(const i of indices)n.board[i]=0;n.coins+=reward(s,o);n.thread+=o.thread;n.delivered++;n.orders[slot]=n.nextOrder++;return n;}
function upgrade(s,kind){if(!['tool','room'].includes(kind))return null;const item=(kind==='tool'?tools:rooms)[s[kind]];if(!item||s.coins<item.coins||s.thread<item.thread)return null;const n=begin(s);n.coins-=item.coins;n.thread-=item.thread;n[kind]++;return n;}
function recycle(s,i){if(!integer(i,0,24)||!s.board[i])return null;const n=begin(s);n.thread+=s.board[i]>=4?2:1;n.board[i]=0;return n;}
function undo(s){if(!valid(s.previous))return null;return {...snapshot(s.previous),sound:s.sound,previous:null};}
root.SheberLogic={SIZE,MAX,names,tools,rooms,palettes,order,fresh,valid,restore,snapshot,nextRank,produce,move,matching,reward,deliver,upgrade,recycle,undo};
})(typeof module==='object'?module.exports:globalThis);

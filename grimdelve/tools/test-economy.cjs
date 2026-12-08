const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const E=require('../play/economy.js');const box={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../play/data.js'),'utf8'),box);const F=box.GD_DATA.FORGE;
for(const f of F){
 let previous={gold:0,iron:0,crystal:0,ember:0};
 for(let level=0;level<f.max;level++){
  const cost=E.recipe(f,level);for(const k in cost){assert(Number.isInteger(cost[k])&&cost[k]>=previous[k]);}previous=cost;
  const save={gold:cost.gold,forge:{[f.id]:level},resources:{iron:cost.iron,crystal:cost.crystal,ember:cost.ember}};
  assert(E.canBuy(save,f));assert(E.buy(save,f));assert.equal(save.forge[f.id],level+1);assert.equal(save.gold,0);assert.deepEqual(save.resources,{iron:0,crystal:0,ember:0});assert(!E.buy(save,f));
  const poor={gold:1e6,forge:{[f.id]:level},resources:{iron:cost.iron-1,crystal:cost.crystal,ember:cost.ember}};const before=JSON.stringify(poor);assert(!E.buy(poor,f));assert.equal(JSON.stringify(poor),before);
 }
 assert.equal(E.canBuy({gold:1e9,resources:{iron:1e9,crystal:1e9,ember:1e9},forge:{[f.id]:f.max}},f),false);
}
assert.deepEqual(E.bag(),{iron:0,crystal:0,ember:0});
const save={forge:{might:4},forgeTarget:'might',resources:E.bag()};const demand=E.plan(save,1,F);
assert(demand.ironVeins>5&&demand.crystalVeins>16&&demand.emberNodes>10);
const rich=E.plan({...save,resources:{iron:1e4,crystal:1e4,ember:1e4}},1,F);
assert(demand.ironVeins>rich.ironVeins);assert(demand.crystalVeins>rich.crystalVeins);assert(demand.emberNodes>rich.emberNodes);
const deep=E.plan(save,12,F);assert(deep.yield.iron>demand.yield.iron&&deep.yield.crystal>demand.yield.crystal);
assert.equal(E.plan({...save,forge:{might:5}},1,F).target,'hp','maxed goals fall back to an upgrade still available');
assert.equal(E.bonuses({}).startWeapon,1);assert.equal(E.bonuses({reroll:3}).startWeapon,2);assert(E.bonuses({might:5}).bossDamage>0);assert(E.bonuses({pick:3}).oreBonus>0);
console.log('PASS recipes, missing-resource refusal, atomic purchases, rank caps, targeted supply, depth yield and milestones');

/* Permanent progression: recipes, milestone perks and demand-aware ore generation. */
(function (root) {
  'use strict';
  const MATERIALS = {
    iron: { tile: 9, color: '#73d6ff', name: {ru:'Железо',en:'Iron'}, shape: 'M4 5h16v5H4z M4 14h16v5H4z' },
    crystal: { tile: 5, color: '#d88cff', name: {ru:'Кристалл',en:'Crystal'}, shape: 'M12 2l8 10-8 10-8-10z' },
    ember: { tile: 8, color: '#ff853c', name: {ru:'Жар-камень',en:'Ember'}, shape: 'M12 1l4 7 7 4-7 4-4 7-4-7-7-4 7-4z' },
  };
  const BASE = {hp:[8,3,2],might:[7,5,3],pick:[10,2,2],boots:[6,3,2],magnet:[4,6,3],greed:[6,4,3],reroll:[3,8,4]};
  const PERKS = {
    hp: {ru:'III: припасы лечат ещё 10% здоровья. V: +25 здоровья.',en:'III: supplies heal 10% more health. V: +25 health.'},
    might: {ru:'III: +4% шанс критического удара. V: +10% урона боссам.',en:'III: +4% critical chance. V: +10% boss damage.'},
    pick: {ru:'III: 15% шанс дополнительной руды. V: ещё +20% скорости копания.',en:'III: 15% chance of extra ore. V: +20% digging speed.'},
    boots: {ru:'III: защита после удара дольше на 0,15 с. V: ещё +4% скорости.',en:'III: +0.15s protection after a hit. V: +4% speed.'},
    magnet: {ru:'III: ещё +20 к радиусу сбора. V: начинаете забег с 3 опыта.',en:'III: +20 pickup radius. V: start with 3 XP.'},
    greed: {ru:'III: сундуки лечат 15 здоровья. V: 15% шанс дополнительной руды.',en:'III: chests heal 15 health. V: 15% chance of extra ore.'},
    reroll: {ru:'III: начальное оружие сразу II уровня.',en:'III: starting weapon begins at level II.'},
  };
  function bag(value) {
    const out = {};
    for (const id in MATERIALS) out[id] = Math.max(0, Math.floor(Number(value && value[id]) || 0));
    return out;
  }
  function recipe(f, level) {
    const rank = level + 1, b = BASE[f.id];
    return {gold:Math.round(f.base * Math.pow(rank,1.6) * .65 / 5) * 5,
      iron:Math.ceil(b[0]*Math.pow(rank,1.35)), crystal:rank < 2 ? 0 : Math.ceil(b[1]*Math.pow(rank-1,1.3)),
      ember:rank < 4 ? 0 : Math.ceil(b[2]*Math.pow(rank-3,1.4))};
  }
  function canBuy(save, f) {
    const level=save.forge[f.id] || 0;if(level>=f.max)return false;
    const cost=recipe(f,level),stock=bag(save.resources);
    return save.gold>=cost.gold && Object.keys(MATERIALS).every(id=>stock[id]>=cost[id]);
  }
  function buy(save,f) {
    if(!canBuy(save,f))return false;
    const level=save.forge[f.id]||0,cost=recipe(f,level);save.resources=bag(save.resources);
    save.gold-=cost.gold;for(const id in MATERIALS)save.resources[id]-=cost[id];save.forge[f.id]=level+1;
    return true;
  }
  function bonuses(f) {
    return {maxHp:f.hp>=5?25:0,supplyHeal:f.hp>=3?.1:0,crit:f.might>=3?.04:0,bossDamage:f.might>=5?.1:0,
      oreBonus:(f.pick>=3?.15:0)+(f.greed>=5?.15:0),mine:f.pick>=5?.2:0,inv:f.boots>=3?.15:0,speed:f.boots>=5?.04:0,
      magnet:f.magnet>=3?20:0,startXp:f.magnet>=5?3:0,chestHeal:f.greed>=3?15:0,startWeapon:f.reroll>=3?2:1};
  }
  function plan(save,depth,forge) {
    const target=forge.find(f=>f.id===save.forgeTarget&&(save.forge[f.id]||0)<f.max)||forge.find(f=>(save.forge[f.id]||0)<f.max);
    const cost=target?recipe(target,save.forge[target.id]||0):{iron:0,crystal:0,ember:0},stock=bag(save.resources),need={};
    for(const id in MATERIALS)need[id]=Math.max(0,cost[id]-stock[id]);
    return {target:target&&target.id,need,
      ironVeins:Math.min(18,5+Math.ceil(Math.sqrt(need.iron)*1.5)),
      crystalVeins:Math.min(26,16+Math.ceil(Math.sqrt(need.crystal)*1.5)),
      emberNodes:Math.min(20,10+Math.ceil(need.ember/2)),
      yield:{iron:1+Math.floor((depth-1)/4),crystal:1+Math.floor((depth-1)/6),ember:1}};
  }
  const api={MATERIALS,PERKS,bag,recipe,canBuy,buy,bonuses,plan};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GD_ECONOMY=api;
})(this);

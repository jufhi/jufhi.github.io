/* Evolution is derived from this run's loadout, including pre-evolution saves.
   It is independent of both perk rarity and the existing level-five mastery. */
(function (root) {
  'use strict';
  const level = 3;
  function recipe(perk, color, ru, en, effectRu, effectEn) {
    return { perk, color, name: { ru, en }, effect: { ru: effectRu, en: effectEn } };
  }
  const recipes = {
    pick: recipe('hone', '#62ecd9', 'Раскол', 'Splinter',
      'На развороте кирка выпускает два осколка.', 'Picks shed two shards as they turn back.'),
    rivet: recipe('gear', '#ffbe5d', 'Рикошет', 'Ricochet',
      'Заклёпка отскакивает в соседнего врага.', 'Rivets bounce to a nearby foe.'),
    flame: recipe('might', '#ff8150', 'Венец огня', 'Fire Crown',
      'Каждая пятая струя обжигает врагов вокруг.', 'Every fifth burst burns foes all around you.'),
    wisp: recipe('magnet', '#a0ffba', 'Световая сеть', 'Lightweave',
      'Лучи между мотыльками обжигают врагов.', 'Beams between moths burn enemies.'),
    dyna: recipe('regen', '#b3ed57', 'Ядовитые споры', 'Spore Bomb',
      'После взрыва облако яда наносит три удара.', 'Each blast leaves a toxic cloud that hits three times.'),
    quake: recipe('boots', '#f8bb68', 'Эхо гор', 'Mountain Echo',
      'Вслед за ударом идёт вторая волна.', 'A wider aftershock follows each stomp.'),
    bolt: recipe('crit', '#d9a6ff', 'Развилка', 'Forked Bolt',
      'От первой цели бьют две боковые молнии.', 'Two bolts fork from the first target.'),
    spikes: recipe('armor', '#88daff', 'Ледяные пики', 'Ice Lances',
      'Шипы отталкивают врагов и бьют по воздуху.', 'Spikes repel foes and hit flying enemies.'),
  };
  function active(w, perks) {
    const recipe = recipes[w.id];
    return !!recipe && w.lvl >= level && perks[recipe.perk] > 0;
  }
  root.GD_EVOLUTIONS = { level, recipes, active };
})(window);

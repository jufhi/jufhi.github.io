/* Grimdelve: game data (depths, dwarves, weapons, perks, enemies, forge) and texts. */
(function (root) {
  'use strict';

  // Each depth is a four-layer run. Later biomes vary cave shape and enemy mix.
  const DEPTHS = [
    { id: 1, name: { en: 'Clay Burrows', ru: 'Глиняные норы' }, floor: '#3b2b20', dirt: '#7a5536', stone: '#5e544c', hard: '#3e3934', accent: '#e7a75b', fog: [10, 6, 4] },
    { id: 2, name: { en: 'Frost Hollows', ru: 'Ледяные пустоты' }, floor: '#1d2a37', dirt: '#55789a', stone: '#43596e', hard: '#2b3848', accent: '#9fe3ff', fog: [3, 6, 12], density: 0.46, smoothing: 3, foe: 'bat' },
    { id: 3, name: { en: 'Toadstool Grottos', ru: 'Грибные гроты' }, floor: '#1e2a1c', dirt: '#56692f', stone: '#434e39', hard: '#2c3528', accent: '#b9f06a', fog: [4, 9, 4], density: 0.45, smoothing: 5, foe: 'shroom' },
    { id: 4, name: { en: 'Magma Veins', ru: 'Магмовые жилы' }, floor: '#2b1612', dirt: '#7a3524', stone: '#56302a', hard: '#361d1a', accent: '#ff8a3d', fog: [14, 4, 2], density: 0.48, smoothing: 3, foe: 'puff' },
    { id: 5, name: { en: 'Crystal Halls', ru: 'Кристальные залы' }, floor: '#211a33', dirt: '#594378', stone: '#463c60', hard: '#2c2643', accent: '#e59bff', fog: [8, 4, 14], density: 0.47, smoothing: 5, foe: 'spit' },
    { id: 6, name: { en: 'The Hollow Heart', ru: 'Пустое Сердце' }, floor: '#141319', dirt: '#3a3946', stone: '#2c2b35', hard: '#1c1b22', accent: '#ff5d6c', fog: [6, 2, 4], density: 0.48, smoothing: 4, foe: 'tusk' },
    { id: 7, name: { en: 'Drowned Galleries', ru: 'Затопленные штольни' }, floor: '#102b32', dirt: '#39787b', stone: '#315860', hard: '#203d48', accent: '#72efd4', fog: [2, 9, 12], density: 0.46, smoothing: 3, foe: 'spit' },
    { id: 8, name: { en: 'Iron Labyrinth', ru: 'Железный лабиринт' }, floor: '#30231d', dirt: '#8c5838', stone: '#695344', hard: '#403631', accent: '#ffc078', fog: [10, 5, 2], density: 0.49, smoothing: 3, foe: 'golem' },
    { id: 9, name: { en: 'Spore Cathedral', ru: 'Споровый собор' }, floor: '#1b2d25', dirt: '#477a58', stone: '#355f53', hard: '#244239', accent: '#c4fa8a', fog: [5, 12, 7], density: 0.46, smoothing: 5, foe: 'shroom' },
    { id: 10, name: { en: 'Storm Vaults', ru: 'Грозовые своды' }, floor: '#20213b', dirt: '#626798', stone: '#474f7a', hard: '#2e3354', accent: '#a5bfff', fog: [5, 5, 15], density: 0.48, smoothing: 4, foe: 'gloom' },
    { id: 11, name: { en: 'Obsidian Rift', ru: 'Обсидиановый разлом' }, floor: '#251b2a', dirt: '#694057', stone: '#4d354e', hard: '#322538', accent: '#ff8ec4', fog: [12, 3, 10], density: 0.49, smoothing: 2, foe: 'tusk' },
    { id: 12, name: { en: 'The Deep Anvil', ru: 'Наковальня бездны' }, floor: '#211d20', dirt: '#725653', stone: '#564648', hard: '#382d35', accent: '#ffe28a', fog: [12, 6, 3], density: 0.48, smoothing: 5, foe: 'worm' },
  ];

  const DWARVES = [
    { id: 'oak', cost: 0, weapon: 'pick', beard: '#8a5a2b', tunic: '#3f7d3a', trim: '#d9b25a', bonus: { mine: 0.2 },
      name: { en: 'Oakbeard', ru: 'Дубобород' }, role: { en: 'Prospector', ru: 'Старатель' },
      desc: { en: 'Starts with the Boomerang Pick. Digs 20% faster.', ru: 'Начинает с кирки-бумеранга. Копает на 20% быстрее.' } },
    { id: 'hilda', cost: 400, weapon: 'rivet', beard: '#d0562c', tunic: '#2f5f9e', trim: '#c9d3dd', bonus: { might: 0.1 }, braids: true,
      name: { en: 'Hilda', ru: 'Хильда' }, role: { en: 'Rivetter', ru: 'Клепальщица' },
      desc: { en: 'Starts with the Rivet Gun. +10% damage.', ru: 'Начинает с клёпочника. +10% к урону.' } },
    { id: 'cinder', cost: 900, weapon: 'flame', beard: '#2b2522', tunic: '#b8582a', trim: '#f2c14e', bonus: { hp: 30 },
      name: { en: 'Cinder', ru: 'Уголёк' }, role: { en: 'Stoker', ru: 'Кочегар' },
      desc: { en: 'Starts with the Furnace Breath. +30 health.', ru: 'Начинает с горнового пламени. +30 здоровья.' } },
    { id: 'fizz', cost: 1500, weapon: 'dyna', beard: '#e9e2d0', tunic: '#7a3f8f', trim: '#e0573c', bonus: { magnet: 0.3 },
      name: { en: 'Fizz', ru: 'Фитиль' }, role: { en: 'Sapper', ru: 'Подрывник' },
      desc: { en: 'Starts with Dynamite. Pulls loot from further away.', ru: 'Начинает с динамита. Притягивает добычу издалека.' } },
  ];

  // Weapons have 5 levels. lv() returns the stats for a level (1..5).
  const WEAPONS = {
    pick: { icon: 'pick', name: { en: 'Boomerang Pick', ru: 'Кирка-бумеранг' },
      desc: { en: 'Cuts through foes, chips the first wall and returns.', ru: 'Пронзает врагов, ударяет в первую стену и возвращается.' },
      up: { en: ['', '+Damage', '+1 pick', '+Damage', '+1 pick'], ru: ['', '+урон', '+1 кирка', '+урон', '+1 кирка'] },
      lv: (l) => ({ cd: 1.35, dmg: [14, 19, 19, 26, 26][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    rivet: { icon: 'rivet', name: { en: 'Rivet Gun', ru: 'Клёпочник' },
      desc: { en: 'Rapid rivets at the nearest foe. Chips rock too.', ru: 'Быстрые заклёпки в ближайшего врага. Крошат и камень.' },
      up: { en: ['', 'Faster', '+1 rivet', '+Damage', '+1 rivet'], ru: ['', 'быстрее', '+1 заклёпка', '+урон', '+1 заклёпка'] },
      lv: (l) => ({ cd: [0.55, 0.42, 0.42, 0.38, 0.38][l - 1], dmg: [9, 9, 9, 13, 13][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    flame: { icon: 'flame', name: { en: 'Furnace Breath', ru: 'Горновое пламя' },
      desc: { en: 'A short cone of fire that burns everything in front.', ru: 'Короткий конус огня жжёт всё впереди.' },
      up: { en: ['', '+Range', '+Damage', 'Wider', '+Damage'], ru: ['', '+дальность', '+урон', 'шире', '+урон'] },
      lv: (l) => ({ cd: 0.12, dmg: [3, 3, 4.5, 4.5, 6.5][l - 1], range: [95, 120, 120, 130, 140][l - 1], arc: [0.45, 0.45, 0.5, 0.7, 0.75][l - 1] }) },
    wisp: { icon: 'wisp', name: { en: 'Lantern Moths', ru: 'Фонарные мотыльки' },
      desc: { en: 'Glowing moths circle you, burning foes and lighting the dark.', ru: 'Светящиеся мотыльки кружат рядом, жгут врагов и светят.' },
      up: { en: ['', '+1 moth', '+Damage', '+1 moth', '+1 moth'], ru: ['', '+1 мотылёк', '+урон', '+1 мотылёк', '+1 мотылёк'] },
      lv: (l) => ({ count: [2, 3, 3, 4, 5][l - 1], dmg: [9, 9, 14, 14, 16][l - 1], radius: 68 + l * 4 }) },
    dyna: { icon: 'dyna', name: { en: 'Dynamite', ru: 'Динамит' },
      desc: { en: 'Big blast. Shatters rock and frees ore.', ru: 'Мощный взрыв. Рушит камень и вскрывает руду.' },
      up: { en: ['', '+Blast', '+1 stick', '+Damage', '+1 stick'], ru: ['', '+радиус', '+1 шашка', '+урон', '+1 шашка'] },
      lv: (l) => ({ cd: 3.1, dmg: [40, 48, 48, 70, 70][l - 1], radius: [62, 76, 76, 84, 90][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    quake: { icon: 'quake', name: { en: 'Stomp Boots', ru: 'Сапоги-громобои' },
      desc: { en: 'Stomp! A shockwave hurts and shoves foes back.', ru: 'Топ! Ударная волна ранит и отбрасывает врагов.' },
      up: { en: ['', '+Damage', '+Range', 'Faster', '+Damage'], ru: ['', '+урон', '+радиус', 'чаще', '+урон'] },
      lv: (l) => ({ cd: [3.8, 3.8, 3.8, 2.9, 2.9][l - 1], dmg: [18, 27, 27, 27, 40][l - 1], radius: [105, 105, 135, 135, 145][l - 1] }) },
    bolt: { icon: 'bolt', name: { en: 'Thunder Rune', ru: 'Громовая руна' },
      desc: { en: 'Lightning jumps from foe to foe.', ru: 'Молния перескакивает с врага на врага.' },
      up: { en: ['', '+1 jump', '+Damage', '+1 jump', 'Faster'], ru: ['', '+1 прыжок', '+урон', '+1 прыжок', 'чаще'] },
      lv: (l) => ({ cd: [1.9, 1.9, 1.9, 1.9, 1.4][l - 1], dmg: [16, 16, 24, 24, 26][l - 1], jumps: [3, 4, 4, 6, 6][l - 1] }) },
    spikes: { icon: 'spikes', name: { en: 'Crystal Spikes', ru: 'Кристальные шипы' },
      desc: { en: 'Leaves sharp crystals behind you. Foes that step on them bleed.', ru: 'Оставляет за спиной острые кристаллы. Наступившие враги истекают кровью.' },
      up: { en: ['', '+Damage', 'Bigger', '+Damage', 'Last longer'], ru: ['', '+урон', 'крупнее', '+урон', 'дольше'] },
      lv: (l) => ({ cd: 0.7, dmg: [8, 12, 12, 17, 18][l - 1], radius: [26, 26, 34, 34, 38][l - 1], life: [4, 4, 4, 4, 6.5][l - 1] }) },
  };

  const PERKS = {
    beard: { base: 20, fx: { en: '+{v}% max health', ru: '+{v}% здоровья' }, icon: 'beard', name: { en: 'Iron Beard', ru: 'Железная борода' }, desc: { en: '+20% max health, heals a bit.', ru: '+20% здоровья, немного лечит.' } },
    boots: { base: 8, fx: { en: '+{v}% move speed', ru: '+{v}% к скорости' }, icon: 'boots', name: { en: 'Quick Boots', ru: 'Быстрые сапоги' }, desc: { en: '+8% move speed.', ru: '+8% к скорости.' } },
    hone: { base: 25, fx: { en: '+{v}% digging speed', ru: '+{v}% к копанию' }, icon: 'hone', name: { en: 'Whetstone', ru: 'Точильный камень' }, desc: { en: '+25% digging speed.', ru: '+25% к скорости копания.' } },
    magnet: { base: 30, fx: { en: '+{v}% pickup range', ru: '+{v}% к радиусу сбора' }, icon: 'magnet', name: { en: 'Lodestone', ru: 'Магнитный камень' }, desc: { en: '+30% pickup range.', ru: '+30% к радиусу сбора.' } },
    might: { base: 12, fx: { en: '+{v}% damage', ru: '+{v}% к урону' }, icon: 'might', name: { en: 'Battle Song', ru: 'Боевая песня' }, desc: { en: '+12% damage.', ru: '+12% к урону.' } },
    gear: { base: 8, fx: { en: 'Weapons fire {v}% more often', ru: 'Оружие бьёт на {v}% чаще' }, icon: 'gear', name: { en: 'Brass Gears', ru: 'Латунные шестерни' }, desc: { en: 'Weapons fire 8% more often.', ru: 'Оружие срабатывает на 8% чаще.' } },
    regen: { base: 0.6, fx: { en: 'Regain {v} health per second', ru: '+{v} здоровья в секунду' }, icon: 'regen', name: { en: 'Mushroom Stew', ru: 'Грибная похлёбка' }, desc: { en: 'Slowly regain health.', ru: 'Здоровье понемногу восстанавливается.' } },
    crit: { base: 8, fx: { en: '+{v}% chance of a triple hit', ru: '+{v}% шанс тройного удара' }, icon: 'crit', name: { en: 'Keen Eye', ru: 'Зоркий глаз' }, desc: { en: 'Some hits deal triple damage.', ru: 'Иногда удар наносит тройной урон.' } },
    armor: { base: 7, fx: { en: '-{v}% damage taken', ru: '-{v}% входящего урона' }, icon: 'armor', name: { en: 'Mithril Mail', ru: 'Мифриловая кольчуга' }, desc: { en: 'Take less damage.', ru: 'Получаете меньше урона.' } },
    greed: { base: 15, fx: { en: '+{v}% gold', ru: '+{v}% золота' }, icon: 'greed', name: { en: 'Gold Nose', ru: 'Нюх на золото' }, desc: { en: '+15% gold.', ru: '+15% золота.' } },
  };

  // Card rarity: perk cards roll one; the multiplier scales the perk's effect.
  const RARITY = [
    { id: 'common', weight: 60, mul: 1, name: { en: 'Common', ru: 'Обычная' } },
    { id: 'rare', weight: 28, mul: 1.5, name: { en: 'Rare', ru: 'Редкая' } },
    { id: 'epic', weight: 10, mul: 2, name: { en: 'Epic', ru: 'Эпическая' } },
    { id: 'legend', weight: 2.5, mul: 3, name: { en: 'Legendary', ru: 'Легендарная' } },
  ];
  // Mastery: a one-time card for a weapon at level 5 (x1.4 damage, fires 20% more often).
  const MASTERY = {
    pick: { en: 'Tempered Pick', ru: 'Закалённая кирка' }, rivet: { en: 'Twin Barrels', ru: 'Двойной ствол' },
    flame: { en: 'Blue Flame', ru: 'Синее пламя' }, wisp: { en: 'Moth Queen', ru: 'Королева мотыльков' },
    dyna: { en: 'Blasting Gel', ru: 'Гремучий студень' }, quake: { en: 'Mountain Stomp', ru: 'Горный топот' },
    bolt: { en: 'Storm Anvil', ru: 'Грозовая наковальня' }, spikes: { en: 'Crystal Garden', ru: 'Кристальный сад' },
  };

  // hp, speed (px/s), dmg on touch, xp gem value, radius, chew = rock damage per second
  const ENEMIES = {
    mite: { hp: 11, speed: 46, dmg: 6, xp: 1, r: 11, chew: 7 },
    bat: { hp: 7, speed: 80, dmg: 5, xp: 1, r: 10, fly: true },
    spit: { hp: 20, speed: 38, dmg: 8, xp: 3, r: 12, chew: 5, ranged: true },
    puff: { hp: 14, speed: 52, dmg: 0, xp: 2, r: 12, chew: 6, boom: true },
    golem: { hp: 75, speed: 30, dmg: 18, xp: 7, r: 17, chew: 40 },
    tusk: { hp: 34, speed: 40, dmg: 12, xp: 4, r: 13, chew: 10, charge: true },
    worm: { hp: 22, speed: 40, dmg: 8, xp: 3, r: 12, burrow: true },
    shroom: { hp: 30, speed: 30, dmg: 6, xp: 4, r: 12, chew: 5, healer: true },
    gloom: { hp: 9, speed: 60, dmg: 7, xp: 2, r: 10, fly: true, split: true },
    boss: { hp: 1600, speed: 34, dmg: 24, xp: 0, r: 36, chew: 999 },
  };

  // Forge: permanent upgrades bought with gold between runs.
  const FORGE = [
    { id: 'hp', max: 5, base: 40, icon: 'beard', name: { en: 'Tough Hide', ru: 'Крепкая шкура' }, desc: { en: '+15 max health', ru: '+15 к здоровью' } },
    { id: 'might', max: 5, base: 60, icon: 'might', name: { en: 'Sharper Steel', ru: 'Острая сталь' }, desc: { en: '+6% damage', ru: '+6% к урону' } },
    { id: 'pick', max: 5, base: 40, icon: 'hone', name: { en: 'Better Pick', ru: 'Добрая кирка' }, desc: { en: '+12% digging speed', ru: '+12% к копанию' } },
    { id: 'boots', max: 5, base: 50, icon: 'boots', name: { en: 'Light Boots', ru: 'Лёгкие сапоги' }, desc: { en: '+4% move speed', ru: '+4% к скорости' } },
    { id: 'magnet', max: 5, base: 30, icon: 'magnet', name: { en: 'Lodestone Belt', ru: 'Магнитный пояс' }, desc: { en: '+10% pickup range', ru: '+10% к радиусу сбора' } },
    { id: 'greed', max: 5, base: 80, icon: 'greed', name: { en: 'Prospector\'s Map', ru: 'Карта старателя' }, desc: { en: '+10% gold', ru: '+10% золота' } },
    { id: 'reroll', max: 3, base: 120, icon: 'reroll', name: { en: 'Lucky Rune', ru: 'Руна удачи' }, desc: { en: '+1 reroll per run', ru: '+1 перебор в забеге' } },
  ];
  function forgeCost(f, lvl) { return Math.round(f.base * Math.pow(lvl + 1, 1.6) / 5) * 5; }

  const TEXT = {
    en: {
      tag: 'Dig deep. Hold the line.', play: 'Delve', forge: 'Forge', dwarves: 'Dwarves', depth: 'Depth', locked: 'Locked',
      settings: 'Settings', sound: 'Sound', on: 'On', off: 'Off', language: 'Language', privacy: 'Privacy policy', adsPrivacy: 'Ad privacy choices',
      purchaseBenefits: 'Revive once per run and double your run gold without watching ads.', purchaseFailed: 'Purchase not completed.', removeAds: 'One-time purchase', restore: 'Restore purchases', adsRemoved: 'Unlocked: one revive per run and double gold without ads.', close: 'Close',
      level: 'Lv', levelUp: 'Level up!', chooseOne: 'Pick one', reroll: 'Reroll', newItem: 'New', heal: 'Hearty Meal', healDesc: 'Heal 40 and find 15 gold.',
      paused: 'Paused', resume: 'Resume', quit: 'Leave the mine', bossWarn: 'The Broodmother wakes!', boss: 'Stonemaw Broodmother',
      swarm: 'A swarm is coming!', chest: 'Old chest!', victory: 'Depth cleared!', defeat: 'You fell…', time: 'Time', kills: 'Foes', goldGot: 'Gold',
      double: 'Double gold', watch: 'Watch video', cont: 'Continue', revive: 'Get back up?', reviveBtn: 'Revive at 60% HP', giveUp: 'End run',
      buy: 'Buy', owned: 'Owned', select: 'Choose', selected: 'Chosen', max: 'Max', unlockDepth: 'New depth unlocked!',
      howto: 'Drag anywhere to walk. Walk into rock to dig. Your dwarf fights on its own. Survive each layer until the lift arrives, then run to it. Dig out ember crystals for a reward.', tutorialOk: 'Got it',
      mastery: 'Mastery', masteryDesc: 'x1.4 damage and fires 20% more often.', moreCards: 'More cards', maxed: 'Max',
      layer: 'Layer', liftArrived: 'The lift is here! Run to it!', liftLeft: 'The lift left without you…', boarding: 'Hold on…',
      objDone: 'Ember quota met! Reward!', supply: 'Supply drop!', elite: 'Elite', layerTitle: 'Layer', descend: 'Going down…',
      cavein: 'Cave-in! Watch the ceiling!', goldrush: 'Gold vein! Grab it fast!', dark: 'The lamps flicker…', horde: 'A horde is coming!', hunt: 'Elites are hunting you!',
      weapons: 'Weapons', perks: 'Perks', best: 'Best', noVideo: 'No video right now. Try again later.', bonus: 'Victory bonus',
    },
    ru: {
      tag: 'Копай глубже. Держи оборону.', play: 'В шахту', forge: 'Кузня', dwarves: 'Гномы', depth: 'Глубина', locked: 'Закрыто',
      settings: 'Настройки', sound: 'Звук', on: 'Вкл', off: 'Выкл', language: 'Язык', privacy: 'Политика конфиденциальности', adsPrivacy: 'Настройки рекламы',
      purchaseBenefits: 'Одно возрождение за забег и удвоение добытого золота без просмотра рекламы.', purchaseFailed: 'Покупка не завершена.', removeAds: 'Купить навсегда', restore: 'Восстановить покупки', adsRemoved: 'Открыто навсегда. Одно возрождение за забег и удвоение золота без рекламы.', close: 'Закрыть',
      level: 'Ур', levelUp: 'Новый уровень!', chooseOne: 'Выберите одно', reroll: 'Перебор', newItem: 'Новое', heal: 'Сытный обед', healDesc: 'Лечит 40 и даёт 15 золота.',
      paused: 'Пауза', resume: 'Продолжить', quit: 'Выйти из шахты', bossWarn: 'Просыпается Матка-камнегрыз!', boss: 'Матка-камнегрыз',
      swarm: 'Идёт рой!', chest: 'Старый сундук!', victory: 'Глубина пройдена!', defeat: 'Гном пал…', time: 'Время', kills: 'Враги', goldGot: 'Золото',
      double: 'Удвоить золото', watch: 'За видео', cont: 'Дальше', revive: 'Подняться снова?', reviveBtn: 'Вернуть 60% здоровья', giveUp: 'Завершить забег',
      buy: 'Купить', owned: 'Есть', select: 'Выбрать', selected: 'Выбран', max: 'Макс', unlockDepth: 'Открыта новая глубина!',
      howto: 'Ведите пальцем в любом месте, чтобы идти. Идите в камень, чтобы копать. Гном сражается сам. Продержитесь на слое, пока не приедет подъёмник, и бегите к нему. Добывайте жар-кристаллы ради награды.', tutorialOk: 'Понятно',
      mastery: 'Мастерство', masteryDesc: 'Урон x1.4 и срабатывает на 20% чаще.', moreCards: 'Ещё карты', maxed: 'Макс',
      layer: 'Слой', liftArrived: 'Подъёмник прибыл! Бегите к нему!', liftLeft: 'Подъёмник ушёл без вас…', boarding: 'Держитесь…',
      objDone: 'Жар-кристаллы добыты! Награда!', supply: 'Ящик снабжения!', elite: 'Элита', layerTitle: 'Слой', descend: 'Спускаемся…',
      cavein: 'Обвал! Берегись камней!', goldrush: 'Золотая жила! Хватай скорее!', dark: 'Лампы гаснут…', horde: 'Идёт орда!', hunt: 'На вас охотится элита!',
      weapons: 'Оружие', perks: 'Умения', best: 'Рекорд', noVideo: 'Видео сейчас нет. Попробуйте позже.', bonus: 'Награда за победу',
    },
  };

  root.GD_DATA = { RARITY, MASTERY, DEPTHS, DWARVES, WEAPONS, PERKS, ENEMIES, FORGE, forgeCost, TEXT, RUN_TIME: 360 };
})(this);

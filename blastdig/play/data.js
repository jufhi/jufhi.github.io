/* Blastdig: game data (zones, heroes, weapons, perks, enemies, workshop) and texts. */
(function (root) {
  'use strict';

  // Each depth is one run: survive RUN_TIME seconds, then beat the boss.
  const DEPTHS = [
    { id: 1, name: { en: 'Sunny Quarry', ru: 'Солнечный карьер' }, floor: '#f4d58d', floor2: '#ecc97a', deco: '#7ed957', flower: '#ff6fa8', cap: '#6ccf4a', berry: '#ff3a6a', dirt: '#ff9f43', stone: '#c98b5a', hard: '#8e5a3c', bed: '#4a3a6a', accent: '#3bd6ff', fog: [10, 6, 4] },
    { id: 2, name: { en: 'Frosty Peaks', ru: 'Морозные пики' }, floor: '#d7f1ff', floor2: '#c6e8fb', deco: '#7fd8ff', flower: '#b48cf0', cap: '#f4fbff', dirt: '#7fc8f8', stone: '#5c9fd6', hard: '#3e6fb0', bed: '#2e3a6e', accent: '#ffffff', fog: [3, 6, 12] },
    { id: 3, name: { en: 'Jungle Ruins', ru: 'Руины джунглей' }, floor: '#a8e06a', floor2: '#98d45c', deco: '#3fae3a', flower: '#ffd23a', cap: '#3fb83a', berry: '#ffd23a', dirt: '#8a6a3a', stone: '#8a9a6a', hard: '#5a6a48', bed: '#3a4a3a', accent: '#ff6fa8', fog: [4, 9, 4] },
    { id: 4, name: { en: 'Lava Land', ru: 'Лавовая страна' }, floor: '#8a6a5e', floor2: '#826256', deco: '#ffb43a', flower: '#ff3a6a', dirt: '#d0582e', stone: '#b03e2c', hard: '#5a1f2a', bed: '#3a1a3a', accent: '#ffd23a', fog: [14, 4, 2] },
    { id: 5, name: { en: 'Candy Crystals', ru: 'Леденцовые кристаллы' }, floor: '#f3e8ff', floor2: '#ebdcfb', deco: '#ff8ad8', flower: '#3bd6ff', dirt: '#c46ae6', stone: '#8650d4', hard: '#4f2c96', bed: '#3a2a6a', accent: '#5bffd8', fog: [8, 4, 14] },
    { id: 6, name: { en: 'Doom Core', ru: 'Ядро погибели' }, floor: '#7a8ab8', floor2: '#6e7eac', deco: '#5bffd8', flower: '#ff3a6a', dirt: '#5a6aa0', stone: '#454f80', hard: '#2e3560', bed: '#1a1a3a', accent: '#ff3a6a', fog: [6, 2, 4] },
  ];

  const DWARVES = [
    { id: 'oak', cost: 0, weapon: 'pick', skin: '#ffd2a8', shirt: '#2ec4b6', pants: '#2a5f9e', boots: '#6a3a2a', trim: '#ffcf3a', hat: 'helmet', hatCol: '#ff9f1c', tool: 'pick', eye: '#3a7a2a', overalls: true, glove: '#ffcf3a', freckles: true, mood: -0.2, bonus: { mine: 0.2 },
      name: { en: 'Pebble', ru: 'Пеббл' }, role: { en: 'Digger', ru: 'Копатель' },
      desc: { en: 'Starts with the Boomerang Pick. Digs 20% faster.', ru: 'Начинает с кирки-бумеранга. Копает на 20% быстрее.' } },
    { id: 'hilda', cost: 400, weapon: 'rivet', skin: '#f1b98a', shirt: '#3b6fff', pants: '#26306e', boots: '#1d1436', trim: '#ff6fa8', hat: 'goggles', hair: '#ff5fa2', tool: 'rivet', eye: '#2a6ad0', glove: '#3a3e5a', belt: '#3a3e5a', mood: 0.1, browCol: '#c0306a', bonus: { might: 0.1 },
      name: { en: 'Riva', ru: 'Рива' }, role: { en: 'Mechanic', ru: 'Механик' },
      desc: { en: 'Starts with the Rivet Blaster. +10% damage.', ru: 'Начинает с клёпочного бластера. +10% к урону.' } },
    { id: 'cinder', cost: 900, weapon: 'flame', skin: '#c98a5e', shirt: '#ff5a36', pants: '#5a2a3a', boots: '#2a1a2a', trim: '#ffd23a', hat: 'bandana', hatCol: '#ffd23a', hair: '#2a1a2a', tool: 'flame', eye: '#6a3a10', glove: '#5a3a2a', mood: 0.5, bonus: { hp: 30 },
      name: { en: 'Chili', ru: 'Чили' }, role: { en: 'Torcher', ru: 'Огнемётчик' },
      desc: { en: 'Starts with the Flame Puffer. +30 health.', ru: 'Начинает с огнепыха. +30 здоровья.' } },
    { id: 'fizz', cost: 1500, weapon: 'dyna', skin: '#ffe0c2', shirt: '#8a4dd6', pants: '#3a2a6a', boots: '#1d1436', trim: '#5bffd8', hat: 'hood', hatCol: '#6a34ad', hair: '#ffffff', tool: 'dyna', eye: '#c03aa0', glove: '#2a1d50', belt: '#2a1d50', mood: 0.3, bonus: { magnet: 0.3 },
      name: { en: 'Fuse', ru: 'Фитиль' }, role: { en: 'Boomer', ru: 'Подрывник' },
      desc: { en: 'Starts with Boom Sticks. Pulls loot from further away.', ru: 'Начинает с бум-шашек. Притягивает добычу издалека.' } },
  ];

  // Weapons have 5 levels. lv() returns the stats for a level (1..5).
  const WEAPONS = {
    pick: { icon: 'pick', name: { en: 'Boomerang Pick', ru: 'Кирка-бумеранг' },
      desc: { en: 'Flies out, cuts through foes and rock, comes back.', ru: 'Летит, режет врагов и камень, возвращается.' },
      up: { en: ['', '+Damage', '+1 pick', '+Damage', '+1 pick'], ru: ['', '+урон', '+1 кирка', '+урон', '+1 кирка'] },
      lv: (l) => ({ cd: 1.35, dmg: [14, 19, 19, 26, 26][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    rivet: { icon: 'rivet', name: { en: 'Rivet Blaster', ru: 'Клёпочный бластер' },
      desc: { en: 'Rapid rivets at the nearest foe. Chips rock too.', ru: 'Быстрые заклёпки в ближайшего врага. Крошат и камень.' },
      up: { en: ['', 'Faster', '+1 rivet', '+Damage', '+1 rivet'], ru: ['', 'быстрее', '+1 заклёпка', '+урон', '+1 заклёпка'] },
      lv: (l) => ({ cd: [0.55, 0.42, 0.42, 0.38, 0.38][l - 1], dmg: [9, 9, 9, 13, 13][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    flame: { icon: 'flame', name: { en: 'Flame Puffer', ru: 'Огнепых' },
      desc: { en: 'A short cone of fire that burns everything in front.', ru: 'Короткий конус огня жжёт всё впереди.' },
      up: { en: ['', '+Range', '+Damage', 'Wider', '+Damage'], ru: ['', '+дальность', '+урон', 'шире', '+урон'] },
      lv: (l) => ({ cd: 0.12, dmg: [3, 3, 4.5, 4.5, 6.5][l - 1], range: [95, 120, 120, 130, 140][l - 1], arc: [0.45, 0.45, 0.5, 0.7, 0.75][l - 1] }) },
    wisp: { icon: 'wisp', name: { en: 'Fireflies', ru: 'Светлячки' },
      desc: { en: 'Buzzing fireflies circle you and zap foes.', ru: 'Светлячки кружат рядом и жалят врагов.' },
      up: { en: ['', '+1 firefly', '+Damage', '+1 firefly', '+1 firefly'], ru: ['', '+1 светлячок', '+урон', '+1 светлячок', '+1 светлячок'] },
      lv: (l) => ({ count: [2, 3, 3, 4, 5][l - 1], dmg: [9, 9, 14, 14, 16][l - 1], radius: 68 + l * 4 }) },
    dyna: { icon: 'dyna', name: { en: 'Boom Sticks', ru: 'Бум-шашки' },
      desc: { en: 'Big blast. Shatters rock and frees ore.', ru: 'Мощный взрыв. Рушит камень и вскрывает руду.' },
      up: { en: ['', '+Blast', '+1 stick', '+Damage', '+1 stick'], ru: ['', '+радиус', '+1 шашка', '+урон', '+1 шашка'] },
      lv: (l) => ({ cd: 3.1, dmg: [40, 48, 48, 70, 70][l - 1], radius: [62, 76, 76, 84, 90][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    quake: { icon: 'quake', name: { en: 'Stomp Sneakers', ru: 'Кеды-топотуны' },
      desc: { en: 'Stomp! A shockwave hurts and shoves foes back.', ru: 'Топ! Ударная волна ранит и отбрасывает врагов.' },
      up: { en: ['', '+Damage', '+Range', 'Faster', '+Damage'], ru: ['', '+урон', '+радиус', 'чаще', '+урон'] },
      lv: (l) => ({ cd: [3.8, 3.8, 3.8, 2.9, 2.9][l - 1], dmg: [18, 27, 27, 27, 40][l - 1], radius: [105, 105, 135, 135, 145][l - 1] }) },
    bolt: { icon: 'bolt', name: { en: 'Zap Coil', ru: 'Зап-катушка' },
      desc: { en: 'Lightning jumps from foe to foe.', ru: 'Молния перескакивает с врага на врага.' },
      up: { en: ['', '+1 jump', '+Damage', '+1 jump', 'Faster'], ru: ['', '+1 прыжок', '+урон', '+1 прыжок', 'чаще'] },
      lv: (l) => ({ cd: [1.9, 1.9, 1.9, 1.9, 1.4][l - 1], dmg: [16, 16, 24, 24, 26][l - 1], jumps: [3, 4, 4, 6, 6][l - 1] }) },
    spikes: { icon: 'spikes', name: { en: 'Crystal Spikes', ru: 'Кристальные шипы' },
      desc: { en: 'Leaves sharp crystals behind you. Foes that step on them bleed.', ru: 'Оставляет за спиной острые кристаллы. Наступившие враги истекают кровью.' },
      up: { en: ['', '+Damage', 'Bigger', '+Damage', 'Last longer'], ru: ['', '+урон', 'крупнее', '+урон', 'дольше'] },
      lv: (l) => ({ cd: 0.7, dmg: [8, 12, 12, 17, 18][l - 1], radius: [26, 26, 34, 34, 38][l - 1], life: [4, 4, 4, 4, 6.5][l - 1] }) },
  };

  const PERKS = {
    beard: { base: 20, fx: { en: '+{v}% max health', ru: '+{v}% здоровья' }, icon: 'beard', name: { en: 'Big Heart', ru: 'Большое сердце' }, desc: { en: '+20% max health, heals a bit.', ru: '+20% здоровья, немного лечит.' } },
    boots: { base: 8, fx: { en: '+{v}% move speed', ru: '+{v}% к скорости' }, icon: 'boots', name: { en: 'Turbo Sneakers', ru: 'Турбо-кеды' }, desc: { en: '+8% move speed.', ru: '+8% к скорости.' } },
    hone: { base: 25, fx: { en: '+{v}% digging speed', ru: '+{v}% к копанию' }, icon: 'hone', name: { en: 'Drill Bit', ru: 'Сверло' }, desc: { en: '+25% digging speed.', ru: '+25% к скорости копания.' } },
    magnet: { base: 30, fx: { en: '+{v}% pickup range', ru: '+{v}% к радиусу сбора' }, icon: 'magnet', name: { en: 'Super Magnet', ru: 'Супермагнит' }, desc: { en: '+30% pickup range.', ru: '+30% к радиусу сбора.' } },
    might: { base: 12, fx: { en: '+{v}% damage', ru: '+{v}% к урону' }, icon: 'might', name: { en: 'Power Up', ru: 'Сила' }, desc: { en: '+12% damage.', ru: '+12% к урону.' } },
    gear: { base: 8, fx: { en: 'Weapons fire {v}% more often', ru: 'Оружие бьёт на {v}% чаще' }, icon: 'gear', name: { en: 'Turbo Gears', ru: 'Турбо-шестерни' }, desc: { en: 'Weapons fire 8% more often.', ru: 'Оружие срабатывает на 8% чаще.' } },
    regen: { base: 0.6, fx: { en: 'Regain {v} health per second', ru: '+{v} здоровья в секунду' }, icon: 'regen', name: { en: 'Med Kit', ru: 'Аптечка' }, desc: { en: 'Slowly regain health.', ru: 'Здоровье понемногу восстанавливается.' } },
    crit: { base: 8, fx: { en: '+{v}% chance of a triple hit', ru: '+{v}% шанс тройного удара' }, icon: 'crit', name: { en: 'Bullseye', ru: 'В яблочко' }, desc: { en: 'Some hits deal triple damage.', ru: 'Иногда удар наносит тройной урон.' } },
    armor: { base: 7, fx: { en: '-{v}% damage taken', ru: '-{v}% входящего урона' }, icon: 'armor', name: { en: 'Shield', ru: 'Щит' }, desc: { en: 'Take less damage.', ru: 'Получаете меньше урона.' } },
    greed: { base: 15, fx: { en: '+{v}% gold', ru: '+{v}% золота' }, icon: 'greed', name: { en: 'Lucky Coin', ru: 'Счастливая монета' }, desc: { en: '+15% gold.', ru: '+15% золота.' } },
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
    pick: { en: 'Mega Pick', ru: 'Мега-кирка' }, rivet: { en: 'Twin Barrels', ru: 'Двойной ствол' },
    flame: { en: 'Blue Flame', ru: 'Синее пламя' }, wisp: { en: 'Firefly Queen', ru: 'Королева светлячков' },
    dyna: { en: 'Mega Boom', ru: 'Мега-бум' }, quake: { en: 'Earthquake', ru: 'Землетрясение' },
    bolt: { en: 'Storm Coil', ru: 'Грозовая катушка' }, spikes: { en: 'Crystal Garden', ru: 'Кристальный сад' },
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
    { id: 'hp', max: 5, base: 40, icon: 'beard', name: { en: 'Tough Suit', ru: 'Прочный костюм' }, desc: { en: '+15 max health', ru: '+15 к здоровью' } },
    { id: 'might', max: 5, base: 60, icon: 'might', name: { en: 'Power Gloves', ru: 'Силовые перчатки' }, desc: { en: '+6% damage', ru: '+6% к урону' } },
    { id: 'pick', max: 5, base: 40, icon: 'hone', name: { en: 'Better Drill', ru: 'Лучшее сверло' }, desc: { en: '+12% digging speed', ru: '+12% к копанию' } },
    { id: 'boots', max: 5, base: 50, icon: 'boots', name: { en: 'Light Sneakers', ru: 'Лёгкие кеды' }, desc: { en: '+4% move speed', ru: '+4% к скорости' } },
    { id: 'magnet', max: 5, base: 30, icon: 'magnet', name: { en: 'Magnet Belt', ru: 'Магнитный пояс' }, desc: { en: '+10% pickup range', ru: '+10% к радиусу сбора' } },
    { id: 'greed', max: 5, base: 80, icon: 'greed', name: { en: 'Treasure Map', ru: 'Карта сокровищ' }, desc: { en: '+10% gold', ru: '+10% золота' } },
    { id: 'reroll', max: 3, base: 120, icon: 'reroll', name: { en: 'Lucky Dice', ru: 'Кубик удачи' }, desc: { en: '+1 reroll per run', ru: '+1 перебор в забеге' } },
  ];
  function forgeCost(f, lvl) { return Math.round(f.base * Math.pow(lvl + 1, 1.6) / 5) * 5; }

  const TEXT = {
    en: {
      tag: 'Dig. Blast. Survive!', play: 'Play', forge: 'Workshop', dwarves: 'Heroes', depth: 'Zone', locked: 'Locked',
      settings: 'Settings', sound: 'Sound', on: 'On', off: 'Off', language: 'Language', privacy: 'Privacy policy', adsPrivacy: 'Ad privacy choices',
      removeAds: 'Remove ads', restore: 'Restore purchases', adsRemoved: 'Ads removed. Thank you!', close: 'Close',
      level: 'Lv', levelUp: 'Level up!', chooseOne: 'Pick one', reroll: 'Reroll', newItem: 'New', heal: 'Hearty Meal', healDesc: 'Heal 40 and find 15 gold.',
      paused: 'Paused', resume: 'Resume', quit: 'Leave the match', bossWarn: 'King Crusher is coming!', boss: 'King Crusher',
      swarm: 'A swarm is coming!', chest: 'Treasure chest!', victory: 'Zone cleared!', defeat: 'Knocked out!', time: 'Time', kills: 'Foes', goldGot: 'Gold',
      double: 'Double gold', watch: 'Watch ad', cont: 'Continue', revive: 'Get back up?', reviveBtn: 'Revive', giveUp: 'No thanks',
      buy: 'Buy', owned: 'Owned', select: 'Choose', selected: 'Chosen', max: 'Max', unlockDepth: 'New zone unlocked!',
      howto: 'Drag anywhere to walk. Walk into rock to dig. Your hero fights on their own. Survive each layer until the lift arrives, then run to it. Dig out ember crystals for a reward.', tutorialOk: 'Got it',
      mastery: 'Mastery', masteryDesc: 'x1.4 damage and fires 20% more often.', moreCards: 'More cards', maxed: 'Max',
      layer: 'Layer', liftArrived: 'The lift is here! Run to it!', liftLeft: 'The lift left without you…', boarding: 'Hold on…',
      objDone: 'Ember quota met! Reward!', supply: 'Supply drop!', elite: 'Elite', layerTitle: 'Layer', descend: 'Going down…',
      cavein: 'Cave-in! Watch the ceiling!', goldrush: 'Gold vein! Grab it fast!', dark: 'Lights out!', horde: 'A horde is coming!', hunt: 'Elites are hunting you!',
      weapons: 'Weapons', perks: 'Perks', best: 'Best', noVideo: 'No video right now. Try again later.', bonus: 'Victory bonus',
    },
    ru: {
      tag: 'Копай. Взрывай. Выживай!', play: 'Играть', forge: 'Мастерская', dwarves: 'Герои', depth: 'Зона', locked: 'Закрыто',
      settings: 'Настройки', sound: 'Звук', on: 'Вкл', off: 'Выкл', language: 'Язык', privacy: 'Политика конфиденциальности', adsPrivacy: 'Настройки рекламы',
      removeAds: 'Убрать рекламу', restore: 'Восстановить покупки', adsRemoved: 'Реклама отключена. Спасибо!', close: 'Закрыть',
      level: 'Ур', levelUp: 'Новый уровень!', chooseOne: 'Выберите одно', reroll: 'Перебор', newItem: 'Новое', heal: 'Сытный обед', healDesc: 'Лечит 40 и даёт 15 золота.',
      paused: 'Пауза', resume: 'Продолжить', quit: 'Выйти из боя', bossWarn: 'Идёт Король Крушитель!', boss: 'Король Крушитель',
      swarm: 'Идёт рой!', chest: 'Сундук с сокровищами!', victory: 'Зона пройдена!', defeat: 'Нокаут!', time: 'Время', kills: 'Враги', goldGot: 'Золото',
      double: 'Удвоить золото', watch: 'Реклама', cont: 'Дальше', revive: 'Подняться снова?', reviveBtn: 'Воскреснуть', giveUp: 'Нет, спасибо',
      buy: 'Купить', owned: 'Есть', select: 'Выбрать', selected: 'Выбран', max: 'Макс', unlockDepth: 'Открыта новая зона!',
      howto: 'Ведите пальцем в любом месте, чтобы идти. Идите в камень, чтобы копать. Герой сражается сам. Продержитесь на слое, пока не приедет подъёмник, и бегите к нему. Добывайте жар-кристаллы ради награды.', tutorialOk: 'Понятно',
      mastery: 'Мастерство', masteryDesc: 'Урон x1.4 и срабатывает на 20% чаще.', moreCards: 'Ещё карты', maxed: 'Макс',
      layer: 'Слой', liftArrived: 'Подъёмник прибыл! Бегите к нему!', liftLeft: 'Подъёмник ушёл без вас…', boarding: 'Держитесь…',
      objDone: 'Жар-кристаллы добыты! Награда!', supply: 'Ящик снабжения!', elite: 'Элита', layerTitle: 'Слой', descend: 'Спускаемся…',
      cavein: 'Обвал! Берегись камней!', goldrush: 'Золотая жила! Хватай скорее!', dark: 'Свет погас!', horde: 'Идёт орда!', hunt: 'На вас охотится элита!',
      weapons: 'Оружие', perks: 'Умения', best: 'Рекорд', noVideo: 'Видео сейчас нет. Попробуйте позже.', bonus: 'Награда за победу',
    },
  };

  root.GD_DATA = { RARITY, MASTERY, DEPTHS, DWARVES, WEAPONS, PERKS, ENEMIES, FORGE, forgeCost, TEXT, RUN_TIME: 360 };
})(this);

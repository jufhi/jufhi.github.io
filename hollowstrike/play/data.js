/* Hollowstrike: game data (zones, heroes, weapons, perks, enemies, workshop) and texts. */
(function (root) {
  'use strict';

  // Each sector is one run: four layers, then the hive boss. Muted, realistic materials.
  const DEPTHS = [
    { id: 1, name: { en: 'Mining Outpost', ru: 'Шахтёрский пост' }, floor: '#5a5450', floor2: '#524c48', dirt: '#6e5a48', stone: '#6a6662', hard: '#4a4644', bed: '#5c5e60', accent: '#d8a628' },
    { id: 2, name: { en: 'Frozen Shaft', ru: 'Ледяная шахта' }, floor: '#6a747c', floor2: '#626c74', dirt: '#8a9aa6', stone: '#5e6c78', hard: '#3e4a56', bed: '#5c6266', accent: '#bfe6ff' },
    { id: 3, name: { en: 'Flooded Tunnels', ru: 'Затопленные тоннели' }, floor: '#46504a', floor2: '#404a44', dirt: '#5a5a42', stone: '#525c50', hard: '#363e36', bed: '#55595a', accent: '#7ad0a0' },
    { id: 4, name: { en: 'Magma Works', ru: 'Магмовый завод' }, floor: '#4a3e3a', floor2: '#443834', dirt: '#6a4232', stone: '#5a3c34', hard: '#352624', bed: '#4e4a4a', accent: '#ff7a2a' },
    { id: 5, name: { en: 'Crystal Caverns', ru: 'Кристальные пещеры' }, floor: '#4a4a58', floor2: '#444452', dirt: '#5a4a6a', stone: '#4c4a62', hard: '#302e44', bed: '#4e5058', accent: '#9a7aff' },
    { id: 6, name: { en: 'Hive Core', ru: 'Сердце улья' }, floor: '#3e3832', floor2: '#38322c', dirt: '#5a4632', stone: '#4a3e34', hard: '#2c241e', bed: '#4a4846', accent: '#9cf03a' },
  ];

  // Squad. Ids are kept from the original code; weapon decides the starting gun.
  const DWARVES = [
    { id: 'oak', cost: 0, weapon: 'rivet', tool: 'rifle', shirt: '#5a6048', pants: '#4e5440', boots: '#2a2620', pack: '#3e4234', vest: '#3a3f30', camoCols: ['#6a7052', '#3e4232', '#7a7458'], accent: '#d8a628', glove: '#2a2a26', helmet: '#4a5040', nvg: false, bonus: { might: 0.1 },
      name: { en: 'Hawk', ru: 'Ястреб' }, role: { en: 'Rifleman', ru: 'Стрелок' },
      desc: { en: 'Starts with the Assault Rifle. +10% damage.', ru: 'Начинает со штурмовой винтовкой. +10% к урону.' } },
    { id: 'hilda', cost: 400, weapon: 'pick', tool: 'drone', shirt: '#4a5058', pants: '#3e444c', boots: '#1e2024', pack: '#30343a', vest: '#2e3238', camoCols: ['#5a626c', '#30363e', '#6e747a'], accent: '#3cff8a', glove: '#222428', helmet: '#3a4048', nvg: true, bonus: { mine: 0.2 },
      name: { en: 'Echo', ru: 'Эхо' }, role: { en: 'Drone operator', ru: 'Оператор дронов' },
      desc: { en: 'Starts with the Strike Drone. Breaks rock 20% faster.', ru: 'Начинает с ударным дроном. Пробивает породу на 20% быстрее.' } },
    { id: 'cinder', cost: 900, weapon: 'flame', tool: 'flame', shirt: '#5a4a3a', pants: '#4a3e30', boots: '#241c16', pack: '#6a2a1a', vest: '#3a3026', camoCols: ['#6a5a44', '#3a3024', '#7a6a50'], accent: '#ff7a2a', glove: '#3a2a1e', helmet: '#3a3430', nvg: false, bonus: { hp: 30 },
      name: { en: 'Torch', ru: 'Факел' }, role: { en: 'Flamethrower', ru: 'Огнемётчик' },
      desc: { en: 'Starts with the Flamethrower. +30 health.', ru: 'Начинает с огнемётом. +30 здоровья.' } },
    { id: 'fizz', cost: 1500, weapon: 'dyna', tool: 'launcher', shirt: '#3e4a44', pants: '#34403a', boots: '#1c201e', pack: '#2c3430', vest: '#26302a', camoCols: ['#4a5a50', '#26302a', '#5e6a5e'], accent: '#5bd1ff', glove: '#1e2220', helmet: '#2e3832', nvg: true, bonus: { magnet: 0.3 },
      name: { en: 'Rook', ru: 'Грач' }, role: { en: 'Grenadier', ru: 'Гранатомётчик' },
      desc: { en: 'Starts with Frag Grenades. Scanner pulls loot from further away.', ru: 'Начинает с гранатами. Сканер собирает трофеи издалека.' } },
  ];

  // Weapons have 5 levels. lv() returns the stats for a level (1..5).
  const WEAPONS = {
    pick: { icon: 'pick', name: { en: 'Strike Drone', ru: 'Ударный дрон' },
      desc: { en: 'A drone dives through foes and rock, then returns.', ru: 'Дрон пролетает сквозь врагов и породу и возвращается.' },
      up: { en: ['', '+Damage', '+1 drone', '+Damage', '+1 drone'], ru: ['', '+урон', '+1 дрон', '+урон', '+1 дрон'] },
      lv: (l) => ({ cd: 1.35, dmg: [14, 19, 19, 26, 26][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    rivet: { icon: 'rivet', name: { en: 'Assault Rifle', ru: 'Штурмовая винтовка' },
      desc: { en: 'Bursts at the nearest target. Chips rock too.', ru: 'Очереди по ближайшей цели. Крошит и породу.' },
      up: { en: ['', 'Faster', '+1 barrel', '+Damage', '+1 barrel'], ru: ['', 'быстрее', '+1 ствол', '+урон', '+1 ствол'] },
      lv: (l) => ({ cd: [0.55, 0.42, 0.42, 0.38, 0.38][l - 1], dmg: [9, 9, 9, 13, 13][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    flame: { icon: 'flame', name: { en: 'Flamethrower', ru: 'Огнемёт' },
      desc: { en: 'A cone of burning fuel in front of you.', ru: 'Конус горящего топлива перед вами.' },
      up: { en: ['', '+Range', '+Damage', 'Wider', '+Damage'], ru: ['', '+дальность', '+урон', 'шире', '+урон'] },
      lv: (l) => ({ cd: 0.12, dmg: [3, 3, 4.5, 4.5, 6.5][l - 1], range: [95, 120, 120, 130, 140][l - 1], arc: [0.45, 0.45, 0.5, 0.7, 0.75][l - 1] }) },
    wisp: { icon: 'wisp', name: { en: 'Escort Drones', ru: 'Дроны сопровождения' },
      desc: { en: 'Small drones orbit you and shoot nearby foes.', ru: 'Малые дроны кружат рядом и стреляют по врагам.' },
      up: { en: ['', '+1 drone', '+Damage', '+1 drone', '+1 drone'], ru: ['', '+1 дрон', '+урон', '+1 дрон', '+1 дрон'] },
      lv: (l) => ({ count: [2, 3, 3, 4, 5][l - 1], dmg: [9, 9, 14, 14, 16][l - 1], radius: 68 + l * 4 }) },
    dyna: { icon: 'dyna', name: { en: 'Frag Grenades', ru: 'Осколочные гранаты' },
      desc: { en: 'Heavy blast. Breaks rock and frees ore.', ru: 'Мощный взрыв. Рушит породу и вскрывает руду.' },
      up: { en: ['', '+Blast', '+1 grenade', '+Damage', '+1 grenade'], ru: ['', '+радиус', '+1 граната', '+урон', '+1 граната'] },
      lv: (l) => ({ cd: 3.1, dmg: [40, 48, 48, 70, 70][l - 1], radius: [62, 76, 76, 84, 90][l - 1], count: [1, 1, 2, 2, 3][l - 1] }) },
    quake: { icon: 'quake', name: { en: 'Shock Pulse', ru: 'Ударный импульс' },
      desc: { en: 'A pulse from your suit hurts and shoves foes back.', ru: 'Импульс брони ранит и отбрасывает врагов.' },
      up: { en: ['', '+Damage', '+Range', 'Faster', '+Damage'], ru: ['', '+урон', '+радиус', 'чаще', '+урон'] },
      lv: (l) => ({ cd: [3.8, 3.8, 3.8, 2.9, 2.9][l - 1], dmg: [18, 27, 27, 27, 40][l - 1], radius: [105, 105, 135, 135, 145][l - 1] }) },
    bolt: { icon: 'bolt', name: { en: 'Arc Rifle', ru: 'Дуговая винтовка' },
      desc: { en: 'An electric arc jumps from foe to foe.', ru: 'Электрическая дуга перескакивает между врагами.' },
      up: { en: ['', '+1 jump', '+Damage', '+1 jump', 'Faster'], ru: ['', '+1 прыжок', '+урон', '+1 прыжок', 'чаще'] },
      lv: (l) => ({ cd: [1.9, 1.9, 1.9, 1.9, 1.4][l - 1], dmg: [16, 16, 24, 24, 26][l - 1], jumps: [3, 4, 4, 6, 6][l - 1] }) },
    spikes: { icon: 'spikes', name: { en: 'Proximity Mines', ru: 'Мины' },
      desc: { en: 'Drops mines behind you that shred foes.', ru: 'Оставляет за спиной мины, которые рвут врагов.' },
      up: { en: ['', '+Damage', 'Bigger', '+Damage', 'Last longer'], ru: ['', '+урон', 'крупнее', '+урон', 'дольше'] },
      lv: (l) => ({ cd: 0.7, dmg: [8, 12, 12, 17, 18][l - 1], radius: [26, 26, 34, 34, 38][l - 1], life: [4, 4, 4, 4, 6.5][l - 1] }) },
  };

  const PERKS = {
    beard: { base: 20, fx: { en: '+{v}% max health', ru: '+{v}% здоровья' }, icon: 'beard', name: { en: 'Combat Stims', ru: 'Стимуляторы' }, desc: { en: '+20% max health, heals a bit.', ru: '+20% здоровья, немного лечит.' } },
    boots: { base: 8, fx: { en: '+{v}% move speed', ru: '+{v}% к скорости' }, icon: 'boots', name: { en: 'Light Boots', ru: 'Лёгкие ботинки' }, desc: { en: '+8% move speed.', ru: '+8% к скорости.' } },
    hone: { base: 25, fx: { en: '+{v}% rock breaking', ru: '+{v}% к пробитию породы' }, icon: 'hone', name: { en: 'Breaching Charges', ru: 'Подрывные заряды' }, desc: { en: 'Break rock 25% faster.', ru: 'Порода рушится на 25% быстрее.' } },
    magnet: { base: 30, fx: { en: '+{v}% pickup range', ru: '+{v}% к радиусу сбора' }, icon: 'magnet', name: { en: 'Scanner', ru: 'Сканер' }, desc: { en: '+30% pickup range.', ru: '+30% к радиусу сбора.' } },
    might: { base: 12, fx: { en: '+{v}% damage', ru: '+{v}% к урону' }, icon: 'might', name: { en: 'AP Rounds', ru: 'Бронебойные патроны' }, desc: { en: '+12% damage.', ru: '+12% к урону.' } },
    gear: { base: 8, fx: { en: 'Weapons fire {v}% more often', ru: 'Оружие бьёт на {v}% чаще' }, icon: 'gear', name: { en: 'Fast Reload', ru: 'Быстрая перезарядка' }, desc: { en: 'Weapons fire 8% more often.', ru: 'Оружие срабатывает на 8% чаще.' } },
    regen: { base: 0.6, fx: { en: 'Regain {v} health per second', ru: '+{v} здоровья в секунду' }, icon: 'regen', name: { en: 'Nanomeds', ru: 'Наноаптечка' }, desc: { en: 'Slowly regain health.', ru: 'Здоровье понемногу восстанавливается.' } },
    crit: { base: 8, fx: { en: '+{v}% chance of a triple hit', ru: '+{v}% шанс тройного удара' }, icon: 'crit', name: { en: 'Laser Sight', ru: 'Лазерный прицел' }, desc: { en: 'Some hits deal triple damage.', ru: 'Иногда удар наносит тройной урон.' } },
    armor: { base: 7, fx: { en: '-{v}% damage taken', ru: '-{v}% входящего урона' }, icon: 'armor', name: { en: 'Ceramic Plates', ru: 'Керамическая броня' }, desc: { en: 'Take less damage.', ru: 'Получаете меньше урона.' } },
    greed: { base: 15, fx: { en: '+{v}% credits', ru: '+{v}% кредитов' }, icon: 'greed', name: { en: 'Salvage', ru: 'Трофеи' }, desc: { en: '+15% credits.', ru: '+15% кредитов.' } },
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
    pick: { en: 'Hunter-Killer', ru: 'Охотник-убийца' }, rivet: { en: 'Marksman Kit', ru: 'Снайперский обвес' },
    flame: { en: 'Napalm', ru: 'Напалм' }, wisp: { en: 'Drone Swarm', ru: 'Рой дронов' },
    dyna: { en: 'Thermobaric', ru: 'Термобарика' }, quake: { en: 'Overcharge', ru: 'Перегрузка' },
    bolt: { en: 'Tesla Storm', ru: 'Тесла-шторм' }, spikes: { en: 'Minefield', ru: 'Минное поле' },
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

  // Armory: permanent upgrades bought with credits between runs.
  const FORGE = [
    { id: 'hp', max: 5, base: 40, icon: 'beard', name: { en: 'Body Armor', ru: 'Бронежилет' }, desc: { en: '+15 max health', ru: '+15 к здоровью' } },
    { id: 'might', max: 5, base: 60, icon: 'might', name: { en: 'Better Ammo', ru: 'Лучшие патроны' }, desc: { en: '+6% damage', ru: '+6% к урону' } },
    { id: 'pick', max: 5, base: 40, icon: 'hone', name: { en: 'Demo Training', ru: 'Подрывное дело' }, desc: { en: '+12% rock breaking', ru: '+12% к пробитию породы' } },
    { id: 'boots', max: 5, base: 50, icon: 'boots', name: { en: 'Exo Legs', ru: 'Экзо-приводы' }, desc: { en: '+4% move speed', ru: '+4% к скорости' } },
    { id: 'magnet', max: 5, base: 30, icon: 'magnet', name: { en: 'Long-range Scanner', ru: 'Дальний сканер' }, desc: { en: '+10% pickup range', ru: '+10% к радиусу сбора' } },
    { id: 'greed', max: 5, base: 80, icon: 'greed', name: { en: 'Contracts', ru: 'Контракты' }, desc: { en: '+10% credits', ru: '+10% кредитов' } },
    { id: 'reroll', max: 3, base: 120, icon: 'reroll', name: { en: 'Intel', ru: 'Разведданные' }, desc: { en: '+1 reroll per run', ru: '+1 перебор в забеге' } },
  ];
  function forgeCost(f, lvl) { return Math.round(f.base * Math.pow(lvl + 1, 1.6) / 5) * 5; }

  const TEXT = {
    en: {
      tag: 'Hold the line. Clear the hive.', play: 'Deploy', forge: 'Armory', dwarves: 'Squad', depth: 'Sector', locked: 'Locked',
      settings: 'Settings', sound: 'Sound', on: 'On', off: 'Off', language: 'Language', privacy: 'Privacy policy', adsPrivacy: 'Ad privacy choices',
      removeAds: 'Remove ads', restore: 'Restore purchases', adsRemoved: 'Ads removed. Thank you!', close: 'Close',
      level: 'Lv', levelUp: 'Rank up!', chooseOne: 'Choose one', reroll: 'Reroll', newItem: 'New', heal: 'Field Medkit', healDesc: 'Heal 40 and get 15 credits.',
      paused: 'Paused', resume: 'Resume', quit: 'Abort mission', bossWarn: 'The Hive Matriarch is awake!', boss: 'Hive Matriarch',
      swarm: 'Swarm incoming!', chest: 'Supply crate!', victory: 'Sector cleared', defeat: 'Operator down', time: 'Time', kills: 'Kills', goldGot: 'Credits',
      double: 'Double credits', watch: 'Watch ad', cont: 'Continue', revive: 'Get back in the fight?', reviveBtn: 'Revive', giveUp: 'No thanks',
      buy: 'Buy', owned: 'Owned', select: 'Select', selected: 'Selected', max: 'Max', unlockDepth: 'New sector unlocked',
      howto: 'Drag anywhere to move. Walk into rock to breach it. Your operator aims and fires on their own. Hold each layer until the extraction lift arrives, then get to it. Destroy hive eggs for a bonus.', tutorialOk: 'Understood',
      mastery: 'Mastery', masteryDesc: 'x1.4 damage and fires 20% more often.', moreCards: 'More cards', maxed: 'Max',
      layer: 'Layer', liftArrived: 'Extraction lift is here. Move!', liftLeft: 'The lift left without you…', boarding: 'Hold position…',
      objDone: 'Hive eggs destroyed. Bonus!', supply: 'Supply drop!', elite: 'Elite', layerTitle: 'Layer', descend: 'Descending…',
      cavein: 'Cave-in! Watch the ceiling!', goldrush: 'Salvage cache! Grab it fast!', dark: 'Power failure!', horde: 'Swarm incoming!', hunt: 'Elites are hunting you!',
      weapons: 'Weapons', perks: 'Gear', best: 'Best', noVideo: 'No video right now. Try again later.', bonus: 'Mission bonus',
    },
    ru: {
      tag: 'Держи рубеж. Выжги улей.', play: 'В бой', forge: 'Арсенал', dwarves: 'Отряд', depth: 'Сектор', locked: 'Закрыто',
      settings: 'Настройки', sound: 'Звук', on: 'Вкл', off: 'Выкл', language: 'Язык', privacy: 'Политика конфиденциальности', adsPrivacy: 'Настройки рекламы',
      removeAds: 'Убрать рекламу', restore: 'Восстановить покупки', adsRemoved: 'Реклама отключена. Спасибо!', close: 'Закрыть',
      level: 'Ур', levelUp: 'Новое звание!', chooseOne: 'Выберите одно', reroll: 'Перебор', newItem: 'Новое', heal: 'Полевая аптечка', healDesc: 'Лечит 40 и даёт 15 кредитов.',
      paused: 'Пауза', resume: 'Продолжить', quit: 'Прервать задание', bossWarn: 'Матриарх улья проснулась!', boss: 'Матриарх улья',
      swarm: 'Идёт рой!', chest: 'Ящик снабжения!', victory: 'Сектор зачищен', defeat: 'Боец ранен', time: 'Время', kills: 'Убито', goldGot: 'Кредиты',
      double: 'Удвоить кредиты', watch: 'Реклама', cont: 'Дальше', revive: 'Вернуться в бой?', reviveBtn: 'Подняться', giveUp: 'Нет, спасибо',
      buy: 'Купить', owned: 'Есть', select: 'Выбрать', selected: 'Выбран', max: 'Макс', unlockDepth: 'Открыт новый сектор',
      howto: 'Ведите пальцем в любом месте, чтобы двигаться. Идите в породу, чтобы пробить её. Боец целится и стреляет сам. Держитесь на ярусе, пока не прибудет лифт эвакуации, и бегите к нему. Уничтожайте яйца улья ради бонуса.', tutorialOk: 'Понял',
      mastery: 'Мастерство', masteryDesc: 'Урон x1.4 и стреляет на 20% чаще.', moreCards: 'Ещё карты', maxed: 'Макс',
      layer: 'Ярус', liftArrived: 'Лифт эвакуации прибыл. Бегом!', liftLeft: 'Лифт ушёл без вас…', boarding: 'Держите позицию…',
      objDone: 'Яйца улья уничтожены. Бонус!', supply: 'Сброс снабжения!', elite: 'Элита', layerTitle: 'Ярус', descend: 'Спуск…',
      cavein: 'Обвал! Берегись свода!', goldrush: 'Тайник с трофеями! Хватай скорее!', dark: 'Отказ питания!', horde: 'Идёт рой!', hunt: 'На вас охотится элита!',
      weapons: 'Оружие', perks: 'Снаряжение', best: 'Рекорд', noVideo: 'Видео сейчас нет. Попробуйте позже.', bonus: 'Бонус за задание',
    },
  };

  root.GD_DATA = { RARITY, MASTERY, DEPTHS, DWARVES, WEAPONS, PERKS, ENEMIES, FORGE, forgeCost, TEXT, RUN_TIME: 360 };
})(this);

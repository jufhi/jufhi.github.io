/* Depth guardians. Sprite canvases are created lazily and never stored in a run. */
(function (root) {
  'use strict';
  // Palette: outline, shadow, midtone, light, highlight, energy.
  const roster = [
    ['Глиноклык', 'Claymaw', '2b151a 72312b b95a32 f19443 ffd888 98ff67', ['fan', 'brood'], 'quake'],
    ['Хрусторог', 'Frosthorn', '101c3b 273b70 477cc5 70d5fc e5ffff 67ffff', ['lance', 'fan'], 'fork'],
    ['Шляпник', 'Sporecap', '19202a 304736 639637 9ddb47 fcffa6 61ffc4', ['bloom', 'brood'], 'nova'],
    ['Лавовая клешня', 'Cinderclaw', '291422 572639 a1372e fc632b ffdf6b ffac27', ['quake', 'fan'], 'lance'],
    ['Око призмы', 'Prism Eye', '201338 45275f 9154ca d37bff ffcfff 5dffff', ['fork', 'lance'], 'nova'],
    ['Кровокрыл', 'Bloodwing', '1c1025 4b193d a22a51 f14a56 ffbbb0 ff7295', ['nova', 'brood'], 'bloom'],
    ['Хозяин омута', 'Undertow', '0c202d 164751 148981 40dbae beffea 68f9ff', ['surge', 'fan'], 'fork'],
    ['Железный страж', 'Iron Warden', '221924 493a47 896054 d89964 ffe698 ff923e', ['hammer', 'lance'], 'quake'],
    ['Споровый маг', 'Spore Magus', '19142b 433260 785087 ce75bf ffe2bd c5ff63', ['brood', 'bloom'], 'surge'],
    ['Грозовая сова', 'Storm Owl', '101431 273674 4a69c9 859fff d2faff ffe057', ['cross', 'lance'], 'fork'],
    ['Обсидиановый волк', 'Obsidian Wolf', '180f23 322442 604266 a670a7 fdaddc ff458a', ['claw', 'nova'], 'brood'],
    ['Кузнец бездны', 'Abyss Smith', '251523 502333 9c4439 e5893a ffe596 ffd042', ['hammer', 'fork', 'surge'], 'cross'],
  ].map(([ru, en, colors, cycle, rage]) => ({ ru, en, colors: colors.split(' ').map(x => '#' + x), cycle, rage }));
  const moves = {
    fan: ['Залп', 'Volley', 'Уходите между лучами', 'Dodge between the rays'],
    nova: ['Вспышка', 'Burst', 'Отойдите и пройдите между лучами', 'Back away and dodge between rays'],
    lance: ['Луч', 'Beam', 'Шагните в сторону от луча', 'Sidestep the beam'],
    fork: ['Вилка', 'Fork', 'Переждите удар между лучами', 'Stay in the gap between beams'],
    claw: ['Когти', 'Claws', 'Выходите из полос удара', 'Escape the claw marks'],
    cross: ['Разряд', 'Bolt', 'Сойдите с линий молнии', 'Step off the lightning lines'],
    quake: ['Обвал', 'Quake', 'Выходите из круга', 'Move out of the circle'],
    bloom: ['Споры', 'Spores', 'Держитесь вне кругов спор', 'Avoid the spore circles'],
    surge: ['Волна', 'Tide', 'Выйдите из ряда кругов', 'Leave the row of circles'],
    hammer: ['Молот', 'Hammer', 'Уйдите из-под молота', 'Escape the hammer strike'],
    brood: ['Призыв', 'Call', 'Отойдите от мест призыва', 'Keep clear of the summons'],
  };
  function get(depth) { return roster[depth - 1] || roster[0]; }
  function name(depth, lang) { return lang === 'ru' ? get(depth).ru : get(depth).en; }
  function label(move, lang, hint) { return moves[move][(hint ? 2 : 0) + (lang === 'ru' ? 0 : 1)]; }

  // One art pixel = two world units. Integer scanlines keep diagonal facets crisp.
  const cache = new Map();
  function sprite(depth, frame = 0) {
    const f = frame & 1, key = depth * 2 + f;
    if (cache.has(key)) return cache.get(key);
    const img = document.createElement('canvas');
    img.width = img.height = 48; img.ox = img.oy = 48;
    const g = img.getContext('2d');
    const [ink, low, mid, high, shine, spark] = get(depth).colors;
    const ivory = '#ffe9bf', bone = '#c88666', white = '#fffbe2';
    g.translate(24, 24);
    function rect(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    function poly(col, ...xy) {
      const ys = xy.filter((_, i) => i & 1);
      for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
        const row = [];
        for (let i = 0, j = xy.length - 2; i < xy.length; j = i, i += 2) {
          const a = xy[i + 1], b = xy[j + 1];
          if ((a > y) !== (b > y)) row.push(Math.round(xy[i] + (xy[j] - xy[i]) * (y + .5 - a) / (b - a)));
        }
        row.sort((a, b) => a - b);
        for (let i = 0; i < row.length; i += 2) rect(col, row[i], y, row[i + 1] - row[i], 1);
      }
    }
    function oval(col, x, y, rx, ry) {
      for (let i = -ry; i < ry; i++) {
        const r = Math.round(rx * Math.sqrt(1 - ((i + .5) / ry) ** 2));
        rect(col, x - r, y + i, r * 2, 1);
      }
    }
    function pair(paint) { paint(); g.save(); g.scale(-1, 1); paint(); g.restore(); }
    function plate(x, y, w, h) {
      oval(ink, x, y, w, h); oval(low, x, y - 1, w - 1, h - 1);
      oval(mid, x, y - 2, w - 2, h - 3); rect(high, x - 2, y - h + 1, 4, 2);
    }
    function gem(x, y, w, h, color) {
      poly(ink, x,y-h-2, x+w+1,y, x,y+h+2, x-w-1,y);
      poly(color, x,y-h, x+w,y, x,y+h, x-w,y);
      poly(white, x,y-h, x,y+1, x-w+1,y);
    }
    function eyes(x, y, color) {
      pair(() => {
        poly(ink, x-1,y, x+7,y-3, x+5,y+3, x-1,y+4);
        rect(color, x,y+1, 4,2); rect(color, x+3,y, 2,2); rect(white, x+1,y+1, 2,1);
      });
    }
    function horn(x, y) {
      poly(ink, x,y, x+7,y-6, x+10,y-13, x+11,y-3, x+9,y+2, x+4,y+6);
      poly(bone, x+2,y, x+8,y-6, x+10,y-11, x+9,y-1, x+5,y+4);
      poly(ivory, x+2,y, x+8,y-6, x+10,y-11, x+8,y-2, x+4,y+2);
    }
    if (depth === 1) { // Burrowing scarab, heavy split shell and snapping mandibles.
      pair(() => {
        for (let k = 0; k < 3; k++) {
          const y = k * 7 - 6, x = 20 - ((k + f) % 2) * 2;
          poly(ink, 6,y, x-2,y-3, x+1,y, x,y+8, x-4,y+3, 6,y+5);
          poly(mid, 9,y, x-2,y-2, x,y+4, x-4,y+1, 9,y+3);
          rect(high, x-4,y-2, 3,2);
        }
      });
      plate(0,-4,16,14);
      pair(() => {
        poly(high, 1,-16, 9,-14, 14,-8, 7,-11, 1,-10); rect(shine, 3,-15, 4,2);
        horn(7, -5);
      });
      plate(0,3+f,13,11);
      rect(ink,-9,7+f,18,5); rect('#e74046',-4,10+f,8,2);
      pair(() => {
        poly(ink, 5,7, 13,5, 12,15, 6,19, 1,18, 6,13);
        poly(bone, 7,8, 12,7, 10,14, 3+f,18, 8,12);
        poly(ivory, 7,8, 11,7, 9,13, 3+f,18, 8,12);
        rect(ivory,2,7+f,2,2);
      });
      eyes(3,2+f,spark); gem(0,-5+f,3,4,shine);
    } else if (depth === 2 || depth === 11) { // Stag antlers or obsidian quills.
      const wolf = depth === 11;
      pair(() => {
        if (wolf) {
          poly(ink, 3,-7, 14,-20, 15,-5, 21,-10, 17,3, 21,2, 15,11, 17,16, 3,12);
          poly(mid, 7,-8, 13,-17, 13,-4, 19,-8, 14,5, 19,4, 12,12, 4,10);
          poly(high, 6,1, 18,-7, 11,1, 18,4, 12,7);
        } else {
          poly(ink, 4,-6, 5,-19, 10,-10, 13,-22, 16,-11, 21,-17, 20,-5, 10,1);
          poly(high, 5,-7, 6,-16, 10,-8, 13,-20, 15,-8, 20,-15, 18,-6, 9,-1);
          poly(shine, 12,-12, 13,-20, 14,-11, 18,-12, 13,-6);
          plate(11,8+f,6,8);
        }
      });
      poly(ink, -12,-8, 0,-14, 12,-8, 13,6, 0,19, -13,6);
      pair(() => {
        poly(mid, 0,-12, 11,-6, 10,6, 0,16); poly(high, 0,-10, 10,-6, 4,-5, 0,4);
        poly(low, 3,5, 12,2, 5,12);
        if (wolf) poly(ivory, 3,9, 8,9, 5,17-f);
      });
      eyes(3,-2+f,spark); gem(0,-7,3,4,spark);
      oval(ink,0,7+f,5,3); rect(high,-2,5+f,4,1);
    } else if (depth === 3 || depth === 9) { // Broad spotted cap or a crown of spore lanterns.
      const magus = depth === 9;
      pair(() => {
        poly(ink, 1,-4, 10,-2, 17,16+f, 9,12, 7,20, 3,16, 0,20, 0,-4);
        poly(magus ? low : bone, 0,-2, 8,0, 14,13+f, 8,10, 7,17, 3,12, 0,17);
        poly(magus ? high : ivory, 1,3, 4,5, 6,14, 3,10);
        if (magus) {
          poly(ink, 4,-1, 9,-20, 12,-10, 19,-14, 14,1);
          plate(10,-14+f,5,6); oval(spark,10,-15+f,2,3);
          plate(16,-7-f,5,5); oval(spark,16,-8-f,2,2);
          gem(16,8-f,4,6,spark);
        }
      });
      oval(ink,0,2,10,8);
      const w = magus ? 12 : 20;
      oval(ink,0,-4+f,w,magus ? 16 : 13);
      oval(mid,0,-5+f,w-1,magus ? 14 : 11);
      oval(high,0,-10+f,w-5,6);
      oval(low,0,0+f,w-1,5); oval(ink,0,1+f,w-3,3);
      pair(() => {
        for (let i=4; i<w-2; i+=4) rect(shine,i,1+f,2,2);
        if (!magus) { oval(shine,8,-10+f,4,3); oval(shine,14,-6+f,2,2); }
      });
      gem(0,-9+f,4,5,spark); eyes(2,4+f,spark);
    } else if (depth === 4 || depth === 8 || depth === 12) { // Pincers, pistons, smith's hammer.
      const smith = depth === 12;
      pair(() => {
        plate(7,12+f,6,6); rect(ink,3,15+f,11,3); rect(high,5,15+f,6,1);
        if (depth === 4) {
          poly(ink, 8,6, 15,10, 22,3, 21,-12-f, 17,-3, 11,-9, 12,1);
          poly(mid, 10,5, 15,8, 21,2, 20,-8-f, 18,0, 12,-7, 14,1);
          poly(high, 12,4, 20,-3, 18,4, 11,6);
        } else {
          rect(ink,10,-7,10,20); rect(mid,11,-5,8,16); rect(high,13,-5,2,15);
          plate(14,-3,7,7); rect(shine,14,-6,3,2);
          if (smith) horn(5,-8);
          else for (let i=3; i<=10; i+=3) rect(ink,11,i,8,1);
        }
      });
      plate(0,4,12,12);
      if (depth === 8) {
        rect(ink,-8,-17,16,16); rect(mid,-7,-16,14,14); rect(shine,-6,-15,12,2);
        rect(ink,-7,-11,14,6); rect(spark,-4+2*f,-10,6,4); rect(white,-3+2*f,-9,3,2);
      } else {
        plate(0,-6,10,9); eyes(2,-7+f,spark); gem(0,-12,3,4,shine);
      }
      rect(ink,-7,1,14,10);
      for (let i=-5; i<=5; i+=5) { rect(high,i-1,2,3,8); rect(shine,i-1,5-f,3,4+f); }
      if (smith) {
        rect(ink,-18,-8,4,23); rect(bone,-17,-6,2,20);
        rect(ink,-22,-15+f,13,12); rect(low,-21,-14+f,11,10);
        rect(shine,-21,-14+f,11,2); rect(high,-20,-12+f,2,7);
        gem(-15,-9+f,3,3,shine); plate(-16,8,5,5);
        poly(ink, -8,1, 0,6, 8,1, 6,13, 0,20, -6,13);
        poly(high, -6,4, 0,9, 6,4, 3,13, 0,17, -3,13);
      }
    } else if (depth === 5) {
      pair(() => {
        gem(14,-8-f,5,8,high); gem(16,6+f,4,7,mid); gem(8,12+f,3,5,high);
      });
      gem(0,0,15,20,mid); gem(0,-9,5,9,shine);
      oval(ink,0,0,14,9); oval(shine,0,0,11,6); oval(spark,0,0,7,6);
      oval(ink,f,0,3,6); rect(white,-4,-4,3,2); rect(white,-2,-2,2,2);
      gem(0,13+f,4,6,spark);
    } else if (depth === 7) {
      pair(() => {
        for (let i=0;i<3;i++) {
          const x = i*5, y = 15-3*i+f;
          poly(ink,x,0, x+5,-2, x+7,y-1, x+11,y-6, x+10,y+1, x+4,y+5);
          poly(mid,x+2,1, x+4,0, x+6,y+1, x+10,y-4, x+9,y, x+5,y+3);
          rect(spark,x+5,y,2,2);
        }
      });
      plate(0,-4,15,13);
      pair(() => {
        poly(ink, 2,-9, 10,-20, 13,-11, 17,-16, 15,-7, 21,-9, 14,1, 5,-4);
        poly(high, 4,-9, 10,-17, 11,-8, 15,-12, 14,-5, 18,-7, 13,-2);
      });
      eyes(4,-3+f,shine); gem(0,-10+f,3,5,spark); gem(0,5+f,3,4,ivory);
    } else { // Bloodwing and Storm Owl.
      const owl = depth === 10;
      pair(() => {
        const y = -16+5*f;
        poly(ink, 5,-3, 16,y+1, 22,y, 21,6, 17,3, 14,10, 8,6, 4,14);
        poly(mid, 7,0, 17,y+3, 21,y+1, 20,3, 17,0, 14,7, 9,4);
        poly(high, 8,0, 17,y+2, 21,y+1, 15,y+8);
        if (owl) for (let k=0; k<3; k++) poly(shine,10+k*3,0,14+k*3,-5,12+k*3,5+k);
        else poly(low, 10,-1, 17,y+5, 15,4);
      });
      plate(0,5,10,12); plate(0,-5+f,12,10);
      pair(() => {
        poly(ink, 2,-10+f, 13,-18+f, 10,-5+f);
        poly(high, 4,-10+f, 11,-15+f, 9,-6+f);
        if (owl) {
          oval(ink,5,-4+f,6,6); oval(spark,5,-4+f,4,4);
          oval(ink,5,-4+f,2,3); rect(white,4,-6+f,2,2);
        } else poly(ivory, 2,0, 6,0, 3,6);
      });
      if (!owl) eyes(2,-6+f,shine);
      else poly(spark,-3,0,3,0,0,5);
      gem(0,9+f,5,6,spark);
    }
    // A dark outer edge stays legible on bright ore, a coloured rim on black stone.
    const base = document.createElement('canvas');
    base.width = base.height = 48;
    const mask = base.getContext('2d');
    mask.drawImage(img,0,0);
    g.setTransform(1,0,0,1,0,0);
    for (const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]) g.drawImage(base,x,y);
    g.globalCompositeOperation = 'source-in'; rect(high,0,0,48,48);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(base,0,0);
    mask.globalCompositeOperation = 'source-in'; mask.fillStyle = '#fff'; mask.fillRect(0,0,48,48);
    img.white = base;
    cache.set(key,img);
    return img;
  }
  // Freeze the aim AND the wall-clipped endpoints. Both drawing and damage
  // read this plain object, including after loading a mid-cast snapshot.
  function prepare(depth, boss, player, wallHit) {
    const spec = get(depth);
    const cycle = boss.rage ? spec.cycle.concat(spec.rage) : spec.cycle;
    const move = cycle[(boss.turn || 0) % cycle.length];
    const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
    const duration = (depth < 4 ? 1.25 : 1.05) + (move === 'hammer' || move === 'cross' ? .25 : 0);
    const cast = { move, duration, left: duration, lines: [], disks: [] };
    const ray = (origin, a, r, length, shot = false) => {
      const dx = Math.cos(a), dy = Math.sin(a), {x, y} = origin;
      const end = { x: x + dx * length, y: y + dy * length };
      const stop = wallHit(x, y, end.x, end.y, shot ? 4 : 0) || end;
      cast.lines.push({ x, y, x2: stop.x, y2: stop.y, dx, dy, r, shot });
    };
    const disk = (origin, a, dist, r) => {
      const x = origin.x + Math.cos(a) * dist, y = origin.y + Math.sin(a) * dist;
      if (!wallHit(origin.x, origin.y, x, y)) cast.disks.push({x, y, r});
    };
    switch (move) {
      case 'fan':
        for (let i = -1; i <= 1; i++) ray(boss, angle + i * .60, 5, 270, true);
        break;
      case 'nova':
        for (let i = 0; i < 8; i++) ray(boss, angle + i * Math.PI / 4, 5, 240, true);
        break;
      case 'lance': ray(boss, angle, 18, 285); break;
      case 'fork':
      case 'claw':
        for (let i = -1; i <= 1; i++) if (i || move === 'claw') ray(boss, angle + i * .64, 13, 240);
        break;
      case 'cross':
        for (let i = 0; i < 4; i++) ray(player, i * Math.PI / 2, 14, 135);
        break;
      case 'brood':
        cast.minion = depth === 9 ? 'shroom' : depth === 11 ? 'tusk' : depth === 6 ? 'bat' : 'mite';
        for (const side of [-1, 1]) disk(boss, angle + side * 1.9, 39, 17);
        break;
      case 'bloom':
        disk(player, 0, 0, 32);
        for (let i = 0; i < 3; i++) disk(player, angle + i * Math.PI * 2/3, 84, 24);
        break;
      case 'surge':
        for (const i of [-1, 0, 1]) disk(player, angle + Math.PI/2, i*60, 33);
        break;
      case 'quake': disk(player, 0, 0, 39); break;
      case 'hammer': disk(player, 0, 0, 52); break;
    }
    return cast;
  }

  function telegraph(g, cast, X, Y, ps) {
    const hit = cast.left <= 0;
    const phase = 1 - Math.max(0, cast.left) / cast.duration;
    const edge = hit ? '#fffbd0' : phase > .72 ? '#fff075' : '#ff6738';
    g.save();
    g.lineCap = 'round';
    for (const l of cast.lines) {
      if (hit && l.shot) continue;
      g.beginPath(); g.moveTo(X(l.x),Y(l.y)); g.lineTo(X(l.x2),Y(l.y2));
      g.lineWidth = (l.shot ? 4 : l.r * 2) * ps + 2;
      g.strokeStyle = 'rgba(47,5,20,.62)'; g.stroke();
      g.lineWidth -= 2; g.strokeStyle = hit ? '#ff7138' : 'rgba(255,49,33,.46)'; g.stroke();
      g.strokeStyle = edge; g.lineWidth = hit ? 3 : 1.5;
      if (!hit) { g.setLineDash([4,4]); g.lineDashOffset = -phase * 18; }
      g.stroke(); g.setLineDash([]);
    }
    for (const d of cast.disks) {
      const x = Math.round(X(d.x)), y = Math.round(Y(d.y)), r = d.r * ps;
      g.beginPath(); g.arc(x,y,r,0,Math.PI*2);
      g.fillStyle = hit ? 'rgba(255,198,72,.65)' : 'rgba(253,65,35,.28)'; g.fill();
      g.lineWidth = 3; g.strokeStyle = '#4a1319'; g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = edge; g.stroke();
      g.beginPath(); g.arc(x,y,r-2,-Math.PI/2,2*Math.PI*phase-Math.PI/2);
      g.lineWidth = 2; g.strokeStyle = '#fff4af'; g.stroke();
      g.fillStyle = edge;
      for (let i = -1; i <= 1; i += 2) {
        g.fillRect(x-1,y+i*r-2,2,4); g.fillRect(x+i*r-2,y-1,4,2);
      }
    }
    g.restore();
  }
  function bolt(g, depth, x, y) {
    const colors = get(depth).colors;
    x = Math.round(x); y = Math.round(y);
    g.fillStyle = colors[0]; g.fillRect(x-4,y-2,8,4); g.fillRect(x-2,y-4,4,8);
    g.fillStyle = colors[5]; g.fillRect(x-3,y-2,6,4); g.fillRect(x-2,y-3,4,6);
    g.fillStyle = '#fffdea'; g.fillRect(x-1,y-1,2,2);
  }
  root.GD_BOSSES = { get, name, label, sprite, prepare, telegraph, bolt };
})(window);

/* Painted on the scenery pass only. Props never change the collision map or consume
   run RNG. Art coordinates are native pixels (16 per tile). */
(function (root) {
  'use strict';
  const lamp = [
    '....i....', '...imi...', '..ihhhi..', '.immmmmi.', 'iIIIIIIIi',
    '.ibFFwi.', '.ibFFwi.', '.iwFFwi.', '.ihbbhi.', 'iIIIIIIIi', '..imnni..'
  ];
  const ice = [
    '........f......','.......fh......','......fhb...f..','..f...fhb..fh..',
    '..hb..fhm..hb..','..fhb.fhm.hbm..','..fhbbfhmbhbm..','f..hbmhhbhbm...',
    'hf.bbmhhbhbm..f','bhbbmmmmbbm..hb','.mmbbnmmbbbbhbm','..nmmmmmmbmmnn.'
  ];
  const fungi = [
    '....bbbb.......','...hfbbbb......','..hfbbmhbb.....','.hbbbbbbmbb....',
    '.bbbbmmmmmm....','iinnnhhnnnii...','....whn....hhh.','....whn...hfbbb',
    '..b.whn..ibmmmm','hbmbwhn....wn..','..wnihmn..ihmn.','..nnnnnnnnnnnn.'
  ];
  const lava = [
    '............n..','..........nmn..','....nn..nnmbn..','...nmnnnmbbmn..',
    '..nnmmmbhhbbnn.','..nmbhhfffhbmn.','.nmbhhbbbhhbbmn','nmbbmmnnmmmbmmn',
    'mbmmnn..nnnbmn.','mnn........mn..'
  ];
  const rune = [
    '....nnnnnn....','...ihbbbbbi...','...immnnnmi...','...imnnhnmi...',
    '...imnhfnmi...','...imhnhnmi...','...imnnhnmi...','...imnnhnmi...',
    '...imnnnnmi...','..inmhbbmmni..','.innnnnnnnnni.'
  ];
  const pool = [
    '....mmmbbb.....','..mbbbbbmmmm...','.mbhmmmnnbbbbm.',
    'mmbnnbbbbnhfbbm','mnbbhhhmnnnnmbm','.mbbmmmnbbbbmm.','...mmbbbmmmm...'
  ];
  const cog = [
    '.....mmm.....','..mm.hbm.mm..','.hbbbhbbbbbm.','.mbmnnnnnmbm.',
    '..bnnbbbnnb..','mhbnhmmmhnmbm','hbbnbminbnbbm','mbbnmmmmbnbmm',
    '..bnnmbmnnm..','.mbbmnnnmbbm.','.mmmbbbbbmmm.','..mm.mbm.mm..','.....mmm.....'
  ];
  const anvil = [
    '.........f...','........h....','....f........','.hhhhhhhhhhhh',
    '..bbbbbbbbbbm','...nnmmmmmmmn','......mbbm...','.....nmbbmn..',
    '....nmmmmmmn.','...nnnnnnnnnn'
  ];
  // Primary rock-face details and the edge-light palette of each depth.
  const themes = [
    [lamp,  '#813710','#ee731d','#ffc45c','#fff9bd'],
    [ice,   '#225299','#349ede','#96f2ff','#ecffff'],
    [fungi, '#773d91','#c567ed','#ffacee','#fff8d8'],
    [lava,  '#9d2516','#f34712','#ff9e18','#ffeb6d'],
    [ice,   '#58279b','#aa52e5','#ed97ff','#fcf0ff'],
    [rune,  '#532438','#ae394f','#fc5875','#ffd6a1'],
    [pool,  '#0c4e62','#168c9e','#5debd4','#bafef0'],
    [cog,   '#613b36','#b97344','#ffbb72','#fff0b3'],
    [fungi, '#285978','#28ba90','#b8ec63','#f9ff9f'],
    [rune,  '#3d3c82','#6571dc','#a4deff','#efffff'],
    [ice,   '#4b2458','#933875','#fc7ba4','#fff4bd'],
    [anvil, '#634050','#b55927','#fba33f','#fff696']
  ];
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function stamp([rows, m, b, h, f]) {
    const palette = { i: '#120e1a', I: '#392737', n: '#20162a', w: '#f8cf91', m, b, h, f };
    const s = canvas(rows[0].length,rows.length), g = s.getContext('2d');
    rows.forEach((row,y) => {
      for (let x=0;x<row.length;x++) if (palette[row[x]]) {
        g.fillStyle = palette[row[x]]; g.fillRect(x,y,1,1);
      }
    });
    return s;
  }

  function bloom(color) {
    const s = canvas(64,64), g = s.getContext('2d'), gr = g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,color+'b0'); gr.addColorStop(.36,color+'57');
    gr.addColorStop(.74,color+'13'); gr.addColorStop(1,color+'00');
    g.fillStyle=gr; g.fillRect(0,0,64,64);
    return s;
  }

  // A mine entrance, built once per depth at the same resolution as the actors.
  // The origin is the miner, with 52 pixels of headroom and 20 for the tracks.
  function gate(P, decor, lantern) {
    const s = canvas(124,72), g = s.getContext('2d');
    g.translate(62,52);
    const box = (x,y,w,h,col) => { g.fillStyle=col; g.fillRect(x,y,w,h); };
    const beam = (x,y,w,h) => {
      box(x-1,y-1,w+2,h+3,'#100b18');
      box(x,y,w,h,'#68362c');
      box(x,y,w-2,h-2,'#9b5337');
      box(x,y,w-2,1,'#e29448'); box(x,y,1,h-1,'#c47640');
      for(let j=2;j<h-1;j+=3) {
        const a=(j*13)%(w-3);
        box(x+a,y+j,Math.min(w-a-1,2+j%6),1,'#673124');
      }
    };
    const strap = (x,y,w,h) => {
      box(x-1,y-1,w+2,h+2,'#140f1b');
      box(x,y,w,h,'#414054'); box(x,y,w,1,'#938299');
      box(x+1,y+2,2,2,'#241d33'); box(x+1,y+2,1,1,'#d5c2a9');
      box(x+w-3,y+2,2,2,'#241d33'); box(x+w-3,y+2,1,1,'#d5c2a9');
    };
    // Cut stone surround and receding ribs of the tunnel.
    for(let i=0;i<7;i++) {
      const x=44-Math.max(0,3-i)*4, y=-44+i*8;
      box(-x-1,y-1,x*2+2,10,'#0d0a14');
      for(let j=-x;j<x;j+=13) {
        const w=Math.min(12,x-j);
        box(j,y,w,7,(i+j)%3 ? P.hard : P.stone);
        box(j,y,w-1,1,P.dirt); box(j,y+6,w,1,'#201721');
      }
    }
    box(-32,-32,64,42,'#2b1d2c');
    for(let i=0;i<4;i++) {
      const w=29-i*6, y=-28+i*5;
      box(-w,y,w*2,38-i*6,'#100d1c');
      for (const side of [-1,1]) {
        for(let j=0;j<7;j++) box(side*(w-1-j)-1,y+j,3,4,'#473041');
        box(side*(w-2),y+9,1,26-6*i,'#513244');
        box(side*(w-3),y+10,1,2,P.accent);
      }
    }
    // Rail sleepers and shiny steel recede toward the vanishing point.
    for(let i=0; i<5; i++) {
      const y=[-1,1,4,9,16][i], w=y+10;
      box(-w,y,w*2,i<3?1:3,'#1b1018'); box(-w,y,w*2,1,'#854932');
    }
    for(const side of [-1,1]) {
      for(let j=-6;j<20;j++) {
        const x=side*(4+Math.floor((j+6)*.56));
        box(x-2,j,4,1,'#1b1420'); box(x-1,j,2,1,j<6?'#675366':'#b2a09b');
      }
      const x=side*30;
      beam(x-4,-35,9,44);
      strap(x-5,-22,11,5); strap(x-5,1,11,6);
      for(let i=0;i<12;i++) {
        box(x-side*(5+i)-1,-16-i,3,5,'#281421');
        box(x-side*(5+i),-16-i,2,3,'#b66130');
        box(x-side*(5+i),-16-i,1,1,'#eaa147');
      }
      // Chains, loose rubble, and the local flora at the threshold.
      const drop=side>0?6:9;
      for(let i=0;i<drop;i++) {
        box(side*39-1,-29+i*3,3,2,'#171322');
        box(side*39,-29+i*3,1,3,'#a18264');
      }
      g.drawImage(lantern,side*39-4,-31+drop*3);
      for(let i=0;i<7;i++) {
        const bx=side*(26+(i*11)%28), by=6+i%3*2;
        box(bx-5,by,10,5,'#130e1b'); box(bx-4,by-1,8,4,P.hard); box(bx-2,by-2,5,2,P.stone);
      }
      if(P.id!==1) g.drawImage(decor,side*45-(decor.width>>1),11-decor.height);
    }
    beam(-43,-36,86,7);
    for(const x of [-33,-22,17,28]) strap(x,-36,6,7);
    beam(-10,-40,20,14);
    // A rune carved into the lintel.
    for(let i=-5;i<=5;i++) {
      const w=5-Math.abs(i);
      box(-w-1,-33+i,2*w+3,1,'#261520');
      box(-w,-33+i,1,1,P.accent); box(w,-33+i,1,1,P.accent);
    }
    box(-1,-35,3,5,'#fff1a7');
    return s;
  }

  function create(P) {
    const theme = themes[P.id-1];
    const decor = stamp(theme), lantern = stamp(themes[0]);
    const light = bloom(theme[2]), amber = bloom('#ff8326');
    const oreLights = { crystal:bloom('#bb5cff'), ember:bloom('#ff5322'), gold:bloom('#ffbe39') };
    function shine(g, sprite, x, y, radius, strength) {
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = strength;
      g.drawImage(sprite,x-radius,y-radius,2*radius,2*radius);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }
    function scenery(g, tiles, width, x0, y0, x1, y1, X, Y, glow, t, layer) {
      // Anchor decorations to the surviving rock faces. Downward-facing edges
      // have a small floor shadow, which keeps the silhouettes out of the ore.
      for(let y=y0; y<=y1; y++) for(let x=x0; x<=x1; x++) {
        const i = y*width+x, value = tiles[i];
        if (value>3) continue;
        const seed = Math.imul(i+P.id*733+layer*271,0x9e3779b1) >>> 16;
        const base = tiles[i+width]===0;
        const rim = base || !tiles[i-1] || !tiles[i+1] || !tiles[i-width];
        // Two landmarks flank the landing. Neither obscures the player at spawn.
        const dx=x-width/2, dy=y-tiles.length/width/2;
        const landing = !value && ((dx===-2 && dy===1) || (dx===1 && dy===-3));
        if (!landing && (!value || !rim || seed%9>=2)) continue;
        const torch = landing ? dx<0 : seed%7===0;
        const art = torch ? lantern : decor;
        const px=x*32+16, py=y*32+(base?23:15), sx=Math.round(X(px)), sy=Math.round(Y(py));
        const lum = torch || P.id===1;
        const flicker = Math.sin(t*(lum?7:2)+seed)*.08 + Math.sin(t*12+seed)*.03;
        const half = art.width>>1;
        g.fillStyle='#100a19aa'; g.fillRect(sx-half,sy+5,art.width,2);
        g.drawImage(art,sx-half,sy-(art.height>>1));
        const radius = lum ? 36 : 32;
        shine(g,torch?amber:light,sx,sy,radius,(lum ? .86 : .7)+flicker);
        glow.push([px,py,radius*2]);
        if (lum || P.id===4 || P.id===9) {
          const rise = ((t*.64+seed*.31)%1);
          g.fillStyle=theme[3]; g.globalAlpha=.9*(1-rise);
          g.fillRect(sx+Math.round(3*Math.sin(t*2+seed)),sy-2-Math.floor(18*rise),1,1);
          g.globalAlpha=1;
        }
      }
    }
    function ore(g, id, x, y, t) {
      if(!oreLights[id]) return;
      shine(g,oreLights[id],x,y,id==='gold'?13:23,.47+.09*Math.sin(t*3+x*.2));
    }
    let arch;
    function entrance(g,x,y,t) {
      if (!arch) arch = gate(P,decor,lantern);
      g.drawImage(arch,x-62,y-52);
      for(const side of [-1,1]) {
        const radius = 29+Math.round(2*Math.sin(t*7+side));
        shine(g,amber,x+side*39,y-(side>0?8:0),radius,.95);
        shine(g,light,x+side*45,y+3,22,.42);
      }
      shine(g,light,x,y-33,19,.75);
    }
    return { scenery, ore, entrance };
  }
  root.GD_BIOMES={create};
})(window);

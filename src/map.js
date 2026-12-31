// MAPAS: tocar para andar. Mundo 960x640, janela 512x288.
const WORLD = { w:960, h:640, vw:512, vh:288, cell:16, start:{ x:200, y:470 }, fightEnergy:2, respawnMin:10 };
const MID_NPCS = [
  { id:'seer', x:196, y:300, cls:'seer', look:{ skin:1, sex:1, hair:1, hairColor:4 }, n:L('Vala, a vidente','Vala the seer','Vala, la vidente') },
  { id:'smith', x:92, y:428, cls:'smith', look:{ skin:2, sex:1, hair:2, hairColor:1 }, n:L('Brokka, a ferreira','Brokka the smith','Brokka, la herrera') },
  { id:'vendor', x:312, y:430, cls:'vendor', look:{ skin:0, sex:1, hair:1, hairColor:6 }, n:L('Eir, das poções','Eir the alchemist','Eir, la alquimista') },
];
const MID_SPAWNS = [
  { id:'a', x:470, y:470, lv:1, foes:['slime'] }, { id:'b', x:560, y:380, lv:2, foes:['slime','slime'] }, { id:'c', x:650, y:500, lv:3, foes:['wolf'] },
  { id:'d', x:520, y:250, lv:3, foes:['raven','slime'] }, { id:'e', x:720, y:390, lv:5, foes:['wolf','raven'] }, { id:'f', x:850, y:500, lv:6, foes:['wolf','wolf'] },
  { id:'g', x:690, y:200, lv:5, foes:['worm'] }, { id:'h', x:880, y:300, lv:7, foes:['worm','raven'] },
];
const MID_PLACES = [ { id:'portal', x:200, y:214, hit:[168,140,232,218] }, { id:'cave', x:832, y:176, hit:[768,76,896,184], dungeon:'gnaw' } ];

const ALF_NPCS = [ { id:'elf', x:120, y:420, cls:'elfguide', look:{ skin:0, sex:1, hair:1, hairColor:4 }, n:L('Lyra, a elfa','Lyra the elf','Lyra, la elfa') } ];
const ALF_SPAWNS = [
  { id:'i', x:330, y:500, lv:10, foes:['wisp'] }, { id:'j', x:430, y:380, lv:11, foes:['thorn'] }, { id:'k', x:300, y:250, lv:11, foes:['wisp','wisp'] },
  { id:'l', x:560, y:470, lv:12, foes:['stag'] }, { id:'m', x:600, y:270, lv:13, foes:['darkelf'] }, { id:'n', x:740, y:520, lv:14, foes:['thorn','wisp'] },
  { id:'o', x:840, y:390, lv:15, foes:['stag','darkelf'] }, { id:'p', x:520, y:170, lv:16, foes:['darkelf','thorn'] },
];
const ALF_PLACES = [ { id:'returnPortal', x:160, y:380, hit:[125,335,195,400] }, { id:'thicket', x:832, y:196, hit:[768,96,896,204], dungeon:'thorns' } ];
const ROADS = {
  midgard:[[200,214],[200,380],[210,470],[400,470],[520,420],[640,430],[730,360],[760,250],[832,180]],
  alfheim:[[110,480],[240,460],[380,440],[470,330],[460,250],[600,200],[720,290],[830,200]],
};
function pathDist(x, y, p) {
  let best = 1e9;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); }
  return best;
}
// [desenho, x, y, raio de colisão]
function scatter(seed, fixed, clear, border, kinds) {
  const d = fixed.slice(); let n = seed; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let x = 24; x < 960; x += 46) d.push([border, x, 92 + r() * 24, 14], [border, x + 20, 638 + r() * 8, 14]);
  for (let i = 0; i < 170; i++) { const x = 20 + r() * 920, y = 120 + r() * 500; if (!clear(x, y) && !d.some(o => Math.hypot(o[1] - x, o[2] - y) < 40)) { const k = r(), t = kinds.find(q => k < q[0]); d.push([t[1], x, y, t[2]]); } }
  return d;
}
const near = (x, y, list) => list.some(p => Math.hypot(p.x - x, p.y - y) < 62);
const MID_DECOR = scatter(5, [['house',84,232,46],['smithy',92,398,46],['shop',320,398,46],['tent',132,300,26],['portal',200,206,0],['cave',832,160,0],
    ['stone',764,204,8],['stone',902,204,8],['fence',300,520,18],['fence',340,520,18],['fence',60,520,18],['fence',100,520,18]],
  (x, y) => (x < 396 && y > 130 && y < 560) || (x > 730 && y < 250) || near(x, y, MID_NPCS.concat(MID_SPAWNS, MID_PLACES)) || pathDist(x, y, ROADS.midgard) < 44,
  'pine', [[0.6,'pine',12],[0.85,'oak',14],[1,'rock',14]]).filter(o => !(o[0] === 'pine' && o[1] > 744 && o[1] < 920 && o[2] < 200));
const ALF_DECOR = scatter(17, [['elfhouse',84,372,46],['portal',160,372,0],['thicket',832,180,0],['crystal',752,214,10],['crystal',912,214,10],['stone',190,400,8]],
  (x, y) => (x < 210 && y > 290 && y < 540) || (x > 730 && y < 250) || near(x, y, ALF_NPCS.concat(ALF_SPAWNS, ALF_PLACES)) || pathDist(x, y, ROADS.alfheim) < 44,
  'elftree', [[0.55,'elftree',13],[0.75,'mushroom',11],[0.9,'crystal',10],[1,'rock',14]]).filter(o => !(o[0] === 'elftree' && o[1] > 744 && o[1] < 920 && o[2] > 130 && o[2] < 220));

const COLS = WORLD.w / WORLD.cell, ROWS = WORLD.h / WORLD.cell;
function blockMap(decor) {
  const b = new Uint8Array(COLS * ROWS);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const x = i * 16 + 8, y = j * 16 + 8;
    if (y < 120 || y > 626 || x < 10 || x > 950) b[j * COLS + i] = 1;
    for (const [name, ox, oy, rad] of decor) if (rad) {
      const big = rad > 40; if (big ? Math.abs(x - ox) < rad + 4 && y < oy + 2 && y > oy - 46 : Math.hypot(x - ox, (y - oy + 4) * 1.4) < rad) b[j * COLS + i] = 1;
    }
  }
  return b;
}
const cellOf = (x, y) => Math.max(0, Math.min(ROWS - 1, y / 16 | 0)) * COLS + Math.max(0, Math.min(COLS - 1, x / 16 | 0));
// Caminho mais curto na grade; se o destino for bloqueado, para no ponto alcançável mais próximo.
function findPath(from, to, BLOCKED) {
  const start = cellOf(from.x, from.y), goal = cellOf(to.x, to.y), prev = new Int32Array(COLS * ROWS).fill(-1), q = [start];
  prev[start] = start; let best = start, bestD = 1e9;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % COLS, cy = c / COLS | 0, d = Math.hypot(cx * 16 + 8 - to.x, cy * 16 + 8 - to.y);
    if (d < bestD) { bestD = d; best = c; }
    if (c === goal) break;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const x = cx + dx, y = cy + dy, n = y * COLS + x;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || prev[n] >= 0 || BLOCKED[n] || (dx && dy && (BLOCKED[cy * COLS + x] || BLOCKED[y * COLS + cx]))) continue;
      prev[n] = c; q.push(n);
    }
  }
  const path = [];
  for (let c = best; c !== start; c = prev[c]) path.unshift({ x: (c % COLS) * 16 + 8, y: (c / COLS | 0) * 16 + 8 });
  if (best === goal && !BLOCKED[goal]) path.splice(-1, 1, { x: to.x, y: to.y });
  return path;
}
function paintMidgard(g) {
  let n = 3; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#3f6b38'; g.fillRect(0, 0, 960, 640);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < .5 ? 'rgba(20,50,30,.22)' : 'rgba(150,180,70,.16)'; const x = r() * 960 | 0, y = r() * 640 | 0; g.beginPath(); g.ellipse(x, y, 14 + r() * 34, 8 + r() * 18, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 1700; i++) { const x = r() * 960 | 0, y = r() * 640 | 0; g.fillStyle = '#2b5230'; g.fillRect(x, y, 1, 3); g.fillRect(x + 3, y + 1, 1, 2); g.fillStyle = '#6a9a48'; g.fillRect(x + 1, y - 1, 1, 3); }
  const road = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); ROADS.midgard.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  road(46, '#6e5636'); road(38, '#a8855a');
  g.fillStyle = '#8d8a92'; g.beginPath(); g.ellipse(200, 444, 92, 52, 0, 0, 7); g.fill();
  for (let y = 396; y < 494; y += 10) for (let x = 110; x < 290; x += 16) { const px = x + (y % 20 ? 8 : 0); if (((px - 200) / 88) ** 2 + ((y + 4 - 444) / 48) ** 2 < 1) { g.fillStyle = r() < .5 ? '#a5a2a8' : '#77747e'; g.fillRect(px, y, 13, 7); } }
  for (let i = 0; i < 900; i++) { const x = r() * 960, y = r() * 640; if (pathDist(x, y, ROADS.midgard) < 18) { g.fillStyle = r() < .5 ? '#8a6b45' : '#c4a472'; g.fillRect(x | 0, y | 0, 3, 2); } }
  for (let i = 0; i < 220; i++) { const x = r() * 960 | 0, y = r() * 640 | 0; if (pathDist(x, y, ROADS.midgard) < 30) continue; g.fillStyle = ['#d6405a', '#f2c23a', '#e8e2f5', '#7a8cff'][i % 4]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
}
function paintAlfheim(g) {
  let n = 9; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#2c6a6a'; g.fillRect(0, 0, 960, 640);
  for (let i = 0; i < 260; i++) { g.fillStyle = r() < .5 ? 'rgba(30,20,80,.22)' : 'rgba(150,230,180,.16)'; const x = r() * 960 | 0, y = r() * 640 | 0; g.beginPath(); g.ellipse(x, y, 14 + r() * 34, 8 + r() * 18, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 1500; i++) { const x = r() * 960 | 0, y = r() * 640 | 0; g.fillStyle = '#1f5058'; g.fillRect(x, y, 1, 3); g.fillRect(x + 3, y + 1, 1, 2); g.fillStyle = '#6ac4a0'; g.fillRect(x + 1, y - 1, 1, 3); }
  const road = (w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); ROADS.alfheim.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  road(42, '#6a5a8a'); road(34, '#b4a8cc');
  for (let i = 0; i < 1100; i++) { const x = r() * 960, y = r() * 640; if (pathDist(x, y, ROADS.alfheim) < 16) { g.fillStyle = r() < .5 ? '#8f82ae' : '#d8d0ea'; g.fillRect(x | 0, y | 0, 4, 2); } }
  for (let i = 0; i < 320; i++) { const x = r() * 960 | 0, y = r() * 640 | 0; if (pathDist(x, y, ROADS.alfheim) < 28) continue; g.fillStyle = ['#8fffe0', '#ffd0f5', '#fff6a0', '#b0b8ff'][i % 4]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
}
const REGIONS = {
  midgard:{ n:L('Midgard','Midgard','Midgard'), level:1, npcs:MID_NPCS, spawns:MID_SPAWNS, places:MID_PLACES, decor:MID_DECOR, blocked:blockMap(MID_DECOR), paint:paintMidgard, start:{ x:200, y:470 }, bg:'forest' },
  alfheim:{ n:L('Alfheim','Alfheim','Alfheim'), level:10, npcs:ALF_NPCS, spawns:ALF_SPAWNS, places:ALF_PLACES, decor:ALF_DECOR, blocked:blockMap(ALF_DECOR), paint:paintAlfheim, start:{ x:160, y:470 }, bg:'alf' },
};

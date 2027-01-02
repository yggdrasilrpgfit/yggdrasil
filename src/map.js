// MAPAS: tocar para andar. Quatro reinos de 4320x2880, cada um com 8 regiões (grade 4x2). Janela 512x288.
const WORLD = { w:4320, h:2880, vw:512, vh:288, cell:16, start:{ x:1340, y:2270 }, fightEnergy:1, respawnMin:10 };
const ZONE_W = WORLD.w / 4, ZONE_H = WORLD.h / 2, CHUNK = 512;
// Origem da vila inicial. Também é o deslocamento aplicado às posições salvas no mapa antigo (960x640).
const OLD = { x:1140, y:1800 };
const at = (x, y) => ({ x:OLD.x + x, y:OLD.y + y });

const npc = (id, x, y, cls, look, n) => ({ id, x, y, cls, look, n });
const mob = (id, x, y, lv, ...foes) => ({ id, x, y, lv, foes });
// Lugar clicável: o desenho fica com a base em (x,y) e o herói para 14 px abaixo.
function place(id, prop, x, y, w, h, extra) { return Object.assign({ id, prop, x, y:y + 14, base:y, hit:[x - w / 2, y - h, x + w / 2, y + 14] }, extra); }
const portalTo = (to, x, y, id = 'to_' + to) => place(id, to === 'midgard' ? 'portal' : 'portal_' + to, x, y, 64, 80, { to });
const door = (dungeon, prop, x, y, text, id = dungeon) => place(id, prop, x, y, 128, 96, { dungeon, text });

/* ---------- Conteúdo de cada reino ---------- */
const MID_NPCS = [
  npc('seer', at(196, 0).x, at(0, 300).y, 'seer', { skin:1, sex:1, hair:1, hairColor:4 }, L('Vala, a vidente','Vala the seer','Vala, la vidente')),
  npc('smith', at(92, 0).x, at(0, 428).y, 'smith', { skin:2, sex:1, hair:2, hairColor:1 }, L('Brokka, a ferreira','Brokka the smith','Brokka, la herrera')),
  npc('vendor', at(312, 0).x, at(0, 430).y, 'vendor', { skin:0, sex:1, hair:1, hairColor:6 }, L('Eir, das poções','Eir the alchemist','Eir, la alquimista')),
];
// A ordem de a..e importa: a missão de Freya põe as pistas perto desses pontos.
const MID_SPAWNS = [
  mob('a', 1610, 2270, 1, 'slime'), mob('b', 1720, 2140, 2, 'slime', 'slime'), mob('c', 2420, 2230, 3, 'wolf'),
  mob('d', 1620, 1420, 3, 'raven', 'slime'), mob('e', 2660, 1700, 5, 'wolf', 'raven'), mob('f', 760, 880, 6, 'wolf', 'wolf'),
  mob('g', 3380, 2120, 5, 'worm'), mob('h', 3700, 900, 7, 'worm', 'raven'),
];
/* Um lugar por chefe da raid. A ordem é a mesma de RAIDS (raid.js). (x,y): altar; (mx,my): chefe. */
const RAID_SPOTS = [
  { key:'r_jormun', x:2950, y:1070, mx:3205, my:1120 },
  { key:'r_fenrir', x:800, y:1150, mx:1030, my:1200 },
  { key:'r_surtr', x:2950, y:1780, mx:3180, my:1830 },
  { key:'r_hrae', x:3930, y:1150, mx:4150, my:1200 },
];
const raidSpotNow = (ms = Date.now()) => RAID_SPOTS[Math.round(weekStart(ms) / 6048e5) % RAID_SPOTS.length];
const nearRaid = (x, y, r) => RAID_SPOTS.some(s => Math.hypot(s.x - x, s.y - y) < r || Math.hypot(s.mx - x, s.my - y) < r);
function raidPlace() {
  const s = raidSpotNow(), p = place('raid', 'raidstone', s.x, s.y, 300, 190, { raid:true, boss:s });
  // O toque vale no altar e no chefe.
  p.hit = [Math.min(s.x - 150, s.mx - 100), s.y - 190, Math.max(s.x + 150, s.mx + 100), s.y + 14];
  return p;
}
const MID_PLACES = [
  portalTo('helheim', 3780, 560, 'next'),
  door('roots', 'rootgate', 2430, 1930, L('Raízes grossas formam um arco. A seiva ainda se mexe lá dentro.','Thick roots form an arch. The sap still stirs inside.','Gruesas raíces forman un arco. La savia aún se mueve dentro.')),
  door('gnaw', 'cave', 2860, 560, null, 'cave'),
  raidPlace(),
];
const ALF_NPCS = [ npc('elf', at(120, 0).x, at(0, 420).y, 'elfguide', { skin:0, sex:1, hair:1, hairColor:4 }, L('Lyra, a elfa','Lyra the elf','Lyra, la elfa')) ];
const ALF_SPAWNS = [
  mob('i', 1600, 2260, 10, 'wisp'), mob('j', 2450, 2200, 11, 'thorn'), mob('k', 3300, 2180, 11, 'wisp', 'wisp'), mob('l', 3720, 1500, 12, 'stag'),
  mob('m', 3650, 800, 13, 'darkelf'), mob('n', 2850, 680, 14, 'thorn', 'wisp'), mob('o', 1650, 780, 15, 'stag', 'darkelf'), mob('p', 700, 800, 16, 'darkelf', 'thorn'),
];
const ALF_PLACES = [
  portalTo('helheim', at(160, 0).x, at(0, 366).y, 'back'), portalTo('jotunheim', 3780, 560, 'next'),
  door('thorns', 'thicket', 2560, 560, null, 'thicket'),
];
const HEL_SPAWNS = [
  mob('q', 1700, 2230, 8, 'draugr'), mob('r', 2450, 2150, 9, 'raven', 'raven'), mob('s', 3300, 2200, 10, 'wight'), mob('t', 3700, 1500, 11, 'draugr', 'draugr'),
  mob('u', 2700, 900, 12, 'troll'), mob('v', 760, 900, 13, 'wight', 'draugr'),
];
const HEL_PLACES = [
  portalTo('midgard', 1400, 2150, 'back'), portalTo('alfheim', 3780, 560, 'next'),
  door('barrow', 'barrow', 1640, 600, L('Uma porta de pedra entreaberta. O frio que sai dela não é do vento.','A stone door ajar. The cold coming out is no wind.','Una puerta de piedra entreabierta. El frío que sale no es del viento.')),
];
const JOT_SPAWNS = [
  mob('w', 1720, 2230, 18, 'frost'), mob('x', 2450, 2150, 19, 'raven', 'frost'), mob('y', 3300, 2200, 19, 'troll'), mob('z', 3700, 1500, 20, 'frost', 'frost'),
  mob('aa', 1650, 900, 21, 'wight', 'frost'), mob('bb', 2700, 780, 22, 'troll', 'frost'),
];
const JOT_PLACES = [
  portalTo('alfheim', 1400, 2150, 'back'),
  door('pass', 'passgate', 3780, 560, L('Um desfiladeiro coberto de gelo. Algo enorme respira do outro lado.','An ice-covered gorge. Something huge breathes on the other side.','Un desfiladero cubierto de hielo. Algo enorme respira al otro lado.')),
];

// As Nornas guardam os portais de avanço: avisam o nível recomendado, sem barrar ninguém.
const NORN_LOOK = { skin:0, sex:1, hair:5, hairColor:6 };
const norn = (to, level, name) => Object.assign(npc('norn', 3706, 568, 'norn', NORN_LOOK, L(name + ', a Norna', name + ' the Norn', name + ', la Norna')), { warn:{ to, level } });
MID_NPCS.push(norn('helheim', 8, 'Urd'));
const HEL_NPCS = [norn('alfheim', 10, 'Verdandi')];
ALF_NPCS.push(norn('jotunheim', 18, 'Skuld'));

/* ---------- Regiões: [linha norte: 0..3], [linha sul: 0..3] ---------- */
// base, tufos [escuro, claro], flores, cenário [chance acumulada, desenho, raio], densidade, água [dx, dy, rx, ry] em relação ao centro
const Z = (n, base, tuft, flowers, kinds, density, water = []) => ({ n, base, tuft, flowers, kinds, density, water });
const F1 = ['#d6405a', '#f2c23a', '#e8e2f5', '#7a8cff'], F2 = ['#8fffe0', '#ffd0f5', '#fff6a0', '#b0b8ff'], F3 = ['#b9a7e8', '#7dffb0', '#d8d4c4'], F4 = ['#e8f6ff', '#bfe4ff'];
const ZONES = {
  midgard:[
    Z(L('Floresta Antiga','Ancient Forest','Bosque Antiguo'), '#2f5a32', ['#1f4228','#4f8a42'], ['#d6405a','#e8e2f5'], [[.6,'pine',12],[.92,'oak',14],[1,'rock',14]], .62),
    Z(L('Colinas Rúnicas','Rune Hills','Colinas Rúnicas'), '#5a7a3a', ['#425c2a','#8aaa52'], F1, [[.45,'rock',14],[.65,'stone',9],[1,'oak',14]], .2),
    Z(L('Costa dos Drakkar','Longship Coast','Costa de los Drakkar'), '#8a8a54', ['#6a6a3c','#b4b070'], F1, [[.6,'rock',14],[.85,'reeds',0],[1,'pine',12]], .16, [[300,-520,420,260],[-340,-620,260,170],[505,375,170,105]]),
    Z(L('Montes Cinzentos','Grey Mountains','Montes Grises'), '#5c6458', ['#454c42','#808a76'], ['#e8e2f5'], [[.5,'boulder',22],[.75,'rock',14],[1,'pine',12]], .38),
    Z(L('Bosque das Bétulas','Birch Wood','Bosque de Abedules'), '#4a7a40', ['#36602f','#7aae58'], F1, [[.75,'birch',11],[.9,'oak',14],[1,'rock',14]], .42),
    Z(L('Vila de Midgard','Midgard Village','Aldea de Midgard'), '#3f6b38', ['#2b5230','#6a9a48'], F1, [[.6,'pine',12],[.85,'oak',14],[1,'rock',14]], .3),
    Z(L('Campos de Cevada','Barley Fields','Campos de Cebada'), '#8f8a3e', ['#6e6a2c','#d2bc58'], ['#d6405a','#e8e2f5'], [[.7,'wheat',0],[.85,'fence',18],[1,'oak',14]], .34),
    Z(L('Pântano das Brumas','Mist Swamp','Pantano de las Brumas'), '#3c5a48', ['#2a4236','#5e8a62'], ['#b9a7e8','#7dffb0'], [[.4,'reeds',0],[.7,'deadtree',11],[.85,'mushroom',11],[1,'rock',14]], .34, [[-260,-400,190,110],[300,360,210,130],[250,-300,130,90]]),
  ],
  alfheim:[
    Z(L('Alto das Estrelas','Star Heights','Alto de las Estrellas'), '#34447a', ['#242f5a','#7a8ad0'], F2, [[.6,'crystal',10],[.8,'rock',14],[1,'elftree',13]], .24),
    Z(L('Ruínas Prateadas','Silver Ruins','Ruinas Plateadas'), '#4a6a72', ['#34505a','#90b8c0'], F2, [[.45,'ruin',13],[.7,'stone',9],[1,'elftree',13]], .24),
    Z(L('Mata dos Espinhos','Bramble Forest','Selva de Espinas'), '#2e4a4a', ['#1e3436','#5a8a6a'], ['#ff4ad0','#d9c48a'], [[.45,'elftree',13],[.75,'deadtree',11],[1,'mushroom',11]], .5),
    Z(L('Charco dos Fogos-Fátuos','Wisp Mire','Charca de los Fuegos Fatuos'), '#24605a', ['#17443f','#54b49a'], ['#bff6c8','#e8fff2'], [[.45,'reeds',0],[.75,'mushroom',11],[1,'elftree',13]], .34, [[-280,-360,170,100],[280,-180,150,100],[-200,420,200,110]]),
    Z(L('Jardins de Cristal','Crystal Gardens','Jardines de Cristal'), '#3a6a86', ['#285068','#8ad8f0'], F2, [[.65,'crystal',10],[.85,'elftree',13],[1,'rock',14]], .34),
    Z(L('Clareira dos Elfos','Elven Glade','Claro de los Elfos'), '#2c6a6a', ['#1f5058','#6ac4a0'], F2, [[.55,'elftree',13],[.75,'mushroom',11],[.9,'crystal',10],[1,'rock',14]], .3),
    Z(L('Bosque Luminoso','Glimmer Wood','Bosque Luminoso'), '#2f7a66', ['#215a4c','#78d8aa'], F2, [[.75,'elftree',13],[1,'mushroom',11]], .52),
    Z(L('Lago Espelhado','Mirror Lake','Lago Espejo'), '#3a7a72', ['#2a5c58','#7ac8b4'], F2, [[.4,'elftree',13],[.65,'reeds',0],[1,'crystal',10]], .22, [[260,-380,360,210],[-330,420,240,150]]),
  ],
  helheim:[
    Z(L('Salões de Hel','Halls of Hel','Salones de Hel'), '#2e2640', ['#1e182c','#54487a'], F3, [[.5,'ruin',13],[.75,'stone',9],[1,'deadtree',11]], .24),
    Z(L('Túmulos','The Barrows','Los Túmulos'), '#3a3a42', ['#28282f','#62626e'], F3, [[.5,'grave',9],[.75,'rock',14],[1,'deadtree',11]], .36),
    Z(L('Ossário','Boneyard','Osario'), '#524a46', ['#3a3431','#867a70'], ['#d8d4c4'], [[.65,'bones',0],[.85,'grave',9],[1,'rock',14]], .34),
    Z(L('Pântano Negro','Black Mire','Pantano Negro'), '#26322e', ['#18211f','#4a6252'], ['#7dffb0'], [[.55,'deadtree',11],[.8,'reeds',0],[1,'mushroom',11]], .4, [[-270,-380,210,130],[290,120,160,110],[-200,380,180,100]]),
    Z(L('Bosque Seco','Withered Wood','Bosque Seco'), '#3e3640', ['#2b252d','#6a5c68'], F3, [[.8,'deadtree',11],[1,'rock',14]], .52),
    Z(L('Portão dos Mortos','Gate of the Dead','Puerta de los Muertos'), '#38344a', ['#27243a','#5e587e'], F3, [[.45,'deadtree',11],[.65,'grave',9],[1,'rock',14]], .28),
    Z(L('Campos de Cinzas','Ash Fields','Campos de Ceniza'), '#55525a', ['#3f3d44','#85818c'], ['#ff8a4a'], [[.5,'rock',14],[.7,'deadtree',11],[1,'bones',0]], .2),
    Z(L('Margens do Gjöll','Banks of Gjöll','Orillas del Gjöll'), '#33404a', ['#232d36','#566c78'], F3, [[.4,'reeds',0],[.7,'rock',14],[1,'deadtree',11]], .24, [[-80,-400,440,100],[200,420,380,110]]),
  ],
  jotunheim:[
    Z(L('Picos Uivantes','Howling Peaks','Picos Aulladores'), '#8fa4bc', ['#6c8098','#d8e8f8'], F4, [[.6,'snowrock',22],[.85,'icespike',10],[1,'snowpine',12]], .38),
    Z(L('Ruínas dos Gigantes','Giant Ruins','Ruinas de los Gigantes'), '#93a8b4', ['#718692','#dceaf0'], F4, [[.5,'ruin',13],[.75,'snowrock',22],[1,'snowpine',12]], .24),
    Z(L('Ravina Azul','Blue Ravine','Barranco Azul'), '#7f9cc0', ['#5c7a9e','#cfe4fa'], F4, [[.6,'icespike',10],[1,'snowrock',22]], .34, [[-340,-260,110,300],[330,300,120,280]]),
    Z(L('Passo do Gigante','Giant Pass','Paso del Gigante'), '#a0b0c4', ['#7e8ea2','#e8f0fa'], F4, [[.7,'snowrock',22],[1,'icespike',10]], .36),
    Z(L('Pinhal Nevado','Snowy Pines','Pinar Nevado'), '#a9bcc8', ['#86999f','#eef6fa'], F4, [[.85,'snowpine',12],[1,'snowrock',22]], .54),
    Z(L('Acampamento do Degelo','Thaw Camp','Campamento del Deshielo'), '#9aaeb0', ['#6f8a7a','#e4f0ee'], ['#f2c23a','#e8f6ff'], [[.55,'snowpine',12],[.8,'rock',14],[1,'snowrock',22]], .22),
    Z(L('Planície Branca','White Plain','Llanura Blanca'), '#bccad8', ['#99a8b8','#ffffff'], F4, [[.45,'snowrock',22],[.75,'icespike',10],[1,'snowpine',12]], .1),
    Z(L('Lago Congelado','Frozen Lake','Lago Congelado'), '#a4b8cc', ['#8296aa','#e8f4ff'], F4, [[.6,'snowpine',12],[1,'icespike',10]], .22, [[240,-340,370,230],[-300,400,260,160]]),
  ],
};
const WATER_COLOR = { midgard:['#6a6444','#2f6a9a','#4f8ab8'], alfheim:['#7a8ac0','#2a7ab0','#6ad0e0'], helheim:['#241c34','#14182c','#2c3a5c'], jotunheim:['#e8f4ff','#8cc4e4','#bfe4f8'] };

// Fronteira ondulada entre as regiões.
function zoneIndex(x, y) {
  const wx = x + 90 * Math.sin(y / 170) + 40 * Math.sin(y / 53), wy = y + 80 * Math.sin(x / 210) + 35 * Math.sin(x / 61);
  return Math.max(0, Math.min(3, wx / ZONE_W | 0)) + (wy < ZONE_H ? 0 : 4);
}
const zoneCenter = i => [(i % 4) * ZONE_W + ZONE_W / 2, (i < 4 ? 0 : 1) * ZONE_H + ZONE_H / 2];
const waterOf = realm => ZONES[realm].flatMap((z, i) => z.water.map(([dx, dy, rx, ry]) => ({ x:zoneCenter(i)[0] + dx, y:zoneCenter(i)[1] + dy, rx, ry })));
const inWater = (water, x, y, pad = 0) => water.some(w => ((x - w.x) / (w.rx + pad)) ** 2 + ((y - w.y) / (w.ry + pad)) ** 2 < 1);

/* ---------- Estradas: uma malha que liga o centro das 8 regiões, mais os ramais ---------- */
const TRUNK = [
  [[540,2160],[860,2250],[1200,2300],[1540,2270],[1660,2220],[1760,2230],[1870,2160],[1900,2050],[2100,2060],[2400,2200],[2700,2160],[3100,2100],[3400,2190],[3780,2160]],
  [[540,720],[900,800],[1260,680],[1620,720],[2000,660],[2350,780],[2700,720],[3050,800],[3450,700],[3780,720]],
  [[540,2160],[620,1700],[480,1300],[540,720]], [[1540,2270],[1340,2200],[1340,2020]], [[1340,2020],[1500,1700],[1600,1400],[1620,720]],
  [[2700,2160],[2760,1700],[2620,1250],[2700,720]], [[3780,2160],[3700,1650],[3820,1200],[3780,720]],
];
const ROADS = {
  midgard:TRUNK.concat([[[1340,2020],[1600,2040]], [[2400,2200],[2430,1944]], [[2700,720],[2860,574]], [[3780,720],[3780,574]], [[2640,1190],[2950,1084]], [[500,1200],[800,1164]], [[2745,1740],[2950,1794]], [[3810,1180],[3930,1164]]]),
  alfheim:TRUNK.concat([[[2700,720],[2560,574]], [[1300,2220],[1300,2180]], [[3780,720],[3780,574]]]),
  helheim:TRUNK.concat([[[1620,720],[1640,614]], [[1340,2200],[1400,2164]], [[3780,720],[3780,574]]]),
  jotunheim:TRUNK.concat([[[3780,720],[3780,574]], [[1340,2200],[1400,2164]]]),
};
function pathDist(x, y, p) {
  let best = 1e9;
  for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); }
  return best;
}
const roadDist = (realm, x, y) => Math.min(...ROADS[realm].map(p => pathDist(x, y, p)));

/* ---------- Cenário ---------- */
const seeded = seed => { let n = (Math.abs(seed) % 2147483646) + 1; const r = () => (n = n * 16807 % 2147483647) / 2147483647; r(); r(); r(); return r; };
const inVillage = (x, y) => x > OLD.x && x < OLD.x + 520 && y > OLD.y + 90 && y < OLD.y + 570;
const VILLAGE_DECOR = {
  midgard:[['house',84,232,46],['smithy',92,398,46],['shop',320,398,46],['tent',132,300,26],['fence',300,520,18],['fence',340,520,18],['fence',60,520,18],['fence',100,520,18]],
  alfheim:[['elfhouse',84,372,46],['stone',190,400,8]],
};
function buildDecor(realm, seed, npcs, spawns, places, water) {
  const r = seeded(seed), d = (VILLAGE_DECOR[realm] || []).map(([n, x, y, rad]) => [n, OLD.x + x, OLD.y + y, rad]);
  for (const p of places) {
    d.push([p.prop, p.x, p.base, 0]);
    if (p.to && p.to !== 'midgard') continue;
    if (p.dungeon) d.push(['stone', p.x - 74, p.base + 30, 8], ['stone', p.x + 74, p.base + 30, 8]);
  }
  const keep = npcs.concat(spawns);
  const clear = (x, y) => inVillage(x, y) && (realm === 'midgard' || realm === 'alfheim') || keep.some(p => Math.hypot(p.x - x, p.y - y) < 96)
    || places.some(p => x > p.hit[0] - 56 && x < p.hit[2] + 56 && y > p.hit[1] - 20 && y < p.hit[3] + 100)
    || realm === 'midgard' && nearRaid(x, y, 175)
    || roadDist(realm, x, y) < 52 || inWater(water, x, y, 22);
  const pick = z => { const k = r(); return z.kinds.find(q => k <= q[0]); };
  for (let gy = 100; gy < WORLD.h - 30; gy += 76) for (let gx = 30; gx < WORLD.w - 20; gx += 76) {
    const x = Math.round(gx + r() * 40 - 20), y = Math.round(gy + r() * 40 - 20), z = ZONES[realm][zoneIndex(x, y)];
    if (r() > z.density || clear(x, y)) continue;
    const t = pick(z); d.push([t[1], x, y, t[2]]);
  }
  // Borda do mundo
  for (let x = 24; x < WORLD.w; x += 44) for (const y of [62 + r() * 22, WORLD.h - 4]) { const z = ZONES[realm][zoneIndex(x, y)], t = z.kinds.find(q => q[2] >= 10) || z.kinds[0]; d.push([t[1], x, y, t[2]]); }
  for (let y = 120; y < WORLD.h - 30; y += 48) for (const x of [16 + r() * 10, WORLD.w - 18 - r() * 10]) { const z = ZONES[realm][zoneIndex(x, y)], t = z.kinds.find(q => q[2] >= 10) || z.kinds[0]; d.push([t[1], x, y, t[2]]); }
  return d;
}
const COLS = WORLD.w / WORLD.cell, ROWS = WORLD.h / WORLD.cell;
function blockMap(decor, water) {
  const b = new Uint8Array(COLS * ROWS);
  const each = (x0, y0, x1, y1, hit) => {
    for (let j = Math.max(0, y0 / 16 | 0); j <= Math.min(ROWS - 1, y1 / 16 | 0); j++)
      for (let i = Math.max(0, x0 / 16 | 0); i <= Math.min(COLS - 1, x1 / 16 | 0); i++) if (hit(i * 16 + 8, j * 16 + 8)) b[j * COLS + i] = 1;
  };
  each(0, 0, WORLD.w, WORLD.h, (x, y) => y < 88 || y > WORLD.h - 14 || x < 26 || x > WORLD.w - 26);
  for (const [, ox, oy, rad] of decor) if (rad) {
    const big = rad > 40;
    each(ox - rad - 6, oy - 52, ox + rad + 6, oy + rad + 6, (x, y) => big ? Math.abs(x - ox) < rad + 4 && y < oy + 2 && y > oy - 46 : Math.hypot(x - ox, (y - oy + 4) * 1.4) < rad);
  }
  for (const w of water) each(w.x - w.rx, w.y - w.ry, w.x + w.rx, w.y + w.ry, (x, y) => inWater([w], x, y));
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

/* ---------- Chão: pintado em blocos de 512x512, só onde a câmera está ---------- */
const ROAD_COLOR = { midgard:['#6e5636','#a8855a','#8a6b45','#c4a472'], alfheim:['#6a5a8a','#b4a8cc','#8f82ae','#d8d0ea'], helheim:['#1c1826','#6a6274','#524b5e','#8a8296'], jotunheim:['#6a7a90','#c4ccd8','#a4aebc','#e4eaf2'] };
function paintChunk(g, R, cx, cy) {
  const realm = R.id, zones = ZONES[realm], ox = cx * CHUNK, oy = cy * CHUNK;
  g.save(); g.translate(-ox, -oy);
  for (let y = oy; y < oy + CHUNK; y += 8) for (let x = ox, run = ox, z = zoneIndex(ox + 4, y + 4); x <= ox + CHUNK; x += 8) {
    const nz = x < ox + CHUNK ? zoneIndex(x + 4, y + 4) : -1;
    if (nz !== z) { g.fillStyle = zones[z].base; g.fillRect(run, y, x - run, 8); run = x; z = nz; }
  }
  // Manchas: sorteadas também nos blocos vizinhos, para não aparecer emenda.
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const r = seeded((i + 3) * 7919 + (j + 3) * 104729 + R.seed * 31);
    for (let k = 0; k < 70; k++) { g.fillStyle = r() < .5 ? 'rgba(20,20,60,.16)' : 'rgba(220,240,180,.09)'; const x = i * CHUNK + r() * CHUNK | 0, y = j * CHUNK + r() * CHUNK | 0; g.beginPath(); g.ellipse(x, y, 14 + r() * 34, 8 + r() * 18, 0, 0, 7); g.fill(); }
  }
  const r = seeded((cx + 3) * 15485863 + (cy + 3) * 32452843 + R.seed);
  for (let i = 0; i < 700; i++) { const x = ox + r() * CHUNK | 0, y = oy + r() * CHUNK | 0, z = zones[zoneIndex(x, y)]; g.fillStyle = z.tuft[0]; g.fillRect(x, y, 1, 3); g.fillRect(x + 3, y + 1, 1, 2); g.fillStyle = z.tuft[1]; g.fillRect(x + 1, y - 1, 1, 3); }
  for (let i = 0; i < 90; i++) { const x = ox + r() * CHUNK | 0, y = oy + r() * CHUNK | 0, f = zones[zoneIndex(x, y)].flowers; if (roadDist(realm, x, y) < 30) continue; g.fillStyle = f[i % f.length]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  const [shore, deep, shine] = WATER_COLOR[realm], oval = (w, pad, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w.x, w.y, w.rx + pad, w.ry + pad, 0, 0, 7); g.fill(); };
  for (const w of R.water) oval(w, 10, shore);
  for (const w of R.water) { oval(w, 0, deep); const q = seeded(w.x * 31 + w.y); g.fillStyle = shine; for (let i = 0; i < w.rx * w.ry / 500; i++) { const a = q() * 7, d = Math.sqrt(q()) * .88; g.fillRect(w.x + Math.cos(a) * d * w.rx - 5 | 0, w.y + Math.sin(a) * d * w.ry | 0, 10, 2); } }
  const [edge, fill, dark, light] = ROAD_COLOR[realm];
  g.lineCap = g.lineJoin = 'round';
  for (const [width, color] of [[46, edge], [38, fill]]) { g.strokeStyle = color; g.lineWidth = width; for (const line of ROADS[realm]) { g.beginPath(); line.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } }
  if (realm === 'midgard') {
    const vx = OLD.x + 200, vy = OLD.y + 444;
    g.fillStyle = '#8d8a92'; g.beginPath(); g.ellipse(vx, vy, 92, 52, 0, 0, 7); g.fill();
    const q = seeded(44);
    for (let y = vy - 48; y < vy + 50; y += 10) for (let x = vx - 90; x < vx + 90; x += 16) { const px = x + ((y - vy + 48) % 20 ? 8 : 0), c = q() < .5 ? '#a5a2a8' : '#77747e'; if (((px - vx) / 88) ** 2 + ((y + 4 - vy) / 48) ** 2 < 1) { g.fillStyle = c; g.fillRect(px, y, 13, 7); } }
  }
  for (let i = 0; i < 2600; i++) { const x = ox + r() * CHUNK, y = oy + r() * CHUNK; if (roadDist(realm, x, y) < 18) { g.fillStyle = r() < .5 ? dark : light; g.fillRect(x | 0, y | 0, 3, 2); } }
  g.restore();
}
const chunks = new Map();   // poucos blocos na memória (1 MB cada); os mais antigos saem
function chunkAt(R, cx, cy) {
  const key = R.id + cx + ',' + cy; let c = chunks.get(key);
  if (c) chunks.delete(key);
  else { c = document.createElement('canvas'); c.width = c.height = CHUNK; paintChunk(c.getContext('2d'), R, cx, cy); }
  chunks.set(key, c);
  if (chunks.size > Math.max(12, (Math.ceil(WORLD.vw / CHUNK) + 1) * (Math.ceil(WORLD.vh / CHUNK) + 1) + 4)) chunks.delete(chunks.keys().next().value);
  return c;
}
function drawGround(g, R, c) {
  for (let cy = c.y / CHUNK | 0; cy * CHUNK < Math.min(WORLD.h, c.y + WORLD.vh); cy++)
    for (let cx = c.x / CHUNK | 0; cx * CHUNK < Math.min(WORLD.w, c.x + WORLD.vw); cx++) g.drawImage(chunkAt(R, cx, cy), cx * CHUNK, cy * CHUNK);
}
// Só o cenário perto da câmera (índice em baldes de 256 px).
function decorNear(R, c) {
  const out = [];
  for (let j = (c.y - 20) >> 8; j <= (c.y + WORLD.vh + 120) >> 8; j++) for (let i = (c.x - 80) >> 8; i <= (c.x + WORLD.vw + 80) >> 8; i++) out.push(...(R.buckets.get(i + ',' + j) || []));
  return out;
}
const minis = new Map();
function miniGround(R, w, h) {
  let c = minis.get(R.id); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), sx = w / WORLD.w, sy = h / WORLD.h;
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = ZONES[R.id][zoneIndex((x + 1) / sx, (y + 1) / sy)].base; g.fillRect(x, y, 2, 2); }
  g.fillStyle = WATER_COLOR[R.id][1]; for (const o of R.water) { g.beginPath(); g.ellipse(o.x * sx, o.y * sy, o.rx * sx, o.ry * sy, 0, 0, 7); g.fill(); }
  g.strokeStyle = ROAD_COLOR[R.id][1]; g.lineWidth = 1.5; for (const line of ROADS[R.id]) { g.beginPath(); line.forEach((p, i) => i ? g.lineTo(p[0] * sx, p[1] * sy) : g.moveTo(p[0] * sx, p[1] * sy)); g.stroke(); }
  minis.set(R.id, c); return c;
}

/* Monstros espalhados: mesma semente em todos os aparelhos (importante no multiplayer) */
const POOLS = {
  midgard:['slime','wolf','raven','boar','nisse','lindorm','worm'],
  alfheim:['wisp','thorn','stag','darkelf','vittra','goldboar'],
  helheim:['draugr','wight','raven','gjenganger','mara','hound'],
  jotunheim:['frost','troll','bear','rime','raven','boar'],
};
function scatter(id, seed, start, npcs, spawns, places, water) {
  const r = seeded(seed * 97 + 3), pool = POOLS[id], out = spawns.slice(), pick = () => pool[r() * pool.length | 0];
  for (let z = 0; z < 8; z++) for (let n = 0, tries = 0; n < 5 && tries < 200; tries++) {
    const [cx, cy] = zoneCenter(z), x = Math.round(cx + (r() - .5) * 960), y = Math.round(cy + (r() - .5) * 1300);
    if (x < 90 || x > WORLD.w - 90 || y < 160 || y > WORLD.h - 60 || inWater(water, x, y, 60)
      || (inVillage(x, y) && (id === 'midgard' || id === 'alfheim')) || Math.hypot(x - start.x, y - start.y) < 240
      || npcs.concat(out).some(p => Math.hypot(p.x - x, p.y - y) < 170)
      || (id === 'midgard' && nearRaid(x, y, 200)) || places.some(p => !p.raid && x > p.hit[0] - 90 && x < p.hit[2] + 90 && y > p.hit[1] - 60 && y < p.hit[3] + 120)) continue;
    const near = spawns.reduce((a, b) => Math.hypot(a.x - x, a.y - y) < Math.hypot(b.x - x, b.y - y) ? a : b);
    const foes = [pick()]; if (near.lv > 1 && r() < .4) foes.push(pick());
    out.push(mob(id[0] + z + '_' + n++, x, y, near.lv, ...foes));
  }
  return out;
}
function realm(id, seed, n, bg, start, npcs, base, places) {
  const water = waterOf(id), spawns = scatter(id, seed, start, npcs, base, places, water), decor = buildDecor(id, seed, npcs, spawns, places, water), buckets = new Map();
  for (const d of decor) { const k = (d[1] >> 8) + ',' + (d[2] >> 8); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(d); }
  return { id, seed, n, bg, start, npcs, spawns, places, water, decor, buckets, blocked:blockMap(decor, water), zone:(x, y) => ZONES[id][zoneIndex(x, y)] };
}
const REGIONS = {
  midgard:realm('midgard', 5, L('Midgard','Midgard','Midgard'), 'forest', WORLD.start, MID_NPCS, MID_SPAWNS, MID_PLACES),
  alfheim:realm('alfheim', 17, L('Alfheim','Alfheim','Alfheim'), 'alf', at(160, 440), ALF_NPCS, ALF_SPAWNS, ALF_PLACES),
  helheim:realm('helheim', 29, L('Helheim','Helheim','Helheim'), 'crypt', { x:1400, y:2230 }, HEL_NPCS, HEL_SPAWNS, HEL_PLACES),
  jotunheim:realm('jotunheim', 41, L('Jotunheim','Jotunheim','Jotunheim'), 'snow', { x:1400, y:2230 }, [], JOT_SPAWNS, JOT_PLACES),
};

/* Se a semana virar com o jogo aberto, o altar muda de lugar. */
function syncRaidSpot() {
  const i = MID_PLACES.findIndex(p => p.raid);
  if (MID_PLACES[i].boss === raidSpotNow()) return;
  MID_PLACES[i] = raidPlace();
  REGIONS.midgard = realm('midgard', 5, L('Midgard','Midgard','Midgard'), 'forest', WORLD.start, MID_NPCS, MID_SPAWNS, MID_PLACES);
}

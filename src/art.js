// PIXEL ART ORIGINAL — formas rasterizadas em pixels, com contorno e sombra automáticos.
const HAIR_COLORS = ['#e3b54a', '#b4461f', '#4a2f1d', '#22222e', '#d9dbe6', '#2f8a9c', '#8c2f5e'];
const SKINS = ['#f2c39a', '#d99a6c', '#a86b43', '#6e442c'];
function hex(c) { return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); }
const toneCache = {};
function tone(c, f) {
  return toneCache[c + f] || (toneCache[c + f] = (() => { const t = f > 0 ? [255, 236, 190] : [28, 16, 52], a = Math.abs(f);
    return '#' + hex(c).map((v, i) => Math.round(v + (t[i] - v) * a).toString(16).padStart(2, '0')).join(''); })());
}
const E = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const P = (...p) => (x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const Rr = (x0, y0, w, h) => (x, y) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h;
function Sprite(w, h) {
  const px = Array(w * h).fill(null);
  const s = { w, h, px,
    part(color, shapes, o = {}) {
      shapes = [].concat(shapes);
      const mask = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (shapes.some(f => f(x + .5, y + .5))) mask[y * w + x] = 1;
      const m = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x];
      const line = tone(color, -.78), dark = tone(color, -.36), light = tone(color, .3);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!m(x, y)) { if (o.line !== false && (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1))) px[y * w + x] = line; continue; }
        let c = color;
        if (!o.flat) { if (!m(x + 3, y + 2) || !m(x, y + 2)) c = dark; else if (!m(x - 2, y - 2) || !m(x, y - 1)) c = light; }
        px[y * w + x] = c;
      }
      return s;
    },
    dot(c, x, y, dw = 1, dh = 1) { for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) px[(y + j) * w + x + i] = c; return s; },
    canvas() { if (!s.cv) { s.cv = document.createElement('canvas'); s.cv.width = w; s.cv.height = h; const g = s.cv.getContext('2d'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (px[j * w + i]) { g.fillStyle = px[j * w + i]; g.fillRect(i, j, 1, 1); } } return s.cv; },
    draw(g, x, y, k = 1) { g.drawImage(s.canvas(), Math.round(x), Math.round(y), w * k, h * k); return s; } };
  return s;
}
const cache = new Map();
const cached = (key, make) => cache.get(key) || (cache.set(key, make()), cache.get(key));

/* ---------- Dados do herói ---------- */
const GOLD = '#e0a526', LEATHER = '#7a4a2b', BONE = '#e8dfc4', WOOD = '#8a5a30';
// cor do colete de cada classe (pintada sobre o sprite do herói)
const OUTFIT = { novice:{ top:'#8a6a3f' }, sword:{ top:'#a8262f' }, knight:{ top:'#2b4a9e' }, berserk:{ top:'#5a1a1a' }, mage:{ top:'#3d2f8f' }, wizard:{ top:'#15508f' }, necro:{ top:'#1f3b38' }, archer:{ top:'#2f6b3a' }, hunter:{ top:'#5c6423' }, sentinel:{ top:'#15586a' }, thief:{ top:'#3f4352' }, assassin:{ top:'#2a1d3d' }, trickster:{ top:'#b5541b' }, acolyte:{ top:'#d9d0b8' }, priest:{ top:'#e8e6f2' }, smith:{ top:'#6b4a2f' }, vendor:{ top:'#2f6b5a' }, seer:{ top:'#4a3a6e' }, norn:{ top:'#d9d4ea' }, elfguide:{ top:'#2f8a7a' }, monk:{ top:'#c4641a' } };
const HAIRS = [[0, 2, 6, 7], [1, 3, 4, 5]]; // masculino, feminino
function aura(g, x, y, t, front) {
  for (let i = 0; i < 18; i++) {
    const a = t / 600 + i * Math.PI * 2 / 6 + (i / 6 | 0) * 0.35, depth = Math.sin(a);
    if ((depth > 0) !== front) continue;
    const ring = i / 6 | 0, px = x + Math.cos(a) * (32 - ring * 3), py = y - 14 - ring * 20 + depth * 7;
    g.globalAlpha = 0.85; g.fillStyle = '#9fe4ff'; g.fillRect(px - 3 | 0, py - 3 | 0, 6, 6);
    g.globalAlpha = 0.35; g.fillRect(px - 6 | 0, py - 1 | 0, 12, 2);
  }
  g.globalAlpha = 1;
}

/* ---------- Monstros (olhando para a esquerda, em direção ao herói) ---------- */
const eyes = (s, x1, x2, y, glow) => { for (const x of [x1, x2]) s.dot('#160c1c', x - 1, y - 1, 6, 5).dot(glow, x, y, 4, 3).dot('#fff6c8', x + 1, y, 1, 1); s.dot('#160c1c', x1 + 2, y - 2, 4, 2).dot('#160c1c', x2 - 2, y - 2, 4, 2); };
function wolfBody(s, fur, mane, eye) {
  s.part(tone(fur, -.2), [P([56, 40], [70, 18], [72, 34], [66, 48]), Rr(46, 54, 7, 18), Rr(24, 54, 7, 18)]);
  s.part(fur, [E(44, 46, 22, 14), P([30, 34], [52, 36], [46, 56], [24, 56]), P([52, 46], [64, 48], [62, 72], [54, 72], [56, 60]), P([28, 50], [38, 50], [36, 72], [28, 72])]);
  s.part(mane, P([20, 22], [30, 18], [32, 26], [42, 22], [40, 32], [52, 32], [44, 40], [50, 46], [34, 52], [26, 46]));
  s.part(fur, [P([22, 24], [36, 30], [34, 46], [22, 48], [4, 46], [2, 39], [16, 34]), P([22, 28], [20, 10], [30, 26]), P([30, 28], [34, 12], [38, 30])]);
  s.dot('#160c1c', 2, 38, 5, 4); eyes(s, 17, 27, 33, eye);
  s.part('#4a1424', P([5, 45], [24, 47], [21, 53], [9, 51])); for (const x of [8, 12, 17]) s.part(BONE, P([x, 45], [x + 4, 45], [x + 2, 50]), { line:false });
  for (const x of [28, 46, 54]) s.dot(BONE, x, 71, 2, 2).dot(BONE, x + 4, 71, 2, 2);
}
function draugrBody(s, skin, cloth, o = {}) {
  s.part(cloth, P([24, 34], [50, 34], [58, 72], [50, 66], [44, 74], [36, 66], [28, 73], [18, 68]));
  s.part(skin, [Rr(28, 58, 6, 16), Rr(40, 58, 6, 16)]); s.part('#4a3a30', [Rr(25, 70, 10, 7), Rr(39, 70, 10, 7)]);
  s.part('#5c5248', P([25, 34], [49, 34], [46, 60], [28, 60])); for (let y = 38; y < 54; y += 4) s.dot(tone('#5c5248', -.45), 30, y, 14, 1);
  s.part(LEATHER, Rr(27, 53, 20, 4)); s.part('#8a6a2e', E(37, 55, 3, 3));
  s.part(skin, [P([26, 36], [16, 44], [12, 56], [18, 57], [28, 44]), P([48, 36], [58, 44], [60, 54], [54, 55], [46, 44]), E(14, 58, 4, 4), E(58, 56, 4, 4)]);
  s.part('#8b93a5', [E(25, 37, 7, 5), E(49, 37, 7, 5)]);
  s.part(skin, [E(37, 23, 12, 12), P([28, 26], [46, 26], [42, 37], [32, 37])]); eyes(s, 29, 40, 21, o.eye || '#7dffb0');
  for (let x = 31; x < 44; x += 3) s.dot(BONE, x, 31, 2, 3);
  s.part('#d9d4c4', [P([26, 26], [33, 33], [29, 44], [25, 36]), P([48, 26], [41, 33], [45, 46], [50, 36])]);
  s.part('#6d7482', P([23, 20], [26, 9], [37, 5], [48, 9], [51, 20], [44, 16], [30, 16])); s.part(BONE, [P([26, 12], [15, 8], [15, 0], [20, 6], [29, 8]), P([48, 12], [59, 8], [59, 0], [54, 6], [45, 8])]);
  s.part(WOOD, Rr(10, 30, 4, 42)); s.part('#8a8f9a', P([11, 31], [2, 26], [1, 46], [11, 40])); s.dot('#9a5a2a', 3, 34, 3, 3);
  if (o.crown) s.part(GOLD, P([26, 12], [25, 0], [32, 6], [37, 0], [42, 6], [49, 0], [48, 12]));
}
function wormBody(s, c, boss) {
  const b = boss ? 1.3 : 1;
  const seg = [[60, 62, 10], [50, 64, 12], [39, 60, 12], [34, 49, 11], [32, 37, 11], [30, 26, 12]];
  for (const [x, y, r] of seg) { s.part(c, E(x * b, y * b, r * b, r * b)); s.dot(tone(c, .45), Math.round((x - 4) * b), Math.round((y - 5) * b), 4, 2); s.part('#d9b37a', P([(x + r - 4) * b, (y - 7) * b], [(x + r + 4) * b, (y - 11) * b], [(x + r) * b, y * b])); }
  s.part(c, E(26 * b, 26 * b, 15 * b, 13 * b));
  s.part('#3a0f1e', P([8 * b, 26 * b], [30 * b, 30 * b], [26 * b, 40 * b], [12 * b, 40 * b]));
  s.part(BONE, [P([9 * b, 26 * b], [15 * b, 27 * b], [12 * b, 36 * b]), P([20 * b, 28 * b], [26 * b, 29 * b], [23 * b, 37 * b]), P([13 * b, 39 * b], [18 * b, 33 * b], [20 * b, 40 * b])]);
  eyes(s, Math.round(16 * b), Math.round(29 * b), Math.round(19 * b), '#c6ff3a');
  s.part('#d9b37a', [P([20 * b, 15 * b], [12 * b, 2 * b], [28 * b, 13 * b]), P([32 * b, 14 * b], [42 * b, 2 * b], [39 * b, 19 * b])]);
}
function boarBody(s, c, mane) {
  s.part(tone(c, -.25), [Rr(22, 52, 7, 14), Rr(36, 54, 7, 12), Rr(52, 54, 7, 12), Rr(62, 52, 7, 14)]);
  s.part(c, [E(46, 42, 24, 17), E(22, 44, 14, 13), P([16, 34], [18, 22], [28, 34])]);
  s.part(mane, P([26, 30], [32, 18], [38, 26], [46, 16], [52, 26], [62, 20], [66, 34]));
  s.part(tone(c, .25), E(10, 49, 8, 7)); s.part('#f4ecd0', [P([12, 54], [6, 42], [18, 52]), P([20, 55], [20, 45], [25, 53])]);
  s.dot('#160c1c', 6, 47, 2, 3); s.dot('#ffdf6a', 22, 38, 4, 4);
}
function nisseBody(s, coat, hat) {
  s.part('#3a2a1c', [Rr(20, 56, 8, 8), Rr(34, 56, 8, 8)]);
  s.part(coat, P([18, 36], [44, 36], [50, 58], [12, 58])); s.part('#e8b890', E(31, 30, 11, 10));
  s.part('#e8e4da', P([20, 31], [42, 31], [36, 50], [31, 45], [26, 50]));
  s.part(hat, P([17, 26], [45, 26], [40, 12], [52, 3], [30, 8])); s.dot('#160c1c', 25, 28, 3, 3); s.dot('#160c1c', 35, 28, 3, 3);
}
function bearBody(s, c) {
  s.part(tone(c, -.2), [Rr(22, 54, 11, 18), Rr(56, 54, 11, 18)]);
  s.part(c, [E(48, 44, 27, 21), E(23, 35, 15, 14), E(15, 22, 5, 5), E(32, 22, 5, 5), Rr(32, 54, 11, 18), Rr(64, 50, 11, 22)]);
  s.part(tone(c, .2), E(11, 41, 8, 6)); s.dot('#160c1c', 5, 37, 5, 4); s.dot('#160c1c', 17, 31, 3, 4); s.dot('#160c1c', 28, 31, 3, 4);
}
// Monstros que ainda não têm imagem em sprites/ (desenhados por código)
const ART = {
  boar: [76, 68, s => boarBody(s, '#8a5a3c', '#4a2c1c')], goldboar: [76, 68, s => boarBody(s, '#d8a53a', '#fff0a0')],
  vittra: [62, 66, s => nisseBody(s, '#4f8a5a', '#6a4a9a')],
  bear: [80, 74, s => bearBody(s, '#dce8f0')], 
  gjenganger: [70, 78, s => draugrBody(s, '#a8a090', '#4a3a2a')], mara: [70, 78, s => draugrBody(s, '#d8d4f0', '#1c1430', { eye:'#ff4a6a' })],
  rime: [70, 78, s => draugrBody(s, '#a9d8f5', '#2f5f8f', { eye:'#ffffff' })], hound: [76, 76, s => wolfBody(s, '#3a2c34', '#8a4a3a', '#ff4a2a')],
  jarl: [70, 78, s => draugrBody(s, '#7fb8a4', '#7a1f28', { crown:true, eye:'#ffe14a' })], 
  gnawer: [96, 96, s => wormBody(s, '#4f3f7a', true)],
};
const BOSS_SCALE = { alpha:1.5, jarl:1.5, thornking:1.4 };
const MONSTER_PIC = { slime:['slime', 72, 72], wolf:['wolf', 76, 76], frost:['frost', 76, 76], raven:['raven', 74, 68], draugr:['draugr', 70, 78], wight:['wight', 70, 78], troll:['troll', 80, 76], worm:['worm', 76, 76], wisp:['wisp', 68, 72], thorn:['thorn', 76, 76], thornking:['thornking', 96, 98], stag:['stag', 76, 78], darkelf:['darkelf', 70, 78], giant:['giant', 96, 96], lindorm:['lindorm', 76, 76], nisse:['nisse', 62, 66], surtr:['r_surtr', 96, 96] };
function monsterSprite(key) { const p = MONSTER_PIC[MONSTERS[key].sprite]; return p ? pictured(...p) : baseSprite(key); }
function baseSprite(key) { const [w, h, draw] = ART[MONSTERS[key].sprite]; return cached('m' + key, () => { const s = Sprite(w, h); draw(s);
  s.px.forEach((c, i) => { // volume: luz em cima, sombra embaixo, com pontilhado
    if (!c || c.length !== 7) return; const x = i % w, y = i / w | 0, step = Math.round((0.5 - y / h) * 4 + ((x + y) % 2 ? 0.25 : -0.25));
    if (step) s.px[i] = tone(c, step * 0.08);
  });
  return s; }); }

/* ---------- Objetos de cenário (base centrada embaixo) ---------- */
// Objetos que ainda não têm imagem (desenhados por código)
const PROPS = {
  rock: [36, 26, s => { s.part('#7d8296', P([2, 24], [6, 9], [15, 3], [27, 6], [34, 24])); s.dot('#565b70', 16, 10, 1, 9).dot('#4a7a3a', 5, 22, 9, 3); }],
  stone: [28, 44, s => { s.part('#8d93a8', P([4, 42], [6, 10], [14, 2], [22, 10], [24, 42])); s.dot('#58d6ff', 13, 12, 2, 18).dot('#58d6ff', 10, 16, 8, 2).dot('#58d6ff', 10, 24, 8, 2); }],
  crystal: [32, 44, s => { s.part('#6ad8f0', [P([10, 42], [8, 14], [16, 2], [22, 14], [20, 42]), P([2, 42], [2, 26], [7, 20], [11, 30], [11, 42]), P([20, 42], [22, 24], [28, 18], [30, 30], [27, 42])]); s.dot('#e8ffff', 13, 14, 2, 16); }],
  wheat: [40, 30, s => { for (const x of [5, 12, 19, 26, 33]) { s.part('#b08a2e', Rr(x, 12 + x % 5, 2, 17 - x % 5)); s.part('#f2c850', E(x + 1, 9 + x % 5, 3, 6)); } }],
  reeds: [32, 36, s => { for (const [x, h] of [[5, 22], [11, 32], [18, 26], [25, 30]]) { s.part('#5a8a4a', Rr(x, 35 - h, 2, h)); s.part('#7a4a2b', E(x + 1, 37 - h, 2, 4)); } }],
  boulder: [60, 46, s => { s.part('#6f7486', P([2, 44], [6, 22], [20, 4], [40, 2], [54, 18], [58, 44])); s.part('#8d93a8', P([12, 22], [22, 8], [38, 7], [30, 22]), { line:false }); s.dot('#4f546a', 36, 20, 2, 18).dot('#4a7a3a', 8, 40, 16, 3); }],
  grave: [28, 38, s => { s.part('#8a8698', [E(14, 13, 11, 11), Rr(3, 13, 22, 23)]); s.dot('#4f4a62', 13, 8, 3, 18).dot('#4f4a62', 8, 14, 13, 3); s.part('#3a3440', Rr(1, 33, 26, 4)); }],
  bones: [36, 22, s => { s.part(BONE, [E(11, 11, 8, 8), Rr(7, 15, 9, 6), Rr(18, 16, 16, 3), E(20, 14, 2.5, 2.5), E(33, 20, 2.5, 2.5)]); s.dot('#241c30', 6, 9, 4, 4).dot('#241c30', 13, 9, 4, 4); }],
  ruin: [40, 60, s => { s.part('#b4b8c8', [P([10, 54], [11, 10], [18, 4], [22, 14], [30, 8], [29, 54]), Rr(6, 52, 28, 7)]); for (const x of [15, 21]) s.dot('#7d8296', x, 18, 2, 34); }],
  snowrock: [60, 46, s => { s.part('#7f90a8', P([2, 44], [6, 22], [20, 4], [40, 2], [54, 18], [58, 44])); s.part('#f4fbff', P([7, 22], [20, 4], [40, 2], [54, 18], [42, 16], [32, 24], [22, 16]), { line:false }); }],
  icespike: [32, 44, s => { s.part('#bfe4fa', [P([10, 42], [9, 14], [15, 1], [21, 16], [21, 42]), P([2, 42], [4, 26], [10, 42]), P([20, 42], [27, 22], [30, 42])]); s.dot('#ffffff', 14, 10, 2, 20); }],
};
// Objetos com imagem em sprites/ (largura e altura na tela)
const PROP_PIC = { raidstone:[300, 190], pine:[52, 84], oak:[70, 80], house:[112, 100], smithy:[112, 100], shop:[112, 100], tent:[72, 72], portal:[64, 80], cave:[128, 96], elftree:[60, 88], mushroom:[40, 44], elfhouse:[112, 100], thicket:[128, 96], portal_alfheim:[64, 80], portal_helheim:[64, 80], portal_jotunheim:[64, 80], rootgate:[128, 96], barrow:[128, 96], passgate:[128, 96], birch:[52, 84], deadtree:[60, 80], snowpine:[52, 84], fence:[40, 26] };
function prop(name) { return cached('p' + name, () => { const [w, h, draw] = PROPS[name], s = Sprite(w, h); draw(s); return s; }); }
const drawProp = (g, name, x, y, k = 1) => {
  const size = PROP_PIC[name], [w, h] = size || PROPS[name], left = x - w * k / 2, top = y - h * k;
  if (size) pictured('p_' + (name.startsWith('portal') ? 'portal' : name), w, h).draw(g, left, top, k); else prop(name).draw(g, left, top, k);
};
function shadow(g, x, y, r) { g.fillStyle = 'rgba(15,10,35,.35)'; g.beginPath(); g.ellipse(x, y, r, r / 4, 0, 0, 7); g.fill(); }

/* ---------- Fundos de batalha e da tela inicial (384x216) ---------- */
function paintScene(g, kind) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const poly = (c, pts) => { g.fillStyle = c; g.beginPath(); g.moveTo(-4, 216); pts.forEach(p => g.lineTo(p[0], p[1])); g.lineTo(388, 216); g.fill(); };
  const sky = { town:['#1d3f7a','#2f67a8','#4f93c4','#8fbfd0','#e8c58a','#f2a25e'], forest:['#16384f','#215a68','#2f7a70','#5a9a72','#9ab87a','#c9c98a'], crypt:['#0e0a1c','#171029','#221838','#2c1f46','#362752','#40305c'], snow:['#24406e','#3a5f94','#5b85b5','#86acd0','#b4d0e4','#dcebf5'], cave:['#120c14','#1c121c','#271825','#32202c','#3c2833','#46303a'], alf:['#241a5a','#3a2f7a','#4f549a','#4f8aa8','#72c4b4','#c8f0c0'] }[kind];
  sky.forEach((c, i) => R(0, i * 24, 384, 120, c));
  if (kind === 'town' || kind === 'snow' || kind === 'forest') {
    for (const [c, base, amp, snow] of [['#4a6390', 120, 80, 1], ['#354b72', 140, 58, 0]]) {
      const pts = [[-4, base]]; for (let x = 20; x < 400; x += 44) pts.push([x, base - amp * (0.4 + rnd() * 0.6)], [x + 22, base - amp * 0.2 * rnd()]);
      poly(c, pts); if (snow) pts.forEach(([x, y], i) => { if (i % 2) { g.fillStyle = '#e8f0fa'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9, y + 13); g.lineTo(x - 2, y + 9); g.lineTo(x + 3, y + 15); g.lineTo(x + 10, y + 13); g.fill(); } });
    }
  }
  if (kind === 'town') {
    g.globalAlpha = .9; const t = Sprite(220, 140).part('#4a3560', P([94, 140], [102, 70], [76, 44], [84, 42], [106, 60], [110, 30], [116, 60], [138, 38], [144, 44], [120, 72], [128, 140]), { line:false })
      .part('#1f5a52', [E(110, 30, 58, 28), E(62, 46, 38, 22), E(160, 44, 40, 22)], { line:false }).part('#2f7a62', [E(96, 22, 30, 14), E(52, 40, 20, 10), E(150, 36, 24, 11)], { line:false }); t.draw(g, 82, 4); g.globalAlpha = 1;
    poly('#2f5a3a', [[-4, 140], [90, 130], [200, 144], [300, 132], [388, 142]]); poly('#4a7a3a', [[-4, 158], [120, 150], [260, 160], [388, 152]]);
    poly('#b8935f', [[130, 216], [178, 156], [206, 156], [262, 216]]);
    drawProp(g, 'house', 62, 172); drawProp(g, 'smithy', 326, 176); drawProp(g, 'portal', 192, 160); drawProp(g, 'pine', 138, 164); drawProp(g, 'pine', 252, 166);
    drawProp(g, 'rock', 120, 206); drawProp(g, 'fence', 24, 208); drawProp(g, 'fence', 64, 208);
  } else if (kind === 'forest') {
    for (let x = -10; x < 400; x += 26) drawProp(g, 'pine', x + rnd() * 12, 136 + rnd() * 12);
    R(0, 140, 384, 76, '#3f6a34'); R(0, 140, 384, 3, '#5a8a3f');
    for (const x of [8, 376]) drawProp(g, 'oak', x, 176, 2);
    R(0, 180, 384, 36, '#57492f');
  } else if (kind === 'alf') {
    for (let i = 0; i < 40; i++) R(rnd() * 384, rnd() * 60, 2, 2, '#fff');
    g.fillStyle = '#e8fff4'; g.beginPath(); g.arc(300, 38, 17, 0, 7); g.fill();
    for (let x = -10; x < 400; x += 34) drawProp(g, 'elftree', x + rnd() * 14, 134 + rnd() * 14);
    R(0, 140, 384, 76, '#2c6a6a'); R(0, 140, 384, 3, '#6ac4a0');
    for (const x of [10, 372]) drawProp(g, 'elftree', x, 182, 2);
    for (const x of [46, 338]) drawProp(g, 'mushroom', x, 166); drawProp(g, 'crystal', 110, 148); drawProp(g, 'crystal', 272, 146);
    R(0, 182, 384, 34, '#6a5a8a');
    for (let i = 0; i < 70; i++) R(rnd() * 384, 146 + rnd() * 68, 2, 2, ['#8fffe0', '#ffd0f5', '#fff6a0'][i % 3]);
  } else if (kind === 'crypt' || kind === 'cave') {
    const stone = kind === 'crypt' ? '#342a52' : '#43303a';
    for (let y = 40; y < 144; y += 16) for (let x = -(y % 32 ? 14 : 0); x < 384; x += 30) { R(x, y, 28, 14, tone(stone, -.1 - rnd() * .25)); R(x, y, 28, 2, tone(stone, .08)); }
    if (kind === 'crypt') for (const x of [50, 190, 330]) { R(x - 12, 56, 28, 88, '#1a1230'); R(x - 8, 64, 20, 80, '#0c0818'); }
    else { for (let x = 8; x < 384; x += 34) { g.fillStyle = '#5a3a34'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 24, 0); g.lineTo(x + 12, 30 + rnd() * 50); g.fill(); }
      for (let i = 0; i < 5; i++) { g.strokeStyle = '#6a3f2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(rnd() * 384, 0); g.bezierCurveTo(rnd() * 384, 60, rnd() * 384, 90, rnd() * 384, 144); g.stroke(); } }
    R(0, 144, 384, 72, kind === 'crypt' ? '#4a3f63' : '#4f3a34'); for (let y = 144; y < 216; y += 18) R(0, y, 384, 2, 'rgba(0,0,0,.28)');
    for (let i = 0; i < 60; i++) R(rnd() * 384, 148 + rnd() * 66, 4, 2, 'rgba(255,255,255,.1)');
  } else { R(0, 138, 384, 78, '#dbe9f4'); R(0, 138, 384, 3, '#ffffff'); for (const x of [14, 46, 338, 372]) drawProp(g, 'pine', x, 150 + rnd() * 16); drawProp(g, 'rock', 92, 146); drawProp(g, 'stone', 300, 150); }
}
function drawScene(g, kind, t) {
  const bg = cached('s' + kind, () => { const c = document.createElement('canvas'); c.width = 384; c.height = 216; paintScene(c.getContext('2d'), kind); return c; });
  g.drawImage(bg, 0, 0);
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w, h); };
  if (kind === 'snow') for (let i = 0; i < 60; i++) R((i * 61 + t / 40) % 384, (i * 29 + t / 25) % 216, 2, 2, '#fff');
  if (kind === 'crypt') for (const x of [118, 262]) { R(x, 82, 5, 18, WOOD); R(x - 1, 72 + ((t / 150 | 0) % 2) * 2, 7, 10, '#ff8a2a'); R(x + 1, 76, 3, 5, '#ffe27a'); }
  if (kind === 'cave') for (let i = 0; i < 14; i++) R((i * 97) % 384 + Math.sin(t / 600 + i) * 6, 60 + (i * 41) % 90, 2, 2, '#c6ff3a');
  if (kind === 'alf') for (let i = 0; i < 22; i++) R((i * 83 + t / 120) % 384, 40 + (i * 43) % 130 + Math.sin(t / 700 + i) * 7, 2, 2, (i + (t / 400 | 0)) % 3 ? '#8fffe0' : '#ffd0f5');
  if (kind === 'forest') for (let i = 0; i < 16; i++) R((i * 89 + t / 90) % 384, 70 + (i * 37) % 100 + Math.sin(t / 500 + i) * 5, 2, 2, (i + (t / 300 | 0)) % 3 ? '#e8ff8a' : '#fff');
}

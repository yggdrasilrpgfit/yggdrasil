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

/* ---------- Heróis (72x80, pés em y=77, centro em x=36) ---------- */
const GOLD = '#e0a526', STEEL = '#a9b6cf', LEATHER = '#7a4a2b', DARK = '#35304a', BONE = '#e8dfc4', WOOD = '#8a5a30';
const OUTFIT = {
  novice:   { top:'#8a6a3f', pants:'#4d4a3a', cape:'#5c6b45', weapon:'knife' },
  sword:    { top:'#a8262f', pants:'#343a5c', cape:'#7a1620', weapon:'sword', armor:STEEL, shield:'#2b56b0' },
  knight:   { top:'#2b4a9e', pants:'#2b2f4a', cape:'#1d3274', weapon:'sword', armor:'#c3cee6', shield:'#c3cee6', head:'helm', plume:'#c22c34' },
  berserk:  { top:'#5a1a1a', pants:'#2e2430', cape:'#3b0f12', weapon:'axe', fur:'#8a7a66', head:'warpaint' },
  mage:     { top:'#3d2f8f', pants:'#2a2355', cape:'#2a1f66', weapon:'staff', orb:'#58d6ff', head:'mhat', hat:'#3d2f8f', robe:true },
  wizard:   { top:'#15508f', pants:'#10315a', cape:'#0d2a52', weapon:'staff', orb:'#ff8a2a', head:'mhat', hat:'#15508f', robe:true },
  necro:    { top:'#1f3b38', pants:'#152725', cape:'#0f1f1e', weapon:'staff', orb:'#6dff9e', head:'hood', hat:'#1f3b38', robe:true },
  archer:   { top:'#2f6b3a', pants:'#5a4630', cape:'#1f4a2a', weapon:'bow', head:'band', quiver:true },
  hunter:   { top:'#5c6423', pants:'#4a3322', cape:'#3f4418', weapon:'bow', head:'hood', hat:'#5c6423', quiver:true, fur:'#8a6a4a' },
  sentinel: { top:'#15586a', pants:'#22333f', cape:'#0f3d4c', weapon:'bow', head:'circlet', quiver:true, armor:'#8fa9b8' },
  thief:    { top:'#3f4352', pants:'#262835', cape:'#6b1f33', weapon:'daggers', scarf:'#a3243f', head:'band' },
  assassin: { top:'#2a1d3d', pants:'#1a1426', cape:'#1f0f33', weapon:'daggers', head:'hood', hat:'#2a1d3d', scarf:'#5b2a86', mask:true },
  trickster:{ top:'#b5541b', pants:'#2f3a2a', cape:'#1f5a3a', weapon:'daggers', scarf:'#2f8a4a', head:'horns' },
  acolyte:  { top:'#d9d0b8', pants:'#7a5a2f', cape:'#b08a2e', weapon:'mace', robe:true, stole:'#b02e34' },
  priest:   { top:'#e8e6f2', pants:'#8a7a9e', cape:'#3b4f9e', weapon:'holystaff', robe:true, stole:'#2b56b0', head:'circlet' },
  smith:    { top:'#6b4a2f', pants:'#2e2a30', cape:null, weapon:'mace', fur:'#5a4a3a', scarf:'#b3262c' },
  vendor:   { top:'#2f6b5a', pants:'#3f3550', cape:'#8c2f5e', weapon:'none', robe:true, stole:'#e0a526', head:'band' },
  seer:     { top:'#4a3a6e', pants:'#2a2240', cape:'#2a1f4a', weapon:'staff', orb:'#9df6ff', head:'hood', hat:'#4a3a6e', robe:true },
  norn:     { top:'#d9d4ea', pants:'#4a4466', cape:'#2f2a55', weapon:'none', robe:true, stole:'#c9a227', head:'hood', hat:'#8a84b8' },
  elfguide: { top:'#2f8a7a', pants:'#2a3f55', cape:'#7a5ab8', weapon:'bow', head:'circlet', robe:true, stole:'#e0a526' },
  monk:     { top:'#c4641a', pants:'#3f2c22', cape:null, weapon:'fists', scarf:'#e0a526', head:'band' },
};
const HAIRS = [[0, 2, 6, 7], [1, 3, 4, 5]]; // masculino, feminino
function heroSprite(look, cls, hat) {
  return cached(['h', look.sex || 0, look.mid || 0, look.cos || 0, look.skin, look.hair, look.hairColor, cls, hat].join(), () => {
    const o = OUTFIT[cls], s = Sprite(72, 80), skin = SKINS[look.skin], hair = HAIR_COLORS[look.hairColor], fem = look.sex === 1;
    if (o.cape) s.part(o.cape, P([25, 36], [47, 36], [57, 70], [50, 67], [45, 74], [36, 68], [27, 74], [22, 67], [15, 71]));
    if (o.quiver) { s.part(LEATHER, P([44, 26], [52, 30], [42, 52], [36, 48])); for (const [x, y] of [[47, 20], [51, 23], [54, 27]]) s.part('#d8d2c0', P([x, y + 6], [x + 2, y], [x + 5, y + 2])); }
    if (look.hair === 1 && o.head !== 'hood') s.part(hair, [E(36, 26, 14, 13), P([22, 24], [50, 24], [52, 44], [45, 40], [27, 40], [20, 44])]);
    if (look.hair === 3) s.part(hair, P([44, 12], [58, 16], [63, 30], [60, 46], [53, 54], [55, 36], [49, 24]));
    if (look.hair === 4) s.part(hair, [P([25, 16], [13, 22], [9, 38], [12, 52], [18, 40], [26, 26]), P([47, 16], [59, 22], [63, 38], [60, 52], [54, 40], [46, 26])]);
    if (look.hair === 5 && o.head !== 'hood') s.part(hair, [E(36, 24, 15, 14), P([21, 24], [51, 24], [52, 35], [20, 35])]);
    // pernas e botas
    s.part(o.pants, [P([27, 54], [36, 54], [34, 70], [26, 70]), P([36, 54], [45, 54], [46, 70], [38, 70])]);
    s.part(LEATHER, [P([25, 65], [34, 65], [34, 77], [22, 77], [22, 74]), P([38, 65], [47, 65], [50, 74], [50, 77], [38, 77])]);
    s.dot(GOLD, 26, 67, 7, 1).dot(GOLD, 39, 67, 7, 1);
    // braços, tronco
    s.part(o.top, [P([25, 37], [20, 41], [18, 51], [23, 52], [28, 43]), P([47, 37], [52, 41], [54, 51], [49, 52], [44, 43])]);
    s.part(LEATHER, [P([18, 48], [23, 49], [22, 55], [17, 54]), P([54, 48], [49, 49], [50, 55], [55, 54])]);
    s.part(skin, [E(19.5, 56.5, 3.4, 3.4), E(52.5, 56.5, 3.4, 3.4)]);
    s.part(o.top, P([25, 36], [47, 36], [45, 48], [o.robe ? 49 : 46, o.robe ? 68 : 60], [o.robe ? 23 : 26, o.robe ? 68 : 60], [27, 48]));
    if (fem && !o.robe) { s.part(o.top, P([28, 52], [44, 52], [50, 63], [22, 63])); s.dot(GOLD, 23, 61, 26, 1); }
    if (o.armor) { s.part(o.armor, P([26, 37], [46, 37], [43, 49], [36, 52], [29, 49])); s.dot(tone(o.armor, -.4), 36, 39, 1, 11).dot(GOLD, 34, 42, 5, 3);
      s.part(o.armor, [E(25, 39, 6, 4.5), E(47, 39, 6, 4.5)]); s.dot(GOLD, 23, 39, 2, 2).dot(GOLD, 48, 39, 2, 2); }
    else { s.dot(tone(o.top, -.45), 36, 40, 1, 12); for (let i = 0; i < 12; i++) s.dot(LEATHER, 28 + i, 38 + i, 3, 1); s.dot(GOLD, 33, 43, 3, 3); }
    if (o.stole) { s.part(o.stole, [Rr(29, 37, 4, 26), Rr(39, 37, 4, 26)]); s.dot(GOLD, 30, 58, 2, 3).dot(GOLD, 40, 58, 2, 3); }
    s.part(LEATHER, Rr(26, 51, 20, 4)); s.part(GOLD, Rr(33, 50, 6, 6)); s.dot(DARK, 35, 52, 2, 2);
    s.part(LEATHER, Rr(42, 55, 5, 6));
    if (o.fur) s.part(o.fur, [E(25, 37, 8, 5), E(47, 37, 8, 5), E(36, 36, 8, 3)]);
    if (o.scarf) s.part(o.scarf, [P([27, 34], [45, 34], [42, 40], [36, 42], [30, 40]), P([43, 37], [56, 42], [52, 46], [60, 52], [46, 46])]);
    // cabeça e rosto
    s.part(skin, [fem ? P([26, 17], [46, 17], [46, 27], [40, 33], [36, 35], [32, 33], [26, 27]) : P([25, 17], [47, 17], [47, 27], [42, 34], [36, 36], [30, 34], [25, 27]), E(24.5, 25, 2.5, 3), E(47.5, 25, 2.5, 3)]);
    const brow = tone(hair, -.55);
    s.dot(brow, 27, 21, 4, 1).dot(brow, 30, 22, 4, 1).dot(brow, 41, 21, 4, 1).dot(brow, 38, 22, 4, 1);
    for (const x of [29, 40]) s.dot('#f6f1e6', x, 24, 4, 3).dot('#221a2e', x + 1, 24, 2, 3).dot('#ffffff', x + 1, 24, 1, 1).dot('#221a2e', x, 23, 4, 1);
    s.dot(tone(skin, -.3), 36, 27, 1, 3).dot(tone(skin, -.55), 33, 32, 6, 1);
    if (fem) { s.dot('#221a2e', 28, 22, 2, 1).dot('#221a2e', 43, 22, 2, 1).dot('#c2506a', 33, 31, 6, 2).dot('#e8909a', 27, 28, 3, 1).dot('#e8909a', 42, 28, 3, 1); }
    if (o.head === 'warpaint') s.dot('#b3262c', 27, 28, 7, 2).dot('#b3262c', 39, 28, 7, 2).dot('#b3262c', 35, 15, 2, 7);
    if (o.mask) s.part(o.scarf, P([26, 28], [46, 28], [42, 36], [36, 38], [30, 36]));
    // cabelo
    if (look.hair === 2) s.part(hair, P([22, 27], [23, 12], [27, 16], [28, 5], [34, 11], [39, 2], [43, 11], [50, 7], [48, 15], [54, 16], [49, 27], [46, 17], [40, 20], [36, 14], [30, 21], [26, 18]));
    else if (look.hair === 6) { s.part(tone(hair, -.3), P([24, 23], [24, 15], [29, 11], [43, 11], [48, 15], [48, 23], [45, 18], [27, 18])); s.part(hair, P([31, 18], [29, 7], [34, 1], [41, 0], [44, 8], [41, 18])); }
    else if (look.hair === 7) s.part(hair, P([24, 23], [24, 15], [29, 11], [43, 11], [48, 15], [48, 23], [45, 18], [27, 18]));
    else s.part(hair, P([23, 29], [22, 18], [27, 10], [36, 8], [46, 10], [50, 18], [49, 29], [46, 20], [43, 23], [40, 16], [34, 21], [31, 16], [26, 20]));
    if (look.hair === 1) s.part(hair, [P([23, 20], [27, 20], [26, 42], [22, 40]), P([45, 20], [49, 20], [50, 40], [46, 42])]);
    if (look.hair === 3) s.part('#d6405a', Rr(46, 13, 4, 6));
    if (look.hair === 4) s.part('#d6405a', [Rr(22, 17, 4, 5), Rr(46, 17, 4, 5)]);
    if (look.hair === 5) s.part(hair, [P([22, 19], [27, 19], [28, 34], [21, 33]), P([45, 19], [50, 19], [51, 33], [44, 34])]);
    if (look.mid === 1) { for (const x of [27, 39]) s.dot('#1c1c28', x, 22, 7, 1).dot('#1c1c28', x, 27, 7, 1).dot('#1c1c28', x, 22, 1, 6).dot('#1c1c28', x + 6, 22, 1, 6); s.dot('#1c1c28', 34, 24, 5, 1); }
    if (look.mid === 2) { s.dot('#15101c', 24, 21, 24, 1).dot('#15101c', 39, 22, 7, 6); }
    if (look.mid === 3) { s.part('#3a3550', P([26, 27], [46, 27], [43, 34], [36, 37], [29, 34])); s.dot('#58d6ff', 35, 30, 3, 3); }
    const c = look.cos;
    if (c === 1) s.part('#8a6a42', P([23, 19], [25, 10], [36, 6], [47, 10], [49, 19]));
    if (c === 2) s.part('#3b4a9a', P([22, 34], [22, 13], [36, 3], [50, 13], [50, 34], [46, 34], [46, 18], [26, 18], [26, 34]));
    if (c === 3) s.part('#22202e', [P([16, 18], [56, 18], [50, 14], [22, 14]), P([26, 14], [34, 1], [46, 14])]);
    if (c === 4) { s.part('#cfe8ff', P([24, 17], [30, 13], [36, 7], [42, 13], [48, 17])); s.dot('#58d6ff', 35, 12, 3, 3); }
    if (c === 5) { s.part('#9aa3ad', P([23, 20], [26, 9], [46, 9], [49, 20])); s.part('#e8dcc0', [P([25, 14], [13, 2], [22, 17]), P([47, 14], [59, 2], [50, 17])]); }
    if (c === 6) { s.part('#ffcf3f', P([25, 16], [24, 5], [30, 11], [36, 2], [42, 11], [48, 5], [47, 16])); s.dot('#e0466a', 35, 11, 3, 3); }
    if (c === 7) s.part('#3f8f5a', P([24, 17], [22, 3], [30, 11], [36, 1], [42, 11], [50, 3], [48, 17]));
    if (c === 8) s.part('#55556a', [P([22, 36], [22, 13], [36, 5], [50, 13], [50, 36], [45, 20], [27, 20]), P([23, 14], [20, 1], [31, 9]), P([49, 14], [52, 1], [41, 9])]);
    if (c === 9) s.part('#d9c9a0', [P([24, 16], [6, 12], [4, 0], [14, 8], [26, 10]), P([48, 16], [66, 12], [68, 0], [58, 8], [46, 10])]);
    if (c === 10) s.part('#eef4ff', [P([26, 14], [12, 0], [32, 9]), P([46, 14], [60, 0], [40, 9]), P([32, 11], [36, 0], [40, 11])]);
    // cobertura da classe (o chapéu equipado substitui)
    if (!hat) {
      if (o.head === 'helm') { s.part(o.armor, P([22, 26], [23, 12], [30, 7], [42, 7], [49, 12], [50, 26], [45, 27], [44, 19], [28, 19], [27, 27])); s.part(GOLD, Rr(28, 17, 16, 3)); s.part(o.plume, P([34, 8], [33, 1], [46, 0], [56, 10], [46, 7], [40, 9])); }
      if (o.head === 'mhat') { s.part(o.hat, P([24, 17], [34, 0], [50, 2], [42, 8], [48, 17])); s.part(o.hat, E(36, 17, 22, 4.5)); s.part(GOLD, Rr(26, 12, 20, 3)); s.part(o.orb, E(36, 13, 2.5, 2.5)); }
      if (o.head === 'hood') { s.part(o.hat, P([21, 36], [20, 18], [28, 7], [38, 4], [48, 10], [52, 20], [51, 36], [46, 32], [47, 20], [42, 14], [30, 14], [25, 20], [26, 32])); }
      if (o.head === 'band') s.part(o.scarf || '#b3262c', [Rr(23, 16, 26, 4), P([48, 17], [58, 20], [55, 24], [47, 20])]);
      if (o.head === 'circlet') { s.part(GOLD, Rr(24, 16, 24, 3)); s.part('#58d6ff', P([33, 17], [36, 12], [39, 17], [36, 21])); }
      if (o.head === 'horns') s.part(GOLD, [P([27, 16], [16, 10], [18, 1], [21, 9], [31, 12]), P([45, 16], [56, 10], [54, 1], [51, 9], [41, 12])]);
    } else drawHat(s, hat);
    drawWeapon(s, o, skin);
    return s;
  });
}
function drawHat(s, hat) {
  if (hat === 'cap') { s.part(LEATHER, P([22, 20], [24, 11], [31, 7], [43, 8], [49, 13], [50, 20])); s.part('#5a3520', Rr(21, 18, 30, 3)); s.dot(GOLD, 35, 12, 3, 3); }
  if (hat === 'horns') { s.part(BONE, [P([23, 16], [12, 12], [11, 0], [17, 8], [26, 10]), P([49, 16], [60, 12], [61, 0], [55, 8], [46, 10])]); s.part(STEEL, P([22, 21], [25, 10], [36, 6], [47, 10], [50, 21])); s.part(GOLD, Rr(22, 18, 28, 3)); s.part(STEEL, Rr(35, 19, 3, 9)); }
  if (hat === 'wizard') { s.part('#4a2f9e', P([23, 17], [33, 0], [52, 1], [43, 8], [49, 17])); s.part('#4a2f9e', E(36, 17, 23, 4.5)); s.part(GOLD, Rr(26, 12, 21, 3)); s.dot('#ffe58a', 38, 6, 3, 3); }
  if (hat === 'flowers') { s.part('#3f7a3a', Rr(22, 15, 28, 4)); for (const [x, c] of [[24, '#d6405a'], [31, '#f2c23a'], [38, '#e8e2f5'], [46, '#d6405a']]) { s.part(c, E(x, 16, 3.2, 3.2)); s.dot(GOLD, x - 1, 15, 2, 2); } }
  if (hat === 'wolfhood') { s.part('#6d6f7c', [P([19, 34], [20, 16], [23, 2], [30, 9], [42, 9], [49, 2], [52, 16], [53, 34], [47, 28], [47, 18], [25, 18], [25, 28])]); s.part('#8b8d9a', E(36, 14, 13, 7)); s.dot('#f2b233', 29, 11, 3, 2).dot('#f2b233', 41, 11, 3, 2); for (const x of [27, 31, 40, 44]) s.dot(BONE, x, 19, 2, 3); }
  if (hat === 'wings') { s.part('#d9e2f2', [P([24, 17], [8, 4], [12, 12], [7, 12], [12, 17], [10, 20], [24, 21]), P([48, 17], [64, 4], [60, 12], [65, 12], [60, 17], [62, 20], [48, 21])]); s.part(GOLD, Rr(24, 16, 24, 4)); s.part('#58d6ff', E(36, 18, 2.5, 2.5)); }
  if (hat === 'crown') { s.part(GOLD, P([23, 19], [23, 5], [29, 11], [36, 2], [43, 11], [49, 5], [49, 19])); s.dot('#d6405a', 35, 13, 3, 3).dot('#58d6ff', 26, 14, 2, 2).dot('#58d6ff', 44, 14, 2, 2); }
}
function drawWeapon(s, o, skin) {
  const w = o.weapon, blade = (x, y0, y1) => { s.part(STEEL, P([x, y0 + 7], [x + 3.5, y0], [x + 7, y0 + 7], [x + 7, y1], [x, y1])); s.dot('#eef4ff', x + 2, y0 + 7, 1, y1 - y0 - 8).dot(tone(STEEL, -.35), x + 3, y0 + 7, 1, y1 - y0 - 8); };
  if (w === 'sword') { blade(56, 12, 52); s.part(GOLD, [Rr(52, 51, 15, 4), E(59.5, 65, 3, 3)]); s.part(LEATHER, Rr(57, 55, 5, 9)); s.part(skin, E(57, 57, 4, 4)); }
  if (w === 'axe') { s.part(WOOD, Rr(56, 12, 4, 60)); s.part(STEEL, [P([58, 16], [70, 10], [71, 34], [58, 28]), P([58, 16], [48, 12], [46, 30], [58, 28])]); s.dot('#8a1f1f', 66, 30, 3, 3).dot(GOLD, 55, 20, 6, 3); s.part(skin, E(56, 56, 4, 4)); }
  if (w === 'staff' || w === 'holystaff') { s.part(WOOD, Rr(56, 16, 4, 60)); if (w === 'staff') { s.part(WOOD, [P([52, 18], [50, 6], [55, 13]), P([64, 18], [66, 6], [61, 13])]); s.part(o.orb, E(58, 10, 6, 6)); s.dot('#ffffff', 55, 7, 2, 2); } else { s.part(GOLD, [E(58, 10, 8, 8)]); s.part('#fff3b0', E(58, 10, 4, 4)); s.part(GOLD, Rr(57, 0, 3, 5)); } s.part(skin, E(57, 56, 4, 4)); }
  if (w === 'bow') { s.part(WOOD, P([56, 14], [62, 18], [68, 32], [69, 44], [68, 56], [62, 70], [56, 74], [61, 62], [63, 44], [61, 26])); s.dot('#e8e4d6', 57, 16, 1, 57).dot(GOLD, 63, 40, 5, 8); s.part(skin, E(60, 52, 3.5, 3.5)); }
  if (w === 'daggers') { blade(55, 36, 56); s.part(LEATHER, Rr(57, 56, 4, 7)); s.part(GOLD, Rr(53, 54, 12, 3)); s.part(STEEL, P([12, 57], [19, 57], [18, 70], [14, 76], [12, 68])); s.part(GOLD, Rr(9, 55, 13, 3)); s.part(skin, [E(19, 57, 3.5, 3.5), E(54, 57, 3.5, 3.5)]); }
  if (w === 'knife') { blade(55, 34, 55); s.part(LEATHER, Rr(56, 55, 5, 8)); s.part(skin, E(55, 57, 4, 4)); }
  if (w === 'mace') { s.part(WOOD, Rr(56, 28, 4, 38)); s.part(STEEL, [E(58, 24, 8, 8), P([58, 12], [61, 18], [55, 18]), P([70, 24], [64, 27], [64, 21]), P([46, 24], [52, 21], [52, 27])]); s.part(skin, E(57, 57, 4, 4)); }
  if (w === 'fists') { s.part('#b3262c', [E(19, 56, 5, 5), E(53, 56, 5, 5)]); s.dot('#e8e2d0', 16, 54, 7, 2).dot('#e8e2d0', 50, 54, 7, 2); }
  if (o.shield) { s.part(o.shield, P([5, 42], [27, 42], [27, 58], [16, 70], [5, 58])); s.part(GOLD, [Rr(14, 45, 4, 20), Rr(8, 50, 16, 4)]); s.part(STEEL, E(16, 52, 3.5, 3.5)); }
}
// Set Divino completo: luzes azul-claras girando (só fora da batalha). front separa o que passa atrás e na frente.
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
function drawHero(g, x, y, look, cls, hat, k = 1) { heroSprite(look, cls, hat).draw(g, x - 36 * k, y - 77 * k, k); }

/* ---------- Monstros (olhando para a esquerda, em direção ao herói) ---------- */
const eyes = (s, x1, x2, y, glow) => { for (const x of [x1, x2]) s.dot('#160c1c', x - 1, y - 1, 6, 5).dot(glow, x, y, 4, 3).dot('#fff6c8', x + 1, y, 1, 1); s.dot('#160c1c', x1 + 2, y - 2, 4, 2).dot('#160c1c', x2 - 2, y - 2, 4, 2); };
function sapBody(s, a, queen) {
  s.part(a, [E(36, 52, 26, 19), P([16, 46], [30, 20], [40, 30], [46, 18], [56, 46]), E(14, 66, 11, 5), E(58, 66, 12, 5)]);
  s.part(tone(a, .45), E(21, 50, 4, 7), { line:false, flat:true }); s.dot('#fff6d0', 20, 46, 3, 4).dot(tone(a, .45), 49, 62, 3, 3).dot(tone(a, .45), 56, 54, 2, 2);
  eyes(s, 22, 40, 46, '#ff5a3a'); s.part('#4a1424', P([22, 57], [46, 56], [42, 65], [28, 66])); for (const x of [25, 33, 40]) s.part(BONE, P([x, 57], [x + 5, 57], [x + 2.5, 62]), { line:false });
  if (queen) { s.part('#4f8a3a', [P([22, 30], [8, 8], [28, 22]), P([50, 30], [66, 8], [46, 22])]); s.part(GOLD, P([24, 27], [22, 8], [31, 17], [37, 3], [43, 17], [52, 8], [49, 27])); s.dot('#d6405a', 35, 18, 4, 4); }
  else { s.part('#7a4a2b', E(37, 26, 16, 8)); s.part('#7a4a2b', Rr(36, 12, 4, 8)); s.part('#5fae45', P([39, 16], [52, 7], [60, 13], [49, 21])); for (let x = 24; x < 52; x += 6) s.dot(tone('#7a4a2b', -.4), x, 24 + (x % 4), 3, 2); }
}
function wolfBody(s, fur, mane, eye) {
  s.part(tone(fur, -.2), [P([56, 40], [70, 18], [72, 34], [66, 48]), Rr(46, 54, 7, 18), Rr(24, 54, 7, 18)]);
  s.part(fur, [E(44, 46, 22, 14), P([30, 34], [52, 36], [46, 56], [24, 56]), P([52, 46], [64, 48], [62, 72], [54, 72], [56, 60]), P([28, 50], [38, 50], [36, 72], [28, 72])]);
  s.part(mane, P([20, 22], [30, 18], [32, 26], [42, 22], [40, 32], [52, 32], [44, 40], [50, 46], [34, 52], [26, 46]));
  s.part(fur, [P([22, 24], [36, 30], [34, 46], [22, 48], [4, 46], [2, 39], [16, 34]), P([22, 28], [20, 10], [30, 26]), P([30, 28], [34, 12], [38, 30])]);
  s.dot('#160c1c', 2, 38, 5, 4); eyes(s, 17, 27, 33, eye);
  s.part('#4a1424', P([5, 45], [24, 47], [21, 53], [9, 51])); for (const x of [8, 12, 17]) s.part(BONE, P([x, 45], [x + 4, 45], [x + 2, 50]), { line:false });
  for (const x of [28, 46, 54]) s.dot(BONE, x, 71, 2, 2).dot(BONE, x + 4, 71, 2, 2);
}
function ravenBody(s) {
  const c = '#33285a';
  s.part(tone(c, -.2), P([40, 34], [70, 4], [68, 18], [72, 22], [64, 28], [68, 34], [54, 46]));
  s.part(c, [E(38, 42, 17, 13), P([48, 46], [70, 58], [66, 62], [58, 58], [56, 62], [44, 52]), E(24, 28, 11, 11)]);
  s.part(tone(c, .12), P([34, 38], [58, 14], [56, 28], [62, 30], [54, 36], [60, 44], [42, 50]));
  s.part('#d98a1e', P([16, 24], [1, 34], [6, 36], [4, 40], [18, 34])); eyes(s, 18, 28, 26, '#ff3a4a');
  s.part('#d98a1e', [Rr(32, 54, 3, 10), Rr(43, 54, 3, 10), Rr(28, 63, 9, 3), Rr(40, 63, 9, 3)]);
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
function trollBody(s) {
  const c = '#6f7a5e';
  s.part(tone(c, -.15), [Rr(22, 54, 11, 22), Rr(44, 54, 11, 22)]);
  s.part(c, [E(40, 40, 24, 20), E(18, 36, 10, 10), E(62, 36, 10, 10), P([10, 38], [22, 40], [16, 66], [4, 64]), P([70, 38], [58, 40], [62, 66], [76, 64]), E(10, 66, 8, 7), E(69, 66, 8, 7)]);
  s.part('#3f5a2f', [E(56, 24, 11, 6), E(24, 24, 7, 4)]); s.part('#8c8577', [P([60, 22], [70, 8], [70, 28]), P([50, 20], [55, 6], [62, 22])]);
  s.part(c, E(34, 24, 14, 13)); s.part(tone(c, .1), E(33, 29, 5, 6)); eyes(s, 24, 39, 20, '#ffb52e');
  s.part('#3a1c24', P([24, 33], [44, 33], [40, 38], [28, 38])); s.part(BONE, [P([24, 37], [26, 27], [30, 36]), P([38, 36], [42, 27], [44, 37])]);
  s.part(LEATHER, P([22, 52], [58, 52], [54, 64], [46, 58], [40, 66], [32, 58], [26, 64]));
  s.part(WOOD, P([4, 66], [10, 70], [22, 30], [20, 20], [10, 24])); s.part('#8c8577', E(17, 18, 9, 10));
}
function giantBody(s) {
  const c = '#6fa6cf';
  s.part('#24416b', P([30, 36], [72, 36], [88, 92], [70, 84], [60, 94], [42, 84], [20, 92]));
  s.part('#2f3c58', [Rr(34, 70, 13, 24), Rr(56, 70, 13, 24)]); s.part(LEATHER, [Rr(30, 86, 19, 10), Rr(54, 86, 19, 10)]);
  s.part(c, [P([28, 36], [74, 36], [66, 72], [36, 72]), P([30, 38], [14, 50], [10, 68], [20, 70], [34, 50]), P([72, 38], [88, 50], [88, 68], [78, 68], [68, 50]), E(15, 72, 8, 8), E(83, 71, 8, 8)]);
  s.part('#c9d8ea', [E(28, 38, 13, 9), E(74, 38, 13, 9)]); s.part(LEATHER, Rr(34, 66, 34, 7)); s.part(GOLD, E(51, 69, 5, 5));
  s.part(c, E(51, 25, 16, 16)); eyes(s, 40, 56, 22, '#bff6ff');
  s.part('#e8f4ff', P([35, 30], [46, 33], [51, 30], [56, 33], [67, 30], [64, 50], [58, 46], [55, 62], [50, 50], [44, 58], [43, 46], [37, 48]));
  s.part('#9fd8f5', [P([36, 17], [30, 2], [43, 11], [46, 0], [51, 11], [57, 0], [60, 11], [73, 2], [66, 17])]);
  s.part(WOOD, Rr(80, 20, 6, 62)); s.part('#cfefff', [P([68, 14], [94, 8], [95, 38], [72, 34]), P([72, 14], [66, 2], [80, 12])]);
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
function wispBody(s) {
  const c = '#8ff0c8';
  s.part('#3f9a7a', [P([22, 44], [36, 70], [30, 52], [44, 62], [46, 46]), E(12, 24, 4, 4), E(56, 54, 5, 5)]);
  s.part(c, [E(32, 36, 19, 18), P([20, 26], [28, 6], [34, 20], [46, 4], [46, 24], [58, 18], [50, 34])]);
  s.part('#e8fff2', E(29, 38, 11, 10), { line:false, flat:true }); eyes(s, 20, 34, 33, '#2a8f6a'); s.part('#1f5a4a', E(27, 45, 4, 3));
}
function thornBody(s, c, king) {
  const k = king ? 1.3 : 1, Q = (...p) => P(...p.map(([x, y]) => [x * k, y * k]));
  s.part(tone(c, -.2), [Q([22, 54], [30, 54], [24, 74], [12, 74]), Q([42, 54], [50, 54], [62, 74], [50, 74])]);
  s.part(c, [E(36 * k, 42 * k, 20 * k, 22 * k), Q([20, 36], [4, 22], [8, 38], [2, 50], [18, 48]), Q([52, 36], [68, 20], [64, 38], [72, 52], [54, 48])]);
  s.part('#d9c48a', [Q([18, 30], [8, 14], [26, 24]), Q([54, 30], [66, 12], [46, 22]), Q([30, 22], [32, 6], [40, 20]), Q([16, 56], [4, 64], [20, 62]), Q([56, 56], [70, 62], [54, 64])]);
  s.part('#3f7a3a', [E(24 * k, 24 * k, 9 * k, 6 * k), E(50 * k, 28 * k, 8 * k, 6 * k)]);
  eyes(s, Math.round(25 * k), Math.round(40 * k), Math.round(37 * k), king ? '#ff4ad0' : '#ffb52e');
  s.part('#241424', Q([24, 50], [48, 49], [42, 58], [30, 58])); for (const x of [27, 34, 41]) s.part(BONE, Q([x, 50], [x + 4, 50], [x + 2, 55]), { line:false });
  if (king) { s.part(GOLD, Q([22, 22], [20, 4], [28, 12], [36, 0], [44, 12], [52, 4], [50, 22])); s.dot('#ff4ad0', Math.round(34 * k), Math.round(14 * k), 4, 4); }
}
function stagBody(s) {
  const c = '#b9a8e8';
  s.part(tone(c, -.2), [Rr(48, 54, 5, 21), Rr(30, 54, 5, 21)]);
  s.part(c, [E(46, 48, 20, 12), P([52, 46], [66, 52], [64, 76], [58, 76], [57, 58]), P([30, 50], [40, 50], [36, 76], [30, 76]), P([28, 26], [40, 30], [44, 46], [30, 52]), P([64, 40], [72, 36], [70, 48])]);
  s.part(c, [P([20, 22], [34, 24], [38, 34], [24, 38], [8, 40], [6, 34], [18, 28]), P([30, 22], [42, 18], [36, 28])]);
  s.part('#8ff0ff', [P([26, 22], [14, 2], [20, 4], [22, 12], [24, 0], [29, 8], [31, 22]), P([32, 22], [44, 0], [44, 10], [56, 4], [48, 14], [58, 16], [38, 22])]);
  s.dot('#160c1c', 7, 34, 3, 3); s.dot('#160c1c', 22, 27, 5, 4).dot('#fff6a0', 23, 28, 3, 2);
  s.part('#e8dcff', [E(34, 46, 6, 8)], { line:false }); for (const [x, y] of [[46, 44], [54, 50], [40, 52]]) s.dot('#e0fbff', x, y, 3, 3);
}
function darkelfBody(s) {
  const skin = '#8a7ac4';
  s.part('#2a1c48', P([24, 32], [48, 32], [60, 72], [48, 68], [40, 76], [30, 68], [16, 72]));
  s.part('#3a3050', [Rr(27, 52, 7, 22), Rr(38, 52, 7, 22)]); s.part('#1c1430', [Rr(24, 68, 11, 9), Rr(37, 68, 11, 9)]);
  s.part('#4a3a78', P([25, 33], [47, 33], [44, 56], [28, 56])); s.part(GOLD, Rr(27, 51, 18, 3));
  s.part(skin, [P([26, 36], [14, 46], [12, 54], [19, 54], [28, 43]), P([46, 36], [56, 44], [58, 52], [52, 54], [44, 43])]);
  s.part(skin, [E(36, 22, 11, 12), P([26, 20], [12, 10], [24, 27]), P([46, 20], [60, 10], [48, 27])]); eyes(s, 28, 39, 21, '#ff5a8a');
  s.part('#e8e4f5', [P([24, 18], [28, 8], [38, 5], [48, 10], [49, 20], [52, 40], [44, 24], [40, 14], [32, 17], [27, 24], [22, 36])]);
  s.part(STEEL, P([13, 54], [16, 54], [6, 24], [3, 22])); s.part(GOLD, P([9, 53], [20, 49], [21, 52], [10, 56]));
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
function surtrBody(s) {
  const c = '#4a2c2a', fire = '#ff7a1e', core = '#ffd45c';
  s.part('#8a1f1a', P([30, 36], [72, 36], [90, 92], [70, 82], [60, 94], [42, 82], [16, 94]));
  s.part('#2a1a1c', [Rr(34, 68, 13, 26), Rr(56, 68, 13, 26), Rr(29, 86, 20, 10), Rr(54, 86, 20, 10)]);
  s.part(c, [P([26, 36], [76, 36], [66, 72], [36, 72]), P([30, 38], [14, 50], [10, 68], [21, 70], [34, 50]), P([72, 38], [88, 50], [88, 68], [78, 68], [68, 50]), E(15, 72, 8, 8), E(83, 70, 8, 8), E(51, 25, 15, 15)]);
  s.part(fire, [P([40, 46], [51, 62], [62, 46], [55, 52], [51, 42], [47, 52]), Rr(34, 66, 34, 6)], { line:false });
  eyes(s, 40, 56, 22, core);
  s.part(fire, P([36, 16], [28, 0], [42, 8], [48, 0], [52, 9], [62, 0], [62, 10], [74, 3], [66, 18]));
  s.part(fire, P([76, 66], [72, 38], [80, 30], [74, 20], [86, 2], [92, 18], [88, 28], [96, 34], [88, 66]));
  s.part(core, P([80, 64], [79, 36], [85, 14], [86, 40], [85, 64]), { line:false }); s.part(GOLD, Rr(73, 65, 22, 5));
}
const ART = {
  surtr: [96, 96, s => surtrBody(s)],
  boar: [76, 68, s => boarBody(s, '#8a5a3c', '#4a2c1c')], goldboar: [76, 68, s => boarBody(s, '#d8a53a', '#fff0a0')],
  nisse: [62, 66, s => nisseBody(s, '#5a6f8a', '#c0392b')], vittra: [62, 66, s => nisseBody(s, '#4f8a5a', '#6a4a9a')],
  bear: [80, 74, s => bearBody(s, '#dce8f0')], lindorm: [76, 76, s => wormBody(s, '#4f8a5a')],
  gjenganger: [70, 78, s => draugrBody(s, '#a8a090', '#4a3a2a')], mara: [70, 78, s => draugrBody(s, '#d8d4f0', '#1c1430', { eye:'#ff4a6a' })],
  rime: [70, 78, s => draugrBody(s, '#a9d8f5', '#2f5f8f', { eye:'#ffffff' })], hound: [76, 76, s => wolfBody(s, '#3a2c34', '#8a4a3a', '#ff4a2a')],
  wisp: [68, 72, s => wispBody(s)], thorn: [76, 76, s => thornBody(s, '#5f7a34')], thornking: [96, 98, s => thornBody(s, '#5a3f6a', true)],
  stag: [76, 78, s => stagBody(s)], darkelf: [70, 78, s => darkelfBody(s)],
  slime: [72, 72, s => sapBody(s, '#e8962a')], alpha: [72, 72, s => sapBody(s, '#c2561f', true)],
  wolf: [76, 76, s => wolfBody(s, '#5f6677', '#3d4252', '#ffb52e')], frost: [76, 76, s => wolfBody(s, '#9cc7e0', '#e8f6ff', '#3ae0ff')],
  raven: [74, 68, s => ravenBody(s)], draugr: [70, 78, s => draugrBody(s, '#6f9e8a', '#2f3f44')], wight: [70, 78, s => draugrBody(s, '#9e8ac4', '#3a2a66', { eye:'#e8a8ff' })],
  jarl: [70, 78, s => draugrBody(s, '#7fb8a4', '#7a1f28', { crown:true, eye:'#ffe14a' })], troll: [80, 76, s => trollBody(s)], giant: [96, 96, s => giantBody(s)],
  worm: [76, 76, s => wormBody(s, '#8a4a6a')], gnawer: [96, 96, s => wormBody(s, '#4f3f7a', true)],
};
const BOSS_SCALE = { alpha:1.5, jarl:1.5, thornking:1.4 };
function monsterSprite(key) { const n = MONSTERS[key].sprite, P_ = { slime:'slime', alpha:'slime', wolf:'wolf', frost:'frost', raven:'raven', worm:'worm', draugr:'draugr', wight:'wight', troll:'troll', wisp:'wisp', thorn:'thorn', thornking:'thornking', stag:'stag', darkelf:'darkelf', giant:'giant', lindorm:'lindorm', nisse:'nisse' }[n], sp = baseSprite(key); return P_ ? skin(P_, sp) : sp; }
function baseSprite(key) { const [w, h, draw] = ART[MONSTERS[key].sprite]; return cached('m' + key, () => { const s = Sprite(w, h); draw(s);
  s.px.forEach((c, i) => { // volume: luz em cima, sombra embaixo, com pontilhado
    if (!c || c.length !== 7) return; const x = i % w, y = i / w | 0, step = Math.round((0.5 - y / h) * 4 + ((x + y) % 2 ? 0.25 : -0.25));
    if (step) s.px[i] = tone(c, step * 0.08);
  });
  return s; }); }

/* ---------- Objetos de cenário (base centrada embaixo) ---------- */
const PROPS = {
  raidstone: [300, 190, s => {
    s.part('#3c4056', E(150, 166, 146, 23)); s.part('#565b76', E(150, 160, 122, 18)); s.part('#6d7290', E(150, 155, 88, 12));
    for (const [x, y, h] of [[24, 166, 96], [66, 142, 122], [234, 142, 122], [276, 166, 96]]) {
      s.part('#7d8296', P([x - 19, y], [x - 16, y - h + 16], [x - 2, y - h], [x + 16, y - h + 18], [x + 19, y])); s.part('#565b76', Rr(x - 22, y - 8, 44, 12));
      for (const k of [24, 48, 72]) { s.dot('#7dffea', x - 2, y - h + k, 4, 16); s.dot('#7dffea', x - 7, y - h + k + 4, 14, 3); }
    }
    s.part('#3a2a52', P([112, 156], [124, 108], [176, 108], [188, 156])); s.part('#8a1f3a', E(150, 105, 34, 11));
    s.part('#ff5a1e', P([126, 104], [130, 58], [140, 78], [150, 14], [161, 72], [171, 48], [175, 104])); s.part('#ffd45c', P([137, 104], [149, 52], [163, 104]), { line:false });
    s.part(GOLD, [Rr(118, 120, 64, 5), Rr(147, 128, 6, 24)]);
  }],
  pine: [52, 84, s => { s.part(WOOD, Rr(22, 66, 8, 17)); for (const [y, w] of [[68, 25], [52, 22], [37, 18], [23, 13]]) s.part('#1f5f46', P([26 - w, y], [26, y - 24], [26 + w, y], [26 + w / 3, y - 4], [26, y + 3], [26 - w / 3, y - 4])); }],
  oak: [70, 80, s => { s.part('#6e4526', P([27, 78], [31, 44], [39, 44], [44, 78])); s.part('#2f7a3a', [E(35, 30, 28, 23), E(17, 42, 15, 12), E(53, 42, 15, 12), E(35, 14, 18, 12)]); s.part('#4a9a3f', [E(26, 20, 11, 8), E(47, 28, 9, 7), E(19, 38, 7, 5)], { line:false }); }],
  rock: [36, 26, s => { s.part('#7d8296', P([2, 24], [6, 9], [15, 3], [27, 6], [34, 24])); s.dot('#565b70', 16, 10, 1, 9).dot('#4a7a3a', 5, 22, 9, 3); }],
  house: [112, 100, s => longhouse(s, '#8c3a2e')], smithy: [112, 100, s => { longhouse(s, '#4b4f66'); s.part('#2a2233', Rr(16, 68, 22, 28)); s.part('#ff7a1e', P([19, 92], [24, 74], [28, 86], [31, 78], [35, 92])); s.part(STEEL, P([72, 84], [94, 84], [88, 90], [88, 96], [80, 96], [80, 90])); }],
  shop: [112, 100, s => { longhouse(s, '#2f6b5a'); for (const [x, c] of [[18, '#d6405a'], [28, '#3aa0ff'], [84, '#6fd36f'], [94, '#c07bff']]) { s.part(c, E(x, 90, 4, 5)); s.part(BONE, Rr(x - 1, 82, 3, 4)); } }],
  tent: [72, 72, s => { s.part('#5b2f7a', P([4, 70], [36, 6], [68, 70])); s.part('#1a1028', P([26, 70], [36, 34], [46, 70])); s.part(GOLD, [E(36, 6, 4, 4), Rr(12, 56, 8, 3), Rr(52, 56, 8, 3)]); s.dot('#9df6ff', 34, 50, 5, 5); }],
  portal: [64, 80, s => { s.part('#8d93a8', [Rr(4, 24, 14, 54), Rr(46, 24, 14, 54), E(32, 28, 28, 25)]); s.part('#5a2fc4', [E(32, 32, 16, 18), Rr(16, 32, 32, 46)]); s.part('#a98bff', E(32, 48, 9, 19), { line:false }); for (const [x, y] of [[9, 40], [9, 56], [52, 40], [52, 56], [30, 8]]) s.dot('#7de3ff', x, y, 4, 7); }],
  cave: [128, 96, s => { s.part('#5f6478', P([2, 94], [10, 46], [30, 16], [60, 4], [96, 14], [118, 44], [126, 94])); s.part('#140d24', [E(62, 62, 28, 30), Rr(34, 62, 56, 32)]); for (const x of [42, 56, 70, 80]) s.part('#b9bccb', P([x, 34], [x + 8, 34], [x + 4, 46])); s.part('#4a2f2a', [P([8, 94], [26, 50], [34, 60], [22, 94]), P([120, 94], [100, 44], [92, 58], [104, 94])]); s.dot('#c6ff3a', 52, 58, 4, 3).dot('#c6ff3a', 70, 58, 4, 3); }],
  stone: [28, 44, s => { s.part('#8d93a8', P([4, 42], [6, 10], [14, 2], [22, 10], [24, 42])); s.dot('#58d6ff', 13, 12, 2, 18).dot('#58d6ff', 10, 16, 8, 2).dot('#58d6ff', 10, 24, 8, 2); }],
  elftree: [60, 88, s => { s.part('#8a7a9a', P([24, 86], [28, 40], [34, 40], [38, 86])); s.part('#2f8a8a', [E(30, 30, 24, 20), E(15, 44, 13, 11), E(46, 44, 13, 11), E(30, 14, 15, 12)]); s.part('#54c4b0', [E(22, 20, 10, 8), E(40, 30, 9, 7)], { line:false }); for (const [x, y] of [[14, 40], [30, 26], [46, 44], [36, 10]]) s.dot('#e8fff0', x, y, 2, 2); }],
  mushroom: [40, 44, s => { s.part('#e8dfc4', P([14, 42], [16, 20], [24, 20], [26, 42])); s.part('#a85ac4', P([2, 22], [8, 8], [20, 3], [32, 8], [38, 22])); for (const [x, y] of [[10, 14], [21, 8], [28, 16]]) s.part('#ffe0ff', E(x, y, 2.5, 2), { line:false }); }],
  crystal: [32, 44, s => { s.part('#6ad8f0', [P([10, 42], [8, 14], [16, 2], [22, 14], [20, 42]), P([2, 42], [2, 26], [7, 20], [11, 30], [11, 42]), P([20, 42], [22, 24], [28, 18], [30, 30], [27, 42])]); s.dot('#e8ffff', 13, 14, 2, 16); }],
  elfhouse: [112, 100, s => { s.part('#d8d0e0', Rr(20, 52, 72, 44)); s.part('#3a7a9a', P([6, 56], [30, 30], [56, 4], [82, 30], [106, 56])); s.part(GOLD, [E(56, 5, 4, 4), Rr(12, 53, 88, 4)]); s.part('#5a3f7a', [Rr(46, 68, 20, 28), E(56, 69, 10, 10)]); for (const x of [28, 76]) { s.part('#5a3f7a', E(x + 4, 72, 8, 10)); s.dot('#bff6ff', x + 1, 68, 7, 9); } }],
  thicket: [128, 96, s => { s.part('#4a3458', [P([2, 94], [12, 48], [34, 20], [62, 8], [94, 18], [116, 44], [126, 94])]); s.part('#140c22', [E(62, 64, 27, 28), Rr(35, 64, 54, 30)]); s.part('#d9c48a', [P([20, 42], [6, 24], [28, 34]), P([50, 16], [50, 0], [60, 13]), P([92, 24], [110, 8], [102, 34]), P([112, 56], [127, 48], [116, 68]), P([14, 62], [0, 56], [12, 74])]); s.part('#3f7a5a', [E(30, 40, 12, 8), E(96, 46, 13, 8), E(66, 22, 14, 8)]); s.dot('#ff4ad0', 52, 60, 4, 3).dot('#ff4ad0', 70, 60, 4, 3); }],
  portal_alfheim: [64, 80, s => gate(s, '#1f8a7a', '#8fffe0', '#fff6a0')],
  portal_helheim: [64, 80, s => gate(s, '#2a1c38', '#6a4a8a', '#7dffb0')],
  portal_jotunheim: [64, 80, s => gate(s, '#3a7ab0', '#cfefff', '#ffffff')],
  rootgate: [128, 96, s => { s.part('#6e4526', [P([4, 94], [14, 40], [40, 12], [68, 6], [100, 18], [118, 46], [124, 94], [104, 94], [96, 48], [66, 28], [36, 46], [28, 94])]); s.part('#140d24', [E(64, 62, 30, 30), Rr(34, 62, 62, 32)]); s.part('#4a2f1a', [P([20, 94], [36, 60], [40, 94]), P([108, 94], [90, 56], [86, 94])]); s.part('#2f7a3a', [E(34, 20, 16, 10), E(94, 22, 18, 11), E(64, 8, 14, 7)]); s.dot('#8fff6a', 54, 60, 4, 3).dot('#8fff6a', 72, 60, 4, 3); }],
  barrow: [128, 96, s => { s.part('#4a5a42', [E(64, 70, 60, 40), Rr(4, 70, 120, 24)]); s.part('#8d93a8', [Rr(34, 44, 12, 50), Rr(82, 44, 12, 50), Rr(28, 34, 72, 12)]); s.part('#140d24', Rr(46, 46, 36, 48)); s.part('#6a6f84', P([46, 46], [62, 46], [58, 94], [46, 94])); s.dot('#7dffb0', 68, 62, 4, 3).dot('#7dffb0', 76, 62, 4, 3).dot('#58d6ff', 60, 36, 8, 6); }],
  passgate: [128, 96, s => { s.part('#7f97b4', [P([2, 94], [10, 30], [24, 44], [32, 6], [50, 94]), P([126, 94], [118, 26], [104, 46], [94, 4], [78, 94])]); s.part('#1c2c4a', P([46, 94], [50, 40], [64, 24], [80, 42], [82, 94])); s.part('#e8f6ff', [P([10, 30], [24, 44], [18, 48]), P([32, 6], [40, 38], [26, 34]), P([94, 4], [102, 36], [88, 32]), P([118, 26], [114, 48], [104, 46])]); for (const x of [52, 64, 74]) s.part('#cfefff', P([x, 38], [x + 6, 38], [x + 3, 52])); }],
  birch: [52, 84, s => { s.part('#e8e4d8', Rr(23, 40, 7, 43)); for (const y of [48, 58, 70]) s.dot('#3a3430', 23, y, 4, 2); s.part('#6fae45', [E(26, 28, 19, 20), E(14, 40, 10, 9), E(39, 40, 10, 9), E(26, 12, 12, 10)]); s.part('#9ad05a', [E(20, 20, 7, 6), E(34, 32, 6, 5)], { line:false }); }],
  wheat: [40, 30, s => { for (const x of [5, 12, 19, 26, 33]) { s.part('#b08a2e', Rr(x, 12 + x % 5, 2, 17 - x % 5)); s.part('#f2c850', E(x + 1, 9 + x % 5, 3, 6)); } }],
  reeds: [32, 36, s => { for (const [x, h] of [[5, 22], [11, 32], [18, 26], [25, 30]]) { s.part('#5a8a4a', Rr(x, 35 - h, 2, h)); s.part('#7a4a2b', E(x + 1, 37 - h, 2, 4)); } }],
  boulder: [60, 46, s => { s.part('#6f7486', P([2, 44], [6, 22], [20, 4], [40, 2], [54, 18], [58, 44])); s.part('#8d93a8', P([12, 22], [22, 8], [38, 7], [30, 22]), { line:false }); s.dot('#4f546a', 36, 20, 2, 18).dot('#4a7a3a', 8, 40, 16, 3); }],
  deadtree: [60, 80, s => { s.part('#5a4a52', [P([26, 79], [29, 36], [35, 36], [38, 79]), P([29, 50], [8, 30], [12, 26], [31, 42]), P([34, 46], [52, 20], [56, 24], [35, 56]), P([29, 38], [20, 6], [25, 4], [34, 36]), P([33, 34], [42, 4], [46, 7], [36, 38])]); }],
  grave: [28, 38, s => { s.part('#8a8698', [E(14, 13, 11, 11), Rr(3, 13, 22, 23)]); s.dot('#4f4a62', 13, 8, 3, 18).dot('#4f4a62', 8, 14, 13, 3); s.part('#3a3440', Rr(1, 33, 26, 4)); }],
  bones: [36, 22, s => { s.part(BONE, [E(11, 11, 8, 8), Rr(7, 15, 9, 6), Rr(18, 16, 16, 3), E(20, 14, 2.5, 2.5), E(33, 20, 2.5, 2.5)]); s.dot('#241c30', 6, 9, 4, 4).dot('#241c30', 13, 9, 4, 4); }],
  ruin: [40, 60, s => { s.part('#b4b8c8', [P([10, 54], [11, 10], [18, 4], [22, 14], [30, 8], [29, 54]), Rr(6, 52, 28, 7)]); for (const x of [15, 21]) s.dot('#7d8296', x, 18, 2, 34); }],
  snowpine: [52, 84, s => { s.part(WOOD, Rr(22, 66, 8, 17)); for (const [y, w] of [[68, 25], [52, 22], [37, 18], [23, 13]]) { s.part('#2f6a6a', P([26 - w, y], [26, y - 24], [26 + w, y], [26 + w / 3, y - 4], [26, y + 3], [26 - w / 3, y - 4])); s.part('#eef8ff', P([26 - w * .55, y - 11], [26, y - 24], [26 + w * .55, y - 11], [26, y - 14]), { line:false }); } }],
  snowrock: [60, 46, s => { s.part('#7f90a8', P([2, 44], [6, 22], [20, 4], [40, 2], [54, 18], [58, 44])); s.part('#f4fbff', P([7, 22], [20, 4], [40, 2], [54, 18], [42, 16], [32, 24], [22, 16]), { line:false }); }],
  icespike: [32, 44, s => { s.part('#bfe4fa', [P([10, 42], [9, 14], [15, 1], [21, 16], [21, 42]), P([2, 42], [4, 26], [10, 42]), P([20, 42], [27, 22], [30, 42])]); s.dot('#ffffff', 14, 10, 2, 20); }],
  fence: [40, 26, s => { s.part(WOOD, [Rr(4, 6, 5, 18), Rr(30, 6, 5, 18), Rr(0, 10, 40, 4), Rr(0, 18, 40, 3)]); }],
};
function gate(s, core, light, rune) { s.part('#8d93a8', [Rr(4, 24, 14, 54), Rr(46, 24, 14, 54), E(32, 28, 28, 25)]); s.part(core, [E(32, 32, 16, 18), Rr(16, 32, 32, 46)]); s.part(light, E(32, 48, 9, 19), { line:false }); for (const [x, y] of [[9, 40], [9, 56], [52, 40], [52, 56], [30, 8]]) s.dot(rune, x, y, 4, 7); }
function longhouse(s, roof) {
  s.part('#a9784a', Rr(12, 52, 88, 44)); for (let x = 16; x < 100; x += 10) s.dot('#7a5230', x, 54, 2, 40);
  s.part(roof, P([2, 58], [22, 18], [90, 18], [110, 58])); for (let y = 26; y < 56; y += 8) for (let x = 14; x < 100; x += 9) if (s.px[y * 112 + x] && s.px[y * 112 + x + 6]) s.dot(tone(roof, -.35), x + (y % 16 ? 4 : 0), y, 6, 2);
  s.part(WOOD, [Rr(18, 15, 76, 5), P([20, 20], [10, 2], [22, 6], [26, 16]), P([92, 20], [102, 2], [90, 6], [86, 16])]); s.dot('#ffcf4a', 14, 5, 2, 2).dot('#ffcf4a', 96, 5, 2, 2);
  s.part('#5a3520', [Rr(46, 66, 20, 30), E(56, 67, 10, 9)]); s.part(GOLD, E(61, 82, 2, 2)); s.part('#d9d4c4', E(56, 48, 6, 6)); s.part('#8c3a2e', E(56, 48, 3, 3));
  for (const x of [22, 80]) { s.part('#5a3520', Rr(x, 66, 14, 14)); s.dot('#ffd56a', x + 2, 68, 10, 10).dot('#5a3520', x + 6, 68, 2, 10).dot('#5a3520', x + 2, 72, 10, 2); }
}
function prop(name) { return cached('p' + name, () => { const [w, h, draw] = PROPS[name], s = Sprite(w, h); draw(s); return s; }); }
const drawProp = (g, name, x, y, k = 1) => { const p = prop(name); (skin('p_' + (name.startsWith('portal') ? 'portal' : name), p)).draw(g, x - p.w * k / 2, y - p.h * k, k); };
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

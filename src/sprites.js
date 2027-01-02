/* Imagens de sprites/: carregamento, monstros, cenário, NPCs, chefes de raid e herói. */
const PIC = {};
function pic(n) {
  let i = PIC[n];
  if (!i) { i = PIC[n] = new Image(); i.onload = () => { for (const k of cache.keys()) if (k[0] === 's') cache.delete(k); }; i.src = 'sprites/' + n + '.webp'; } // refaz os fundos já pintados
  return i.complete && i.naturalWidth ? i : null;
}
SPRITE_FILES.forEach(pic); // carrega tudo logo na abertura (a lista vem do build.py)
function picDraw(g, n, cx, feet, w, h) { const i = pic(n); if (!i) return false; const k = Math.min(w / i.width, h / i.height), s = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(i, cx - i.width * k / 2, feet - i.height * k, i.width * k, i.height * k); g.imageSmoothingEnabled = s; return true; }
// imagem encaixada numa caixa w×h (no mapa, árvores e cercas aparecem em dobro)
const pictured = (n, w, h) => ({ w, h, draw(g, x, y, k = 1) {
  const f = n === 'lindorm' ? n + (performance.now() / 260 % 5 | 0) : n, S = g.canvas.id === 'map' && /^p_(pine|oak|birch|elftree|deadtree|snowpine|fence)$/.test(n) ? 2 : 1;
  picDraw(g, f, x + w * k / 2, y + h * k, w * k * S, h * k * S);
} });
const NPC_PIC = { smith:'n_smith', vendor:'n_merch', seer:'n_old', norn:'n_valk', elfguide:'n_mage', priest:'n_woman', acolyte:'n_herb', knight:'n_knight' };
const NPC_NAME = { Vala:'n_mage', Brokka:'n_woman', Eir:'n_herb', Sigrun:'n_valk' };
function drawNpc(g, x, y, n) { const who = Object.keys(NPC_NAME).find(k => JSON.stringify(n.n).includes(k)); picDraw(g, NPC_NAME[who] || NPC_PIC[n.cls], x, y + 2, 72, 74); }
const RAID_ART = Object.fromEntries(['r_hrae', 'r_jormun', 'r_fenrir', 'r_surtr'].map(n => [n, (g, t) => picDraw(g, n, 0, 4 + Math.sin(t / 420) * 4, 240, 190)]));

/* Herói e heroína */
const TRACK = new WeakMap(), TINTED = {};
const CLS_F = { sword:'sword', knight:'sword', smith:'sword', archer:'archer', hunter:'archer', sentinel:'archer', mage:'mage', wizard:'mage', necro:'mage', thief:'thief', assassin:'thief', trickster:'thief', acolyte:'priest', priest:'priest', berserk:'berserk', monk:'berserk' };
const HAT_PIC = { cap:'h_cap', horns:'h_horns', wizard:'h_wizard', wolfhood:'h_wolfhood', wings:'h_wings', crown:'h_crown' };
// troca a cor do cabelo (e, no herói, o colete vermelho pela cor da classe)
function tinted(name, look, cls) {
  const i = pic(name); if (!i) return null; const key = [name, look.hairColor, cls].join();
  if (TINTED[key]) return TINTED[key];
  const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
  try { const d = g.getImageData(0, 0, c.width, c.height), p = d.data, fem = name[0] === 'f', set = /_(val|div|rune)_/.test(name);
    const paint = (n, col, v) => { const t = hex(col); for (let j = 0; j < 3; j++) p[n + j] = Math.min(255, t[j] * v); };
    for (let n = 0; n < p.length; n += 4) { const r = p[n], gr = p[n + 1], b = p[n + 2], max = Math.max(r, gr, b), min = Math.min(r, gr, b); if (p[n + 3] < 40 || max === min) continue;
      const y = (n / 4 / c.width) / c.height, sat = (max - min) / max, hue = max === r ? 60 * (gr - b) / (max - min) : 99;
      if (fem ? hue < 26 && sat > .7 && y < .8 : !set && y < .5 && hue > 5 && hue < 34 && sat > .55 && max < 215) paint(n, HAIR_COLORS[look.hairColor], .25 + max / 255);
      else if (!fem && !set && y > .5 && y < .8 && hue < 8 && hue > -15 && sat > .65 && OUTFIT[cls]) paint(n, OUTFIT[cls].top, .35 + max / 255); }
    g.putImageData(d, 0, 0); } catch (e) {}
  return TINTED[key] = c;
}
function drawHero(g, x, y, look, cls, hat, k = 1) {
  const fem = look.sex === 1, now_ = performance.now(), battle = (g.canvas.id === 'cv' || g.canvas.id === 'pcv') && !g.heroFront;
  let s = TRACK.get(look); if (!s) TRACK.set(look, s = { x, y, dir:'f', moved:0 });
  if (g.canvas.id === 'map') { const dx = x - s.x, dy = y - s.y; if (Math.abs(dx) > .4 || Math.abs(dy) > 4) { s.moved = now_; s.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'f' : 'b'); } s.x = x; s.y = y; }
  const walking = !battle && now_ - s.moved < 150, dir = battle ? 'r' : g.canvas.id === 'map' ? s.dir : 'f', fr = walking ? 1 + (now_ / 180 & 1) : 0;
  const set = look.aura ? 'div' : look.val ? 'val' : !fem && CLS_F[cls] === 'mage' ? 'rune' : 'base';
  let name = fem ? `f_${set}_${dir === 'r' ? 'l' : dir}${fr}` : `m_${set}_${dir === 'l' || dir === 'r' ? 's' : dir}${fr}`;
  if (fem && set === 'base' && dir === 'f' && !walking && CLS_F[cls]) name = 'f_c_' + CLS_F[cls];
  const img = tinted(name, look, cls); if (!img) return; // ainda carregando
  const h = (set === 'base' ? 66 : 74) * k, w = img.width * h / img.height, smooth = g.imageSmoothingEnabled;
  g.save(); g.imageSmoothingEnabled = true; g.translate(x, y); if ((dir === 'l' || dir === 'r') && (dir === 'l') !== (set === 'base')) g.scale(-1, 1); g.drawImage(img, -w / 2, -h, w, h); g.restore(); g.imageSmoothingEnabled = smooth;
  if (HAT_PIC[hat] && set === 'base' && dir === 'f') picDraw(g, HAT_PIC[hat], x, y - h + 34 * k, 42 * k, 38 * k);
}

/* Vida e Mana persistentes, regeneração de 5% a cada 30 s fora de combate, poções e partículas */
const REGEN_MS = 30000;
function resNow() {
  const m = heroUnit(hero()), r = S.res || (S.res = { hp:m.maxHp, sp:m.maxSp, at:now() });
  if (run && !run.over) { r.hp = run.unit.hp; r.sp = run.unit.sp; r.at = now(); }
  else {
    const n = Math.floor((now() - r.at) / REGEN_MS);
    if (n > 0) { r.hp += Math.ceil(m.maxHp * 0.05) * n; r.sp += Math.ceil(m.maxSp * 0.05) * n; r.at += n * REGEN_MS; }
  }
  r.hp = Math.max(1, Math.min(m.maxHp, r.hp)); r.sp = Math.max(0, Math.min(m.maxSp, r.sp));
  return { ...r, maxHp:m.maxHp, maxSp:m.maxSp };
}
function restedUnit() { const r = resNow(), u = heroUnit(hero()); u.hp = r.hp; u.sp = r.sp; return u; }
function vitals() {
  const r = resNow(), regen = r.hp < r.maxHp || r.sp < r.maxSp;
  return `<div class="mini" id="vitals"><span>${T('hp')} ${r.hp}/${r.maxHp}</span>${bar(r.hp, r.maxHp, 'hp')}<span>${T('sp')} ${r.sp}/${r.maxSp}</span>${bar(r.sp, r.maxSp, 'sp')}</div>${regen ? `<p class="dim">${tr(L('Recuperando 5% a cada 30 s','Recovering 5% every 30 s','Recuperando 5% cada 30 s'))}</p>` : ''}`;
}
setInterval(() => { const el = $('#vitals'); if (el && S && !run) { const d = document.createElement('div'); d.innerHTML = vitals(); el.replaceWith(d.firstChild); save(); } }, REGEN_MS / 3);
const manaShop = () => `<p class="dim">${tr(L('Poções de Mana','Mana Potions','Pociones de Maná'))}: ${S.manaPotions || 0}</p>${btn('buymp', tr(L('Comprar poção de Mana (15 ouro)','Buy Mana potion (15 gold)','Comprar poción de Maná (15 oro)')), S.char.gold < 15 || S.manaPotions >= 9 ? 'disabled' : '')}`;
const cosmeticBag = () => { const own = Object.keys(S.owned || {}); return own.length ? `<div class="panel"><h3>${tr(L('Aparência (sem atributos)','Appearance (no stats)','Apariencia'))}</h3>${own.map(i => `<div class="row"><span class="grow">${tr(COSMETICS[i][0])}</span>${btn('q:wear:' + i, S.cos === +i + 1 ? T('unequip') : T('equip'))}</div>`).join('')}</div>` : ''; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function particles(g, c, t) {
  if (calm.matches) return;
  const id = region().id, elf = id !== 'midgard', w = WORLD.vw, h = WORLD.vh, wrap = (v, m) => ((v % m) + m) % m;
  for (let i = 0; i < 28; i++) {
    const x = c.x + wrap(i * 137 + t * (0.006 + i % 4 * 0.004) - c.x, w), y = c.y + wrap(i * 71 + (id === 'alfheim' || id === 'helheim' ? -t * 0.008 : t * 0.01) + Math.sin(t / 700 + i) * 9 - c.y, h);
    g.globalAlpha = 0.35 + 0.35 * Math.abs(Math.sin(t / 600 + i));
    g.fillStyle = elf ? (id === 'helheim' ? ['#7dffb0', '#b9a7e8', '#889'] : id === 'jotunheim' ? ['#fff', '#dff', '#bdf'] : ['#9ff', '#f9f', '#ffd'])[i % 3] : i % 3 ? '#8fd14f' : '#ffe9a0';
    g.fillRect(x | 0, y | 0, !elf && i % 3 ? 3 : 2, 2);
  }
  g.globalAlpha = 1;
}
/* Barrinhas de Vida e Mana embaixo do personagem, no mapa */
let barCache = null, barAt = 0;
function playerBars(g, x, y) {
  if (!barCache || Date.now() - barAt > 500) { barCache = resNow(); barAt = Date.now(); }
  const r = barCache;
  [[r.hp / r.maxHp, '#e8525f', 4], [r.sp / r.maxSp, '#4aa8ff', 9]].forEach(([v, color, dy]) => {
    g.fillStyle = '#0d0a1c'; g.fillRect(x - 17, y + dy, 34, 4); g.fillStyle = color; g.fillRect(x - 16, y + dy + 1, Math.round(32 * v), 2);
  });
}

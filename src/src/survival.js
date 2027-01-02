/* Vida e Mana voltam ao máximo sempre que uma luta termina. */
function resNow() {
  const m = heroUnit(hero()), on = run && !run.over;
  return { hp:on ? run.unit.hp : m.maxHp, sp:on ? run.unit.sp : m.maxSp, maxHp:m.maxHp, maxSp:m.maxSp };
}
const restedUnit = () => heroUnit(hero());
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

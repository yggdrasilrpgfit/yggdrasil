/* v0.9: posição salva, equipamentos da Sigrun e poções na mochila */
const regionId = () => REGIONS[S && S.region] ? S.region : 'midgard';
function nearestFree(x, y) {
  const R = region(), free = (a, b) => a > 8 && b > 8 && a < WORLD.w - 8 && b < WORLD.h - 8 && !R.blocked[cellOf(a, b)];
  for (let r = 0; r < 600; r += WORLD.cell) for (let k = 0; k < 16; k++) {
    const a = x + Math.cos(k * Math.PI / 8) * r, b = y + Math.sin(k * Math.PI / 8) * r; if (free(a, b)) return { x:a, y:b };
  }
  return R.start;
}
function migratePos() {
  if (!S || S.mapV === 2) return;
  for (const p of Object.values(S.pos || {})) { p.x += OLD.x; p.y += OLD.y; }
  S.mapV = 2;
}
function savedPos() { migratePos(); const p = S && S.pos && S.pos[regionId()]; return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? nearestFree(p.x, p.y) : region().start; }
let posKey = '';
function savePos() {
  if (!S || testMode) return;
  migratePos();
  const x = Math.round(mp.x), y = Math.round(mp.y), key = regionId() + x + ',' + y;
  if (key === posKey) return;
  posKey = key; (S.pos || (S.pos = {}))[regionId()] = { x, y }; save();
}
setInterval(() => { if (screen === 'town' && !run) savePos(); }, 1000);
addEventListener('pagehide', savePos); document.addEventListener('visibilitychange', () => { if (document.hidden) savePos(); });

/* Itens da Sigrun (e Míticos de raid) são equipamentos normais de Cabeça (alto). sig = índice em COSMETICS */
const SIG_STATS = [{ def:3, vit:1 }, { int:3, def:3 }, { agi:3, def:3 }, { int:3, dex:3, def:2 }, { def:6, vit:3 }, { int:4, vit:3, def:5 }];
const MYTHIC_STATS = { str:4, int:4, vit:4, def:6 };
COSMETICS.forEach(([n], i) => { BASES.hat.push({ n, sig:i }); });
function syncSigrun() {
  if (!S) return;
  for (const k of Object.keys(S.owned || {})) {
    const i = +k; if (!COSMETICS[i] || S.inv.some(it => it.uid === 'sig' + i)) continue;
    const rarity = COSMETICS[i][1];
    S.inv.push({ uid:'sig' + i, slot:'hat', base:BASES.hat.findIndex(b => b.sig === i), rarity, level:1, st:{ ...(rarity === 5 ? MYTHIC_STATS : SIG_STATS[i]) } });
  }
  if (S.cos) { if (!S.equip.hat && S.inv.some(it => it.uid === 'sig' + (S.cos - 1))) S.equip.hat = 'sig' + (S.cos - 1); delete S.cos; }
}
const sigLook = () => { const it = S.inv.find(i => i.uid === S.equip.hat), b = it && BASES.hat[it.base]; return b && b.sig !== undefined ? b.sig + 1 : 0; };

function potionPanel() {
  return `<div class="panel">${[['potions', L('Poção de Vida','Health Potion','Poción de Vida'), '❤️'], ['manaPotions', L('Poção de Mana','Mana Potion','Poción de Maná'), '💙']].map(([k, n, icon]) =>
    `<div class="row"><span class="grow">${icon} ${tr(n)} × ${S[k] || 0}</span></div>`).join('')}<p class="dim">${tr(L('As poções são usadas durante a luta. Ao sair dela, Vida e Mana voltam ao máximo.','Potions are used in battle. When you leave it, HP and Mana are fully restored.','Las pociones se usan en la pelea. Al salir, Vida y Maná vuelven al máximo.'))}</p></div>`;
}

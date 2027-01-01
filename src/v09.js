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

let drinkAt = 0;
function potionPanel() {
  const r = resNow();
  return `<div class="panel">${[['potions', 'hp', 'maxHp', L('Poção de Vida','Health Potion','Poción de Vida'), '❤️'], ['manaPotions', 'sp', 'maxSp', L('Poção de Mana','Mana Potion','Poción de Maná'), '💙']].map(([k, cur, max, n, icon]) =>
    `<div class="row"><span class="grow">${icon} ${tr(n)} × ${S[k] || 0}<br><span class="dim">+${Math.round(r[max] * 0.4)}</span></span>${btn('drink:' + k, tr(L('Usar','Use','Usar')), S[k] > 0 && r[cur] < r[max] ? '' : 'disabled')}</div>`).join('')}</div>`;
}
function drink(k) {
  const r = resNow(), [cur, max] = k === 'potions' ? ['hp', 'maxHp'] : ['sp', 'maxSp'];
  if (run || Date.now() - drinkAt < 500 || !(S[k] > 0) || r[cur] >= r[max]) return;
  drinkAt = Date.now(); S[k]--; S.res[cur] = Math.min(r[max], r[cur] + Math.round(r[max] * 0.4)); barCache = null; save();
}

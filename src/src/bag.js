/* Mochila em grade, ícones em pixel art e comparação de equipamentos */
let bagSel = null, bagCat = 'all', bagSort = 'rarity';
// ícones 16x16: M = metal/cor do item, D = detalhe escuro
const ICONS = {
  sword:'<path class="m" d="M12 1h3v3L8 11 5 8z"/><path class="d" d="M3 8l5 5-1 1-2-2-2 3-2-2 3-2-2-2z"/>',
  dagger:'<path class="m" d="M10 3h3v3L8 11 5 8z"/><path class="d" d="M4 8l4 4-1 1-1-1-2 3-2-2 3-2-2-2z"/>',
  staff:'<path class="d" d="M2 13l8-8 1 2-8 8z"/><path class="m" d="M10 1h3l2 2v3l-2 2h-3L8 6V3z"/>',
  bow:'<path class="m" d="M3 1h5l5 4 2 6v3h-2v-4l-3-4-4-3H3z"/><path class="d" d="M3 3h1l10 11h-1z"/>',
  armor:'<path class="m" d="M2 3h4l2 2 2-2h4v4h-2v8H4V7H2z"/><path class="d" d="M7 6h2v9H7z"/>',
  helmet:'<path class="m" d="M3 13V6l3-4h4l3 4v7h-3V9H6v4z"/><path class="d" d="M3 7h10v2H3z"/>',
  hood:'<path class="m" d="M2 15V6l4-4h4l4 4v9h-3V8L9 6H7L5 8v7z"/><path class="d" d="M5 8l2-2h2l2 2v3H5z"/>',
  crown:'<path class="m" d="M1 4l4 4 3-6 3 6 4-4-1 10H2z"/><path class="d" d="M3 11h10v2H3z"/>',
  mask:'<path class="m" d="M1 5h6v4H2zM9 5h6l-1 4H9z"/><path class="d" d="M7 6h2v1H7zM3 6h2v2H3zM11 6h2v2h-2z"/>',
  glove:'<path class="m" d="M4 14V7H2V4h2v2h1V2h2v4h1V1h2v5h1V2h2v9l-2 3z"/><path class="d" d="M4 12h8v2H4z"/>',
  boot:'<path class="m" d="M4 2h5v8l5 2v3H3V9z"/><path class="d" d="M3 13h11v2H3zM4 4h5v2H4z"/>',
  cape:'<path class="m" d="M5 2h6l4 13-4-2-3 2-3-2-4 2z"/><path class="d" d="M5 2h6v2H5z"/>',
  ring:'<path class="m" d="M5 6h6l3 3v3l-3 3H5l-3-3V9zm1 2L4 10v1l2 2h4l2-2v-1l-2-2z" fill-rule="evenodd"/><path class="d" d="M6 2h4l1 2-3 3-3-3z"/>',
  amulet:'<path class="d" d="M3 1h2l3 6 3-6h2L9 9H7z"/><path class="m" d="M6 8h4l2 3-4 4-4-4z"/>' };
function iconType(it) {
  const n = BASES[it.slot][it.base].n[0].toLowerCase();
  const by = { armor:'armor', cape:'cape', glove:'glove', boot:'boot', mid:'mask' }[it.slot]; if (by) return by;
  if (it.slot === 'acc') return /anel/.test(n) ? 'ring' : 'amulet';
  if (it.slot === 'hat') return /coroa|tiara/.test(n) ? 'crown' : /capuz|gorro|chap/.test(n) ? 'hood' : 'helmet';
  return /arco|besta/.test(n) ? 'bow' : /cajado|varinha|cetro|grim|maça/.test(n) ? 'staff' : /adaga|faca|punhal|garra/.test(n) ? 'dagger' : 'sword';
}
const itemIcon = it => `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" style="color:${itemColor(it)}" aria-hidden="true">${ICONS[iconType(it)]}</svg>`;
const statLine = it => Object.entries(it.st).map(([k, v]) => T(k) + ' +' + v).join(' · ') + (it.perk ? '<br>' + tr(PERKS[it.perk]) : '') + (it.elem ? '<br>' + elemTag(it.elem) : '');
const itemCard = it => `<b style="color:${RARITY[it.rarity].c}">${itemName(it)}</b><br>${tr(SLOTS[it.slot])} · ${T('level')} ${it.level}<br>${statLine(it)}`;
const CATS = { all:[L('Todos','All','Todos')], arms:[L('Armas','Weapons','Armas'), 'weapon'], head:[L('Cabeça','Head','Cabeza'), 'hat', 'mid'], body:[L('Armaduras','Armor','Armaduras'), 'armor'], acc:[L('Acessórios','Accessories','Accesorios'), 'acc'], other:[L('Outros','Other','Otros'), 'cape', 'glove', 'boot'] };
const SORTS = { rarity:[L('Raridade','Rarity','Rareza'), (a, b) => b.rarity - a.rarity || b.level - a.level], level:[L('Nível','Level','Nivel'), (a, b) => b.level - a.level || b.rarity - a.rarity],
  type:[L('Tipo','Type','Tipo'), (a, b) => a.slot.localeCompare(b.slot) || b.rarity - a.rarity], name:[L('Nome','Name','Nombre'), (a, b) => tr(BASES[a.slot][a.base].n).localeCompare(tr(BASES[b.slot][b.base].n))] };
/* Espaço que o item ocuparia se fosse equipado */
const targetPos = it => it.slot !== 'acc' ? it.slot : slotSel === 'acc' || slotSel === 'acc2' ? slotSel : S.equip.acc && !S.equip.acc2 ? 'acc2' : 'acc';
function comparePanel() {
  const it = S.inv.find(i => i.uid === bagSel); if (!it) return '';
  const on = isOn(it), cur = on ? null : S.inv.find(i => i.uid === S.equip[targetPos(it)]), b = BASES[it.slot][it.base];
  const why = it.level > lv().level ? T('needLv', it.level) : b.cls && b.cls !== myBase() ? T('only', tr(CLASSES[b.cls].n)) : '';
  const diff = on ? '' : [...new Set([...Object.keys(it.st), ...Object.keys(cur ? cur.st : {})])].map(k => { const d = (it.st[k] || 0) - ((cur && cur.st[k]) || 0);
    return `<span style="color:${d > 0 ? '#6fd36f' : d < 0 ? '#ff6b6b' : '#aaa'}">${T(k)} ${d > 0 ? '+' : ''}${d}</span>`; }).join(' · ');
  return `<div class="cmp panel"><div class="cols">${on ? '' : `<div><small>${tr(L('Equipado','Equipped','Equipado'))}</small><br>${cur ? itemCard(cur) : '—'}</div>`}<div><small>${tr(on ? L('Equipado','Equipped','Equipado') : L('Selecionado','Selected','Seleccionado'))}</small><br>${itemCard(it)}</div></div>
    <p>${diff}</p><div class="row">${btn('equip:' + it.uid, on ? T('unequip') : T('equip'), why && !on ? 'disabled' : '')}${btn('pick:', tr(L('Cancelar','Cancel','Cancelar')))}<span class="dim">${why}</span></div></div>`;
}
function bagGrid() {
  const slot = slotSel && (slotSel === 'acc2' ? 'acc' : slotSel), cat = CATS[bagCat].slice(1);
  const list = S.inv.filter(i => slot ? i.slot === slot : !cat.length || cat.includes(i.slot)).sort(SORTS[bagSort][1]);
  const pick = (act, map, cur) => Object.entries(map).map(([k, v]) => btn(act + k, tr(v[0]), `aria-pressed="${cur === k}"`)).join('');
  return `<div class="panel"><div class="chips">${pick('cat:', CATS, bagCat)}</div><div class="chips"><span class="dim">${tr(L('Ordenar','Sort','Ordenar'))}:</span>${pick('sort:', SORTS, bagSort)}</div>
    <div class="bag-grid">${list.map(it => `<button class="cell${bagSel === it.uid ? ' sel' : ''}" data-act="pick:${it.uid}" data-tip="it:${it.uid}" style="border-color:${RARITY[it.rarity].c}" aria-label="${esc(itemName(it))}">${itemIcon(it)}${isOn(it) ? '<i>✔</i>' : ''}</button>`).join('') || `<p class="dim">${T('empty')}</p>`}</div></div>${comparePanel()}`;
}

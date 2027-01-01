/* Missões da campanha e loja de Sigrun */
const q3 = (pt, en, es) => tr(L(pt, en, es));
MONSTERS.guardian = M(L('Guardião das Lágrimas','Guardian of Tears','Guardián de las Lágrimas'), 'thorn', ['#5a4a8a','#1f1a33'], { hp:2.1, atk:0.85, weak:'holy', resist:'ice', boss:true, moves:['roots','curse','hit','ward','charge'] });
const vendorNpc = REGIONS.midgard.npcs.find(n => n.id === 'vendor');
REGIONS.midgard.npcs.push(Object.assign({}, vendorNpc, { id:'sigrun', x:vendorNpc.x - 55, y:vendorNpc.y + 95, n:L('Sigrun, dos adornos','Sigrun, keeper of adornments','Sigrun, de los adornos') }));
const RUNES = [['💧','Água','Water','Agua'], ['☀️','Sol','Sun','Sol'], ['🌿','Bétula','Birch','Abedul']];
const ROOTS = [[0,2,1], [1,0,2], [2,0,1]];
const CLUES = [
  L('Lago seco. Na pedra: "Primeiro a água, por último o sol."','Dry pond. On a stone: "Water first, sun last."','Lago seco. En la piedra: "Primero el agua, al final el sol."'),
  L('Árvore marcada: "O sol abre, a bétula fecha."','Marked tree: "Sun opens, birch closes."','Árbol marcado: "El sol abre, el abedul cierra."'),
  L('Toca vazia. Riscado: "A bétula antes da água; o sol espera o fim."','Empty den. Scratched: "Birch before water; the sun waits for the end."','Guarida vacía: "El abedul antes del agua; el sol espera el final."') ];
const freya = () => S.freya;
function questPoints() {
  const f = S && freya(); if (!f || f.done || region() !== REGIONS.midgard) return [];
  const at = i => { const s = region().spawns[i % region().spawns.length]; return { x:s.x + (i < region().spawns.length ? 0 : 60), y:s.y + 48 }; };
  const out = [], found = f.clue.filter(Boolean).length;
  [0,1,2].forEach(i => { if (!f.clue[i]) out.push({ id:'clue' + i, ...at(i) }); else if (found === 3 && !f.root[i]) out.push({ id:'root' + i, ...at(i) }); });
  if (found) out.push({ id:'spirit', ...at(3) });
  if (f.root.every(Boolean)) out.push({ id:'spring', ...at(4) });
  return out;
}
function questPanel(id) {
  const f = freya(), x = btn('closeTalk', T('close')), i = +id.slice(-1), found = f.clue.filter(Boolean).length;
  let h = '';
  if (id.startsWith('clue')) h = f.clue[i] ? `<p>${tr(CLUES[i])}</p>` : `<p>${q3('Algo estranho aqui.','Something odd here.','Algo raro aquí.')}</p>${btn('q:clue:' + i, q3('Investigar','Investigate','Investigar'))}`;
  else if (id.startsWith('root')) h = f.root[i] ? `<p>${q3('Raiz purificada.','Root purified.','Raíz purificada.')}</p>` : `<p>${q3('Raiz contaminada. Toque as três runas na ordem certa. Erro custa 2 de energia e deixa resíduo.','Tainted root. Touch the three runes in order. A mistake costs 2 energy and leaves residue.','Raíz contaminada. Toca las tres runas en orden. Fallar cuesta 2 de energía y deja residuo.')}</p><p class="dim">${f.clue.map((c, k) => tr(CLUES[k])).join('<br>')}</p><p>${(f.input || []).map(r => RUNES[r][0]).join(' ')}</p>${RUNES.map(([e, ...n], r) => btn(`q:rune:${i}:${r}`, e + ' ' + q3(...n))).join('')}`;
  else if (id === 'spirit') { if (found === 3) f.spirit = 1; h = `<p>${found < 3 ? q3(`"Três raízes envenenam a fonte. Volte quando ouvir a floresta inteira (${found}/3 pistas)."`,`"Three roots poison the spring. Return when you have heard the whole forest (${found}/3 clues)."`,`"Tres raíces envenenan la fuente. Vuelve tras oír todo el bosque (${found}/3 pistas)."`) : q3('"Você ouviu a floresta. Cada verso guarda uma raiz, da primeira à terceira. Leve a luz de Freya: sua arma será sagrada contra o Guardião."','"You heard the forest. Each verse holds one root, first to third. Take Freya’s light: your weapon will be holy against the Guardian."','"Oíste al bosque. Cada verso guarda una raíz. Lleva la luz de Freya: tu arma será sagrada contra el Guardián."')}</p>`; }
  else h = `<p>${q3('A fonte está livre das raízes. O Guardião das Lágrimas desperta. (10 de energia)','The spring is free of roots. The Guardian of Tears wakes. (10 energy)','La fuente está libre. El Guardián de las Lágrimas despierta. (10 de energía)')}</p>${btn('q:boss', q3('Enfrentar','Fight','Luchar'), 'class="main"')}`;
  return `<div class="panel">${msg ? `<div class="toast">${esc(msg)}</div>` : ''}${h}${x}</div>`;
}
function valaQuest() {
  const f = freya(), title = `<h3>${q3('As Lágrimas de Freya','Tears of Freya','Las Lágrimas de Freya')}</h3>`;
  if (!f) return title + (lv().level < 5 ? `<p class="dim">${q3('Volte no nível 5.','Come back at level 5.','Vuelve en el nivel 5.')}</p>` : `<p>${q3('"A fonte de Freya está secando e a floresta adoece. Descubra por quê."','"Freya’s spring is fading and the forest sickens. Find out why."','"La fuente de Freya se apaga y el bosque enferma. Averigua por qué."')}</p>${btn('q:start', q3('Aceitar (recompensa: 1 Ticket Rúnico)','Accept (reward: 1 Runic Ticket)','Aceptar (premio: 1 Ticket Rúnico)'))}`);
  return title + `<p>${f.done ? q3('"A fonte voltou a brilhar. Você fez o que poucos fariam."','"The spring shines again. Few could have done it."','"La fuente vuelve a brillar. Pocos lo habrían logrado."') : q3('Procure os brilhos ✦ na floresta.','Look for the ✦ sparks in the forest.','Busca los destellos ✦ en el bosque.') + ` ${f.clue.filter(Boolean).length}/3 · ${f.root.filter(Boolean).length}/3`}</p>`;
}
const COSMETICS = [
  [L('Elmo do Explorador','Explorer Helm','Casco del Explorador'), 0, 1], [L('Capuz das Runas','Rune Hood','Capucha Rúnica'), 1, 1], [L('Chapéu do Corvo','Raven Hat','Sombrero del Cuervo'), 2, 2],
  [L('Tiara de Alfheim','Alfheim Tiara','Tiara de Alfheim'), 2, 2], [L('Elmo do Jarl','Jarl Helm','Casco del Jarl'), 3, 3], [L('Coroa de Freya','Crown of Freya','Corona de Freya'), 3, 4] ];
function shop() {
  const own = S.owned || {};
  return `<p>🎟️ ${q3('Tickets Rúnicos','Runic Tickets','Tickets Rúnicos')}: <b>${S.tickets || 0}</b></p><p class="dim">${q3('Equipamentos exclusivos de Cabeça (alto).','Exclusive head (top) gear.','Equipo exclusivo de cabeza.')}</p>${COSMETICS.filter(c => c[1] < 5).map(([n, r, price], i) => `<div class="row"><canvas class="cos" data-i="${i + 1}" width="72" height="80" style="width:54px;flex:none"></canvas><span class="grow" style="color:${RARITY[r].c}">${tr(n)}<br>🎟️ ${price}</span>${own[i] ? `<span class="dim">${q3('Na mochila','In your bag','En la mochila')}</span>` : btn('q:buy:' + i, q3('Comprar','Buy','Comprar'), (S.tickets || 0) < price ? 'disabled' : '')}</div>`).join('')}`;
}
function questAction(kind, i, r) {
  const f = freya();
  if (kind === 'start' && !f && lv().level >= 5) { S.freya = { clue:[0,0,0], root:[0,0,0], fail:[0,0,0] }; log('quest'); }
  if (kind === 'clue' && f) f.clue[i] = 1;
  if (kind === 'rune' && f && !f.root[i] && f.clue.every(Boolean)) {
    f.input = f.at === +i ? f.input : []; f.at = +i; f.input.push(+r); msg = '';
    if (ROOTS[i][f.input.length - 1] !== +r) { f.input = []; f.fail[i] = 1; setEnergy(Math.max(0, energy() - 2)); msg = q3('A raiz pulsa. Ordem errada.','The root throbs. Wrong order.','La raíz late. Orden incorrecto.'); }
    else if (f.input.length === 3) { f.root[i] = 1; f.input = []; }
  }
  if (kind === 'boss' && f && !f.done && f.root.every(Boolean)) {
    if (energy() < 10) { msg = T('noEnergy'); return; }
    setEnergy(energy() - 10); const d = { ...DUNGEONS[0], id:'q_tears', n:MONSTERS.guardian.n, level:5, rooms:[['guardian']] };
    run = { d, extra:0, room:0, unit:restedUnit(), gold:0, items:[], over:null, quest:true };
    if (f.spirit) run.unit.elem = 'holy';
    screen = 'run'; mp.talk = null; startRoom();
    const boss = battle.foes[0], k = 1 + 0.2 * f.fail.filter(Boolean).length; boss.maxHp = boss.hp = Math.round(boss.hp * k); boss.atk = boss.matk = Math.round(boss.atk * k);
  }
  if (kind === 'buy') { const price = COSMETICS[i][2], own = S.owned || (S.owned = {}); if (!own[i] && (S.tickets || 0) >= price) { S.tickets -= price; own[i] = 1; log('cosmetic', tr(COSMETICS[i][0])); } }
  if (kind === 'wear' && (S.owned || {})[i]) S.cos = S.cos === +i + 1 ? 0 : +i + 1;
  save();
}
function questWin() { const f = freya(); if (f && !f.done) { f.done = 1; S.tickets = (S.tickets || 0) + 1; log('ticket'); } }

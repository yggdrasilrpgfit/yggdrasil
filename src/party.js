/* Grupo (até 8): Host game / Join game. O anfitrião calcula a luta; cada um escolhe o próprio golpe. */
const GAME_VER = '0.9.1', PARTY_MAX = 8, PEER_LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
// Cole aqui o endereço de credenciais do Open Relay (conta gratuita em metered.ca)
const TURN_URL = '';
let GRP = null; // estado local do grupo
const P3 = (pt, en, es) => tr(L(pt, en, es));
const pBox = document.body.appendChild(Object.assign(document.createElement('div'), { id:'party' }));
async function peerNew(id) {
  if (!window.Peer) await new Promise((ok, no) => document.head.appendChild(Object.assign(document.createElement('script'), { src:PEER_LIB, onload:ok, onerror:no })));
  const opt = Object.assign({}, window.PARTY_SERVER);
  if (TURN_URL) try { opt.config = { iceServers:[{ urls:'stun:stun.l.google.com:19302' }, ...await (await fetch(TURN_URL)).json()] }; } catch (e) {}
  return new Promise((ok, no) => { const peer = id ? new Peer(id, opt) : new Peer(opt); peer.on('open', () => ok(peer)); peer.on('error', no); });
}
const myHello = () => ({ t:'hello', ver:GAME_VER, unit:Object.assign(heroUnit(hero()), { look:S.char, cls:S.char.cls, hat:partyHat() }), level:lv().level, energy:energy() });
const partyHat = () => { const h = gear().find(i => i.slot === 'hat'); return h ? BASES.hat[h.base].look : null; };
async function hostGame(dg = 0, raid = false) {
  GRP = { host:true, wait:true }; draw();
  try {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase(), peer = await peerNew('ygg-' + code);
    GRP = { host:true, me:'h', code, peer, conns:{}, players:{ h:myHello() }, dg, raid, phase:'lobby' };
    peer.on('connection', c => c.on('open', () => {
      c.on('data', m => hostGet(c.peer, m, c));
      c.on('close', () => { delete GRP.conns[c.peer]; delete GRP.players[c.peer]; const u = GRP.battle && GRP.battle.party.find(x => x.pid === c.peer); if (u) u.hp = 0; tryRound(); sync(); });
    }));
  } catch (e) { GRP = { error:1 }; }
  sync();
}
async function joinGame(code) {
  GRP = { wait:true }; draw();
  try {
    const peer = await peerNew(), c = peer.connect('ygg-' + code.trim().toUpperCase(), { reliable:true });
    const timer = setTimeout(() => { if (GRP && GRP.wait) { GRP = { error:1 }; peer.destroy(); draw(); } }, 15000);
    peer.on('error', () => { GRP = { error:1 }; draw(); });
    c.on('open', () => { clearTimeout(timer); GRP = { peer, conn:c, me:peer.id }; c.send(myHello()); });
    c.on('data', m => { if (m.t === 'view') { GRP.view = m.view; draw(); } if (m.t === 'loot') takeLoot(m); if (m.t === 'full') { GRP = { error:2 }; draw(); } });
    c.on('close', () => { if (GRP && GRP.conn === c) { GRP = { error:3 }; draw(); } });
  } catch (e) { GRP = { error:1 }; draw(); }
}
function hostGet(id, m, c) {
  if (m.t === 'hello') { if (m.ver !== GAME_VER) { GRP.note = P3('Alguém tentou entrar com outra versão. Recarreguem o jogo.','Someone tried to join with another version. Reload the game.','Alguien intentó entrar con otra versión. Recarguen el juego.'); c.send({ t:'full' }); return sync(); }
    if (GRP.phase !== 'lobby' || Object.keys(GRP.players).length >= PARTY_MAX) return c.send({ t:'full' }); GRP.conns[id] = c; GRP.players[id] = m; }
  if (m.t === 'act' && GRP.battle) { const u = GRP.battle.party.find(x => x.pid === id); if (u && u.hp > 0 && m.round === GRP.battle.round) { if (u.loan && m.a.type in u.loan) { if (u.loan[m.a.type] <= 0) return; u.loan[m.a.type]--; } GRP.acts[id] = m.a; tryRound(); } }
  sync();
}
/* Vida e ataques dos inimigos = jogadores × fator. Fatores calibrados por simulação (tests/party_balance.js)
   para a chance de vitória subir, sobre o solo: +10 pontos em dupla, +20 em trio, +25 com 4, +30 a +37 de 5 a 8. */
function groupFoes(keys, level, n) {
  return keys.map(k => { const f = monsterUnit(k, level); f.maxHp = f.hp = Math.round(f.hp * groupPower(n)); return f; });
}
const FACTOR = [0, 1, 0.96, 0.92, 0.92, 0.90, 0.89, 0.89, 0.88];
const groupPower = n => n * FACTOR[n];
function startDungeon() {
  const d = dgOf(GRP), ids = Object.keys(GRP.players);
  if (GRP.raid && (!raidOpen() || ids.length < RAID_MIN)) { GRP.note = P3('A raid precisa de 3 jogadores e abre de quinta a domingo.','The raid needs 3 players and opens Thursday to Sunday.','La raid necesita 3 jugadores y abre de jueves a domingo.'); return sync(); }
  if (ids.some(i => GRP.players[i].energy < d.energy)) { GRP.note = P3('Alguém está sem energia.','Someone lacks energy.','Alguien no tiene energía.'); return sync(); }
  GRP.units = ids.map(i => Object.assign(GRP.players[i].unit, { pid:i, st:{}, cds:{}, taunt:0 }));
  GRP.fx = null; GRP.phase = 'fight'; GRP.room = 0; GRP.log = []; GRP.note = ''; ids.forEach(i => send(i, { t:'loot', energy:d.energy, start:true })); nextRoom();
  if (GRP.raid) { GRP.battle.foes = [raidFoe(GRP.battle.party.map(u => Object.assign(u, { level:GRP.players[u.pid].level, loan:{ ...RAID_LOAN } })))]; GRP.st = { turn:0, phase:1 }; }
}
const send = (id, m) => id === 'h' ? takeLoot(m) : GRP.conns[id] && GRP.conns[id].send(m);
function nextRoom() {
  const d = dgOf(GRP), r = d.rooms[GRP.room];
  if (r === undefined) { GRP.phase = 'win'; GRP.battle = null; return; }
  if (!Array.isArray(r)) { if (r === 'chest') GRP.units.forEach(u => send(u.pid, { t:'loot', level:d.level, source:'chest', gold:chestGold(d.level) })); GRP.room++; return nextRoom(); }
  GRP.units.forEach(u => { if (u.hp <= 0 && GRP.players[u.pid]) u.hp = Math.round(u.maxHp * 0.25); u.st = {}; u.cds = {}; });
  GRP.battle = new Battle(GRP.units.filter(u => GRP.players[u.pid]), groupFoes(r, d.level, Object.keys(GRP.players).length)); GRP.battle.round = 1; GRP.acts = {};
}
const waiting = () => GRP.battle.party.filter(u => u.hp > 0 && !u.st.stun && !GRP.acts[u.pid]);
function tryRound() {
  const b = GRP.battle; if (!GRP.host || !b || waiting().length) return;
  b.events = []; const n = b.party.length, acts = GRP.acts;
  b.party.forEach(u => { delete u.st.guard; if (acts[u.pid] && acts[u.pid].type === 'defend') u.st.guard = { turns:9 }; });
  for (const u of b.party.concat(b.foes).sort((x, y) => y.init * (0.8 + Math.random() * 0.4) - x.init)) {
    if (b.checkEnd()) break; if (u.hp <= 0) continue;
    const stunned = !!u.st.stun; b.tick(u); if (u.hp <= 0) continue;
    if (u.side === 'e') {
      if (stunned) { u.charging = false; u.turn++; b.plan(u); continue; }
      b.enemyTurn(u);
      let extra = GRP.raid ? 0 : Math.floor(groupPower(n) - 1 + Math.random());
      while (extra-- > 0 && b.alive(b.party).length) { const h = b.alive(b.party); b.strike(u, h[Math.floor(Math.random() * h.length)], { pow:1, kind:'phys' }); }
    } else {
      u.sp = Math.min(u.maxSp, u.sp + (u.base === 'mage' ? 6 : 3)); if (u.base === 'acolyte') b.heal(u, u.maxHp * 0.02);
      for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
      const a = acts[u.pid]; if (!a || stunned) continue;
      const sk = a.type === 'skill' && u.skills.find(s => s.id === a.id), all = b.foes.concat(b.party), tg = all[a.target];
      if (b.act(u, { type:sk ? 'skill' : a.type === 'skill' ? 'attack' : a.type, skill:sk, target:tg }) === false) b.act(u, { type:'attack', target:tg });
    }
  }
  if (GRP.raid && b.alive(b.party).length) raidTurn(b, GRP.st);
  GRP.fx = partyFx(b);
  GRP.log = b.events.filter(e => e.type === 'dmg' || e.type === 'heal').slice(-12).map(e => `${Array.isArray(e.u.name) ? tr(e.u.name) : e.u.name} ${e.type === 'heal' ? '+' : '-'}${e.v}`);
  b.round++; GRP.acts = {}; b.checkEnd();
  if (b.result === 'lose') { GRP.phase = 'lose'; GRP.battle = null; GRP.units.forEach(u => send(u.pid, { t:'loot', end:'lose' })); }
  else if (GRP.raid && b.foes[0].hp <= 0) { GRP.phase = 'win'; GRP.battle = null; GRP.units.forEach(u => { send(u.pid, { t:'loot', reward:true }); send(u.pid, { t:'loot', end:'win' }); }); }
  else if (b.result === 'win' && !GRP.raid) {
    const d = dgOf(GRP), boss = d.rooms[GRP.room].some(k => MONSTERS[k].boss), gold = roomGold(d.level, b.foes.length, boss);
    b.party.forEach(u => send(u.pid, { t:'loot', level:d.level, gold, source:boss ? 'boss' : Math.random() < NORMAL_DROP ? 'normal' : null }));
    GRP.room++; nextRoom(); if (GRP.phase === 'win') GRP.units.forEach(u => send(u.pid, { t:'loot', end:'win' }));
  }
}
/* Cada jogador guarda o próprio saque; só entra na mochila no fim */
function takeLoot(m) {
  if (m.reward) GRP.bag.items.push(...raidReward());
  if (m.start) { setEnergy(energy() - m.energy); GRP.bag = { gold:0, items:[] }; save(); }
  if (m.gold) GRP.bag.gold += m.gold;
  if (m.source) { const me = heroUnit(hero()); GRP.bag.items.push(makeItem(m.level, rollRarity(me.attrs.luk, m.source), undefined, Math.random, me.base)); }
  if (m.end) { const win = m.end === 'win', gold = win ? GRP.bag.gold : Math.floor(GRP.bag.gold / 2); S.char.gold += gold; if (win) GRP.bag.items.forEach(it => { S.inv.push(it); log('item', itemName(it)); }); GRP.result = { gold, items:win ? GRP.bag.items : [] }; save(); render(); draw(); }
}
function sync() {
  if (!GRP || !GRP.host || !GRP.peer) return draw();
  const b = GRP.battle;
  const view = { ver:GAME_VER, phase:GRP.phase, dg:GRP.dg, room:GRP.room, note:GRP.note || '', raid:GRP.raid, warn:GRP.raid && b ? raidWarn(GRP.st, b.party) : '', fx:GRP.fx || null, log:GRP.log || [], round:b ? b.round : 0,
    heroes:(b ? b.party : Object.entries(GRP.players).map(([pid, p]) => ({ ...p.unit, pid }))).map(u => ({ pid:u.pid, name:u.name, look:u.look, cls:u.cls, hat:u.hat, level:GRP.players[u.pid] && GRP.players[u.pid].level, hp:u.hp, maxHp:u.maxHp, sp:u.sp, maxSp:u.maxSp, cds:u.cds || {}, loan:u.loan, skills:u.skills.map(s => ({ id:s.id, n:s.n, cost:s.cost, tg:s.tg })), ready:!!(GRP.acts || {})[u.pid] })),
    foes:b ? b.foes.map(f => ({ key:f.key, name:f.name, hp:f.hp, maxHp:f.maxHp, intent:f.intent })) : [] };
  Object.values(GRP.conns).forEach(c => c.send({ t:'view', view })); GRP.view = view; draw();
}
function choose(type, id) {
  const v = GRP.view, me = v.heroes.find(h => h.pid === GRP.me), sk = me.skills.find(s => s.id === id);
  const ally = sk && (sk.tg === 'ally');
  if (v.raid && me.loan && type in me.loan) { if (!me.loan[type]) return; const u = GRP.host && GRP.battle.party.find(x => x.pid === 'h'); if (u) u.loan[type]--; }
  else if (type === 'potion') { if (!S.potions) return; S.potions--; save(); }
  const a = { type, id, target:ally ? v.foes.length + GRP.ally : GRP.foe };
  if (GRP.host) { GRP.acts.h = a; tryRound(); sync(); } else GRP.conn.send({ t:'act', a, round:v.round });
}
function draw() {
  const open = !!GRP, show = S && screen === 'town' && !run;
  if (!open) { const h = show ? `<button class="pfab" data-mp="open">👥 ${P3('Grupo','Party','Grupo')}</button>` : ''; if (pBox.innerHTML !== h) pBox.innerHTML = h; return; }
  const v = GRP.view, b = (a, label, x = '') => `<button data-mp="${a}" ${x}>${label}</button>`, meter = (u, c) => `<progress class="${c}" max="${u.maxHp}" value="${u.hp}"></progress> ${u.hp}/${u.maxHp}`;
  let h = '';
  if (GRP.wait) h = `<p>${P3('Conectando…','Connecting…','Conectando…')}</p>`;
  else if (GRP.error) h = `<p>${[P3('Não deu para conectar. Confira o código e a internet.','Could not connect. Check the code and network.','No se pudo conectar. Revisa el código y la red.'), P3('Sala cheia, em luta ou com outra versão do jogo.','Room full, fighting or on another game version.','Sala llena, en combate o con otra versión.'), P3('O anfitrião saiu.','The host left.','El anfitrión salió.')][GRP.error - 1]}</p>`;
  else if (GRP.menu) h = `${b('host', 'Host game', 'class="main"')}<p><input id="pcode" maxlength="6" placeholder="${P3('Código','Code','Código')}"> ${b('join', 'Join game')}</p><hr><h3>${P3('Raid semanal','Weekly raid','Raid semanal')}: ${tr(raidNow().n)}</h3>${raidOpen() ? b('raid', P3('Hospedar raid','Host raid','Crear raid')) : `<p class="dim">${P3('Fechada. Abre de quinta a domingo.','Closed. Opens Thursday to Sunday.','Cerrada. Abre de jueves a domingo.')}</p>`}`;
  else if (!v) h = '<p>…</p>';
  else if (v.phase === 'lobby') h = `${GRP.host ? `<h3>${P3('Código','Code','Código')}: <b>${GRP.code}</b></h3>` : ''}<p>${v.heroes.length}/${PARTY_MAX}</p>${v.heroes.map(u => `<p>${esc(u.name)} · Nv ${u.level}</p>`).join('')}${v.raid ? `<h3>${tr(raidNow().n)}</h3><p>${tr(raidNow().tip)}</p><p class="dim">${P3('3 a 8 jogadores · sem energia','3 to 8 players · no energy','3 a 8 jugadores · sin energía')}</p>` + (GRP.host ? b('start', P3('Começar','Start','Empezar'), 'class="main"') : '') : GRP.host ? DUNGEONS.map((d, i) => b('dg:' + i, `${v.dg === i ? '✔ ' : ''}${tr(d.n)} (⚡${d.energy})`)).join('') + b('start', P3('Começar','Start','Empezar'), 'class="main"') : `<p>${tr(dgOf(v).n)} · ${P3('aguarde o anfitrião','waiting for host','espera al anfitrión')}</p>`}<p>${esc(v.note)}</p>`;
  else if (v.phase === 'fight') { const me = v.heroes.find(u => u.pid === GRP.me); GRP.foe = v.foes[GRP.foe] && v.foes[GRP.foe].hp > 0 ? GRP.foe : Math.max(0, v.foes.findIndex(f => f.hp > 0)); GRP.ally = GRP.ally || 0;
    h = `<h3>${tr(dgOf(v).n)} · ${P3('turno','turn','turno')} ${v.round}</h3><div class="stage"><canvas id="pcv" width="384" height="216"></canvas></div>${v.warn ? `<p class="toast"><b>${esc(v.warn)}</b></p>` : ''}${v.foes.map((f, i) => `<div>${b('foe:' + i, (GRP.foe === i ? '🎯 ' : '') + tr(f.name), f.hp ? '' : 'disabled')} ${meter(f, 'hp')}</div>`).join('')}<hr>${v.heroes.map((u, i) => `<div>${b('ally:' + i, (GRP.ally === i ? '✚ ' : '') + esc(u.name))} ${meter(u, 'hp')} ${u.hp <= 0 ? '💀' : u.ready ? '✔' : '⏳'}</div>`).join('')}
    ${me && me.hp > 0 ? (me.ready ? `<p>${P3('Aguardando os outros…','Waiting for others…','Esperando a los demás…')}</p>` : `<p>${T('sp')} ${me.sp}/${me.maxSp}</p>${b('do:attack', P3('Atacar','Attack','Atacar'))}${b('do:defend', P3('Defender','Defend','Defender'))}${v.raid ? ['potion', 'mpotion'].map(k => b('do:' + k, `${k === 'potion' ? T('potion') : P3('Poção de Mana','Mana Potion','Poción de Maná')} (${me.loan[k]})`, me.loan[k] ? '' : 'disabled')).join('') : b('do:potion', `${T('potion')} (${S.potions})`, S.potions ? '' : 'disabled')}${me.skills.map(s => b('do:skill:' + s.id, `${tr(s.n)} (${s.cost})`, me.sp < s.cost || me.cds[s.id] > 0 ? 'disabled' : '')).join('')}`) : ''}<p class="dim">${v.log.map(esc).join(' · ')}</p>`; }
  else h = `<div class="stage"><canvas id="pcv" width="384" height="216"></canvas></div><h3>${v.phase === 'win' ? P3('Vitória!','Victory!','¡Victoria!') : P3('O grupo caiu.','The party fell.','El grupo cayó.')}</h3>${GRP.result ? `<p>🪙 +${GRP.result.gold}</p>${GRP.result.items.map(it => `<p>${itemName(it)}</p>`).join('')}` : ''}`;
  const old = v && v.ver !== GAME_VER ? `<p class="toast">${P3('O anfitrião está com outra versão. Recarreguem o jogo nos dois aparelhos.','The host has another version. Reload the game on both devices.','El anfitrión tiene otra versión. Recarguen el juego en ambos.')}</p>` : '';
  pBox.innerHTML = `<div class="pwin"><div class="panel">${old}${h}<p class="dim">v${GAME_VER}</p>${b('quit', T('close'))}</div></div>`;
}
pBox.addEventListener('click', e => {
  const el = e.target.closest('[data-mp]'); if (!el || el.disabled) return; e.stopPropagation();
  const [a, x, y] = el.dataset.mp.split(':');
  if (a === 'open') GRP = { menu:true };
  if (a === 'host') return hostGame();
  if (a === 'raid') return hostGame(0, true);
  if (a === 'join') return joinGame($('#pcode').value);
  if (a === 'quit') { if (GRP.peer) GRP.peer.destroy(); GRP = null; }
  if (a === 'dg') { GRP.dg = +x; return sync(); }
  if (a === 'start') return startDungeon(), sync();
  if (a === 'foe') GRP.foe = +x;
  if (a === 'ally') GRP.ally = +x;
  if (a === 'do') choose(x, y);
  draw();
});
setInterval(() => { if (!GRP) draw(); }, 500);

/* Cena animada do grupo: heróis pequenos em duas fileiras, monstros grandes */
let act3 = null, seenSeq = 0;
function partyFx(b) {
  const ref = u => !u ? null : u.side === 'e' ? 'f' + b.foes.indexOf(u) : u.pid;
  return { seq:Date.now(), foes:b.foes.map(f => f.key), ev:b.events.filter(e => e.type === 'dmg' || e.type === 'heal').map(e => ({ a:ref(e.src), t:ref(e.u), v:e.v, h:e.type === 'heal' })) };
}
function paintParty(t) {
  requestAnimationFrame(paintParty);
  const cv = $('#pcv'), v = GRP && GRP.view; if (!cv || !v) return;
  if (v.fx && v.fx.seq !== seenSeq) { seenSeq = v.fx.seq; act3 = { ...v.fx, start:t, step:Math.min(600, 6000 / Math.max(1, v.fx.ev.length)) }; }
  const n = act3 ? Math.floor((t - act3.start) / act3.step) : 0, e = act3 && act3.ev[n];
  if (act3 && !e) act3 = null;
  const part = e ? ((t - act3.start) % act3.step) / act3.step : 0, jump = id => e && e.a === id ? Math.sin(part * Math.PI) * 30 : 0;
  const g = hiRes(cv), pos = {}; g.clearRect(0, 0, 384, 216); drawScene(g, dgOf(v).bg, t);
  v.heroes.forEach((u, i) => {
    const row = Math.floor(i / 4), x = 26 + (i % 4) * 40 + row * 20, y = 158 + row * 45; pos[u.pid] = [x, y];
    g.save(); g.globalAlpha = u.hp > 0 || e ? 1 : 0.3; g.translate(x + jump(u.pid), y); g.scale(0.6, 0.6); if (u.look) drawHero(g, 0, 0, u.look, u.cls, u.hat); g.restore();
    g.font = 'bold 8px system-ui'; g.textAlign = 'center'; g.fillStyle = u.pid === GRP.me ? '#ffd45c' : '#fff'; g.fillText(u.name.slice(0, 8), x, y + 8);
  });
  const keys = act3 ? act3.foes : v.foes.map(f => f.key);
  keys.forEach((k, i) => {
    const m = monsterSprite(k), s = MONSTERS[k].boss ? 1.6 : keys.length > 2 ? 1 : 1.3, x = 300 - (i % 2) * 85, y = keys.length > 1 ? 160 + i * 22 : 196;
    pos['f' + i] = [x, y]; if (!act3 && v.foes[i] && v.foes[i].hp <= 0) return;
    shadow(g, x, y, m.w * s / 3); m.draw(g, x - m.w * s / 2 - jump('f' + i), y - m.h * s, s);
  });
  if (e && pos[e.t]) { const [x, y] = pos[e.t]; g.font = 'bold 15px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0d0a1c'; const txt = (e.h ? '+' : '-') + e.v; g.strokeText(txt, x, y - 40 - part * 14); g.fillStyle = e.h ? '#7affc8' : '#ff8a8a'; g.fillText(txt, x, y - 40 - part * 14); }
}
requestAnimationFrame(paintParty);
/* Convite a partir da dungeon no mapa */
const partyInvite = i => `<button class="main" data-party="${i}">👥 ${P3('Convidar grupo','Invite party','Invitar grupo')}</button>`;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-party]'); if (!el) return; const i = +el.dataset.party;
  if (GRP && GRP.host && GRP.peer) { GRP.dg = i; sync(); } else hostGame(i);
});

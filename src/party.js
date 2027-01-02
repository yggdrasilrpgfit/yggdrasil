/* Grupo (até 8): Host game / Join game. O anfitrião calcula a luta; cada um escolhe o próprio golpe. */
const GAME_VER = '1.0.0', PARTY_MAX = 8, PEER_LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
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
const myHello = () => { const r = resNow(); return { t:'hello', ver:GAME_VER, unit:Object.assign(heroUnit(hero()), { look:S.char, cls:S.char.cls, hat:partyHat() }), level:lv().level, energy:energy(), res:{ hp:r.hp, sp:r.sp } }; };
const partyHat = () => { const h = gear().find(i => i.slot === 'hat'); return h ? BASES.hat[h.base].look : null; };
const myWhere = () => ({ r:region().id, x:Math.round(mp.x), y:Math.round(mp.y), busy:!!run });
async function hostGame(dg = 0, raid = false) {
  GRP = { host:true, wait:true }; draw();
  try {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase(), peer = await peerNew('ygg-' + code);
    GRP = { host:true, me:'h', code, peer, conns:{}, players:{ h:myHello() }, dg, raid, rooms:{}, fights:{}, cur:{}, others:{}, note:'' };
    peer.on('connection', c => c.on('open', () => {
      c.on('data', m => hostGet(c.peer, m, c));
      c.on('close', () => dropPlayer(c.peer));
    }));
  } catch (e) { GRP = { error:1 }; }
  sync();
}
function dropPlayer(id) {
  if (!GRP || !GRP.host || !GRP.players) return;
  leaveRoom(id); const f = fightOf(id);
  delete GRP.conns[id]; delete GRP.players[id]; delete GRP.cur[id]; delete GRP.others[id];
  if (f) { const u = f.battle && f.battle.party.find(x => x.pid === id); if (u) u.hp = 0; if (!f.members.some(m => GRP.players[m])) delete GRP.fights[f.id]; else tryRound(f); }
  sync(); broadcastWorld();
}
async function joinGame(code) {
  GRP = { wait:true }; draw();
  try {
    const peer = await peerNew(), c = peer.connect('ygg-' + code.trim().toUpperCase(), { reliable:true });
    const timer = setTimeout(() => { if (GRP && GRP.wait) { GRP = { error:1 }; peer.destroy(); draw(); } }, 15000);
    peer.on('error', () => { GRP = { error:1 }; draw(); });
    c.on('open', () => { clearTimeout(timer); GRP = { peer, conn:c, me:peer.id, hidden:true, others:{}, world:{ rooms:[] } }; c.send(myHello()); msg = P3('Você entrou no grupo. Seus amigos aparecem no mundo.','You joined the party. Your friends show up in the world.','Entraste al grupo. Tus amigos aparecen en el mundo.'); render(); draw(); });
    c.on('data', m => { if (!GRP) return; if (m.t === 'view') gotView(m.view); if (m.t === 'world') gotWorld(m); if (m.t === 'loot') takeLoot(m); if (m.t === 'solo') soloFight(m.s); if (m.t === 'full') { GRP = { error:2 }; draw(); } });
    c.on('close', () => { if (GRP && GRP.conn === c) { GRP = { error:3 }; draw(); } });
  } catch (e) { GRP = { error:1 }; draw(); }
}
function hostGet(id, m, c) {
  if (!GRP || !GRP.players) return;
  if (m.t === 'hello') { if (m.ver !== GAME_VER) { GRP.note = P3('Alguém tentou entrar com outra versão. Recarreguem o jogo.','Someone tried to join with another version. Reload the game.','Alguien intentó entrar con otra versión. Recarguen el juego.'); c.send({ t:'full' }); return sync(); }
    if (Object.keys(GRP.players).length >= PARTY_MAX) return c.send({ t:'full' }); GRP.conns[id] = c; GRP.players[id] = m; sync(); return broadcastWorld(); }
  const p = GRP.players[id]; if (!p) return;
  if (m.t === 'pos') { p.where = m.where; if (m.me) { const { t, ...me } = m.me; Object.assign(p, me); } return; }
  if (m.t === 'room') return roomOp(id, m.op, m.r, m.s);
  if (m.t === 'done') { if (!fightOf(id)) delete GRP.cur[id]; return sync(); }
  if (m.t === 'act') { const f = fightOf(id); if (f && f.id === m.fid) { const u = f.battle.party.find(x => x.pid === id); if (u && u.hp > 0 && m.round === f.battle.round) { if (u.loan && m.a.type in u.loan) { if (u.loan[m.a.type] <= 0) return; u.loan[m.a.type]--; } f.acts[id] = m.a; tryRound(f); } } sync(); }
}
/* ---------- Mundo compartilhado: posições e salas de batalha no mapa ---------- */
const fightOf = id => Object.values(GRP.fights || {}).find(f => f.phase === 'fight' && f.members.includes(id));
const mpOn = () => !!(GRP && GRP.others && (GRP.conn || (GRP.host && GRP.peer)));
const mpRooms = () => !mpOn() ? [] : GRP.host ? Object.values(GRP.rooms).map(roomView) : GRP.world.rooms;
const mpRoom = s => mpRooms().find(x => x.r === region().id && x.s === s);
const roomView = x => ({ r:x.r, s:x.s, members:x.members.map(id => ({ id, name:GRP.players[id].unit.name })) });
const roomKeyOf = id => Object.keys(GRP.rooms).find(k => GRP.rooms[k].members.includes(id));
function leaveRoom(id) {
  const k = roomKeyOf(id); if (!k) return;
  const room = GRP.rooms[k]; room.members = room.members.filter(x => x !== id); if (!room.members.length) delete GRP.rooms[k];
}
// open: cria a sala (quem chega primeiro manda); join: entra; leave: sai; start: só quem criou.
function roomOp(id, op, r, s) {
  const key = r + ':' + s, p = GRP.players[id], spawn = REGIONS[r] && REGIONS[r].spawns.find(x => x.id === s);
  if (op === 'leave') leaveRoom(id);
  else if (!spawn || !p || fightOf(id) || p.energy < WORLD.fightEnergy) return;
  else if (op === 'open' || op === 'join') {
    const room = GRP.rooms[key];
    if (room && (op === 'open' || room.members.includes(id) || room.members.length >= PARTY_MAX)) return;
    if (!room && op === 'join') return;
    leaveRoom(id); (GRP.rooms[key] || (GRP.rooms[key] = { r, s, members:[] })).members.push(id);
  } else if (op === 'start') {
    const room = GRP.rooms[key]; if (!room || room.members[0] !== id) return;
    const members = room.members.filter(x => GRP.players[x] && !fightOf(x) && GRP.players[x].energy >= WORLD.fightEnergy);
    delete GRP.rooms[key];
    if (members.length === 1) send(id, { t:'solo', s });
    else if (members.length) startFight(members, { map:{ r, s } });
  }
  broadcastWorld(); sync();
}
function mpRoomAct(arg) {
  const [op, s, realm] = arg.split('.'), r = realm || region().id;
  if (!mpOn()) return;
  if (GRP.host) { Object.assign(GRP.players.h, myHello(), { where:myWhere() }); roomOp('h', op, r, s); }
  else { GRP.conn.send({ t:'pos', where:myWhere(), me:myHello() }); GRP.conn.send({ t:'room', op, r, s }); }
}
function soloFight(s) { msg = ''; fightWild(s); render(); draw(); }
function mpButtons(s, off) {
  const room = mpRoom(s), b = (op, label) => btn('mproom:' + op + '.' + s, label, off);
  if (!room) return b('open', startLabel());
  const names = room.members.map(m => esc(m.name)).join(' + '), mine = room.members.findIndex(m => m.id === GRP.me);
  if (mine === 0) return b('start', startLabel()) + `<br><small>${names}</small>`;
  if (mine > 0) return `<small>${names}<br>${P3('Aguardando começar…','Waiting to start…','Esperando el inicio…')}</small>`;
  return b('join', P3('Entrar na batalha','Join battle','Unirse a la batalla')) + `<br><small>${names}</small>`;
}
function broadcastWorld() {
  if (!GRP || !GRP.host || !GRP.peer) return;
  const players = Object.entries(GRP.players).filter(([, p]) => p.where).map(([id, p]) => ({ id, name:p.unit.name, look:p.unit.look, cls:p.unit.cls, hat:p.unit.hat, level:p.level, ...p.where, busy:p.where.busy || !!fightOf(id) }));
  const m = { t:'world', players, rooms:Object.values(GRP.rooms).map(roomView) };
  Object.values(GRP.conns).forEach(c => c.send(m)); gotWorld(m);
}
let roomSig = '';
function gotWorld(m) {
  if (!GRP || !GRP.others) return;
  if (!GRP.host) GRP.world = m;
  const next = {};
  for (const p of m.players) if (p.id !== GRP.me) {
    const old = GRP.others[p.id], jump = !old || old.r !== p.r || Math.hypot(old.tx - p.x, old.ty - p.y) > 300;
    next[p.id] = { ...p, x:jump ? p.x : old.x, y:jump ? p.y : old.y, tx:p.x, ty:p.y, last:old && old.last };
  }
  GRP.others = next;
  const sig = JSON.stringify(m.rooms);
  if (sig !== roomSig) { roomSig = sig; if (screen === 'town' && !run && mp.talk && mp.talk[0] === 'mob') render(); }
}
// Amigos no reino atual; com o tempo t, desliza cada um até a última posição recebida.
function mpPeers(realm, t) {
  if (!mpOn()) return [];
  const list = Object.values(GRP.others).filter(o => o.r === realm);
  if (t) for (const o of list) {
    const k = Math.min(1, Math.min(0.1, (t - (o.last || t)) / 1000) * 10); o.last = t;
    o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; o.walking = Math.hypot(o.tx - o.x, o.ty - o.y) > 3;
  }
  return list;
}
let beatAt = 0, posSent = '', askedRoom = '';
function mpTick() {
  if (!mpOn() || !S) return;
  const where = myWhere(), key = JSON.stringify(where), beat = Date.now() - beatAt > 1000;
  if (beat) beatAt = Date.now();
  if (GRP.host) { if (beat) Object.assign(GRP.players.h, myHello()); GRP.players.h.where = where; broadcastWorld(); }
  else if (beat || key !== posSent) { posSent = key; GRP.conn.send({ t:'pos', where, me:beat ? myHello() : null }); }
  // sala: abre ao chegar no monstro e sai ao se afastar
  const here = !run && mp.talk && mp.talk[0] === 'mob' ? mp.talk[1] : null;
  const mine = mpRooms().find(x => x.members.some(m => m.id === GRP.me));
  if (mine && (mine.s !== here || mine.r !== where.r)) { askedRoom = ''; if (GRP.host) roomOp('h', 'leave', mine.r, mine.s); else GRP.conn.send({ t:'room', op:'leave', r:mine.r, s:mine.s }); }
  if (!here) askedRoom = '';
  else if (!mpRoom(here) && askedRoom !== here && energy() >= WORLD.fightEnergy) { askedRoom = here; mpRoomAct('open.' + here); }
}
setInterval(mpTick, 150);
/* Vida e ataques dos inimigos = jogadores × fator. Fatores calibrados por simulação (tests/party_balance.js)
   para a chance de vitória subir, sobre o solo: +10 pontos em dupla, +20 em trio, +25 com 4, +30 a +37 de 5 a 8. */
function groupFoes(keys, level, n) {
  return keys.map(k => { const f = monsterUnit(k, level); f.maxHp = f.hp = Math.round(f.hp * groupPower(n)); return f; });
}
const FACTOR = [0, 1, 0.96, 0.92, 0.92, 0.90, 0.89, 0.89, 0.88];
const groupPower = n => n * FACTOR[n];
const mapSpawn = m => REGIONS[m.r].spawns.find(s => s.id === m.s);
function startDungeon() {
  const d = dgOf(GRP), ids = Object.keys(GRP.players).filter(i => !fightOf(i) && !(GRP.players[i].where || {}).busy);
  GRP.note = '';
  if (GRP.raid && (!raidOpen() || ids.length < RAID_MIN)) { GRP.note = P3('A raid só abre de quinta a domingo.','The raid only opens Thursday to Sunday.','La raid solo abre de jueves a domingo.'); return sync(); }
  if (!ids.includes('h') || ids.some(i => GRP.players[i].energy < d.energy)) { GRP.note = P3('Alguém está sem energia.','Someone lacks energy.','Alguien no tiene energía.'); return sync(); }
  if (!GRP.raid) return startFight(ids, { dg:GRP.dg, raid:false });
  // raid: mostra a introdução para todos e só depois começa a luta (quem sair nesse meio tempo fica de fora)
  if (GRP.intro) return;
  const g = GRP; g.intro = true;
  g.begin = () => {
    if (GRP !== g || !g.intro) return;
    clearTimeout(g.timer);
    g.intro = false;
    const now = Object.keys(g.players).filter(i => !fightOf(i) && !(g.players[i].where || {}).busy);
    if (now.length) startFight(now, { dg:g.dg, raid:true }); else sync();
  };
  g.timer = setTimeout(g.begin, INTRO_MS); sync();
}
let fightSeq = 0;
function startFight(ids, what) {
  const F = { id:++fightSeq, ...what, members:ids.slice(), phase:'fight', room:0, log:[], fx:null, acts:{} };
  const d = dgOf(F);
  F.units = ids.map(i => { const p = GRP.players[i], u = Object.assign({}, p.unit, { pid:i, st:{}, cds:{}, taunt:0 }); u.hp = u.maxHp; u.sp = u.maxSp; return u; });
  ids.forEach(i => { leaveRoom(i); GRP.cur[i] = F; }); GRP.fights[F.id] = F;
  ids.forEach(i => send(i, { t:'loot', energy:d.energy, start:true })); nextRoom(F);
  if (F.raid) { F.battle.foes = [raidFoe(F.battle.party.map(u => Object.assign(u, { level:GRP.players[u.pid].level, loan:{ ...RAID_LOAN } })))]; F.st = { turn:0, phase:1 }; }
  sync(); broadcastWorld();
}
const send = (id, m) => id === 'h' ? (m.t === 'solo' ? soloFight(m.s) : takeLoot(m)) : GRP.conns[id] && GRP.conns[id].send(m);
// Fim de uma luta: avisa cada um (no mapa, devolve vida e mana).
function endFight(F, result) {
  F.phase = result; F.battle = null;
  F.units.forEach(u => send(u.pid, { t:'loot', end:result, ...(F.map ? { map:F.map, hp:u.hp, sp:u.sp } : {}) }));
  delete GRP.fights[F.id];
}
function nextRoom(F) {
  const d = dgOf(F), r = d.rooms[F.room];
  if (r === undefined) return endFight(F, 'win');
  if (!Array.isArray(r)) { if (r === 'chest') F.units.forEach(u => send(u.pid, { t:'loot', level:d.level, source:'chest', gold:chestGold(d.level) })); F.room++; return nextRoom(F); }
  F.units.forEach(u => { u.hp = u.maxHp; u.sp = u.maxSp; u.st = {}; u.cds = {}; });
  const here = F.units.filter(u => GRP.players[u.pid]);
  F.battle = new Battle(here, groupFoes(r, d.level, here.length)); F.battle.round = 1; F.acts = {};
}
const waiting = F => F.battle.party.filter(u => u.hp > 0 && !u.st.stun && !F.acts[u.pid]);
function tryRound(F) {
  const b = F.battle; if (!GRP.host || !b || waiting(F).length) return;
  b.events = []; const n = b.party.length, acts = F.acts;
  b.party.forEach(u => { delete u.st.guard; if (acts[u.pid] && acts[u.pid].type === 'defend') u.st.guard = { turns:9 }; });
  for (const u of b.party.concat(b.foes).sort((x, y) => y.init * (0.8 + Math.random() * 0.4) - x.init)) {
    if (b.checkEnd()) break; if (u.hp <= 0) continue;
    const stunned = !!u.st.stun; b.tick(u); if (u.hp <= 0) continue;
    if (u.side === 'e') {
      if (stunned) { u.charging = false; u.turn++; b.plan(u); continue; }
      b.enemyTurn(u);
      let extra = F.raid ? 0 : Math.floor(groupPower(n) - 1 + Math.random());
      while (extra-- > 0 && b.alive(b.party).length) { const h = b.alive(b.party); b.strike(u, h[Math.floor(Math.random() * h.length)], { pow:1, kind:'phys' }); }
    } else {
      u.sp = Math.min(u.maxSp, u.sp + (u.base === 'mage' ? 6 : 3)); if (u.base === 'acolyte') b.heal(u, u.maxHp * 0.02);
      for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
      const a = acts[u.pid]; if (!a || stunned) continue;
      const sk = a.type === 'skill' && u.skills.find(s => s.id === a.id), all = b.foes.concat(b.party), tg = all[a.target];
      if (b.act(u, { type:sk ? 'skill' : a.type === 'skill' ? 'attack' : a.type, skill:sk, target:tg }) === false) b.act(u, { type:'attack', target:tg });
    }
  }
  if (F.raid && b.alive(b.party).length) raidTurn(b, F.st);
  F.fx = partyFx(b);
  F.log = b.events.filter(e => e.type === 'dmg' || e.type === 'heal').slice(-12).map(e => `${Array.isArray(e.u.name) ? tr(e.u.name) : e.u.name} ${e.type === 'heal' ? '+' : '-'}${e.v}`);
  b.round++; F.acts = {}; b.checkEnd();
  if (b.result === 'lose') endFight(F, 'lose');
  else if (F.raid && b.foes[0].hp <= 0) { F.units.forEach(u => send(u.pid, { t:'loot', reward:true })); endFight(F, 'win'); }
  else if (b.result === 'win' && !F.raid) {
    const d = dgOf(F), boss = d.rooms[F.room].some(k => MONSTERS[k].boss), gold = roomGold(d.level, b.foes.length, boss);
    b.party.forEach(u => send(u.pid, { t:'loot', level:d.level, gold, source:boss ? 'boss' : Math.random() < NORMAL_DROP ? 'normal' : null }));
    F.room++; nextRoom(F);
  }
}
/* Cada jogador guarda o próprio saque; só entra na mochila no fim */
function takeLoot(m) {
  if (m.reward) GRP.bag.items.push(...raidReward());
  if (m.start) { setEnergy(energy() - m.energy); GRP.bag = { gold:0, items:[] }; GRP.result = null; mp.path = []; mp.talk = null; save(); }
  if (m.gold) GRP.bag.gold += m.gold;
  if (m.source) { const me = heroUnit(hero()); GRP.bag.items.push(makeItem(m.level, rollRarity(me.attrs.luk, m.source), undefined, Math.random, me.base)); }
  if (m.end) {
    const win = m.end === 'win', gold = win ? GRP.bag.gold : Math.floor(GRP.bag.gold / 2); S.char.gold += gold; if (win) GRP.bag.items.forEach(it => { S.inv.push(it); log('item', itemName(it)); });
    if (m.map) {
      if (win) { (S.mapKills || (S.mapKills = {}))[m.map.s] = now(); if (S.quest && S.quest.step === 1 && m.map.r === 'midgard') S.quest.kills++; }
      else { if (S.pos) delete S.pos[m.map.r]; resetMap(); }
    }
    GRP.result = { gold, items:win ? GRP.bag.items : [] }; save(); render(); draw();
  }
}
const heroView = (u, F) => ({ pid:u.pid, name:u.name, look:u.look, cls:u.cls, hat:u.hat, level:GRP.players[u.pid] && GRP.players[u.pid].level, hp:u.hp, maxHp:u.maxHp, sp:u.sp, maxSp:u.maxSp, cds:u.cds || {}, loan:u.loan, skills:u.skills.map(s => ({ id:s.id, n:s.n, cost:s.cost, tg:s.tg })), ready:!!(F && F.acts[u.pid]) });
function viewFor(id) {
  const F = GRP.cur[id];
  if (!F) return { ver:GAME_VER, phase:GRP.intro ? 'intro' : 'lobby', boss:raidNow().key, dg:GRP.dg, raid:GRP.raid, note:GRP.note, heroes:Object.entries(GRP.players).map(([pid, p]) => heroView({ ...p.unit, pid })), foes:[] };
  const b = F.battle;
  return { ver:GAME_VER, fid:F.id, phase:F.phase, dg:F.dg, map:F.map, room:F.room, note:'', raid:F.raid, warn:F.raid && b ? raidWarn(F.st, b.party) : '', fx:F.fx, log:F.log, round:b ? b.round : 0,
    heroes:(b ? b.party : F.units).map(u => heroView(u, F)), foes:b ? b.foes.map(f => ({ key:f.key, name:f.name, hp:f.hp, maxHp:f.maxHp, intent:f.intent })) : [] };
}
// Luta nova abre a janela sozinha.
function gotView(v) { if (v.fid && v.fid !== GRP.fid) { GRP.fid = v.fid; GRP.hidden = false; GRP.foe = 0; GRP.ally = 0; GRP.result = GRP.host ? GRP.result : null; } GRP.view = v; draw(); }
function sync() {
  if (!GRP || !GRP.host || !GRP.peer) return draw();
  Object.entries(GRP.conns).forEach(([id, c]) => c.send({ t:'view', view:viewFor(id) })); gotView(viewFor('h'));
}
function choose(type, id) {
  const v = GRP.view, me = v.heroes.find(h => h.pid === GRP.me), sk = me.skills.find(s => s.id === id);
  const ally = sk && (sk.tg === 'ally'), F = GRP.host && fightOf('h');
  if (v.raid && me.loan && type in me.loan) { if (!me.loan[type]) return; const u = F && F.battle.party.find(x => x.pid === 'h'); if (u) u.loan[type]--; }
  else if (type === 'potion') { if (!S.potions) return; S.potions--; save(); }
  const a = { type, id, target:ally ? v.foes.length + GRP.ally : GRP.foe };
  if (GRP.host) { if (F) { F.acts.h = a; tryRound(F); } sync(); } else GRP.conn.send({ t:'act', a, fid:v.fid, round:v.round });
}
const size = () => GRP.view ? (GRP.host ? Object.keys(GRP.players).length : Object.keys(GRP.others).length + 1) : 1;
function draw() {
  if (GRP && GRP.view && GRP.view.phase === 'intro') GRP.hidden = false;
  const open = !!GRP && !GRP.hidden, show = S && screen === 'town' && !run;
  if (!open) {
    const h = show ? `<button class="pfab" data-mp="open">👥 ${P3('Grupo','Party','Grupo')}${GRP ? ` · ${size()}` : ''}</button>` : '';
    if (pBox.innerHTML !== h) pBox.innerHTML = h; return;
  }
  const v = GRP.view, b = (a, label, x = '') => `<button data-mp="${a}" ${x}>${label}</button>`, meter = (u, c) => `<progress class="${c}" max="${u.maxHp}" value="${u.hp}"></progress> ${u.hp}/${u.maxHp}`;
  const map = P3('Voltar ao Mundo','Back to World','Volver al Mundo'), leave = P3('Sair do grupo','Leave party','Salir del grupo');
  let h = '', foot = b('quit', T('close'));
  if (GRP.wait) h = `<p>${P3('Conectando…','Connecting…','Conectando…')}</p>`;
  else if (GRP.error) h = `<p>${[P3('Não deu para conectar. Confira o código e a internet.','Could not connect. Check the code and network.','No se pudo conectar. Revisa el código y la red.'), P3('Sala cheia ou com outra versão do jogo.','Room full or on another game version.','Sala llena o con otra versión.'), P3('O anfitrião saiu.','The host left.','El anfitrión salió.')][GRP.error - 1]}</p>`;
  else if (GRP.menu) h = `${b('host', 'Host game', 'class="main"')}<p><input id="pcode" maxlength="6" placeholder="${P3('Código','Code','Código')}"> ${b('join', 'Join game')}</p><hr><p class="dim">${P3('Raid semanal: vá até o Altar ⚔ marcado no minimapa.','Weekly raid: go to the ⚔ Altar marked on the minimap.','Raid semanal: ve al Altar ⚔ marcado en el minimapa.')}</p>`;
  else if (!v) { h = '<p>…</p>'; foot = b('hide', map) + b('quit', leave); }
  else if (v.phase === 'intro') { foot = (GRP.host ? b('now', P3('Começar agora','Start now','Empezar ahora'), 'class="main"') : '') + b('quit', leave); h = raidIntro(v.boss); }
  else if (v.phase === 'lobby') { foot = b('hide', map) + b('quit', leave);
    h = `${GRP.host ? `<h3>${P3('Código','Code','Código')}: <b>${GRP.code}</b></h3>` : ''}<p>${v.heroes.length}/${PARTY_MAX}</p>${v.heroes.map(u => `<p>${esc(u.name)} · Nv ${u.level}</p>`).join('')}${v.raid ? `<h3>${tr(raidNow().n)}</h3><p>${tr(raidNow().tip)}</p><p class="dim">${P3('1 a 8 jogadores · sem energia','1 to 8 players · no energy','1 a 8 jugadores · sin energía')}</p>` + (GRP.host ? b('start', P3('Começar','Start','Empezar'), 'class="main"') : '') : GRP.host ? `<p class="dim">${P3('Para andar juntos, volte ao Mundo. Para uma dungeon, escolha abaixo.','To explore together, go back to the World. For a dungeon, pick below.','Para explorar juntos, vuelve al Mundo. Para una mazmorra, elige abajo.')}</p>` + DUNGEONS.map((d, i) => b('dg:' + i, `${v.dg === i ? '✔ ' : ''}${tr(d.n)} (⚡${d.energy})`)).join('') + b('start', P3('Começar dungeon','Start dungeon','Empezar mazmorra'), 'class="main"') : `<p class="dim">${P3('Volte ao Mundo para andar junto. O anfitrião também pode puxar uma dungeon.','Go back to the World to explore together. The host can also start a dungeon.','Vuelve al Mundo para explorar juntos. El anfitrión también puede iniciar una mazmorra.')}</p>`}<p>${esc(v.note || '')}</p>`; }
  else if (v.phase === 'fight') { const me = v.heroes.find(u => u.pid === GRP.me); GRP.foe = v.foes[GRP.foe] && v.foes[GRP.foe].hp > 0 ? GRP.foe : Math.max(0, v.foes.findIndex(f => f.hp > 0)); GRP.ally = GRP.ally || 0; foot = b('quit', leave);
    h = `<h3>${tr(dgOf(v).n)} · ${P3('turno','turn','turno')} ${v.round}</h3><div class="stage"><canvas id="pcv" width="384" height="216"></canvas></div>${v.warn ? `<p class="toast"><b>${esc(v.warn)}</b></p>` : ''}${v.foes.map((f, i) => `<div>${b('foe:' + i, (GRP.foe === i ? '🎯 ' : '') + tr(f.name), f.hp ? '' : 'disabled')} ${meter(f, 'hp')}</div>`).join('')}<hr>${v.heroes.map((u, i) => `<div>${b('ally:' + i, (GRP.ally === i ? '✚ ' : '') + esc(u.name))} ${meter(u, 'hp')} ${u.hp <= 0 ? '💀' : u.ready ? '✔' : '⏳'}</div>`).join('')}
    ${me && me.hp > 0 ? (me.ready ? `<p>${P3('Aguardando os outros…','Waiting for others…','Esperando a los demás…')}</p>` : `<p>${T('sp')} ${me.sp}/${me.maxSp}</p>${b('do:attack', P3('Atacar','Attack','Atacar'))}${b('do:defend', P3('Defender','Defend','Defender'))}${v.raid ? ['potion', 'mpotion'].map(k => b('do:' + k, `${k === 'potion' ? T('potion') : P3('Poção de Mana','Mana Potion','Poción de Maná')} (${me.loan[k]})`, me.loan[k] ? '' : 'disabled')).join('') : b('do:potion', `${T('potion')} (${S.potions})`, S.potions ? '' : 'disabled')}${me.skills.map(s => b('do:skill:' + s.id, `${tr(s.n)} (${s.cost})`, `data-tip="${s.id}"` + (me.sp < s.cost || me.cds[s.id] > 0 ? ' aria-disabled="true"' : ''))).join('')}`) : ''}<p class="dim">${v.log.map(esc).join(' · ')}</p>`; }
  else { foot = b('hide', map, 'class="main"') + b('quit', leave);
    h = `<div class="stage"><canvas id="pcv" width="384" height="216"></canvas></div><h3>${v.phase === 'win' ? P3('Vitória!','Victory!','¡Victoria!') : P3('O grupo caiu.','The party fell.','El grupo cayó.')}</h3>${GRP.result ? `<p>🪙 +${GRP.result.gold}</p>${GRP.result.items.map(it => `<p>${itemName(it)}</p>`).join('')}` : ''}`; }
  const old = v && v.ver !== GAME_VER ? `<p class="toast">${P3('O anfitrião está com outra versão. Recarreguem o jogo nos dois aparelhos.','The host has another version. Reload the game on both devices.','El anfitrión tiene otra versión. Recarguen el juego en ambos.')}</p>` : '';
  const html = `<div class="pwin"><div class="panel">${old}${h}<p class="dim">v${GAME_VER}</p>${foot}</div></div>`;
  if (pBox.dataset.html !== html || !pBox.querySelector('.pwin')) { pBox.dataset.html = html; pBox.innerHTML = html; }
}
pBox.addEventListener('click', e => {
  const el = e.target.closest('[data-mp]'); if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return; e.stopPropagation();
  const [a, x, y] = el.dataset.mp.split(':');
  if (a === 'open') { if (GRP) GRP.hidden = false; else GRP = { menu:true }; }
  if (a === 'host') return hostGame();
  if (a === 'raid') return hostGame(0, true);
  if (a === 'join') return joinGame($('#pcode').value);
  if (a === 'quit') { if (GRP.peer) GRP.peer.destroy(); GRP = null; roomSig = askedRoom = ''; render(); }
  if (a === 'hide') {
    GRP.hidden = true;
    if (GRP.view && (GRP.view.phase === 'win' || GRP.view.phase === 'lose')) { if (GRP.host) { delete GRP.cur.h; sync(); } else GRP.conn.send({ t:'done' }); }
    render();
  }
  if (a === 'dg') { GRP.dg = +x; return sync(); }
  if (a === 'start') return startDungeon();
  if (a === 'now') return void (GRP.begin && GRP.begin());
  if (a === 'foe') GRP.foe = +x;
  if (a === 'ally') GRP.ally = +x;
  if (a === 'do') choose(x, y);
  draw();
});
setInterval(() => { if (!GRP || GRP.hidden) draw(); }, 500);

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
  const g = hiRes(cv), pos = {}; g.clearRect(0, 0, 384, 216);
  const raidKey = v.raid && (v.foes[0] || {}).key; if (RAID_ART[raidKey]) raidScene(g, raidKey, t); else drawScene(g, dgOf(v).bg, t);
  v.heroes.forEach((u, i) => {
    const many = v.heroes.length > 4, col = i % 4, row = Math.floor(i / 4), x = 26 + col * 44 + (many ? row * 20 : 0), y = many ? 146 + row * 58 : 200 - (col % 2) * 22; pos[u.pid] = [x, y];
    g.save(); g.globalAlpha = u.hp > 0 || e ? 1 : 0.3; g.translate(x + jump(u.pid), y); if (u.look) drawHero(g, 0, 0, u.look, u.cls, u.hat); g.restore();
  });
  g.font = 'bold 8px system-ui'; g.textAlign = 'center'; g.lineWidth = 2; g.strokeStyle = '#0d0a1c';
  v.heroes.forEach(u => { const [x, y] = pos[u.pid], name = u.name.slice(0, 8); g.fillStyle = u.pid === GRP.me ? '#ffd45c' : '#fff'; g.strokeText(name, x, y + 9); g.fillText(name, x, y + 9); });
  const keys = act3 ? act3.foes : v.foes.map(f => f.key);
  keys.forEach((k, i) => {
    if (RAID_ART[k]) {
      pos['f' + i] = [292, 140]; if (!act3 && v.foes[i] && v.foes[i].hp <= 0) return;
      shadow(g, 292, 204, 80); g.save(); g.translate(292 - jump('f' + i), 204); g.imageSmoothingEnabled = true; RAID_ART[k](g, t); g.restore(); return;
    }
    if (RAID_ART[keys[0]]) { const r = monsterSprite(k); pos['f' + i] = [214, 210]; if (!act3 && v.foes[i] && v.foes[i].hp <= 0) return; r.draw(g, 214 - r.w / 2, 212 - r.h, 1); return; }
    const m = monsterSprite(k), s = BOSS_SCALE[k] || 1, x = keys.length > 1 ? 232 + (i % 2) * 96 : 286, y = 200 - (i % 2) * 8 - Math.floor(i / 2) * 60;
    pos['f' + i] = [x, y]; if (!act3 && v.foes[i] && v.foes[i].hp <= 0) return;
    shadow(g, x, y, m.w * s / 3); const br = 1 + Math.sin(t / 420 + i * 2) * 0.02; g.drawImage(m.canvas(), Math.round(x - m.w * s / 2 - jump('f' + i)), y - m.h * s * br, m.w * s, m.h * s * br);
  });
  if (e && pos[e.t]) { const [x, y] = pos[e.t]; g.font = 'bold 15px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#0d0a1c'; const txt = (e.h ? '+' : '-') + e.v; g.strokeText(txt, x, y - 40 - part * 14); g.fillStyle = e.h ? '#7affc8' : '#ff8a8a'; g.fillText(txt, x, y - 40 - part * 14); }
}
requestAnimationFrame(paintParty);
/* Convite a partir da dungeon no mapa */
const partyInvite = i => `<button class="main" data-party="${i}">👥 ${P3('Convidar grupo','Invite party','Invitar grupo')}</button>`;
document.addEventListener('click', e => {
  const el = e.target.closest('[data-party]'); if (!el) return; const i = +el.dataset.party;
  if (mpOn()) { GRP.hidden = false; if (GRP.host) { GRP.dg = i; GRP.raid = false; sync(); } else draw(); } else hostGame(i);
});

/* Altar da Raid (um lugar por chefe): único lugar para abrir a raid */
function raidPanel(close) {
  const r = raidNow(), guest = mpOn() && !GRP.host;
  return `<div class="raid-modal panel"><h2>${P3('Altar da Raid','Raid Altar','Altar de Raid')}</h2><h3>${tr(r.n)}</h3><p class="dim">📍 ${tr(RAID_WHERE[r.key])}</p><p><i>“${tr(STORY[r.key][3])}”</i></p><p>${tr(r.tip)}</p><p>${P3('Prêmio','Reward','Premio')}: ${BASES[r.drop].filter(b => b.set).map(b => tr(b.n)).join(P3(' ou ',' or ',' o '))}</p><p class="dim">${P3('Quinta a domingo, qualquer horário · sem energia · sozinho ou em dupla é bem difícil; leve 3 ou mais.','Thursday to Sunday, any time · no energy · very hard solo or as a pair; bring 3 or more.','Jueves a domingo, a cualquier hora · sin energía · muy difícil solo o en pareja; lleva 3 o más.')}</p>`
    + (raidOpen() ? btn('raidgo', guest ? P3('Ver o grupo','View party','Ver el grupo') : P3('Abrir a raid','Open the raid','Abrir la raid'), 'class="main"') : `<p>${P3('Fechada. Volte na quinta.','Closed. Come back on Thursday.','Cerrada. Vuelve el jueves.')}</p>`) + close + '</div>';
}
function openRaid() {
  if (!raidOpen()) return;
  if (!mpOn()) return void hostGame(0, true);
  GRP.hidden = false;
  if (GRP.host) { GRP.raid = true; GRP.note = ''; sync(); } else draw();
}

/* Convite de luta contra monstro: aparece para quem está no grupo, em qualquer lugar do mapa */
const ignored = new Set();
function inviteTick() {
  let el = document.getElementById('invite');
  const room = mpOn() && !run && !(GRP.view && ['fight', 'intro'].includes(GRP.view.phase)) && mpRooms().find(x => !ignored.has(x.r + x.s + x.members[0].id) && !x.members.some(m => m.id === GRP.me) && x.members.length < PARTY_MAX);
  if (!room) return void (el && el.remove());
  const spawn = REGIONS[room.r].spawns.find(x => x.id === room.s), foes = spawn.foes.map(k => tr(MONSTERS[k].n)).join(' + ');
  const html = `<p>⚔ <b>${esc(room.members[0].name)}</b> ${P3('chama o grupo para lutar contra','calls the party to fight','llama al grupo a pelear contra')} <b>${foes}</b> (${P3('nv','lv','nv')} ${spawn.lv})</p><div class="row"><button data-invite="join.${room.s}.${room.r}" class="main" ${energy() < WORLD.fightEnergy ? 'disabled' : ''}>${P3('Entrar na batalha','Join battle','Unirse a la batalla')}</button><button data-invite="no" data-key="${room.r + room.s + room.members[0].id}">${P3('Agora não','Not now','Ahora no')}</button></div>`;
  if (!el) { el = document.createElement('div'); el.id = 'invite'; el.className = 'panel'; document.body.append(el); }
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}
setInterval(inviteTick, 500);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-invite]'); if (!b || b.disabled) return;
  if (b.dataset.invite === 'no') ignored.add(b.dataset.key); else acceptInvite(b.dataset.invite);
  inviteTick();
});
// aceitar leva o herói até o monstro (quem se afasta sai da sala) e entra na batalha
function acceptInvite(arg) {
  const [, s, r] = arg.split('.'), spawn = REGIONS[r].spawns.find(x => x.id === s);
  if (region().id !== r) travelRealm(r);
  screen = 'town'; mp.x = spawn.x - 30; mp.y = spawn.y + 4; mp.path = []; mp.goal = null; mp.talk = ['mob', s]; askedRoom = s; render();
  mpRoomAct(arg);
}

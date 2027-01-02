/* Raid semanal (quinta a domingo): sem energia, 1 a 8 jogadores (solo e dupla são bem difíceis), um chefe por semana */
// Força do chefe por tamanho do grupo: [vida, ataque]. De 5 a 8 usa o padrão [0.97, 0.93] (em raidFoe).
const RAID_SCALE = { 1:[0.65, 0.6], 2:[0.85, 0.85], 3:[0.88, 0.86], 4:[0.92, 0.91] };
// Aprendizes (sem classe) sofrem: com o grupo todo Aprendiz, o chefe ganha este bônus de vida e ataque.
const RAID_NOVICE = 0.15;
const RAID_MIN = 1, RAID_LOAN = { potion:3, mpotion:2 };
const RAIDS = [
  { key:'r_jormun', mul:1, n:L('Jörmungandr','Jörmungandr','Jörmungandr'), base:'worm', color:['#3f8f5a','#12321f'], weak:'ice', tip:L('Envenena o grupo a cada fase.','Poisons the party each phase.','Envenena al grupo en cada fase.') },
  { key:'r_fenrir', mul:1.35, n:L('Fenrir','Fenrir','Fenrir'), base:'wolf', color:['#55556a','#14141f'], weak:'holy', tip:L('Caça o jogador mais ferido.','Hunts the most wounded player.','Caza al jugador más herido.') },
  { key:'r_troll', mul:1.2, n:L('Rei Troll da Montanha','Mountain Troll King','Rey Trol de la Montaña'), base:'troll', color:['#6f7f5f','#262e1f'], weak:'fire', tip:L('Endurece a pele de tempos em tempos.','Hardens its skin now and then.','Endurece la piel cada cierto tiempo.') },
  { key:'r_hrae', mul:0.9, n:L('Hræsvelgr, a Águia dos Ventos','Hræsvelgr, the Wind Eagle','Hræsvelgr, el Águila de los Vientos'), base:'raven', color:['#dfe8f5','#4a5a7a'], weak:'lightning', tip:L('Suas rajadas atingem todos.','Its gusts hit everyone.','Sus ráfagas golpean a todos.') } ];
RAIDS.forEach(r => { MONSTERS[r.key] = M(r.n, r.base, r.color, { hp:1, atk:1, weak:r.weak, boss:true, moves:['hit','hit','curse','hit','charge'] }); });
MONSTERS.r_add = M(L('Raiz Faminta','Hungry Root','Raíz Hambrienta'), 'thorn', ['#7a5a3a','#2a1d10'], { hp:1, atk:0.5, weak:'fire', moves:['hit'] });
const raidOpen = (d = new Date(now())) => [4, 5, 6, 0].includes(d.getDay());
const raidWeek = () => Math.round(weekStart(now()) / 6048e5);
const raidNow = () => RAIDS[raidWeek() % RAIDS.length];
const dgOf = v => v.map ? { id:'map', n:TX.wild, bg:REGIONS[v.map.r].bg, energy:WORLD.fightEnergy, level:mapSpawn(v.map).lv, rooms:[mapSpawn(v.map).foes] } : v.raid ? { n:raidNow().n, bg:DUNGEONS[DUNGEONS.length - 1].bg, energy:0, level:1, rooms:[[raidNow().key]] } : DUNGEONS[v.dg];
function raidFoe(units) {
  const n = units.length, [hpK, atkK] = RAID_SCALE[n] || [0.97, 0.93], avg = k => units.reduce((a, u) => a + u[k], 0) / n;
  const nov = 1 + RAID_NOVICE * units.filter(u => u.base === 'novice').length / n;
  const f = monsterUnit(raidNow().key, Math.round(avg('level') || 10));
  f.maxHp = f.hp = Math.round(units.reduce((a, u) => a + Math.max(u.atk, u.matk), 0) * 60 / (60 + (f.def || 0) * 1.5) * 12 * hpK * nov);
  f.atk = f.matk = Math.round((0.028 + 0.0015 * n) * avg('maxHp') * (60 + avg('def') * 1.5) / 60 * raidNow().mul * atkK * nov);
  return f;
}
/* Mecânicas aplicadas ao fim de cada turno; devolve o aviso do próximo */
function raidTurn(b, st) {
  const boss = b.foes[0], heroes = () => b.alive(b.party), hurt = (u, pct) => { const v = Math.min(u.hp, Math.round(u.maxHp * pct * (u.st.guard ? 0.2 : 1))); u.hp -= v; b.events.push({ type:'dmg', u, v, src:boss }); };
  if (boss.hp <= 0) return null;
  const turn = ++st.turn, key = raidNow().key, pick = () => heroes()[Math.floor(Math.random() * heroes().length)];
  if (st.warn === 'smash') heroes().forEach(u => hurt(u, 0.4));
  if (st.warn === 'mark') { const t = heroes().find(u => u.taunt > 0) || heroes().find(u => u.pid === st.mark); if (t) hurt(t, 0.6); }
  const add = b.foes[1];
  if (add && add.hp > 0 && turn >= st.addAt + 2) boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * 0.04));
  const phase = boss.hp > boss.maxHp * 0.66 ? 1 : boss.hp > boss.maxHp * 0.33 ? 2 : 3;
  if (phase > st.phase) { st.phase = phase; if (key === 'r_jormun') heroes().forEach(u => b.addStatus(u, 'poison', 3, Math.round(u.maxHp * 0.06))); }
  for (let i = Math.floor(b.party.length / 4) + st.phase - 1; i > 0 && heroes().length; i--)
    b.strike(boss, key === 'r_fenrir' ? heroes().sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] : pick(), { pow:0.7, kind:'phys' });
  if (key === 'r_troll' && turn % 6 === 0) b.addStatus(boss, 'shield', 2, Math.round(boss.maxHp * 0.06));
  if (key === 'r_hrae' && turn % 4 === 0) heroes().forEach(u => hurt(u, 0.08));
  if (turn > 30) boss.atk = boss.matk = Math.round(boss.atk * 1.06);
  if (turn % 7 === 0 && !(add && add.hp > 0)) { const r = monsterUnit('r_add', boss.level); r.maxHp = r.hp = Math.round(boss.maxHp * 0.05); r.atk = r.matk = Math.round(boss.atk * 0.4); b.foes[1] = r; st.addAt = turn; }
  st.warn = null; st.mark = null;
  if (turn % 5 === 4 && heroes().length) st.warn = 'smash';
  else if (turn % 5 === 2 && heroes().length) { st.warn = 'mark'; st.mark = pick().pid; }
}
const raidWarn = (st, heroes) => st.warn === 'smash' ? tr(L('⚠️ GOLPE DEVASTADOR! Todos: Defender.','⚠️ DEVASTATING BLOW! Everyone: Defend.','⚠️ ¡GOLPE DEVASTADOR! Todos: Defender.')) : st.warn === 'mark' ? tr(L('🎯 Marcado: ','🎯 Marked: ','🎯 Marcado: ')) + ((heroes.find(h => h.pid === st.mark) || {}).name || '') + tr(L(' — Defender (ou o tanque provoca).',' — Defend (or the tank taunts).',' — Defender (o el tanque provoca).')) : '';
/* Prêmio (uma vez por semana): equipamento forte e 10% de cosmético Mítico */
const MYTHIC = [L('Coroa da Serpente','Serpent Crown','Corona de la Serpiente'), L('Capuz de Fenrir','Fenrir Hood','Capucha de Fenrir'), L('Chifres do Rei Troll','Troll King Horns','Cuernos del Rey Trol'), L('Penas da Águia','Eagle Plumes','Plumas del Águila')];
MYTHIC.forEach(n => COSMETICS.push([n, 5, 99]));
function raidReward() {
  if (S.raidWeek === raidWeek()) return [];
  S.raidWeek = raidWeek();
  const me = heroUnit(hero()), it = makeItem(lv().level + 5, Math.random() < 0.25 ? 4 : 3, undefined, Math.random, me.base);
  for (const k in it.st) it.st[k] = Math.ceil(it.st[k] * 1.5);
  const i = 6 + raidWeek() % RAIDS.length, own = S.owned || (S.owned = {});
  if (!own[i] && Math.random() < 0.10) { own[i] = 1; log('cosmetic', tr(COSMETICS[i][0])); }
  return [it];
}

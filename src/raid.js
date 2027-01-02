/* Raid semanal (quinta a domingo): sem energia, 1 a 8 jogadores (solo e dupla são bem difíceis), um chefe por semana */
// Força do chefe por tamanho do grupo: [vida, ataque]. De 5 a 8 usa o padrão [0.97, 0.93] (em raidFoe).
const RAID_SCALE = { 1:[0.65, 0.6], 2:[0.85, 0.85], 3:[0.88, 0.86], 4:[0.92, 0.91] };
// Aprendizes (sem classe) sofrem: com o grupo todo Aprendiz, o chefe ganha este bônus de vida e ataque.
const RAID_NOVICE = 0.15;
const RAID_MIN = 1, RAID_LOAN = { potion:3, mpotion:2 };
const RAIDS = [
  { key:'r_jormun', mul:1, drop:'cape', n:L('Jörmungandr','Jörmungandr','Jörmungandr'), base:'worm', color:['#3f8f5a','#12321f'], weak:'ice', tip:L('Envenena o grupo a cada fase.','Poisons the party each phase.','Envenena al grupo en cada fase.') },
  { key:'r_fenrir', mul:1.35, drop:'armor', n:L('Fenrir','Fenrir','Fenrir'), base:'wolf', color:['#55556a','#14141f'], weak:'holy', tip:L('Caça o jogador mais ferido.','Hunts the most wounded player.','Caza al jugador más herido.') },
  { key:'r_surtr', mul:1.05, drop:'boot', n:L('Surtr, o Gigante de Fogo','Surtr, the Fire Giant','Surtr, el Gigante de Fuego'), base:'surtr', color:['#3a2a30','#ff7a1e'], weak:'ice', tip:L('As chamas de Muspelheim incendeiam o grupo.','The flames of Muspelheim set the party ablaze.','Las llamas de Muspelheim incendian al grupo.') },
  { key:'r_hrae', mul:0.9, drop:'acc', n:L('Hræsvelgr, a Águia dos Ventos','Hræsvelgr, the Wind Eagle','Hræsvelgr, el Águila de los Vientos'), base:'raven', color:['#dfe8f5','#4a5a7a'], weak:'bolt', tip:L('Suas rajadas atingem todos.','Its gusts hit everyone.','Sus ráfagas golpean a todos.') } ];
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
  if (key === 'r_surtr' && turn % 6 === 0) heroes().forEach(u => b.addStatus(u, 'burn', 1));
  if (key === 'r_hrae' && turn % 4 === 0) heroes().forEach(u => hurt(u, 0.08));
  if (turn > 30) boss.atk = boss.matk = Math.round(boss.atk * 1.06);
  if (turn % 7 === 0 && !(add && add.hp > 0)) { const r = monsterUnit('r_add', boss.level); r.maxHp = r.hp = Math.round(boss.maxHp * 0.05); r.atk = r.matk = Math.round(boss.atk * 0.4); b.foes[1] = r; st.addAt = turn; }
  st.warn = null; st.mark = null;
  if (turn % 5 === 4 && heroes().length) st.warn = 'smash';
  else if (turn % 5 === 2 && heroes().length) { st.warn = 'mark'; st.mark = pick().pid; }
}
const raidWarn = (st, heroes) => st.warn === 'smash' ? tr(L('⚠️ GOLPE DEVASTADOR! Todos: Defender.','⚠️ DEVASTATING BLOW! Everyone: Defend.','⚠️ ¡GOLPE DEVASTADOR! Todos: Defender.')) : st.warn === 'mark' ? tr(L('🎯 Marcado: ','🎯 Marked: ','🎯 Marcado: ')) + ((heroes.find(h => h.pid === st.mark) || {}).name || '') + tr(L(' — Defender (ou o tanque provoca).',' — Defend (or the tank taunts).',' — Defender (o el tanque provoca).')) : '';
/* Prêmio (uma vez por semana): a peça do chefe, Valquíria (Lendário) ou Divina (Mítico) */
const DIVINE_CHANCE = 0.35;
// Cosméticos antigos: ficam na lista para não quebrar quem já ganhou; não caem mais.
const MYTHIC = [L('Coroa da Serpente','Serpent Crown','Corona de la Serpiente'), L('Capuz de Fenrir','Fenrir Hood','Capucha de Fenrir'), L('Chifres do Rei Troll','Troll King Horns','Cuernos del Rey Trol'), L('Penas da Águia','Eagle Plumes','Plumas del Águila')];
MYTHIC.forEach(n => COSMETICS.push([n, 5, 99]));
function raidReward() {
  if (S.raidWeek === raidWeek()) return [];
  S.raidWeek = raidWeek();
  const slot = raidNow().drop, set = Math.random() < DIVINE_CHANCE ? 'div' : 'val';
  const it = makeItem(lv().level + 5, set === 'div' ? 5 : 4, slot, Math.random, heroUnit(hero()).base);
  it.base = BASES[slot].findIndex(b => b.set === set);
  for (const k in it.st) it.st[k] = Math.ceil(it.st[k] * 1.5);
  return [it];
}

/* Introdução antes da luta: a arte do chefe (pasta raid/) e a fala da Vala. Dura INTRO_MS. */
const INTRO_MS = 10000;
const STORY = {
  r_hrae:[L('Na borda do céu, Hræsvelgr bate as asas, e todo vento do mundo nasce dali.','At the edge of the sky Hræsvelgr beats its wings, and every wind in the world is born there.','Al borde del cielo Hræsvelgr bate las alas, y allí nace todo viento del mundo.'),
    L('Agora a tempestade desce sobre Midgard. Segurem-se uns aos outros!','Now the storm falls upon Midgard. Hold on to one another!','Ahora la tormenta cae sobre Midgard. ¡Sujétense unos a otros!')],
  r_jormun:[L('A Serpente de Midgard soltou a própria cauda, e os mares se levantaram.','The Midgard Serpent has let go of its tail, and the seas have risen.','La Serpiente de Midgard soltó su cola y los mares se alzaron.'),
    L('Seu veneno derrubou até Thor. Não respirem fundo!','Its venom felled even Thor. Do not breathe deep!','Su veneno derribó hasta a Thor. ¡No respiren hondo!')],
  r_fenrir:[L('A fita Gleipnir se rompeu. Fenrir, o lobo que os deuses temem, está solto.','The ribbon Gleipnir has snapped. Fenrir, the wolf the gods fear, is loose.','La cinta Gleipnir se rompió. Fenrir, el lobo que los dioses temen, está libre.'),
    L('Ele fareja quem está ferido. Protejam os seus!','He smells the wounded. Guard your own!','Él huele a los heridos. ¡Protejan a los suyos!')],
  r_surtr:[L('Surtr deixou Muspelheim com a espada em chamas, como nas profecias do Ragnarök.','Surtr has left Muspelheim with his blazing sword, as the Ragnarök prophecies told.','Surtr dejó Muspelheim con su espada en llamas, como en las profecías del Ragnarök.'),
    L('Se ele atravessar, Yggdrasil arde. Não o deixem passar!','If he crosses, Yggdrasil burns. Do not let him pass!','Si cruza, Yggdrasil arderá. ¡No lo dejen pasar!')],
};
function raidIntro(key) {
  const r = RAIDS.find(x => x.key === key);
  return `<div class="raid-intro"><img src="./raid/${key}.jpg" alt="${tr(r.n)}"><h2>${tr(r.n)}</h2><p class="dim">${tr(L('Vala, a vidente','Vala the seer','Vala, la vidente'))}</p>${STORY[key].map((t, i) => `<p class="line" style="animation-delay:${0.5 + i * 3.5}s">“${tr(t)}”</p>`).join('')}<div class="count" style="animation-duration:${INTRO_MS}ms"></div></div>`;
}

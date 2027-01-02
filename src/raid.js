/* Raid semanal (quinta a domingo): sem energia, 1 a 8 jogadores (solo e dupla são bem difíceis), um chefe por semana */
// Força do chefe por tamanho do grupo: [vida, ataque]. De 5 a 8 usa o padrão [1.25, 1.2] (em raidFoe).
const RAID_SCALE = { 1:[1.5, 1.3], 2:[1.1, 1.0], 3:[1.15, 1.15], 4:[1.2, 1.18] };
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
  const n = units.length, [hpK, atkK] = RAID_SCALE[n] || [1.25, 1.2], avg = k => units.reduce((a, u) => a + u[k], 0) / n;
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

/* Introdução antes da luta: a arte animada do chefe e a fala da Vala. Dura INTRO_MS. */
const INTRO_MS = 25000;
const STORY = {
  r_jormun:[L('Filha de Loki, ela foi lançada ao mar por Odin ainda pequena.','Child of Loki, she was cast into the sea by Odin while still small.','Hija de Loki, Odín la arrojó al mar cuando aún era pequeña.'),
    L('Cresceu no escuro até abraçar o mundo inteiro e morder a própria cauda.','She grew in the dark until she circled the whole world and bit her own tail.','Creció en la oscuridad hasta abrazar el mundo entero y morderse la cola.'),
    L('Thor já a fisgou uma vez, e não conseguiu matá-la.','Thor hooked her once, and could not kill her.','Thor la pescó una vez y no pudo matarla.'),
    L('Esta noite ela soltou a cauda, e a costa dos Drakkar está sumindo sob as ondas.','Tonight she let go of her tail, and the Longship Coast is sinking under the waves.','Esta noche soltó la cola, y la costa de los Drakkar se hunde bajo las olas.')],
  r_fenrir:[L('Os próprios deuses o criaram, até ele ficar grande demais para caber no medo deles.','The gods raised him themselves, until he grew too large for their fear.','Los propios dioses lo criaron, hasta que creció demasiado para su miedo.'),
    L('Duas correntes ele partiu. Só a fita Gleipnir, feita pelos anões, o segurou.','He broke two chains. Only Gleipnir, the ribbon forged by dwarves, held him.','Rompió dos cadenas. Solo Gleipnir, la cinta de los enanos, lo sujetó.'),
    L('Para prendê-lo, Tyr pagou com a própria mão. Fenrir não esqueceu.','To bind him, Tyr paid with his own hand. Fenrir has not forgotten.','Para atarlo, Tyr pagó con su mano. Fenrir no lo ha olvidado.'),
    L('A fita se rompeu na Floresta Antiga. Ele fareja quem está ferido: protejam os seus!','The ribbon has snapped in the Ancient Forest. He smells the wounded: guard your own!','La cinta se rompió en el Bosque Antiguo. Huele a los heridos: ¡protejan a los suyos!')],
  r_surtr:[L('Antes de existir Midgard, Surtr já vigiava a fronteira de Muspelheim.','Before Midgard existed, Surtr already guarded the border of Muspelheim.','Antes de existir Midgard, Surtr ya vigilaba la frontera de Muspelheim.'),
    L('Sua espada brilha mais que o sol, e ele espera o Ragnarök para usá-la.','His sword shines brighter than the sun, and he waits for Ragnarök to wield it.','Su espada brilla más que el sol, y espera el Ragnarök para usarla.'),
    L('A profecia diz que seu fogo engolirá os nove mundos.','The prophecy says his fire will swallow the nine worlds.','La profecía dice que su fuego devorará los nueve mundos.'),
    L('Os Campos de Cevada já queimam. Se ele passar, Yggdrasil arde!','The Barley Fields already burn. If he gets through, Yggdrasil burns!','Los Campos de Cebada ya arden. Si pasa, ¡Yggdrasil arderá!')],
  r_hrae:[L('Na borda do céu senta um gigante em forma de águia: o Devorador de Cadáveres.','At the edge of the sky sits a giant in eagle form: the Corpse Swallower.','En el borde del cielo se sienta un gigante con forma de águila: el Devorador de Cadáveres.'),
    L('Todo vento que sopra sobre os homens nasce do bater das suas asas.','Every wind that blows over humankind is born from the beat of its wings.','Todo viento que sopla sobre los hombres nace del batir de sus alas.'),
    L('Ele nunca tinha deixado o seu posto. Algo no Ragnarök o chamou.','It had never left its post. Something in Ragnarök has called it.','Nunca había dejado su puesto. Algo del Ragnarök lo ha llamado.'),
    L('A tempestade desceu sobre os Montes Cinzentos. Segurem-se uns aos outros!','The storm has fallen on the Grey Mountains. Hold on to one another!','La tormenta cayó sobre los Montes Grises. ¡Sujétense unos a otros!')],
};
const RAID_WHERE = {
  r_jormun:L('Costa dos Drakkar','Longship Coast','Costa de los Drakkar'), r_fenrir:L('Floresta Antiga','Ancient Forest','Bosque Antiguo'),
  r_surtr:L('Campos de Cevada','Barley Fields','Campos de Cebada'), r_hrae:L('Montes Cinzentos','Grey Mountains','Montes Grises'),
};
function raidIntro(key) {
  const r = RAIDS.find(x => x.key === key);
  return `<div class="raid-intro"><canvas class="raid-art" data-key="${key}" width="384" height="216" role="img" aria-label="${tr(r.n)}"></canvas><h2>${tr(r.n)}</h2><p class="dim">${tr(L('Vala, a vidente','Vala the seer','Vala, la vidente'))}</p>${STORY[key].map((t, i) => `<p class="line" style="animation-delay:${0.5 + i * 4}s">“${tr(t)}”</p>`).join('')}<div class="count" style="animation-duration:${INTRO_MS}ms"></div></div>`;
}

const HELP = [
  [L('Primeiros passos','Getting started','Primeros pasos'), L('Toque na tela para andar. Toque em pessoas, monstros e entradas para interagir. 🎒 abre a mochila, ⚙️ as configurações.','Tap the screen to walk. Tap people, monsters and entrances to interact. 🎒 opens your bag, ⚙️ the settings.','Toca la pantalla para caminar. Toca personas, monstruos y entradas para interactuar. 🎒 abre la mochila, ⚙️ los ajustes.')],
  [L('Experiência e níveis','Experience and levels','Experiencia y niveles'), L('Exporte o CSV do Hevy e importe no jogo. Treino de 30 min ou mais dá EXP (um por dia). Hábitos também dão, uma vez por dia cada. Classe no nível 10, especialização no 20.','Export the CSV from Hevy and import it. Workouts of 30+ min give XP (one per day). Habits too, once a day each. Class at level 10, specialization at 20.','Exporta el CSV de Hevy e impórtalo. Entrenos de 30 min o más dan EXP (uno por día). Los hábitos también, una vez al día cada uno. Clase en nivel 10, especialización en 20.')],
  [L('Energia','Energy','Energía'), L('Máximo 100, volta 10 por hora. Luta no mundo gasta 1, dungeon de 5 a 7. Com 50 EXP no dia ela enche toda (1 vez).','Max 100, restores 10 per hour. World fights cost 1, dungeons 5 to 7. Earning 50 XP in a day refills it (once).','Máximo 100, recupera 10 por hora. Pelea en el mundo cuesta 1, mazmorra 5 a 7. Con 50 EXP en el día se llena (1 vez).')],
  [L('Batalha e equipamentos','Battle and gear','Batalla y equipo'), L('Ataque, use habilidades e poções ou defenda. Explore fraquezas. Ao sair de cada luta, Vida e Mana voltam ao máximo. Na vila há ferreira, poções e adornos. Equipe itens pela mochila.','Attack, use skills and potions, or defend. Exploit weaknesses. HP and Mana are fully restored after every fight. The village has a smith, potions and adornments. Equip items from your bag.','Ataca, usa habilidades y pociones o defiende. Aprovecha debilidades. Al salir de cada pelea, Vida y Maná vuelven al máximo. En la aldea hay herrera, pociones y adornos. Equipa desde la mochila.')],
  [L('Jogar com amigos','Playing with friends','Jugar con amigos'), L('Toque em 👥 Grupo: um cria e passa o código, os outros entram (até 8). Precisa de internet e da mesma versão.','Tap 👥 Party: one hosts and shares the code, others join (up to 8). Needs internet and the same version.','Toca 👥 Grupo: uno crea y comparte el código, los demás entran (hasta 8). Requiere internet y la misma versión.')],
  [L('Raid semanal','Weekly raid','Raid semanal'), L('De quinta a domingo, no altar ⚔ de Midgard (cada chefe em um lugar: veja o minimapa), sem energia. Quando o chefe avisar o golpe, DEFENDA. Vitória dá 1 peça por semana: Valquíria (65%) ou Divina (35%). Junte 2 ou 4 peças para bônus.','Thursday to Sunday at the ⚔ altar in Midgard (each boss has its own place: check the minimap), no energy. When the boss warns, DEFEND. One piece per week: Valkyrie (65%) or Divine (35%). Collect 2 or 4 for bonuses.','De jueves a domingo en el altar ⚔ de Midgard (cada jefe en un lugar: mira el minimapa), sin energía. Cuando el jefe avise, DEFIENDE. Una pieza por semana: Valquiria (65%) o Divina (35%). Junta 2 o 4 para bonos.')],
];

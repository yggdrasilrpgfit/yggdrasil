// INTERFACE, SALVAMENTO E INTEGRAÇÕES
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const KEY = 'ygg.save', TKEY = 'ygg.test';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
let S = null, testMode = false, screen = 'town', msg = '', confirmKey = '', draft = { name:'', sex:0, hair:0, hairColor:0, skin:0, lang:0 };
let dialogueStart = 0, dialogueRevealed = false, startNotice = false;
  let habitPending = false, slotSel = null, reveal = null, landing = true, run = null, battle = null, fx = [], logLines = [], selected = 0, lunge = {}, busy = false, backupText = '';

const lang = () => S ? S.char.lang : draft.lang;
const tr = arr => arr[lang()];
const T = (k, ...a) => TX[k][lang()].replace(/\{(\d)\}/g, (_, i) => a[i]);
const now = () => Date.now();
const xpNow = () => testMode ? S.testXp : totalXp(S, now());
const lv = () => levelFromXp(xpNow());
const spent = () => ATTRS.reduce((a, k) => a + S.char.attrs[k], 0);
const freePoints = () => (lv().level - 1) * RULES.pointsPerLevel - spent();
const isOn = it => Object.values(S.equip).includes(it.uid);
const gear = () => Object.values(S.equip).map(id => S.inv.find(i => i.uid === id)).filter(Boolean);
const hero = () => ({ name: S.char.name, cls: S.char.cls, level: lv().level, attrs: S.char.attrs, gear: gear() });
const itemName = it => tr(BASES[it.slot][it.base].n) + (it.elem ? ' · ' + tr(ELEMENTS[it.elem].n) : '') + ' (' + tr(RARITY[it.rarity].n) + ' ' + it.level + ')';
const setPanel = () => Object.entries(SETS).map(([id, s]) => {
    const n = setPieces(gear(), id); if (!n) return '';
    const text = k => Object.entries(s.bonus[k]).map(([a, v]) => `+${Math.round(v * 100)}% ${T(a)}`).join(', ');
    return `<div class="panel"><b class="gold">${tr(s.n)} ${n}/4</b><div class="${n >= 2 ? '' : 'dim'}">2: ${text(2)}</div><div class="${n >= 4 ? '' : 'dim'}">4: ${text(4)}</div></div>`; }).join('');
  const itemColor = it => it.elem && ELEMENTS[it.elem] ? ELEMENTS[it.elem].c : RARITY[it.rarity].c;
const elemTag = e => `<span style="color:${ELEMENTS[e].c}">◆ ${tr(ELEMENTS[e].n)}</span>`;
const weakText = m => [m.weak ? T('weakTo') + ' ' + elemTag(m.weak) : '', m.resist ? T('resists') + ' ' + elemTag(m.resist) : ''].filter(Boolean).join(' · ');
const myBase = () => heroUnit(hero()).base;
const region = () => REGIONS[S && S.region] || REGIONS.midgard;
const energy = () => testMode ? RULES.energyMax : energyNow(S.energy, now());
const setEnergy = v => { if (!testMode) S.energy = { value: Math.max(0, Math.min(RULES.energyMax, v)), at: now() }; };
  function refill() {
    const d = dayKey(now()), gym = rewardedWorkouts(S.workouts, S.since ?? S.created, now()).filter(w => w.day === d).reduce((a, w) => a + w.xp, 0);
    if (!testMode && S.refill !== d && gym + habitSum(S.habits[d]) >= RULES.refillXp) { S.refill = d; setEnergy(RULES.energyMax); }
  }

function log(k, ...a) { S.log.unshift({ id: now().toString(36) + Math.random().toString(36).slice(2, 7), at: now(), k, a }); S.log.length = Math.min(S.log.length, 300); }
function newState(testing) {
  const c = Object.assign({}, draft, { cls:'novice', gold:50, attrs: Object.fromEntries(ATTRS.map(k => [k, 0])) });
  return { v:1, created: now(), since: draft.history ? 0 : undefined, savedAt: now(), char: c, workouts:{}, habits:{}, energy:{ value: RULES.energyMax, at: now() }, energyDays:{}, inv:[], equip:{}, potions:2, stones:{}, cleared:{}, log:[], testXp: testing ? 0 : undefined };
}
function save() {
  if (!S) return;
  S.stones = S.stones || {};
  S.savedAt = now();
  store.set(testMode ? TKEY : KEY, S);
}
const valid = d => d && d.v === 1 && d.char && CLASSES[d.char.cls] && d.workouts && d.habits && d.inv && d.equip;

function afterXp(before) {
  const after = lv().level;
  if (after > before) { log('level', after); msg = T('levelUp', after); }
  if (freePoints() < 0) ATTRS.forEach(k => S.char.attrs[k] = 0);
}
function addWorkouts(found) {
  const before = lv().level, xp0 = xpNow(), old = new Set(rewardedWorkouts(S.workouts, S.since ?? S.created, now()).map(w => w.day));
  const have = new Set(Object.values(S.workouts).map(w => w.start));
  let fresh = 0;
  for (const [id, w] of Object.entries(found)) {
    if (S.workouts[id]) S.workouts[id] = w;            // mesmo treino, talvez editado
    else if (!have.has(w.start)) { S.workouts[id] = w; fresh++; }
  }
  for (const w of rewardedWorkouts(S.workouts, S.since ?? S.created, now())) if (!old.has(w.day)) {
    log('workout', w.xp);
    if (!S.energyDays[w.day]) { S.energyDays[w.day] = 1; setEnergy(energy() + RULES.energyPerWorkout); }
  }
  refill();
  msg = T('imported', fresh, Math.max(0, xpNow() - xp0));
  afterXp(before); save();
}

/* ---------- Telas ---------- */
const btn = (act, label, extra = '') => `<button data-act="${act}" ${extra}>${label}</button>`;
const bar = (v, max, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></i></div>`;
const select = (id, opts, val) => `<select id="${id}" data-draft="${id}">${opts.map((o, i) => `<option value="${i}" ${i === +val ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
const scene = kind => `<canvas id="cv" width="384" height="216" data-scene="${kind}"></canvas>`;

function viewLanding() {
  const steps = ['l1', 'l2', 'l3'].map((k, i) => `<p><b>${i + 1}.</b> ${T(k)}</p>`).join('');
  const classes = ['sword', 'mage', 'archer', 'thief', 'acolyte'].map(k => `<div class="row"><canvas class="lc" data-cls="${k}" width="72" height="80" style="width:72px;flex:none"></canvas><div class="grow"><h3 style="color:${CLASSES[k].color}">${tr(CLASSES[k].n)}</h3><p class="dim">${tr(L(...GUIDE[k].slice(1)))}</p></div></div>`).join('');
  return `<h1>Yggdrasil RPG</h1>${scene('town')}<div class="panel"><label>${T('lang')} ${select('lang', ['Português', 'English', 'Español'], draft.lang)}</label><p>${T('story')}</p>${btn('begin', T('begin'), 'class="main"')}</div>
  <div class="panel"><h2>${T('how')}</h2>${steps}</div>
  <div class="panel"><h2>${T('clsTitle')}</h2>${classes}</div>
  <div class="panel"><h2>${T('raidTitle')}</h2><p>${T('raidText')}</p></div>
  <div class="panel"><h2>${T('csvTitle')}</h2><p>${T('csvSteps')}</p>${btn('begin', T('begin'), 'class="main"')}</div>`;
}
/* Guia passo a passo: [ícone, título, texto, animação da pasta guide/] */
const HOWTO = [
  ['🎨', L('Crie seu herói','Create your hero','Crea tu héroe'), L('Escolha idioma, nome e sexo. As setas ao lado do boneco mudam a cor do cabelo, o penteado e a pele. Depois toque no botão de começar.','Pick a language, name and sex. The arrows beside the hero change hair color, hairstyle and skin. Then tap the start button.','Elige idioma, nombre y sexo. Las flechas junto al héroe cambian el color de pelo, el peinado y la piel. Luego toca el botón de empezar.'), 'criar'],
  ['🚶', L('Ande pelo Mundo','Walk around the World','Camina por el Mundo'), L('Toque na tela para onde quer ir. O minimapa, no canto de baixo, mostra onde você está. A barra da direita aproxima e afasta.','Tap the screen where you want to go. The minimap in the bottom corner shows where you are. The bar on the right zooms in and out.','Toca la pantalla adonde quieras ir. El minimapa, abajo, muestra dónde estás. La barra de la derecha acerca y aleja.'), 'andar'],
  ['🗣️', L('Converse','Talk','Conversa'), L('Toque em um morador para ouvir o que ele tem a dizer. Use Continuar e escolha uma das opções. Vala dá missões, Brokka vende e encanta armas, Eir vende poções.','Tap a villager to hear them out. Press Continue and choose an option. Vala gives quests, Brokka sells and enchants weapons, Eir sells potions.','Toca a un aldeano para escucharlo. Pulsa Continuar y elige una opción. Vala da misiones, Brokka vende y encanta armas, Eir vende pociones.'), 'conversar'],
  ['⚔️', L('Lute','Fight','Pelea'), L('Toque em um monstro e em Iniciar batalha. Na sua vez, ataque, use uma habilidade, beba uma poção ou defenda. Quando um golpe forte for anunciado, defenda. Ao sair da luta, vida e mana voltam ao máximo.','Tap a monster, then Start battle. On your turn attack, use a skill, drink a potion or defend. When a heavy blow is announced, defend. HP and mana are fully restored after the fight.','Toca un monstruo y luego Iniciar batalla. En tu turno ataca, usa una habilidad, bebe una poción o defiende. Cuando se anuncie un golpe fuerte, defiende. Al salir, vida y maná vuelven al máximo.'), 'lutar'],
  ['🎒', L('Vista seus itens','Wear your items','Equipa tus objetos'), L('Toque em 🎒, escolha um item da grade para comparar e equipe. A aba Herói tem atributos e habilidades.','Tap 🎒, pick an item in the grid to compare it and equip it. The Hero tab has attributes and skills.','Toca 🎒, elige un objeto para compararlo y equípalo. La pestaña Héroe tiene atributos y habilidades.'), 'mochila'],
  ['🏋️', L('Transforme treino em EXP','Turn training into XP','Convierte entreno en EXP'), L('No Hevy: Perfil → Ajustes → Exportar dados. No jogo: 🎒 → aba Herói → Treinos, e escolha o arquivo CSV. Conta treino de 30 minutos ou mais, um por dia. Os hábitos do dia ficam logo abaixo.','In Hevy: Profile → Settings → Export Data. In the game: 🎒 → Hero tab → Workouts, then pick the CSV file. Workouts of 30+ minutes count, one per day. Daily habits are right below.','En Hevy: Perfil → Ajustes → Exportar datos. En el juego: 🎒 → pestaña Héroe → Entrenos y elige el CSV. Cuentan entrenos de 30 minutos o más, uno por día. Los hábitos están justo debajo.'), 'treino'],
  ['⬆️', L('Evolua','Level up','Sube de nivel'), L('Você começa como Aprendiz. A cada nível ganha pontos de atributo. No nível 10 escolhe a classe e no 20 a especialização, tudo na aba Herói.','You start as a Novice and gain attribute points each level. Pick a class at level 10 and a specialization at 20, all in the Hero tab.','Empiezas como Aprendiz y ganas puntos en cada nivel. Eliges clase en el nivel 10 y especialización en el 20, en la pestaña Héroe.'), ''],
  ['👥', L('Junte os amigos','Bring your friends','Reúne a tus amigos'), L('Ao abrir o jogo, se já houver uma sessão, toque em Sim para entrar. Também dá para entrar depois em 👥 Grupo. Todos precisam da mesma versão.','When you open the game, if a session already exists, tap Yes to join. You can also join later in 👥 Party. Everyone needs the same version.','Al abrir el juego, si ya hay una sesión, toca Sí para entrar. También puedes entrar después en 👥 Grupo. Todos necesitan la misma versión.'), 'grupo'],
  ['🐍', L('Raid semanal','Weekly raid','Raid semanal'), L('De quinta a domingo o chefe da semana aparece em Midgard. Procure o ⚔ no minimapa, toque no altar ou no monstro e abra a raid.','Thursday to Sunday the boss of the week appears in Midgard. Find the ⚔ on the minimap, tap the altar or the monster and open the raid.','De jueves a domingo el jefe de la semana aparece en Midgard. Busca el ⚔ en el minimapa, toca el altar o el monstruo y abre la raid.'), 'raid'],
];
let guideStep = 0;
function howToPanel() {
  const [icon, h, x, img] = HOWTO[guideStep];
  return `<div class="panel guide"><h2>${tr(L('Como jogar','How to play','Cómo jugar'))} · ${guideStep + 1}/${HOWTO.length}</h2><h3>${icon} ${tr(h)}</h3>${img ? `<img src="./guide/${img}.webp?v=2" alt="${tr(h)}">` : ''}<p>${tr(x)}</p>
  <div class="row">${btn('guide:-1', '◀ ' + tr(L('Anterior','Previous','Anterior')), guideStep ? '' : 'disabled')}${btn('guide:1', tr(L('Próximo','Next','Siguiente')) + ' ▶', guideStep < HOWTO.length - 1 ? '' : 'disabled')}</div>
  <p class="dim">${tr(L('Este guia também fica no botão ❓ da tela do jogo.','This guide is also under the ❓ button on the game screen.','Esta guía también está en el botón ❓ de la pantalla del juego.'))}</p></div>`;
}
function viewCreate() {
  return `<h1>Yggdrasil RPG</h1>${scene('town')}<div class="panel"><p>${T('story')}</p></div>${howToPanel()}<div class="panel">
  <label>${T('lang')} ${select('lang', ['Português', 'English', 'Español'], draft.lang)}</label>
  <label>${T('name')} <input id="name" data-draft="name" maxlength="16" value="${esc(draft.name)}"></label>
  <p>${T('sex')}</p><div class="row">${[0, 1].map(v => btn('sex:' + v, (draft.sex === v ? '✔ ' : '') + T(v ? 'female' : 'male'), `aria-pressed="${draft.sex === v}"`)).join('')}</div>
  <div class="looker">${btn('hc:-1', '◀', `aria-label="${T('hairColor')} -"`)}<canvas id="look" width="72" height="80"></canvas>${btn('hc:1', '▶', `aria-label="${T('hairColor')} +"`)}${btn('hs:-1', '◀', `aria-label="${T('hair')} -"`)}${btn('hs:1', '▶', `aria-label="${T('hair')} +"`)}${btn('sk:-1', '◀', `aria-label="${T('skin')} -"`)}${btn('sk:1', '▶', `aria-label="${T('skin')} +"`)}</div>
  <label>${T('history')} ${select('history', [T('histNew'), T('histAll')], draft.history || 0)}</label>
  ${msg ? `<div class="toast">${esc(msg)}</div>` : ''}${btn('create', T('start'), 'class="main"')}
  <label class="dim">${T('restore')} <input type="file" id="restore" accept=".json"></label></div>`;
}
function header() {
  const l = lv();
  return `${testMode ? `<div class="test">${T('testBar')} ${btn('testLv', T('testLv'))} ${btn('testOff', T('testOff'))}</div>` : ''}
  <div class="panel hero-header"><div class="row"><b class="gold grow">${esc(S.char.name)} · ${tr(CLASSES[S.char.cls].n)} · ${T('level')} ${l.level}</b><span>⚡${testMode ? '∞' : Math.floor(energy()) + '/' + RULES.energyMax}</span><span>🪙${S.char.gold}</span></div>
  ${bar(l.into, l.need)}<div class="dim">${T('xp')} ${l.into}/${l.need}</div></div>`;
}
const nav = () => ['bag','hero'].includes(screen) ? `<nav class="character-tabs" aria-label="Navegação principal">${[['town','← ' + T('town')],['bag',T('equipWin')],['hero',T('hero')]].map(([key,label]) => btn('go:' + key, label, screen === key ? 'class="selected-tab" aria-current="page"' : '')).join('')}</nav>` : '';

/* ---------- Mundo (tela do jogo) ---------- */
const mp = { x:WORLD.start.x, y:WORLD.start.y, path:[], goal:null, talk:null, last:0 };
const alive = s => now() - ((S.mapKills || {})[s.id] || 0) > WORLD.respawnMin * 60000;
const quest = () => S.quest || { step:0, kills:0 };
const questReady = () => { const q = quest(); return q.step === 0 || (q.step === 1 && q.kills >= 3) || (q.step === 2 && S.cleared.gnaw); };
function resetMap() { const at = savedPos(); mp.x = at.x; mp.y = at.y; mp.path = []; mp.goal = null; mp.talk = null; }
/* Zoom do mapa: 1 é o mais perto; até 3 vezes mais longe. Fica salvo no aparelho. */
const VIEW = { w:WORLD.vw, h:WORLD.vh };
let zoom = 1;
function setZoom(z) {
  zoom = Math.max(1, Math.min(3, +z || 1)); WORLD.vw = Math.round(VIEW.w * zoom); WORLD.vh = Math.round(VIEW.h * zoom);
  try { localStorage.setItem('ygg-zoom', zoom); } catch (e) {}
  const cv = document.querySelector('#map'); if (cv) { cv.dataset.w = cv.width = WORLD.vw; cv.dataset.h = cv.height = WORLD.vh; }
}
try { setZoom(localStorage.getItem('ygg-zoom')); } catch (e) {}
document.addEventListener('input', e => { if (e.target.id === 'zoom') setZoom(-e.target.value); });
function camera() { return { x: Math.round(Math.max(0, Math.min(WORLD.w - WORLD.vw, mp.x - WORLD.vw / 2))), y: Math.round(Math.max(0, Math.min(WORLD.h - WORLD.vh, mp.y - WORLD.vh / 2 - 20))) }; }
function tapMap(wx, wy) {
  const npc = region().npcs.find(n => Math.abs(n.x - wx) < 28 && wy > n.y - 66 && wy < n.y + 12);
  const spot = !npc && questPoints().find(p => Math.abs(p.x - wx) < 24 && Math.abs(p.y - 16 - wy) < 30);
  if (spot) { mp.goal = ['quest', spot.id]; mp.path = findPath(mp, spot, region().blocked); mp.talk = null; msg = ''; if (!mp.path.length) arrive(); else render(); return; }
  const mob = !npc && region().spawns.find(s => (alive(s) || mpRoom(s.id)) && Math.abs(s.x - wx) < 34 && wy > s.y - 66 && wy < s.y + 14);
  const place = !npc && !mob && region().places.find(p => wx > p.hit[0] && wx < p.hit[2] && wy > p.hit[1] && wy < p.hit[3]);
  const t = npc ? { x:npc.x + 36, y:npc.y + 6 } : mob ? { x:mob.x - 30, y:mob.y + 4 } : place ? { x:place.x, y:place.y } : { x:wx, y:wy };
  mp.goal = npc ? ['npc', npc.id] : mob ? ['mob', mob.id] : place ? ['place', place.id] : null;
  mp.path = findPath(mp, t, region().blocked); mp.tap = { x:wx, y:wy, t:now() };
  if (mp.talk) { mp.talk = null; msg = ''; render(); }
  if (!mp.path.length && mp.goal) arrive();
}
function travelRealm(destination) {
  if (!REGIONS[destination]) return;
  const from = region().id; savePos();
  const p = REGIONS[destination].places.find(q => q.to === from);   // chega ao lado do portal que leva de volta
  S.region = destination; if (p) (S.pos || (S.pos = {}))[destination] = { x:p.x, y:p.y };
  resetMap(); posKey = ''; msg = ''; save();
}
function arrive() {
  const g = mp.goal; mp.goal = null; if (!g) return;
  const p = g[0] === 'place' && region().places.find(q => q.id === g[1]);
  if (p && p.to) travelRealm(p.to); else mp.talk = g;
  render();
}
function walk(dt) {
  let left = 120 * dt;
  while (left > 0 && mp.path.length) {
    const p = mp.path[0], d = Math.hypot(p.x - mp.x, p.y - mp.y);
    if (d <= left) { mp.x = p.x; mp.y = p.y; mp.path.shift(); left -= d; if (!mp.path.length) arrive(); }
    else { mp.x += (p.x - mp.x) / d * left; mp.y += (p.y - mp.y) / d * left; left = 0; }
  }
}
function hiRes(cv) {
  const w = +(cv.dataset.w ||= cv.width), h = +(cv.dataset.h ||= cv.height);
  const k = Math.max(1, Math.min(5, Math.ceil(cv.clientWidth * (devicePixelRatio || 1) / w)));
  if (cv.width !== w * k) { cv.width = w * k; cv.height = h * k; }
  const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false; return g;
}
function drawMap(cv, t) {
  syncRaidSpot(); walk(Math.min(0.1, (t - (mp.last || t)) / 1000)); mp.last = t;
  const R = region(), g = hiRes(cv), c = camera();
  const seen = (o, m = 130) => o.x > c.x - m && o.x < c.x + WORLD.vw + m && o.y > c.y - m && o.y < c.y + WORLD.vh + m;
  g.save(); g.translate(-c.x, -c.y); drawGround(g, R, c);
  if (mp.tap && t - mp.tap.t < 500) { g.strokeStyle = '#ffd45c'; g.lineWidth = 2; g.beginPath(); g.ellipse(mp.tap.x, mp.tap.y, 4 + (t - mp.tap.t) / 50, 3 + (t - mp.tap.t) / 80, 0, 0, 7); g.stroke(); }
  const list = decorNear(R, c).map(([n, x, y]) => ({ y, draw: () => drawProp(g, n, x, y) }));
  const tags = [], label = (...a) => tags.push(a), paint = (text, x, y, color) => { g.font = `bold ${Math.round(11 * (1 + (zoom - 1) * 0.7))}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = '#0d0a1c'; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); };
  particles(g, c, t);
  const lair = R.places.find(p => p.raid);
  if (lair && raidOpen() && seen({ x:lair.boss.mx, y:lair.boss.my }, 260)) {
    const s = lair.boss; raidGround(g, s, t);
    list.push({ y:s.my, draw: () => { g.save(); g.translate(s.mx, s.my); g.scale(1.05, 1.05); RAID_ART[s.key](g, t); g.restore(); label(tr(RAIDS.find(r => r.key === s.key).n), s.mx, s.my + 16, '#ff9a8a'); } });
  }
  for (const p of questPoints()) label('✦', p.x, p.y - 12 + Math.sin(t / 250) * 3, p.id === 'spirit' ? '#7affc8' : '#ffd45c');
  for (const n of R.npcs) list.push({ y:n.y, draw: () => { shadow(g, n.x, n.y, 16); drawNpc(g, n.x, n.y, n); label(tr(n.n), n.x, n.y + 12, '#fff'); if (n.warn) label('⚠ ' + T('rec', n.warn.level) + '+', n.x, n.y + 25, '#ffb0a0'); if (n.id === 'seer' && questReady()) label('❗', n.x, n.y - 74 - ((t / 400 | 0) % 2) * 2, '#ffd45c'); } });
  for (const s of R.spawns) if ((alive(s) || mpRoom(s.id)) && seen(s)) list.push({ y:s.y, draw: () => { const bob = ((t / 450 + s.x) | 0) % 2;
    s.foes.slice().reverse().forEach((k, i) => { const m = monsterSprite(k), x = s.x + (s.foes.length - 1 - i) * 30; shadow(g, x, s.y, m.w / 3); m.draw(g, x - m.w * 0.4, s.y - m.h * 0.8 + bob, 0.8); });
    label(T('level') + ' ' + s.lv, s.x + 6, s.y + 12, s.lv > lv().level + 2 ? '#ff7a8a' : '#fff');
    const room = mpRoom(s.id); if (room) label('⚔ ' + room.members.map(m => m.name).join(' + '), s.x + 6, s.y - 62, '#9be7ff'); } });
  for (const o of mpPeers(R.id, t)) if (seen(o)) list.push({ y:o.y, draw: () => { shadow(g, o.x, o.y, 16); if (o.look.aura) aura(g, o.x, o.y, t, false); drawHero(g, o.x, o.y - (o.walking ? Math.abs(Math.sin(t / 90)) * 3 : 0), o.look, o.cls, o.hat); if (o.look.aura) aura(g, o.x, o.y, t, true); label((o.busy ? '⚔ ' : '') + o.name + ' · ' + T('level') + ' ' + o.level, o.x, o.y + 12, '#9be7ff'); } });
  const hat = gear().find(i => i.slot === 'hat'), step = mp.path.length ? Math.abs(Math.sin(t / 90)) * 3 : 0;
  list.push({ y:mp.y, draw: () => { shadow(g, mp.x, mp.y, 16); if (S.char.aura) aura(g, mp.x, mp.y, t, false); drawHero(g, mp.x, mp.y - step, S.char, S.char.cls, hat ? BASES.hat[hat.base].look : null); if (S.char.aura) aura(g, mp.x, mp.y, t, true); } });
  list.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  for (const p of R.places) if ((p.to || p.dungeon || p.raid) && seen(p)) label(placeName(p), p.x, Math.min(p.base, Math.max(p.hit[1] - 2, c.y + 32)), p.to ? '#c8b4ff' : '#ffd45c');
  tags.forEach(a => paint(...a));
  g.restore();
  paint(tr(R.zone(mp.x, mp.y).n), WORLD.vw / 2, 16 * zoom, '#fff3c4');
}
const placeName = p => p.raid ? tr(L('⚔ Altar da Raid','⚔ Raid Altar','⚔ Altar de Raid')) : p.to ? tr(REGIONS[p.to].n) : tr(DUNGEONS.find(d => d.id === p.dungeon).n);
function wares() {
  const l = lv().level, base = myBase();
  return ['weapon', 'armor', 'hat'].map((slot, i) => { let s = l * 31 + i * 7 + 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const it = makeItem(l, 0, slot, rnd, base); return { slot, it, price: itemPrice(it) * 3 }; });
}
const startLabel = () => tr(L('Iniciar batalha','Start battle','Iniciar batalla')) + ' (⚡' + WORLD.fightEnergy + ')';
function mobButtons(id) {
  const off = energy() < WORLD.fightEnergy ? 'disabled' : '';
  return mpOn() ? mpButtons(id, off) : btn('wild:' + id, startLabel(), off);
}
function talkPanel() {
  if (!mp.talk) return '';
  const [type, id] = mp.talk, x = btn('closeTalk', T('close'));
  if (type === 'quest') return questPanel(id);
  if (type === 'mob') return '';
  if (type === 'place') { const p = region().places.find(q => q.id === id); if (p.raid) return raidPanel(x); const i = DUNGEONS.findIndex(d => d.id === p.dungeon); return `${dungeonCard(DUNGEONS[i], i, `<p class="dim">${p.text ? tr(p.text) : T(p.id)}</p>`)}${partyInvite(i)}${x}`; }
  const n = region().npcs.find(p => p.id === id), q = quest();
  let body = '';
  if (id === 'smith') body = `${wares().map(w => btn('forge:' + w.slot, T('forge', `${itemName(w.it)} · ${Object.entries(w.it.st).map(([k, v]) => T(k) + ' +' + v).join(' ')}`, w.price), S.char.gold < w.price ? 'disabled' : '')).join('')}${enchantPanel()}`;
  if (id === 'elf') body = `<p class="dim">${T('potions', S.potions)}</p>${btn('buy', T('buy', 15), S.char.gold < 15 || S.potions >= 9 ? 'disabled' : '')}`;
  if (id === 'smith') body += `<h3>${T('sellTitle')}</h3>` + (S.inv.filter(i => !isOn(i) && BASES[i.slot][i.base].sig === undefined).map(it => `<div class="row"><span class="grow" style="color:${itemColor(it)}">${itemName(it)}</span>${btn('sell:' + it.uid, confirmKey === 'sell:' + it.uid ? T('sure') : T('sell', sellPrice(it)))}</div>`).join('') || `<p class="dim">${T('nothingSell')}</p>`);
  if (id === 'sigrun') body = shop();
  if (id === 'vendor') body = manaShop() + `<p class="dim">${T('potions', S.potions)}</p>${btn('buy', T('buy', 15), S.char.gold < 15 || S.potions >= 9 ? 'disabled' : '')}`;
  if (id === 'seer') body = q.step === 0 ? btn('quest', T('q0b'), 'class="main"')
    : q.step === 1 ? (q.kills >= 3 ? btn('quest', T('q1b'), 'class="main"') : '')
    : q.step === 2 ? (S.cleared.gnaw ? btn('quest', T('q1b'), 'class="main"') : '') : '';
  if (id === 'seer') body += valaQuest();
  if (n.warn) body = btn('cross:' + n.warn.to, tr(L('Atravessar','Cross over','Cruzar')), 'class="main"');
  const first = n.warn ? tr(L('Cuidado, viajante. Em {0} vivem criaturas mais fortes. O nível recomendado é {1} e você está no {2}. O fio é seu: atravesse quando quiser.','Careful, traveller. Stronger creatures live in {0}. The recommended level is {1} and you are level {2}. The thread is yours: cross whenever you like.','Cuidado, viajero. En {0} viven criaturas más fuertes. El nivel recomendado es {1} y tú estás en el {2}. El hilo es tuyo: cruza cuando quieras.')).replace('{0}', tr(REGIONS[n.warn.to].n)).replace('{1}', n.warn.level).replace('{2}', lv().level) : id === 'sigrun' ? tr(L('Quer um chapéu novo? Só aceito Tickets Rúnicos.','Fancy a new hat? I only take Runic Tickets.','¿Un sombrero nuevo? Solo acepto Tickets Rúnicos.')) : id === 'smith' ? T('smith') : id === 'elf' ? T('elf') : id === 'vendor' ? T('vendor') : id === 'seer' ? (q.step === 0 ? T('q0', esc(S.char.name)) : q.step === 1 ? T('q1', Math.min(3,q.kills)) : q.step === 2 ? T('q2') : T('q4')) : '';
    return `<section class="dialogue-box" role="dialog" aria-label="${esc(tr(n.n))}">
      <div class="dialogue-head"><canvas id="dialogue-portrait" width="72" height="80" aria-hidden="true"></canvas><div class="dialogue-copy"><h3>${esc(tr(n.n))}</h3><p class="dialogue-text" data-full="${esc(first)}" aria-live="polite"></p><button type="button" data-act="dialogueNext" class="dialogue-next">${dialogueRevealed ? '▼' : '▶'} ${['Continuar','Continue','Continuar'][lang()]}</button></div></div>
      <div class="dialogue-actions" ${dialogueRevealed ? '' : 'hidden'}>${body}${x}</div>
    </section>`;
}
function enchantPanel() {
  const w = gear().find(i => i.slot === 'weapon');
  if (!w) return `<p class="dim">${T('noWeapon')}</p>`;
  const price = enchantPrice(w);
  S.stones = S.stones || {};
  return `<h3>${T('enchant')}</h3><p class="dim">${T('enchantD', itemName(w), price)}</p><p class="dim">${Object.keys(STONES).map(e => `${tr(STONES[e])}: ${S.stones[e] || 0}`).join(" · ")}</p><div class="row">${Object.keys(ELEMENTS).map(e => btn('enchant:' + e, confirmKey === 'enchant:' + e ? T('sure') : elemTag(e), w.elem === e || S.char.gold < price || !(S.stones[e] > 0) ? 'disabled' : '')).join('')}</div>`;
}
function turnIn() {
  const q = S.quest || (S.quest = { step:0, kills:0 });
  if (q.step === 0) { q.step = 1; q.kills = 0; return; }
  if (!questReady()) return;
  const gold = q.step === 1 ? 120 : 200, it = makeItem(q.step === 1 ? 5 : 8, q.step === 1 ? 1 : 2, q.step === 1 ? 'hat' : 'acc', Math.random, myBase());
  if (q.step === 1) it.base = BASES.hat.findIndex(b => b.look === 'wolfhood');
  S.char.gold += gold; S.inv.push(it); log('item', itemName(it)); msg = T('reward', gold, itemName(it)) + (q.step === 2 ? ' — ' + T('q3') : ''); q.step++;
}
function fightWild(id) {
  const s = region().spawns.find(m => m.id === id);
  if (!s || !(alive(s) || mpRoom(id)) || energy() < WORLD.fightEnergy) return;
  setEnergy(energy() - WORLD.fightEnergy);
  run = { d:{ id:'map', n:TX.wild, level:s.lv, energy:WORLD.fightEnergy, bg:region().bg, rooms:[s.foes] }, extra:0, room:0, unit:restedUnit(), gold:0, items:[], stones:{}, over:null, spawn:id };
  log('start', run.d.n, WORLD.fightEnergy); mp.talk = null; msg = ''; save(); screen = 'run'; startRoom();
}
const dungeonCard = (d, i, extra = '') => `<div class="panel"><h2>${tr(d.n)}</h2><div class="dim">${d.realm} · ${T('rec', d.level)} · ${T('rooms', d.rooms.length)} · ⚡${d.energy}</div><p>${tr(d.d)}</p>${extra}
    <div class="row">${btn('enter:' + i + ':0', T('enter'), 'class="main"')}${S.cleared[d.id] ? btn('enter:' + i + ':8', T('heroic') + ' (' + T('rec', d.level + 8) + ')') : ''}
    ${lv().level < d.level ? `<span class="dim">⚠️ ${tr(L('Acima do seu nível. Entre por sua conta e risco.','Above your level. Enter at your own risk.','Por encima de tu nivel. Entra bajo tu propio riesgo.'))}</span>` : ''}</div></div>`;

// Janela de equipamento, no estilo do Alt+Q
function equipWindow() {
  const cell = (pos, col, row) => { const it = S.inv.find(i => i.uid === S.equip[pos]), key = pos === 'acc2' ? 'acc' : pos;
    const name = pos === 'acc' ? T('accL') : pos === 'acc2' ? T('accR') : tr(SLOTS[key]);
    return `<button class="slot" style="grid-area:${row}/${col}" data-act="slot:${pos}" aria-pressed="${slotSel === pos}"><small>${name}</small>${it ? `<b style="color:${itemColor(it)}">${tr(BASES[it.slot][it.base].n)}</b>` : '<span class="dim">—</span>'}</button>`; };
  return `${setPanel()}<div class="panel"><h2>${T('equipWin')}</h2><div class="doll"><button type="button" class="doll-return" data-act="go:town" aria-label="← ${T('town')}" title="← ${T('town')}"><canvas id="doll" width="72" height="80"></canvas><span class="doll-back-label">↩ ${T('town')}</span></button>${[['hat',1,1],['mid',3,1],['weapon',1,2],['armor',3,2],['cape',1,3],['glove',3,3],['boot',1,4],['acc',1,5],['acc2',3,5]].map(c => cell(...c)).join('')}</div></div>`;
}
// Abertura do baú: suspense e depois o prêmio
function lootBox() {
  if (!reveal) return '';
  const it = reveal.item;
  return `<div id="loot"><div class="panel box"><div class="chest">🎁</div><div class="prize"><h2>${T('youGot')}</h2>${reveal.pot ? `<h3>🧪 ${tr(reveal.pot === 'potions' ? L('Poção de Vida','Health Potion','Poción de Vida') : L('Poção de Mana','Mana Potion','Poción de Maná'))}</h3>` : ''}${it ? `<h3 style="color:${itemColor(it)}">${itemName(it)}</h3><p class="dim">${tr(SLOTS[it.slot])} · ${Object.entries(it.st).map(([k, v]) => T(k) + ' +' + v).join(' · ')}</p>` : ''}<p>🪙 +${reveal.gold}</p>${btn('okloot', T('goOn'), 'class="main"')}</div></div></div>`;
}
const views = {
  town: () => `<div class="world-view"><canvas id="map" width="${WORLD.vw}" height="${WORLD.vh}"></canvas><div class="map-tools">${btn('go:bag', '🎒', 'class="map-settings" aria-label="' + T('equipWin') + '" title="' + T('equipWin') + '"')}${btn('go:help', '❓', 'class="map-settings" aria-label="Ajuda" title="Ajuda"')}${btn('go:conf', '⚙️', 'class="map-settings" aria-label="Configurações" title="Configurações"')}</div><div class="zoom-box"><input type="range" id="zoom" class="zoom-bar" min="-3" max="-1" step="0.05" value="${-zoom}" aria-label="Zoom" title="Zoom"></div><button type="button" class="fullscreen-toggle" aria-label="Alternar tela cheia" title="Tela cheia" data-fullscreen="1">⛶</button><canvas id="minimap" width="180" height="120" role="img" aria-label="Minimapa"></canvas>${mp.talk && mp.talk[0] === 'mob' ? `<div class="mob-bubble" style="left:${Math.max(15,Math.min(85,(region().spawns.find(m=>m.id===mp.talk[1]).x-camera().x)/WORLD.vw*100))}%;top:${Math.max(22,Math.min(78,(region().spawns.find(m=>m.id===mp.talk[1]).y-camera().y)/WORLD.vh*100-17))}%;bottom:auto">${mobButtons(mp.talk[1])}</div>` : ''}${talkPanel()}</div>`,
  help: () => `${howToPanel()}<div class="panel"><h2>${tr(L('Manual do jogo','Game manual','Manual del juego'))}</h2>${HELP.map(([h, x], i) => `<details${i ? '' : ' open'}><summary>${tr(h)}</summary><p>${tr(x)}</p></details>`).join('')}</div>${btn('go:town', tr(L('Voltar','Back','Volver')), 'class="main"')}`,
  portal: () => `${scene('town')}${DUNGEONS.map((d, i) => dungeonCard(d, i)).join('')}`,
  hero: () => {
    const u = heroUnit(hero()), c = S.char, l = lv().level, free = freePoints();
    const next = c.cls === 'novice' ? RULES.classLevel : RULES.specLevel;
    const options = Object.keys(CLASSES).filter(k => CLASSES[k].from === c.cls);
    return `<div class="panel"><div class="row"><canvas id="me" width="72" height="80" style="width:144px"></canvas><div class="grow"><h2>${tr(CLASSES[c.cls].n)}</h2><p class="dim">${tr(CLASSES[c.cls].d)}</p></div></div></div>
    <div class="panel"><h3>${T('pointsFree', free)}</h3>${ATTRS.map(k => `<div class="row"><b style="width:42px">${T(k)}</b><b style="width:32px">${c.attrs[k]}</b><span class="dim grow">${T(k + '_d')}</span>${btn('attr:' + k, '+', free > 0 ? '' : 'disabled')}</div>`).join('')}${btn('respec', confirmKey === 'respec' ? T('sure') : T('respec'))}<p class="dim"><b style="color:#ff9f1c">${T('rune')}</b> (${T('legend')}): ${S.runes || 0}</p></div>
    <div class="panel"><div class="grid">${[['hp', u.maxHp], ['sp', u.maxSp], ['atk', u.atk], ['matk', u.matk], ['def', u.def], ['mdef', u.mdef], ['acc', u.acc], ['flee', u.flee], ['crit', u.crit], ['init', Math.round(u.init)], ['res', u.res]].map(([k, v]) => `<div class="row"><span class="grow dim">${T(k)}</span><b>${v}</b></div>`).join('')}</div></div>
    ${options.length && l >= next ? `<div class="panel"><h2>${T('path')} ${T('atLevel', next)}</h2><div class="grid">${options.map(k => `<div class="panel"><h3 style="color:${CLASSES[k].color}">${tr(CLASSES[k].n)}</h3><p class="dim">${tr(CLASSES[k].d)}</p>${guide(k)}<p class="dim">${CLASSES[k].skills.map(s => `<span class="skn" data-tip="${s.id}">${tr(s.n)}</span>`).join(', ')}</p>${btn('class:' + k, confirmKey === 'class:' + k ? T('sure') : T('choose'), l < next ? 'disabled' : '')}</div>`).join('')}</div></div>` : ''}
    <div class="panel"><h2>${T('skills')}</h2><p class="dim">${T('tipHint')}</p>${u.skills.map(s => `<div class="row" data-tip="${s.id}"><b class="grow">${tr(s.n)}</b><span class="dim">${T('sp')} ${s.cost}${s.cd ? ' · ' + T('cd', s.cd) : ''}</span></div>`).join('')}</div>`;
  },
  bag: () => {
    const l = lv().level, base = myBase();
    return `<p class="dim">${T('sellHint')}</p>${equipWindow()}${potionPanel()}${slotSel ? `<div class="panel"><b>${T('showing', slotSel === 'acc' ? T('accL') : slotSel === 'acc2' ? T('accR') : tr(SLOTS[slotSel]))}</b> ${btn('slot:' + slotSel, T('showAll'))}${S.inv.some(i => i.slot === (slotSel === 'acc2' ? 'acc' : slotSel)) ? '' : `<p class="dim">${T('noneHere')}</p>`}</div>` : ''}<div class="panel"><div class="row">${btn('buy', T('buy', 15), S.char.gold < 15 || S.potions >= 9 ? 'disabled' : '')}</div></div>
    ${bagGrid()}${bagSel ? '<div style="height:45vh"></div>' : ''}`;
  },
  altar: () => {
    const all = rewardedWorkouts(S.workouts, S.since ?? S.created, now()), wk = weekKey(now()), today = S.habits[dayKey(now())] || {};
    const week = all.filter(w => w.week === wk);
    return `<div class="panel"><h2>${T('workouts')}</h2><p class="dim">${T(S.since === 0 ? 'allRule' : 'weekRule')}</p>
    ${testMode ? '' : `
    <label>${T('csv')} <input type="file" id="csv" accept=".csv,text/csv"></label><p class="dim">${T('csvHow')}</p>`}
    <h3>${T('thisWeek')}: ${week.length} · +${week.reduce((a, w) => a + w.xp, 0)} ${T('xp')}</h3>
    ${all.length ? all.slice(-8).reverse().map(w => `<div class="row"><span class="grow">${new Date(w.start).toLocaleDateString(['pt-BR','en-US','es-ES'][lang()])} · ${T('nth', w.n)}</span><b>+${w.xp}</b></div>`).join('') : `<p class="dim">${T('none')}</p>`}</div>
    <div class="panel"><h2>${T('habits')}</h2><p class="dim">${T('habitRule', RULES.refillXp)}</p><div class="grid">${HABITS.map(h => {
      const got = today[h.id], can = habitGrant(S.habits, h.id, h.xp, now());
      return btn('habit:' + h.id, `${tr(h.n)} · ${got !== undefined ? T('done') + ' +' + got : '+' + can}`, got !== undefined || !can || testMode ? 'disabled' : ''); }).join('')}</div></div>`;
  },
  chron: () => `<div class="panel"><h2>${T('chron')}</h2>${S.log.slice(0, 80).map(e => `<div class="row"><span class="dim">${new Date(e.at).toLocaleString(['pt-BR','en-US','es-ES'][lang()], { dateStyle:'short', timeStyle:'short' })}</span><span class="grow">${esc(TX['log_' + e.k] ? T('log_' + e.k, ...e.a.map(x => Array.isArray(x) ? tr(x) : x)) : e.k)}</span></div>`).join('')}</div>`,
  conf: () => `<div class="bag-tools">${btn('go:town', '← ' + T('town'))}${btn('go:bag', T('equipWin'))}</div>${audioPanel()}<div class="panel"><label>${T('lang')} ${select('setlang', ['Português', 'English', 'Español'], lang())}</label>
    <p class="dim">${T('local')}</p>
    ${testMode ? '' : `${btn('backup', T('backup'))}${backupText ? `<p class="dim">${T('backupCopy')}</p><textarea rows="4" readonly>${esc(backupText)}</textarea>` : ''}<label class="dim">${T('restore')} <input type="file" id="restore" accept=".json"></label>
    <h3>${T('test')}</h3><p class="dim">${T('testD')}</p>${btn('testOn', T('testOn'))}
    ${btn('wipe', confirmKey === 'wipe' ? T('sure') : T('wipe'))}`}</div>`,
};

/* ---------- Dungeons e combate ---------- */
function enter(i, extra) {
  const d = DUNGEONS[i];
  if (energy() < d.energy) { msg = T('noEnergy'); return; }
  setEnergy(energy() - d.energy); log('start', d.n, d.energy);
  run = { d, extra, room:0, unit: heroUnit(hero()), gold:0, items:[], stones:{}, over:null };
  save(); screen = 'run'; startRoom();
}
function startRoom() {
  const r = run.d.rooms[run.room]; battle = null; fx = []; logLines = [];
  if (Array.isArray(r)) {
    const u = run.unit; u.st = {}; u.cds = {}; u.taunt = 0; selected = 0;
    battle = new Battle([u], r.map(k => monsterUnit(k, run.d.level + run.extra)));
    battle.next(); consume();
  }
}
function drop(source) {
  const l = run.d.level + run.extra;
  const it = makeItem(l, rollRarity(run.unit.attrs.luk, source), undefined, Math.random, run.unit.base);
  run.items.push(it);
}
function rollStone(chance) {
  if (Math.random() >= chance) return;
  const elements = Object.keys(STONES);
  const element = elements[Math.floor(Math.random() * elements.length)];
  run.stones = run.stones || {};
  run.stones[element] = (run.stones[element] || 0) + 1;
}
function roomCleared() {
  if (run.quest) { run.room++; questWin(); finish('win'); return; }
  const r = run.d.rooms[run.room], l = run.d.level + run.extra;
  if (Array.isArray(r)) {
    const boss = r.some(k => MONSTERS[k].boss);
    run.gold += roomGold(l, r.length, boss);
    if (boss && !run.spawn) rollStone(STONE_BOSS_CHANCE);
    if (boss) drop(run.extra ? 'heroic' : 'boss'); else if (Math.random() < NORMAL_DROP) drop('normal');
  }
  run.room++;
  run.unit.hp = run.unit.maxHp; run.unit.sp = run.unit.maxSp;   // saiu da luta: cura tudo
  if (run.spawn) { (S.mapKills = S.mapKills || {})[run.spawn] = now(); if (S.quest && S.quest.step === 1 && region() === REGIONS.midgard) S.quest.kills++; finish('win'); return; }
  if (run.room >= run.d.rooms.length) { S.cleared[run.d.id] = 1; log('clear', run.d.n); finish('win'); }
  else startRoom();
}
function finish(result) {
  const gold = result === 'lose' ? Math.floor(run.gold / 2) : run.gold, items = result === 'lose' ? [] : run.items;
  S.char.gold += gold;
  if (result !== 'lose') { S.stones = S.stones || {}; for (const [e,n] of Object.entries(run.stones || {})) { S.stones[e] = (S.stones[e] || 0) + n; log('stone', tr(STONES[e]), n); } }
  for (const it of items) { S.inv.push(it); log('item', itemName(it)); }
  if (result === 'lose') { log('fall', run.d.n); if (run.spawn) { if (S.pos) delete S.pos[regionId()]; resetMap(); } }
  run.over = { result, gold, items }; battle = null; save();
}
function uname(u) { return u.side === 'p' ? esc(u.name) : tr(u.name); }
function consume() {
  for (const e of battle.events) {
    let line = '';
    if (e.type === 'dmg') { line = T('l_dmg', uname(e.u), e.v); fx.push({ u:e.u, text:'-' + e.v + (e.weak > 0 ? ' ' + T('weak') : e.crit ? ' ' + T('crit2') : ''), color: e.crit || e.weak > 0 ? '#ffd45c' : '#fff', t:now() + fx.length * 175 }); if (e.src) lunge[battle.party.includes(e.src) ? 'p' : 'e' + battle.foes.indexOf(e.src)] = fx[fx.length - 1].t; }
    if (e.type === 'heal') { line = T('l_heal', uname(e.u), e.v); fx.push({ u:e.u, text:'+' + e.v, color:'#9be15d', t:now() + fx.length * 175 }); }
    if (e.type === 'miss') { line = T('l_miss', uname(e.u)); fx.push({ u:e.u, text:T('miss'), color:'#aaa', t:now() + fx.length * 175 }); }
    if (e.type === 'stunned') line = T('l_stun', uname(e.u));
    if (e.type === 'interrupt') line = T('l_int', uname(e.u));
    if (e.type === 'act') { const a = e.a; line = a.skill ? T('l_act', uname(e.u), tr(a.skill.n)) : ['attack','defend','potion'].includes(a.type) ? T('l_act', uname(e.u), T(a.type)) : ''; }
    if (line) logLines.unshift(line);
  }
  battle.events = [];
}
const guide = k => { const [at, ...txt] = GUIDE[k]; return `<p>${tr(L(...txt))}</p><p><b>${T('goodAttr')}:</b> ${at.split(' ').map(a => T(a)).join(', ')}</p>`; };
/* ---------- Descrição das habilidades (mouse parado ou dedo segurado) ---------- */
function skillText(s) {
  const t = (...x) => tr(L(...x)), pct = v => Math.round(v * 100) + '%', out = [];
  const who = { enemy:t('1 inimigo','1 enemy','1 enemigo'), all:t('todos os inimigos','all enemies','todos los enemigos'), self:t('você','yourself','tú'), ally:t('1 aliado','1 ally','1 aliado'), allies:t('todo o grupo','the whole party','todo el grupo') }[s.tg];
  if (s.kind === 'heal') out.push(t('Cura ','Heals ','Cura a ') + who + '.');
  else if (s.kind !== 'buff') out.push((s.kind === 'mag' || s.scale === 'int' ? t('Dano mágico','Magic damage','Daño mágico') : t('Dano físico','Physical damage','Daño físico')) + `: ${s.hits > 1 ? s.hits + ' × ' : ''}${pct(s.pow)} ${t('em','to','a')} ${who}${s.elem ? ' (' + elemTag(s.elem) + ')' : ''}.`);
  for (const [k, n, ch, v] of [s.st, s.also].filter(Boolean)) {
    const turns = t(` por ${n} turnos`, ` for ${n} turns`, ` por ${n} turnos`);
    if (k === 'shield') out.push(t('Escudo de ','Shield of ','Escudo de ') + pct(v) + t(' da vida máxima: ',' of max HP: ',' de la vida máxima: ') + who + turns + '.');
    else if (k === 'atkup') out.push(t('Ataque +','Attack +','Ataque +') + pct(v) + ': ' + who + turns + '.');
    else if (k === 'defup') out.push(t('Defesa +','Defense +','Defensa +') + pct(v) + ': ' + who + turns + '.');
    else if (k === 'evade') out.push(t('Esquiva +','Dodge +','Esquiva +') + v + turns + '.');
    else out.push((ch < 1 ? pct(ch) + t(' de chance de ',' chance of ',' de probabilidad de ') : t('Aplica ','Applies ','Aplica ')) + T('st_' + k) + (v ? ' ' + pct(v) : '') + turns + '.');
  }
  if (s.taunt) out.push(t('Atrai os ataques dos inimigos.','Draws enemy attacks.','Atrae los ataques enemigos.'));
  if (s.interrupt) out.push(t('Interrompe golpes em preparação.','Interrupts charged attacks.','Interrumpe golpes en preparación.'));
  if (s.sure) out.push(t('Nunca erra.','Never misses.','Nunca falla.'));
  if (s.crit) out.push(t('Crítico +','Crit +','Crítico +') + s.crit + '.');
  if (s.drain) out.push(t('Recupera vida: ','Restores health: ','Recupera vida: ') + pct(s.drain) + t(' do dano.',' of damage.',' del daño.'));
  if (s.recoil) out.push(t('Custa um pouco da sua vida.','Costs some of your health.','Cuesta algo de tu vida.'));
  if (s.exec) out.push(t('Mais forte em inimigo ferido.','Stronger on wounded foes.','Más fuerte contra heridos.'));
  if (s.wild) out.push(t('Dano imprevisível.','Unpredictable damage.','Daño impredecible.'));
  return `<b>${tr(s.n)}</b><br>${out.join(' ')}<br><i>${T('sp')} ${s.cost}${s.cd ? ' · ' + T('cd', s.cd) : ''}</i>`;
}
let tipTimer = 0, held = false, downAt = null;
const tipBox = () => $('#tip') || document.body.appendChild(Object.assign(document.createElement('div'), { id:'tip', hidden:true }));
const hideTip = () => { clearTimeout(tipTimer); tipBox().hidden = true; };
function showTip(el) {
  const item = el.dataset.tip.startsWith('it:') && S.inv.find(i => i.uid === el.dataset.tip.slice(3));
  const sk = Object.values(CLASSES).flatMap(c => c.skills).find(s => s.id === el.dataset.tip); if (!sk && !item) return;
  const box = tipBox(); box.innerHTML = item ? itemCard(item) : skillText(sk); box.hidden = false;
  const r = el.getBoundingClientRect(), top = r.top - box.offsetHeight - 8;
  box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, r.left + r.width / 2 - box.offsetWidth / 2)) + 'px';
  box.style.top = (top < 8 ? r.bottom + 8 : top) + 'px';
}
const tipOf = e => e.target.closest && e.target.closest('[data-tip]');
document.addEventListener('pointerover', e => { const el = tipOf(e); if (el && e.pointerType === 'mouse') showTip(el); });
document.addEventListener('pointerout', e => { if (tipOf(e) && e.pointerType === 'mouse') hideTip(); });
document.addEventListener('pointerdown', e => { held = false; hideTip(); const el = tipOf(e); if (!el || e.pointerType === 'mouse') return; downAt = [e.clientX, e.clientY]; tipTimer = setTimeout(() => { held = true; showTip(el); }, el.dataset.tip.startsWith('it:') ? 500 : 400); });
document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10) hideTip(); });
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, e => { if (e.pointerType !== 'mouse') hideTip(); });
document.addEventListener('contextmenu', e => { if (tipOf(e)) e.preventDefault(); });
document.addEventListener('click', e => { hideTip(); if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);

function play(type, id) {
  if (!battle || battle.result || busy) return;
  const u = run.unit, target = battle.foes[selected] && battle.foes[selected].hp > 0 ? battle.foes[selected] : battle.alive(battle.foes)[0];
  if (type === 'potion') { if (!S.potions) return; S.potions--; }
 if (type === 'mpotion') { if (!S.manaPotions) return; S.manaPotions--; }
  const skill = u.skills.find(s => s.id === id);
  if (battle.act(u, { type, skill, target }) === false) return;
  battle.next(); consume();
  if (battle.result) {
    busy = true; const b = battle;
    setTimeout(() => { busy = false; if (battle !== b) return; b.result === 'win' ? roomCleared() : finish('lose'); render(); }, 1800);
  }
  save();
}
const statusText = u => Object.keys(u.st).map(k => T('st_' + k)).join(', ');
function viewRun() {
  if (run.over) return `<div class="stage battle-result"><div class="battle-title">${tr(run.d.n)}</div>${scene(run.d.bg)}</div><div class="panel result-panel"><h2 class="levelup">${T(run.over.result === 'lose' ? 'lose' : 'win')}</h2>${run.over.result === 'lose' ? `<p>${T('loseD')}</p>` : ''}
    <h3>${T('got')}</h3><p>🪙 ${run.over.gold}</p>${Object.entries(run.stones || {}).map(([e,n]) => `<p class="gold">${tr(STONES[e])} ×${n}</p>`).join('')}${run.over.items.map(it => `<p style="color:${itemColor(it)}">${itemName(it)}</p>`).join('')}${btn('leave', T('back'), 'class="main"')}</div>`;
  const u = run.unit, r = run.d.rooms[run.room];
  const status = '';
  if (battle) return `<div class="stage"><div class="battle-title">${tr(run.d.n)} · ${T('room', run.room + 1, run.d.rooms.length)}</div>${scene(run.d.bg)}</div><div class="panel">${battle.foes.map((f, i) => f.hp > 0 ? `<button data-act="target:${i}" class="${i === selected ? 'on' : ''}"><div class="row"><b class="grow">${tr(f.name)}</b><span class="dim">${f.hp}/${f.maxHp} ${statusText(f)}</span></div><div class="dim">${weakText(f)}</div><div class="${f.intent === 'smash' ? 'gold' : 'dim'}">${T('i_' + f.intent)}</div></button>` : '').join('')}</div>
    <div class="acts">${btn('attack', T('attack') + (u.elem ? '<span class="dim">' + elemTag(u.elem) + '</span>' : ''))}${btn('defend', T('defend'))}${u.skills.map(s => btn('skill:' + s.id, `${tr(s.n)}<span class="dim">${u.cds[s.id] > 0 ? T('cd', u.cds[s.id]) : T('sp') + ' ' + s.cost}${s.kind === 'phys' || s.kind === 'mag' ? (s.elem || u.elem ? ' · ' + elemTag(s.elem || u.elem) : '') : ''}</span>`, `data-tip="${s.id}"` + (battle.canUse(u, s) ? '' : ' aria-disabled="true"'))).join('')}${btn('potion', T('potion') + ' (' + S.potions + ')', S.potions ? '' : 'disabled')}${btn('mpotion', tr(L('Poção de Mana','Mana Potion','Poción de Maná')) + ' (' + (S.manaPotions || 0) + ')', S.manaPotions ? '' : 'disabled')}</div>
    <div class="panel log">${logLines.slice(0, 12).map(l => `<div>${l}</div>`).join('')}</div>`;
  const head = `<div class="stage chest-stage"><div class="battle-title">${tr(run.d.n)} · ${T('room', run.room + 1, run.d.rooms.length)}</div>${scene(run.d.bg)}${r === 'chest' ? btn('chest', '🎁', 'class="scene-chest" aria-label="' + T('open') + '"') : ''}</div>`;
  const body = r === 'chest' ? ''
    : r === 'shrine' ? `<p>${T('shrine')}</p>${btn('shrine:gold', T('sGold'), 'class="main"')}` : '';
  return `${head}${status}<div class="panel">${body}<p class="dim">${T('loot')}: 🪙${run.gold} ${run.items.map(it => `<span style="color:${itemColor(it)}">${itemName(it)}</span>`).join(', ')}</p>${btn('retreat', T('flee2'))}</div>`;
}

/* ---------- Desenho animado ---------- */
function frame() {
  const pv = $('#look'); if (pv) { const g = pv.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 72, 80); drawHero(g, 36, 77, { ...draft, sex: draft.sex || 0 }, 'novice', null); }
  const dl = $('#doll'); if (dl) { const g = dl.getContext('2d'), h = gear().find(i => i.slot === 'hat'); g.clearRect(0, 0, 72, 80); if (S.char.aura) aura(g, 36, 77, now(), false); drawHero(g, 36, 77, S.char, S.char.cls, h ? BASES.hat[h.base].look : null); if (S.char.aura) aura(g, 36, 77, now(), true); }
  for (const el of document.querySelectorAll('.cos')) { const g = el.getContext('2d'); g.clearRect(0, 0, 72, 80); drawHero(g, 36, 77, { ...S.char, cos:+el.dataset.i }, S.char.cls, null); }
  for (const el of document.querySelectorAll('.lc')) { const g = el.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 72, 80); drawHero(g, 36, 77, { sex:'sword thief'.includes(el.dataset.cls) ? 0 : 1, skin:0, hair:1, hairColor:1 }, el.dataset.cls, null); }
  const map = $('#map'); if (map) drawMap(map, now());
  for (const el of document.querySelectorAll('.raid-art')) { const g = hiRes(el), t = now(), k = el.dataset.key; g.imageSmoothingEnabled = true; raidScene(g, k, t); g.save(); g.translate(192, 206); g.scale(1.08, 1.08); RAID_ART[k](g, t); g.restore(); }
    const portrait = $('#dialogue-portrait'); if (portrait && mp.talk && mp.talk[0] === 'npc') {
      const n = region().npcs.find(n => n.id === mp.talk[1]);
      if (n) { const g = portrait.getContext('2d'); g.clearRect(0,0,72,80); drawNpc(g,36,77,n); }
    }
    const text = $('.dialogue-text'); if (text) {
      const full = text.dataset.full || '';
      const length = dialogueRevealed ? full.length : Math.min(full.length, Math.floor((now()-dialogueStart)/28));
      if (text.textContent !== full.slice(0,length)) text.textContent = full.slice(0,length);
      if (length === full.length && !dialogueRevealed) { dialogueRevealed = true; const actions = $('.dialogue-actions'); if (actions) actions.hidden = false; }
    }
  const mm = $('#minimap'); if (mm) {
    const g = mm.getContext('2d'), R = region(), sx = mm.width / WORLD.w, sy = mm.height / WORLD.h;
    g.clearRect(0,0,mm.width,mm.height); g.drawImage(miniGround(R, mm.width, mm.height), 0, 0);
    const mark = (x,y,color) => {g.fillStyle=color;g.fillRect(x*sx-2,y*sy-2,4,4);};
    R.npcs.forEach(n=>mark(n.x,n.y,'#f9d26c'));
    R.places.forEach(n=>mark(n.x,n.y,n.to?'#b795ff':'#ff7a5c'));
    R.places.filter(n=>n.raid).forEach(n=>{ const x=n.x*sx, y=n.y*sy; g.fillStyle='#b3262c'; g.strokeStyle=raidOpen()?'#ffd45c':'#999'; g.lineWidth=2; g.beginPath(); g.arc(x,y,9+(raidOpen()?Math.sin(now()/250)*1.5:0),0,7); g.fill(); g.stroke(); g.fillStyle='#fff'; g.font='12px system-ui'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('⚔',x,y+1); g.textBaseline='alphabetic'; });
    const cam = camera(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 1; g.strokeRect(cam.x*sx, cam.y*sy, WORLD.vw*sx, WORLD.vh*sy);
    for (const o of mpPeers(R.id)) mark(o.x,o.y,'#5ee7ff');
    mark(mp.x,mp.y,'#ffffff');
  }
  const cv = $('#cv'), t = now();
  if (cv) {
    const g = hiRes(cv); drawScene(g, cv.dataset.scene, t);
    const bob = i => ((t / 420 + i) | 0) % 2;
    const look = S ? S.char : draft, hatIt = S && gear().find(i => i.slot === 'hat'), hat = hatIt ? BASES.hat[hatIt.base].look : null;
    if (battle) {
      const dash = k => t >= (lunge[k] || 0) && t - (lunge[k] || 0) < 442 ? 22 : 0;
      shadow(g, 72 + dash('p'), 200, 22); drawHero(g, 72 + dash('p'), 200 + bob(0), look, S.char.cls, hat);
        const meter = (x,y,w,value,max,color,text) => { const pct = Math.max(0,Math.min(1,value/Math.max(1,max))); g.fillStyle='#120e20';g.fillRect(x-1,y-1,w+2,9);g.fillStyle='#413850';g.fillRect(x,y,w,7);g.fillStyle=color;g.fillRect(x,y,Math.round(w*pct),7);g.font='bold 8px monospace';g.textAlign='center';g.lineWidth=2;g.strokeStyle='#090715';g.strokeText(text,x+w/2,y+6);g.fillStyle='#fff';g.fillText(text,x+w/2,y+6); };
        meter(34,99,76,run.unit.hp,run.unit.maxHp,'#e8545f',run.unit.hp+'/'+run.unit.maxHp);
        meter(34,110,76,run.unit.sp,run.unit.maxSp,'#4aa3ff',run.unit.sp+'/'+run.unit.maxSp);
      const pos = [], n = battle.foes.length;
      battle.foes.forEach((f, i) => { const sp = monsterSprite(f.key), k = BOSS_SCALE[f.key] || 1, cx = n > 1 ? 232 + i * 96 : 286, feet = 200 - (i % 2) * 8; pos[i] = [cx, feet - sp.h * k];
        if (f.hp <= 0) return; shadow(g, cx - dash('e' + i), feet, sp.w * k / 3); sp.draw(g, cx - sp.w * k / 2 - dash('e' + i), feet - sp.h * k + bob(i + 1) * 2, k);
        const top = Math.max(22, feet - sp.h * k);
          meter(cx-35,Math.max(28,top-23),70,f.hp,f.maxHp,'#e8545f',f.hp+'/'+f.maxHp);
        if (i === selected) { g.fillStyle = '#ffd45c'; g.beginPath(); g.moveTo(cx - 6, top - 8); g.lineTo(cx + 6, top - 8); g.lineTo(cx, top); g.fill(); }
        if (f.charging) { g.fillStyle = bob(0) ? '#ff5d73' : '#ffd45c'; g.fillRect(cx - 3, top - 22, 6, 9); g.fillRect(cx - 3, top - 11, 6, 3); } });
      fx = fx.filter(f => t - f.t < 1800);
      g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
      for (const f of fx) { if (t < f.t) continue; const i = battle.foes.indexOf(f.u), [x, y] = i >= 0 ? pos[i] : [72, 118], dy = (t - f.t) / 55.5, yy = Math.max(44, y + 16);
        g.fillStyle = '#000'; g.fillText(f.text, x + 1, yy + 1 - dy); g.fillStyle = f.color; g.fillText(f.text, x, yy - dy); }
    } else { const x = S && screen === 'run' ? 192 : 192, y = S && screen === 'run' ? 196 : 206; shadow(g, x, y, 22); g.heroFront = true; drawHero(g, x, y + (screen === 'run' ? 0 : bob(0)), look, S ? S.char.cls : 'novice', hat); g.heroFront = false; }
  }
  const me = $('#me');
  if (me) { const g = me.getContext('2d'); g.clearRect(0, 0, 72, 80); const h = gear().find(i => i.slot === 'hat'); drawHero(g, 36, 77, S.char, S.char.cls, h ? BASES.hat[h.base].look : null); }
}
const noticeBox = () => startNotice && S ? `<div class="notice-back"><div class="panel raid-modal" role="alertdialog" aria-modal="true"><p class="gold">${tr(L('Lembre de atualizar seu progresso.','Remember to update your progress.','Recuerda actualizar tu progreso.'))}</p>${btn('okStart', 'OK', 'class="main"')}</div></div>` : '';
function render() {
  const html = !S ? (landing ? viewLanding() : viewCreate()) : screen === 'run' ? viewRun() : header() + nav() + (msg ? `<div class="toast" role="status">${esc(msg)}</div>` : '') + views[screen]() + (screen === 'hero' ? views.altar() : '');
  if (S) { const m = gear().find(i => i.slot === 'mid'); S.char.mid = m ? m.base + 1 : 0; syncSigrun(); S.char.cos = sigLook(); S.char.val = setPieces(gear(), 'val') >= 4; S.char.aura = setPieces(gear(), 'div') >= 4 ? 1 : 0; }
  $('#app').innerHTML = html + lootBox() + noticeBox(); const loot = $('#loot'), stage = $('.stage'); if (loot && stage) stage.appendChild(loot); frame();
}

/* ---------- Ações ---------- */
function action(act) {
  const [a, b, c] = act.split(':');
  if (confirmKey !== act) confirmKey = '';
  const confirmed = () => { if (confirmKey === act) { confirmKey = ''; return true; } confirmKey = act; return false; };
  if (a === 'create') {
    if (draft.sex === null) { msg = T('needSex'); return; }
    if (!draft.name.trim()) { msg = T('needName'); return; }
    draft.name = draft.name.trim(); msg = ''; S = newState(false); resetMap(); log('born'); screen = 'town'; save();
  } else if (a === 'closeTalk') mp.talk = null;
    else if (a === 'dialogueNext') { dialogueRevealed = true; }
  else if (a === 'wild') fightWild(b);
  else if (a === 'cross') travelRealm(b);
  else if (a === 'mproom') mpRoomAct(b);
  else if (a === 'quest') { turnIn(); save(); }
  else if (a === 'forge') { const w = wares().find(x => x.slot === b); if (S.char.gold >= w.price) { S.char.gold -= w.price; const it = Object.assign({}, w.it, { uid: now().toString(36) + Math.random().toString(36).slice(2, 6) }); S.inv.push(it); log('item', itemName(it)); msg = T('bought'); save(); } }
  else if (a === 'enchant') { const w = gear().find(i => i.slot === 'weapon'); if (w && ELEMENTS[b] && S.char.gold >= enchantPrice(w) && (S.stones || {})[b] > 0 && confirmed()) { S.stones[b]--; S.char.gold -= enchantPrice(w); w.elem = b; log('enchant', itemName(w)); msg = T('enchanted', itemName(w)); save(); } }
  else if (a === 'travel') { /* Region travel requires walking to a portal. */ }
  else if (a === 'raidgo') { mp.talk = null; openRaid(); render(); }
  else if (a === 'go') { mp.path = []; mp.goal = null; mp.talk = null; screen = b; msg = ''; backupText = ''; }
  else if (a === 'attr' && freePoints() > 0) { S.char.attrs[b]++; log('attr', TX[b]); save(); }
  else if (a === 'respec') {
    if (!ATTRS.some(k => S.char.attrs[k])) msg = T('noPoints');
    else if (!S.runes) msg = T('noRune');
    else if (confirmed()) { S.runes--; ATTRS.forEach(k => S.char.attrs[k] = 0); msg = ''; log('respec'); save(); }
  }
  else if (a === 'class') {
    const need = S.char.cls === 'novice' ? RULES.classLevel : RULES.specLevel;
    if (CLASSES[b].from === S.char.cls && lv().level >= need && confirmed()) { S.char.cls = b; log('class', CLASSES[b].n); save(); }
  } else if (a === 'buy' && S.char.gold >= 15 && S.potions < 9) { S.char.gold -= 15; S.potions++; save(); }
  else if (a === 'equip') { bagSel = null; const it = S.inv.find(i => i.uid === b), pick = slotSel && (slotSel === 'acc2' ? 'acc' : slotSel) === it.slot && slotSel, at = Object.keys(S.equip).find(k => S.equip[k] === b);
    if (at) delete S.equip[at]; else { S.equip[pick || (it.slot === 'acc' && S.equip.acc && !S.equip.acc2 ? 'acc2' : it.slot)] = b; log('equip', itemName(it)); } save(); }
  else if (a === 'sell') { if (confirmed()) { const it = S.inv.find(i => i.uid === b); S.char.gold += sellPrice(it); log('sell', itemName(it)); S.inv = S.inv.filter(i => i !== it); save(); } }
  else if (a === 'habit' && !testMode && !habitPending) { const h = HABITS.find(x => x.id === b), v = habitGrant(S.habits, b, h.xp, now()); if (v) { const before = lv().level, d = dayKey(now()); (S.habits[d] = S.habits[d] || {})[b] = v; log('habit', h.n, v); refill(); afterXp(before); save(); habitPending = true; setTimeout(() => { habitPending = false; render(); }, 500); } }
  else if (a === 'enter') { msg = ''; enter(+b, +c); }
  else if (a === 'attack' || a === 'defend' || a === 'potion' || a === 'mpotion') play(a);
  else if (a === 'buymp') { if (S.char.gold >= 15 && !(S.manaPotions >= 9)) { S.char.gold -= 15; S.manaPotions = (S.manaPotions || 0) + 1; save(); } }
  else if (a === 'skill') play('skill', b);
  else if (a === 'target') selected = +b;
  else if (a === 'chest' && run.d.rooms[run.room] === 'chest') { const roll = Math.random(), pot = roll < 0.4 ? 'potions' : roll < 0.75 ? 'manaPotions' : null;
    if (pot) S[pot] = (S[pot] || 0) + 1; else drop('chest'); if (run.extra > 0) rollStone(STONE_SPECIAL_CHEST_CHANCE); const gold = chestGold(run.d.level); run.gold += gold; reveal = { gold, item: pot ? null : run.items[run.items.length - 1], pot }; roomCleared(); }
  else if (a === 'q') questAction(b, c, act.split(':')[3]);
  else if (a === 'pick') bagSel = b || null;
  else if (a === 'cat') bagCat = b;
  else if (a === 'sort') bagSort = b;
  else if (a === 'okloot') reveal = null;
  else if (a === 'okStart') startNotice = false;
  else if (a === 'slot') slotSel = slotSel === b ? null : b;
  else if (a === 'shrine' && run.d.rooms[run.room] === 'shrine') { run.gold += shrineGold(run.d.level); roomCleared(); }
  else if (a === 'retreat') finish('retreat');
  else if (a === 'leave') { run = null; screen = 'town'; msg = ''; mp.talk = null; }
  else if (a === 'backup') backup();
  else if (a === 'wipe') { if (confirmed()) { store.del(KEY); S = null; screen = 'town'; } }
  else if (a === 'sex') { draft.sex = +b; if (!HAIRS[+b].includes(draft.hair)) draft.hair = HAIRS[+b][0]; msg = ''; }
  else if (a === 'guide') guideStep = Math.max(0, Math.min(HOWTO.length - 1, guideStep + +b));
  else if (a === 'hc') draft.hairColor = (draft.hairColor + +b + HAIR_COLORS.length) % HAIR_COLORS.length;
  else if (a === 'hs') { const h = HAIRS[draft.sex || 0]; draft.hair = h[(h.indexOf(draft.hair) + +b + h.length) % h.length]; }
  else if (a === 'sk') draft.skin = (draft.skin + +b + SKINS.length) % SKINS.length;
  else if (a === 'begin') { landing = false; scrollTo(0, 0); }
  else if (a === 'testOn') { save(); testMode = true; setTimeout(() => { if (testMode && S.runes === undefined) { S.runes = 1; save(); render(); } }); const real = S.char; S = store.get(TKEY) || (draft = Object.assign({}, real), newState(true)); S.stones = Object.fromEntries(Object.keys(STONES).map(e => [e, 5])); resetMap(); screen = 'town'; save(); }
  else if (a === 'testOff') { save(); testMode = false; run = null; battle = null; S = store.get(KEY); resetMap(); screen = 'town'; }
  else if (a === 'testLv' && testMode) { let n = lv().level + 5; let x = 0; for (let i = 1; i < n; i++) x += xpToNext(i); S.testXp = x; setEnergy(RULES.energyMax); S.char.gold += 100; save(); }
}
async function backup() {
  const data = JSON.stringify(S), filename = 'yggdrasil-backup-' + dayKey(now()) + '.json';
  backupText = data; render();
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type:'application/json' })); a.download = filename; a.click();
}
async function onFile(el) {
  const file = el.files[0]; if (!file) return;
  const text = await file.text();
  if (el.id === 'csv') { const r = parseHevyCsv(text); if (!r || !Object.keys(r.workouts).length) msg = T('csvBad'); else addWorkouts(r.workouts); }
  else { try { const d = JSON.parse(text); if (!valid(d)) throw 0; S = d; testMode = false; resetMap(); msg = T('restored'); screen = 'conf'; save(); } catch (e) { msg = T('badFile'); } }
  render();
}

document.addEventListener('pointerdown', e => { if (e.target.id !== 'map') return; const r = e.target.getBoundingClientRect(), c = camera(); tapMap(c.x + (e.clientX - r.left - e.target.clientLeft) * WORLD.vw / e.target.clientWidth, c.y + (e.clientY - r.top - e.target.clientTop) * WORLD.vh / e.target.clientHeight); });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; action(b.dataset.act); if (!habitPending) render(); });
document.addEventListener('input', e => { const k = e.target.dataset.draft; if (!k) return; if (k === 'setlang') { S.char.lang = +e.target.value; save(); render(); return; } draft[k] = k === 'name' ? e.target.value : +e.target.value; if (k === 'lang') { msg = ''; render(); } });
document.addEventListener('change', e => { if (e.target.type === 'file') onFile(e.target); });
document.addEventListener('keydown', e => { if (e.altKey && e.code === 'KeyQ' && S && screen !== 'run') { e.preventDefault(); screen = 'bag'; render(); return; } if (battle && screen === 'run') { if (e.key === 'a') { play('attack'); render(); } if (e.key === 'd') { play('defend'); render(); } } });

S = store.get(KEY); if (S && !valid(S)) S = null;
if (S) { syncSigrun(); resetMap(); screen = 'hero'; startNotice = true; }   // ao carregar: tela de herói, com lembrete dos treinos
render(); setInterval(() => { if (!document.hidden) frame(); }, 33);
if (location.protocol === "file:") window.__cam = camera;

// Fullscreen must be requested synchronously in a user gesture.
document.addEventListener('click', function(e) {
  const button = e.target.closest && e.target.closest('[data-fullscreen]');
  if (!button) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (document.fullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  } else if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(() => {
      button.title = 'Tela cheia indisponível neste navegador';
    });
  }
}, true);
document.addEventListener('fullscreenchange', function() {
  document.documentElement.classList.toggle('game-fullscreen', !!document.fullscreenElement);
  const b = document.querySelector('[data-fullscreen]');
  if (b) { b.textContent = document.fullscreenElement ? '⤢' : '⛶'; b.title = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; }
});

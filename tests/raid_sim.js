// Vitórias na raid por tamanho do grupo: defendendo nos avisos x ignorando
const fs = require('fs'), vm = require('vm');
const read = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8');
const party = read('party.js'), cut = (a, b) => party.slice(party.indexOf(a), party.indexOf(b));
const ctx = { Math, Date, console, process }; vm.createContext(ctx);
vm.runInContext(['rules.js', 'data.js', 'combat.js'].map(read).join('\n') + `
let GRP, WEEK = 0; const now = () => Date.now(), tr = x => x[0], sync = () => {}, endFight = (F, r) => { F.phase = r; F.battle = null; }, send = () => {}, nextRoom = () => {}, partyFx = () => null, COSMETICS = [];
${read('raid.js').replace('const RAID_NOVICE', 'let RAID_NOVICE').replace('const raidNow = () => RAIDS[raidWeek() % RAIDS.length];', 'const raidNow = () => RAIDS[WEEK];')}
${cut('const waiting', '/* Cada jogador')}
function run(n, level, smart, cls = 'novice') {
  const us = Array.from({ length:n }, (_, k) => Object.assign(heroUnit({ name:'h', cls, level, attrs:{ str:level * 2, agi:0, vit:level, int:0, dex:0, luk:0 }, gear:['weapon','armor','boot','cape'].map(sl => makeItem(level, 2, sl, Math.random, 'novice')) }), { pid:'p' + k, level }));
  const b = new Battle(us, [raidFoe(us)]); b.round = 1; GRP = { host:true }; const F = { raid:true, battle:b, acts:{}, phase:'fight', st:{ turn:0, phase:1 }, units:us };
  let t = 0;
  while (F.phase === 'fight' && t++ < 90) {
    b.alive(b.party).forEach(u => { const def = smart && (F.st.warn === 'smash' || F.st.mark === u.pid), add = b.foes[1] && b.foes[1].hp > 0 ? 1 : 0;
      F.acts[u.pid] = def ? { type:'defend' } : u.hp < u.maxHp * 0.5 && smart && (u.used || 0) < 3 ? (u.used = (u.used || 0) + 1, { type:'potion' }) : { type:'attack', target:add }; });
    tryRound(F);
  }
  return [F.phase === 'win', t];
}
const rate = (n, l, c) => { let o = 0; for (WEEK = 0; WEEK < 4; WEEK++) { let w = 0; for (let i = 0; i < 100; i++) w += run(n, l, true, c)[0]; o += w / 4; } return Math.round(o); };
globalThis.report = (tag) => console.log(tag, [1,2,3,5,8].map(n => n + 'j nov ' + [3,6,9].map(l => rate(n,l)).join('/') + ' classe ' + [12,25].map(l => rate(n,l,'sword')).join('/')).join(' | '));
if (process.env.S) { const [a, b] = JSON.parse(process.env.S); Object.assign(RAID_SCALE, a); RAID_NOVICE = b; }
report(process.env.S || 'atual');
`, ctx);

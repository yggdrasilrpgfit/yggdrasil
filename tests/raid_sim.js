// Vitórias na raid por tamanho do grupo: defendendo nos avisos x ignorando
const fs = require('fs'), vm = require('vm');
const read = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8');
const party = read('party.js'), cut = (a, b) => party.slice(party.indexOf(a), party.indexOf(b));
const ctx = { Math, Date, console }; vm.createContext(ctx);
vm.runInContext(['rules.js', 'data.js', 'combat.js'].map(read).join('\n') + `
let GRP, WEEK = 0; const now = () => Date.now(), tr = x => x[0], sync = () => {}, endFight = (F, r) => { F.phase = r; F.battle = null; }, send = () => {}, nextRoom = () => {}, partyFx = () => null, COSMETICS = [];
${read('raid.js').replace('const raidNow = () => RAIDS[raidWeek() % RAIDS.length];', 'const raidNow = () => RAIDS[WEEK];')}
${cut('const waiting', '/* Cada jogador')}
function run(n, level, smart) {
  const us = Array.from({ length:n }, (_, k) => Object.assign(heroUnit({ name:'h', cls:'novice', level, attrs:{ str:level * 2, agi:0, vit:level, int:0, dex:0, luk:0 }, gear:[] }), { pid:'p' + k, level }));
  const b = new Battle(us, [raidFoe(us)]); b.round = 1; GRP = { host:true }; const F = { raid:true, battle:b, acts:{}, phase:'fight', st:{ turn:0, phase:1 }, units:us };
  let t = 0;
  while (F.phase === 'fight' && t++ < 90) {
    b.alive(b.party).forEach(u => { const def = smart && (F.st.warn === 'smash' || F.st.mark === u.pid), add = b.foes[1] && b.foes[1].hp > 0 ? 1 : 0;
      F.acts[u.pid] = def ? { type:'defend' } : u.hp < u.maxHp * 0.35 && smart && !u.used ? (u.used = 1, { type:'potion' }) : { type:'attack', target:add }; });
    tryRound(F);
  }
  return [F.phase === 'win', t];
}
for (WEEK = 0; WEEK < 4; WEEK++) console.log(RAIDS[WEEK].key, [1, 2, 3, 5, 8].map(n => { const res = [true, false].map(s => { let w = 0, t = 0; for (let i = 0; i < 300; i++) { const r = run(n, 15, s); w += r[0]; t += r[1]; } return Math.round(w / 3) + '% (' + Math.round(t / 300) + 't)'; }); return n + 'j defende ' + res[0] + ' ignora ' + res[1]; }).join(' | '));
`, ctx);

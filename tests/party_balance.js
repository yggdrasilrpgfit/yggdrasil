// Taxa de vitória por tamanho do grupo (só ataques, contra o jogo solo)
const fs = require('fs'), vm = require('vm');
const read = f => fs.readFileSync(__dirname + '/../src/' + f, 'utf8');
const party = read('party.js'), cut = (a, b) => party.slice(party.indexOf(a), party.indexOf(b));
const ctx = { Math, Date, console }; vm.createContext(ctx);
vm.runInContext(['rules.js', 'data.js', 'combat.js'].map(read).join('\n') + `
let GRP; const partyFx = () => null, tr = x => x, sync = () => {}, send = () => {}, nextRoom = () => {};
${cut('function groupFoes', 'function startDungeon')}
${cut('const waiting', '/* Cada jogador')}
const mu = monsterUnit; monsterUnit = (k, l) => { const f = mu(k, l); f.atk *= 1.14; f.matk *= 1.14; f.maxHp = f.hp = Math.round(f.hp * 1.14); return f; };
function rate(level, d, n, runs = 1500) {
  let wins = 0;
  for (let i = 0; i < runs; i++) {
    const us = Array.from({ length:n }, (_, k) => Object.assign(heroUnit({ name:'h' + k, cls:'novice', level, attrs:{ str:level * 2, agi:0, vit:level, int:0, dex:0, luk:0 }, gear:[] }), { pid:'p' + k }));
    let ok = true;
    for (const r of d.rooms.filter(Array.isArray)) {
      const b = new Battle(us, groupFoes(r, d.level, n)); us.forEach(u => { if (u.hp <= 0) u.hp = Math.round(u.maxHp * 0.25); u.st = {}; });
      for (let t = 0; t < 80 && !b.checkEnd(); t++) {
        GRP = { host:true, battle:b, acts:{}, phase:'fight', room:0, dg:0, players:{}, units:us };
        b.alive(b.party).forEach(u => GRP.acts[u.pid] = { type:'attack', target:b.foes.findIndex(f => f.hp > 0) });
        b.result = b.checkEnd(); const res = b.result; if (res) break;
        GRP.battle = b; const saved = DUNGEONS[0]; round(b);
      }
      if (b.checkEnd() !== 'win') { ok = false; break; }
    }
    if (ok) wins++;
  }
  return Math.round(wins / runs * 100);
}
function round(b) { const keep = b.checkEnd; tryRound(); }
for (const [i, lv] of [[0, 3], [1, 9]]) console.log('dungeon', i, 'nv', lv, [1, 2, 3, 4, 5, 8].map(n => n + 'j ' + rate(lv, DUNGEONS[i], n) + '%').join('  '));
`, ctx);

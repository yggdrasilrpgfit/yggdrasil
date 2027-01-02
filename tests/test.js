// Testes das regras. Uso: node tests/test.js
const assert = require('assert'), A = require('./load')();
const H = 3600000, mk = (iso, min = 60) => ({ start: new Date(iso).getTime(), end: new Date(iso).getTime() + min * 60000, src:'hevy' });
const created = new Date('2026-12-29T10:00').getTime(), now = new Date('2027-02-01T10:00').getTime();
const xp = w => A.rewardedWorkouts(w, created, now).reduce((a, x) => a + x.xp, 0);

assert.equal(xp({ a: mk('2026-12-29T18:00', 29) }), 0, 'menos de 30 min não conta');
assert.equal(xp({ a: mk('2026-12-29T18:00', 40) }), xp({ a: mk('2026-12-29T18:00', 120) }), 'duração não muda a EXP');
assert.equal(xp({ a: mk('2026-12-29T08:00'), b: mk('2026-12-29T18:00') }), 100, 'um por dia');
assert.equal(xp({ a: mk('2026-12-20T18:00') }), 0, 'treino anterior à semana de criação');
assert.equal(xp({ a: mk('2027-03-01T18:00') }), 0, 'treino no futuro');
const week = {}; for (let d = 0; d < 7; d++) week['w' + d] = mk(`2027-01-${String(4 + d).padStart(2, '0')}T18:00`);
assert.equal(xp(week), A.RULES.gymXp.reduce((a, b) => a + b), 'retornos decrescentes');

const sum = n => { let t = 0; for (let i = 1; i < n; i++) t += A.xpToNext(i); return t; };
assert(sum(10) <= 880, '5x por semana chega ao 10 em 2 semanas');
assert(sum(20) <= 300 * 11, '3x por semana chega ao 20 em 11 semanas');

const habits = {}; let week1 = 0;
for (let d = 4; d <= 10; d++) { const t = new Date(`2027-01-${String(d).padStart(2,'0')}T12:00`).getTime(), k = A.dayKey(t); habits[k] = {};
  for (const h of A.HABITS) { const v = A.habitGrant(habits, h.id, h.xp, t); if (v) habits[k][h.id] = v; week1 += v;
    } assert(Object.values(habits[k]).reduce((a, b) => a + b, 0) === 125); }
assert.equal(week1, 875, 'hábitos sem teto');

const csv = '"title","start_time","end_time","exercise_title"\n"A, B","29 Dec 2026, 15:32","29 Dec 2026, 17:10","Squat"\n"A, B","29 Dec 2026, 15:32","29 Dec 2026, 17:10","Press"\n';
assert.equal(Object.keys(A.parseHevyCsv(csv).workouts).length, 1, 'CSV: uma linha por série vira um treino');
assert.equal(A.parseHevyCsv('a,b\n1,2'), null);
for (const [src, t] of Object.entries(A.LOOT)) {
  assert(Math.abs(t.reduce((a, b) => a + b) - 100) < 1e-9, src + ' soma 100');
  const n = 200000, c = [0,0,0,0,0,0]; for (let i = 0; i < n; i++) c[A.rollRarity(0, src, () => (i + 0.5) / n)]++;
  t.forEach((p, r) => assert(Math.abs(c[r] / n * 100 - p) < 0.01, src + ' raridade ' + r));
}
// itens sempre da própria classe (chapéu livre)
for (const cls of ['novice','sword','mage','archer','thief','acolyte']) for (let i = 0; i < 3000; i++) {
  const it = A.makeItem(10, i % 6, undefined, Math.random, cls), b = A.BASES[it.slot][it.base];
  if (['weapon','armor','acc'].includes(it.slot)) assert.equal(b.cls, cls === 'novice' ? undefined : cls, cls + ' ' + it.slot);
  if (it.elem) assert(it.slot === 'weapon' && it.rarity >= 1 && A.ELEMENTS[it.elem]);
}
// elemento da arma vale no ataque básico
const hit = elem => { const u = A.heroUnit({ name:'t', cls:'sword', level:10, attrs:Object.fromEntries(A.ATTRS.map(k => [k, 0])), gear: elem ? [{ slot:'weapon', st:{}, elem }] : [] });
  u.crit = 0; const f = A.monsterUnit('thorn', 10); const bt = new A.Battle([u], [f], () => 0.5); return bt.strike(u, f, { pow:1, kind:'phys', sure:true }); };
assert(hit('fire') > hit() * 1.4 && hit('bolt') < hit() * 0.7, 'fraqueza e resistência');
console.log('Todos os testes passaram.');
console.log('Semanas até o nível 10 / 20 / 30 (só academia):');
const G = [0, 100, 200, 300, 380, 440];
for (const d of [2, 3, 4, 5]) console.log(`  ${d}x:`, [10, 20, 30].map(n => Math.ceil(sum(n) / G[d])).join(' / '), '| nível em 1 ano:', A.levelFromXp(G[d] * 52).level);

// buffs: todos aplicam o efeito e os de defesa reduzem o dano
for (const [cls, C] of Object.entries(A.CLASSES)) for (const sk of C.skills.filter(s => s.kind === 'buff')) {
  const u = A.heroUnit({ name:'t', cls, level:30, attrs:Object.fromEntries(A.ATTRS.map(k => [k, 10])), gear:[] });
  const bt = new A.Battle([u], [A.monsterUnit('thorn', 10)], () => 0.5); u.sp = 99;
  if (bt.act(u, { type:'skill', skill:sk, target:bt.foes[0] }) === false || !u.st[sk.st[0]] || (sk.also && !u.st[sk.also[0]])) { console.log('FALHOU buff', sk.id); process.exitCode = 1; }
}

// todos os slots geram itens válidos
for (const slot of ['weapon','hat','mid','armor','cape','glove','boot','acc']) for (const cls of ['novice','sword','mage']) {
  const it = A.makeItem(10, 3, slot, Math.random, cls);
  if (!it || !Object.keys(it.st).length) { console.log('FALHOU item', slot, cls); process.exitCode = 1; }
}

// Um "robô" joga cada dungeon com cada classe e mede a taxa de vitória.
const A = require('./load')();
const PLAN = { novice:['str','vit','agi'], sword:['str','vit','dex'], mage:['int','int','vit'], archer:['dex','dex','agi'], thief:['agi','str','luk'], acolyte:['int','vit','int'] };
function hero(cls, level, rarity = 0, elem, seed = 1) {
  const attrs = Object.fromEntries(A.ATTRS.map(k => [k, 0]));
  const base = A.CLASSES[cls].from && A.CLASSES[cls].from !== 'novice' ? A.CLASSES[cls].from : cls;
  for (let i = 0; i < 3 * (level - 1); i++) attrs[PLAN[base][i % 3]]++;
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return { name:'bot', cls, level, attrs, gear:['weapon','armor','hat'].map(x => A.makeItem(Math.max(1, level - 2), rarity, x, r, base === 'novice' ? 'novice' : base)).map(it => Object.assign(it, { elem })) };
}
function run(h, d, extra = 0) {
  const u = A.heroUnit(h); let potions = 2;
  for (const room of d.rooms) {
    if (room === 'shrine') { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.4); u.sp = u.maxSp; continue; }
    if (room === 'chest') continue;
    u.st = {}; u.cds = {}; u.taunt = 0;
    const b = new A.Battle([u], room.map(k => A.monsterUnit(k, d.level + extra)));
    let me, n = 0;
    while ((me = b.next()) && n++ < 200) {
      const foes = b.alive(b.foes), tg = foes.slice().sort((a, c) => a.hp - c.hp)[0];
      const ok = me.skills.filter(s => b.canUse(me, s));
      const charging = foes.find(f => f.charging);
      const heal = ok.find(s => s.kind === 'heal');
      const inter = ok.find(s => s.interrupt);
      let act;
      if (me.hp < me.maxHp * 0.4 && heal) act = { type:'skill', skill:heal };
      else if (me.hp < me.maxHp * 0.35 && potions) { potions--; act = { type:'potion' }; }
      else if (charging && inter) act = { type:'skill', skill:inter, target:charging };
      else if (charging) act = { type:'defend' };
      else {
        const off = ok.filter(s => s.kind === 'phys' || s.kind === 'mag').filter(s => s.tg !== 'all' || foes.length > 1)
          .sort((a, c) => c.pow * c.hits * (c.tg === 'all' ? foes.length : 1) - a.pow * a.hits * (a.tg === 'all' ? foes.length : 1))[0];
        act = off ? { type:'skill', skill:off, target:tg } : { type:'attack', target:tg };
      }
      b.act(me, act);
      b.events = [];
    }
    if (b.result !== 'win') { if (process.env.DBG) console.log(room.join(), b.result, n, Math.round(u.hp), u.sp, b.foes.map(f => f.hp + ' ' + f.charging + ' ' + f.intent)); return false; }
  }
  return true;
}
function rate(cls, level, d, rar) { let w = 0; for (let i = 0; i < 200; i++) w += run(hero(cls, level, rar, undefined, 1 + i * 977), d); return Math.round(w / 2); }
if (require.main === module) {
  const by = id => A.DUNGEONS.find(d => d.id === id), roots = by('roots'), barrow = by('barrow'), pass = by('pass'), gnaw = by('gnaw'), thorns = by('thorns');
  for (const c of ['sword','mage','archer','thief','acolyte']) console.log('thorns', c.padEnd(8), 'L13', rate(c, 13, thorns, 1), 'L16', rate(c, 16, thorns, 1));
  for (const c of ['novice']) console.log('gnaw', c, 'L4', rate(c, 4, gnaw, 0), 'L7', rate(c, 7, gnaw, 0));
  console.log('roots L1  novice', rate('novice', 1, roots, 0), '| L3', rate('novice', 3, roots, 0));
  for (const c of ['sword','mage','archer','thief','acolyte'])
    console.log(c.padEnd(8), 'barrow L10', rate(c, 10, barrow, 1), 'L13', rate(c, 13, barrow, 1), '| pass L20', rate(c, 20, pass, 2), 'L23', rate(c, 23, pass, 2));
  for (const c of Object.keys(A.CLASSES).filter(k => A.CLASSES[k].from && A.CLASSES[k].from !== 'novice'))
    console.log(c.padEnd(10), 'pass L21', rate(c, 21, pass, 2));
}
module.exports = { run, hero, A };

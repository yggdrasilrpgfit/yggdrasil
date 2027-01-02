// MOTOR DE COMBATE por turnos. "party" é uma lista: pronto para o co-op.
function heroUnit(hero) {
  const a = Object.assign({}, hero.attrs), lv = hero.level, c = CLASSES[hero.cls];
  const bonus = { atk:0, matk:0, def:0, hp:0 }, perks = {};
  for (const it of hero.gear) { if (it.perk) perks[it.perk] = 1; for (const k in it.st) { if (k in a) a[k] += it.st[k]; else bonus[k] += it.st[k]; } }
  const base = c.from && c.from !== 'novice' ? c.from : hero.cls;
  const main = CLASSES[base].main;
  const phys = main === 'dex' ? a.dex * 1.6 + a.str * 0.4 : main === 'agi' ? a.agi * 0.8 + a.str * 1.0 + a.dex * 0.3 : a.str * 1.6 + a.dex * 0.4;
  const hp = Math.round(70 + 11 * lv + 8 * a.vit + (CLASSES[base].hp || 0) + (base !== hero.cls ? c.hp : 0) + bonus.hp);
  const sp = Math.round(24 + 2 * lv + 2 * a.int + (base === 'mage' ? 20 : 0));
  const unit = { side:'p', name:hero.name, cls:hero.cls, base, level:lv, hp, maxHp:hp, sp, maxSp:sp, attrs:a,
    atk: Math.round(9 + 1.4 * lv + phys + bonus.atk), matk: Math.round(9 + 1.4 * lv + 1.8 * a.int + bonus.matk),
    def: Math.round(2 + a.vit * 0.8 + lv * 0.4 + bonus.def), mdef: Math.round(2 + a.int * 0.5 + a.vit * 0.4 + lv * 0.4 + bonus.def * 0.5),
    acc: 90 + a.dex, flee: Math.round(3 + a.agi * 0.8), crit: Math.min(50, Math.round(4 + a.luk * 0.8)), critDmg: 1.5 + a.luk * 0.006,
    init: 10 + a.agi + a.dex * 0.3, res: Math.min(60, Math.round(a.vit * 0.5 + a.luk * 0.5)),
    elem: (hero.gear.find(i => i.slot === 'weapon') || {}).elem, st:{}, cds:{}, perks, skills: base === hero.cls ? c.skills : CLASSES[base].skills.concat(c.skills) };
  for (const id in SETS) {
    const b = SETS[id].bonus[setBonus(setPieces(hero.gear, id))] || {};
    for (const [k, keys] of [['hp', ['hp', 'maxHp']], ['atk', ['atk', 'matk']], ['def', ['def', 'mdef']]]) if (b[k]) keys.forEach(q => unit[q] = Math.round(unit[q] * (1 + b[k])));
  }
  return unit;
}
function monsterUnit(key, lv) {
  const m = MONSTERS[key], hp = Math.round((34 + 16 * lv + 0.2 * lv * lv) * m.hp);
  return { side:'e', key, name:m.n, level:lv, hp, maxHp:hp, atk: Math.round((6 + 3.15 * lv) * m.atk), matk: Math.round((6 + 3.15 * lv) * m.atk), def: Math.round(1 + lv * 0.7), mdef: Math.round(1 + lv * 1.1),
    acc:90, flee: (m.flee || 3) + Math.round(lv * 0.3), crit:5, critDmg:1.5, init: 9 + lv * 0.6, res:10, weak:m.weak, resist:m.resist, boss:m.boss, st:{}, moves:m.moves, turn:0, intent:null };
}
class Battle {
  constructor(party, foes, rnd = Math.random) {
    this.party = party; this.foes = foes; this.rnd = rnd; this.queue = []; this.round = 0; this.events = []; this.result = null;
    foes.forEach(f => this.plan(f));
  }
  alive(list) { return list.filter(u => u.hp > 0); }
  emit(type, o) { this.events.push(Object.assign({ type }, o)); }
  plan(f) { f.intent = f.charging ? 'smash' : f.moves[f.turn % f.moves.length]; if (!f.charging && this.rnd() < 0.25) f.intent = f.moves[Math.floor(this.rnd() * f.moves.length)]; }
  checkEnd() {
    if (!this.alive(this.foes).length) this.result = 'win';
    else if (!this.alive(this.party).length) this.result = 'lose';
    return this.result;
  }
  // avança até a vez de um herói (retorna ele) ou o fim do combate (null)
  next() {
    while (!this.checkEnd()) {
      if (!this.queue.length) {
        this.round++;
        this.queue = this.alive(this.party.concat(this.foes)).map(u => [u, u.init * (0.8 + this.rnd() * 0.4)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
      }
      const u = this.queue.shift();
      if (u.hp <= 0) continue;
      delete u.st.guard;
      const stunned = !!u.st.stun;
      this.tick(u);
      if (u.hp <= 0) continue;
      if (stunned) { this.emit('stunned', { u }); if (u.side === 'e') { u.charging = false; u.turn++; this.plan(u); } continue; }
      if (u.side === 'p') {
        u.sp = Math.min(u.maxSp, u.sp + (u.base === 'mage' ? 6 : 3) + (u.perks.focus ? 3 : 0));
        if (u.base === 'acolyte') this.heal(u, u.maxHp * 0.02);
        for (const k in u.cds) if (u.cds[k] > 0) u.cds[k]--;
        return u;
      }
      this.enemyTurn(u);
    }
    return null;
  }
  tick(u) {
    for (const [k, s] of Object.entries(u.st)) {
      const rate = { burn:0.06, poison:0.05, bleed:0.05 }[k];
      if (rate) { const d = Math.max(1, Math.round(u.maxHp * rate * (u.boss ? 0.5 : 1))); u.hp = Math.max(0, u.hp - d); this.emit('dmg', { u, v:d, fx:k }); }
      if (--s.turns <= 0) delete u.st[k];
    }
  }
  heal(u, v) { v = Math.round(Math.min(v, u.maxHp - u.hp)); if (v > 0 && u.hp > 0) { u.hp += v; this.emit('heal', { u, v }); } }
  addStatus(u, key, turns, val) { u.st[key] = { turns, val }; this.emit('status', { u, key }); }
  strike(src, tg, o) {
    const mag = o.kind === 'mag';
    if (!o.sure && !mag) {
      const chance = Math.max(55, Math.min(98, src.acc - tg.flee - (tg.st.evade ? tg.st.evade.val : 0)));
      if (this.rnd() * 100 >= chance) { this.emit('miss', { u:tg }); if (tg.base === 'thief') tg.sp = Math.min(tg.maxSp, tg.sp + 4); return 0; }
    }
    let power = mag || o.scale === 'int' ? src.matk : src.atk;
    let d = power * (o.pow || 1) * (0.9 + this.rnd() * 0.2);
    if (src.st.atkup) d *= 1 + src.st.atkup.val;
    if (src.st.atkdown) d *= 1 - src.st.atkdown.val;
    let def = mag ? tg.mdef : tg.def;
    if (tg.st.defdown) def *= 1 - tg.st.defdown.val;
    if (tg.st.defup) def *= 1 + tg.st.defup.val;
    d *= 60 / (60 + def * 1.5);
    const crit = this.rnd() * 100 < src.crit + (o.crit || 0);
    if (crit) { d *= src.critDmg; if (src.base === 'thief') src.sp = Math.min(src.maxSp, src.sp + 4); }
    let weak = 0;
    const elem = o.elem || src.elem; // habilidade sem elemento próprio usa o da arma
    if (elem && tg.weak === elem) { d *= 1.5; weak = 1; }
    if (elem && tg.resist === elem) { d *= 0.6; weak = -1; }
      if (elem && !tg.weak && !tg.resist || elem && tg.weak !== elem && tg.resist !== elem) d *= 1.1;
    if (tg.st.mark) d *= src.base === 'archer' ? 1.45 : 1.2;
    if (o.exec && tg.hp < tg.maxHp * 0.4) d *= o.exec;
    if (o.wild) d *= 0.4 + this.rnd() * 1.6;
    if (tg.st.guard) d *= 0.4;
    d = Math.max(1, Math.round(d));
    if (tg.st.shield) { const ab = Math.min(d, tg.st.shield.val); tg.st.shield.val -= ab; d -= ab; if (tg.st.shield.val <= 0) delete tg.st.shield; }
    tg.hp = Math.max(0, tg.hp - d);
    this.emit('dmg', { u:tg, v:d, crit, weak, fx:elem || 'hit', src });
    if (tg.base === 'sword') tg.sp = Math.min(tg.maxSp, tg.sp + 4);
    if (src.perks && src.perks.leech) this.heal(src, d * 0.08);
    if (tg.perks && tg.perks.thorns && d > 0) { src.hp = Math.max(0, src.hp - Math.round(d * 0.15)); }
    return d;
  }
  canUse(u, sk) { return u.sp >= sk.cost && !(u.cds[sk.id] > 0); }
  // action = {type:'attack'|'defend'|'skill'|'potion', target, skill}
  act(u, a) {
    this.emit('act', { u, a });
    let tg = a.target && a.target.hp > 0 ? a.target : this.alive(this.foes)[0];
    if (a.type === 'attack') this.strike(u, tg, { pow:1, kind: u.base === 'mage' ? 'mag' : 'phys' });
    else if (a.type === 'defend') { u.st.guard = { turns:9 }; u.sp = Math.min(u.maxSp, u.sp + (u.base === 'mage' ? 14 : 8)); this.emit('status', { u, key:'guard' }); }
    else if (a.type === 'potion') this.heal(u, u.maxHp * 0.4);
    else if (a.type === 'mpotion') u.sp = Math.min(u.maxSp, u.sp + Math.round(u.maxSp * 0.4));
    else {
      const sk = a.skill;
      if (!this.canUse(u, sk)) return false;
      u.sp -= sk.cost; if (sk.cd) u.cds[sk.id] = sk.cd + 1;
      const allyTg = a.target && a.target.side === 'p' ? a.target : u;
      const targets = sk.tg === 'all' ? this.alive(this.foes) : sk.tg === 'allies' ? this.alive(this.party) : sk.tg === 'self' ? [u] : sk.tg === 'ally' ? [allyTg] : [tg];
      for (const t of targets) {
        if (sk.kind === 'heal') { this.heal(t, u.matk * sk.pow * 1.4); continue; }
        if (sk.kind === 'buff') { for (const [k, turns, , val] of [sk.st, sk.also].filter(Boolean)) this.addStatus(t, k, turns + 1, k === 'shield' ? Math.round(t.maxHp * val) : val); continue; }
        let dealt = 0;
        for (let i = 0; i < sk.hits && t.hp > 0; i++) dealt += this.strike(u, t, sk);
        if (sk.drain) this.heal(u, dealt * sk.drain);
        if (dealt > 0 && t.hp > 0) {
          if (sk.interrupt && t.charging) { t.charging = false; t.turn++; this.plan(t); this.emit('interrupt', { u:t }); }
          if (sk.st) { const [k, turns, ch, val] = sk.st; if (this.rnd() < (t.boss && k === 'stun' ? ch * 0.4 : ch)) this.addStatus(t, k, turns, val); }
        }
      }
      if (sk.taunt) u.taunt = 3;
      if (sk.recoil) u.hp = Math.max(1, u.hp - Math.round(u.maxHp * sk.recoil));
    }
    if (u.taunt) u.taunt--;
    this.checkEnd();
    return true;
  }
  enemyTurn(f) {
    const heroes = this.alive(this.party);
    const tg = heroes.find(h => h.taunt > 0) || heroes[Math.floor(this.rnd() * heroes.length)];
    const move = f.intent;
    this.emit('act', { u:f, a:{ type:move } });
    if (move === 'charge') f.charging = true;
    else if (move === 'smash') { f.charging = false; heroes.forEach(h => this.strike(f, h, { pow:2.2, sure:true })); }
    else if (move === 'bite') { this.strike(f, tg, { pow:1.1 }) && tg.hp > 0 && this.rnd() * 100 > tg.res && this.addStatus(tg, 'bleed', 2); }
    else if (move === 'roots') { this.strike(f, tg, { pow:0.6, kind:'mag' }); if (tg.hp > 0 && this.rnd() * 100 > tg.res) this.addStatus(tg, 'stun', 1, 0); }
    else if (move === 'ward') this.addStatus(f, 'shield', 3, Math.round(f.maxHp * 0.12));
    else if (move === 'curse') { this.strike(f, tg, { pow:0.8, kind:'mag' }); if (tg.hp > 0 && this.rnd() * 100 > tg.res) this.addStatus(tg, 'atkdown', 2, 0.25); }
    else if (move === 'roar') this.addStatus(f, 'atkup', 3, 0.3);
    else this.strike(f, tg, { pow:1 });
    f.turn++; this.plan(f);
  }
}

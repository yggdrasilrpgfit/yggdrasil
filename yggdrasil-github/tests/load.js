const fs = require('fs'), vm = require('vm'), path = require('path');
module.exports = () => {
  const ctx = { Math, Date, console };
  vm.createContext(ctx);
  const src = ['rules.js', 'data.js', 'combat.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n');
  vm.runInContext(src + '\nthis.api={RULES,xpToNext,levelFromXp,weekStart,dayKey,rewardedWorkouts,habitGrant,habitWeekXp,totalXp,parseHevyCsv,CLASSES,MONSTERS,DUNGEONS,BASES,ELEMENTS,sellPrice,roomGold,enchantPrice,HABITS,ATTRS,makeItem,rollRarity,LOOT,heroUnit,monsterUnit,Battle}', ctx);
  return ctx.api;
};

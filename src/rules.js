// REGRAS DE PROGRESSÃO — mude os números aqui e rode: python3 build.py
const RULES = {
  gymXp: [100, 100, 100, 80, 60, 40, 20],   // 1º ao 7º treino da semana
  minMinutes: 30,
  habitDayCap: 30, habitWeekCap: 120,        // academia tem prioridade
  classLevel: 10, specLevel: 20, pointsPerLevel: 3,
  energyMax: 80, energyPerHour: 3, energyPerWorkout: 20,
};
const xpToNext = n => Math.round(47 + 8.5 * n + 0.2 * n * n);
function levelFromXp(xp) {
  let level = 1;
  while (xp >= xpToNext(level)) { xp -= xpToNext(level); level++; }
  return { level, into: xp, need: xpToNext(level) };
}
const pad = n => String(n).padStart(2, '0');
function dayKey(ms) { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function weekStart(ms) { const d = new Date(ms); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
const weekKey = ms => dayKey(weekStart(ms));

// EXP de treino é sempre recalculada a partir da lista de treinos:
// importar de novo, editar ou apagar um treino nunca duplica EXP.
function rewardedWorkouts(workouts, createdAt, now) {
  const min = weekStart(createdAt), days = {}, weeks = {}, out = [];
  Object.values(workouts).filter(w =>
    w.start >= min && w.start <= now + 300000 && w.end - w.start >= RULES.minMinutes * 60000
  ).sort((a, b) => a.start - b.start).forEach(w => {
    const d = dayKey(w.start), k = weekKey(w.start);
    if (days[d]) return;
    days[d] = 1;
    const i = weeks[k] = (weeks[k] || 0) + 1;
    out.push({ day: d, week: k, n: i, xp: RULES.gymXp[i - 1] || 0, start: w.start });
  });
  return out;
}
const habitSum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
function habitWeekXp(habits, ms) {
  const k = weekKey(ms);
  return Object.entries(habits).filter(([d]) => weekKey(new Date(d + 'T12:00').getTime()) === k)
    .reduce((a, [, v]) => a + habitSum(v), 0);
}
function habitGrant(habits, id, value, now) {
  const day = habits[dayKey(now)] || {};
  if (day[id] !== undefined) return 0;
  return Math.max(0, Math.min(value, RULES.habitDayCap - habitSum(day), RULES.habitWeekCap - habitWeekXp(habits, now)));
}
function totalXp(state, now) {
  return rewardedWorkouts(state.workouts, state.since ?? state.created, now).reduce((a, w) => a + w.xp, 0)
    + Object.values(state.habits).reduce((a, v) => a + habitSum(v), 0);
}
function energyNow(e, now) {
  return Math.min(RULES.energyMax, e.value + Math.max(0, now - e.at) / 3600000 * RULES.energyPerHour);
}

const MONTHS = { jan:0, ene:0, feb:1, fev:1, mar:2, apr:3, abr:3, may:4, mai:4, jun:5, jul:6, aug:7, ago:7, sep:8, set:8, oct:9, out:9, nov:10, dec:11, dez:11, dic:11 };
function parseDate(s) {
  s = String(s || '').trim();
  const m = s.match(/^(\d{1,2})\s+(?:de\s+)?([A-Za-zç]{3})[A-Za-zç.]*\s+(?:de\s+)?(\d{4}),?\s+(\d{1,2}):(\d{2})/);
  if (m) { const mo = MONTHS[m[2].toLowerCase()]; return mo === undefined ? NaN : new Date(+m[3], mo, +m[1], +m[4], +m[5]).getTime(); }
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(s.replace(' ', 'T')).getTime() : NaN;
}
function csvRows(text) {
  const rows = []; let row = [], cell = '', q = false;
  const sep = text.split('\n')[0].includes(';') ? ';' : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
// CSV do Hevy: uma linha por série; agrupamos por horário de início.
function parseHevyCsv(text) {
  const rows = csvRows(text.replace(/^\uFEFF/, ''));
  const head = (rows.shift() || []).map(h => h.trim().toLowerCase());
  const s = head.indexOf('start_time'), e = head.indexOf('end_time');
  if (s < 0 || e < 0) return null;
  const out = {}; let bad = 0;
  for (const r of rows) {
    if (r.length < 2) continue;
    const start = parseDate(r[s]), end = parseDate(r[e]);
    if (isNaN(start) || isNaN(end)) { bad++; continue; }
    out['csv-' + start] = { start, end, src: 'csv' };
  }
  return { workouts: out, bad };
}

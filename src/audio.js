/* Trilha sonora. Para trocar uma música, substitua o arquivo em audio/ (ou mude a lista). */
const TRACKS = { midgard:['audio/midgard.wav'], batalha:['audio/batalha.wav'], chefe:['audio/chefe.wav'] };
let au = { on:true, vol:25, sfx:25 }, actx = null, playing = null, wanted = null;
try { Object.assign(au, JSON.parse(localStorage.getItem('ygg.audio'))); } catch (e) {}
const buffers = {};
const loadTrack = name => buffers[name] || (buffers[name] = (async () => {
  for (const url of TRACKS[name]) try { const r = await fetch(url); if (r.ok) return await actx.decodeAudioData(await r.arrayBuffer()); } catch (e) {}
  return null; })());
function fadeOut(p, now) { if (now) return p.src.stop(); const t = actx.currentTime; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setValueAtTime(p.gain.gain.value, t); p.gain.gain.linearRampToValueAtTime(0, t + 0.7); p.src.stop(t + 0.75); }
async function music(name) {
  wanted = name; if (!actx || playing && playing.name === name) return;
  const instant = name === 'batalha' || name === 'chefe';
  if (playing) { fadeOut(playing, instant); playing = null; }
  if (!name) return;
  const buf = await loadTrack(name); if (!buf || wanted !== name || playing) return;
  const src = actx.createBufferSource(), gain = actx.createGain(), t = actx.currentTime;
  src.buffer = buf; src.loop = true; src.connect(gain).connect(actx.destination);
  gain.gain.setValueAtTime(instant ? au.vol / 100 : 0, t); gain.gain.linearRampToValueAtTime(au.vol / 100, t + (instant ? 0 : 0.9)); src.start();
  playing = { name, src, gain };
}
function currentTheme() {
  if (!au.on || document.hidden) return null;
  const bossAt = (d, room) => d.rooms.slice(room + 1).every(r => !Array.isArray(r));
  const v = GRP && GRP.view;
  if (v && v.phase === 'fight') return bossAt(DUNGEONS[v.dg], v.room) && v.foes.some(f => MONSTERS[f.key].boss) ? 'chefe' : 'batalha';
  if (!run || run.over && !reveal) return 'midgard';
  return battle && bossAt(run.d, run.room) && battle.foes.some(f => f.boss) ? 'chefe' : 'batalha';
}
function wakeAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume(); } catch (e) {} }
wakeAudio();
for (const ev of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(ev, wakeAudio, true);
setInterval(() => music(currentTheme()), 100);
// troca logo após o toque, sem esperar o próximo ciclo
document.addEventListener('click', () => setTimeout(() => music(currentTheme())));
// deixa as três músicas carregadas antes da primeira luta
if (actx) Object.keys(TRACKS).forEach(loadTrack);
const audioPanel = () => `<div class="panel"><h3>🎵 ${tr(L('Áudio','Audio','Audio'))}</h3><label><input type="checkbox" data-au="on" ${au.on ? 'checked' : ''}> ${tr(L('Música','Music','Música'))}</label>${[['vol', L('Volume da música','Music volume','Volumen de música')], ['sfx', L('Volume dos efeitos (em breve)','Effects volume (soon)','Volumen de efectos (pronto)')]].map(([k, n]) => `<label>${tr(n)} <input type="range" min="0" max="100" value="${au[k]}" data-au="${k}"></label>`).join('')}</div>`;
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.au; if (!k) return;
  au[k] = k === 'on' ? e.target.checked : +e.target.value;
  if (k === 'vol' && playing) { playing.gain.gain.cancelScheduledValues(actx.currentTime); playing.gain.gain.value = au.vol / 100; }
  try { localStorage.setItem('ygg.audio', JSON.stringify(au)); } catch (err) {}
});

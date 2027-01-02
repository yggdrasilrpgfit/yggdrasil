/* Chefes de raid: desenho vetorial animado (origem nos pés, ~190x175) e cenário próprio */
const TAU = Math.PI * 2;
function shp(g, fill, pts, line = '#0b0816') { // M + curvas: [x,y] reta, [cx,cy,x,y] curva
  g.beginPath(); pts.forEach((p, i) => !i ? g.moveTo(...p) : p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)); g.closePath();
  g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); }
}
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
function glow(g, x, y, r, c) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }

const RAID_SKY = { r_hrae:['#0c1a2a', '#3d6472', '#bfeeff', 60, 90], r_jormun:['#10222a', '#4d7a78', '#cfe8e0', 6, -18], r_fenrir:['#161a30', '#6a7390', '#ffffff', 25, 50], r_surtr:['#1c0608', '#a33a12', '#ffb030', -8, -40] };
function raidScene(g, key, t) {
  const [top, low, dot, vx, vy] = RAID_SKY[key];
  g.fillStyle = grad(g, 0, 160, top, low); g.fillRect(0, 0, 384, 216);
  glow(g, 290, 60, 110, key === 'r_surtr' ? 'rgba(255,120,20,.5)' : 'rgba(210,235,255,.28)');
  shp(g, '#0006', [[0, 150], [50, 78], [92, 132], [140, 62], [205, 140], [260, 96], [320, 138], [384, 70], [384, 216], [0, 216]], null);
  shp(g, grad(g, 140, 216, key === 'r_surtr' ? '#3a1a14' : '#49556a', '#141018'), [[0, 150], [120, 138, 240, 150], [320, 160, 384, 146], [384, 216], [0, 216]], null);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(190,200,215,${key === 'r_surtr' ? .06 : .1})`; g.beginPath(); g.ellipse(((t / (90 + i * 30) + i * 97) % 500) - 60, 128 + i * 14, 60, 9, 0, 0, TAU); g.fill(); }
  g.fillStyle = dot; for (let i = 0; i < 45; i++) { const x = ((i * i * 61 + i * 17 + t * vx / 1000) % 384 + 384) % 384, y = ((i * 97 + t * vy / 1000) % 216 + 216) % 216; g.fillRect(x | 0, y | 0, 2, key === 'r_hrae' ? 7 : 2); }
  if (key === 'r_hrae' && t % 3700 < 150) { g.fillStyle = '#dff6'; g.fillRect(0, 0, 384, 216); }
}

/* Marcas no chão do lugar onde o chefe aparece (tela do jogo) */
function raidGround(g, s, t) {
  const oval = (x, y, rx, ry, c, line) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); if (line) { g.strokeStyle = c; g.lineWidth = 2; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  if (s.key === 'r_jormun') for (let i = 0; i < 3; i++) { const p = (t / 2200 + i / 3) % 1; oval(s.mx, s.my, 70 + p * 60, 14 + p * 20, `rgba(220,245,255,${.7 * (1 - p)})`, true); }
  if (s.key === 'r_fenrir') { oval(s.mx, s.my, 110, 30, 'rgba(10,8,20,.4)'); g.strokeStyle = '#b99a4a'; g.lineWidth = 3; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(s.mx + d * 120, s.my + 12); g.quadraticCurveTo(s.mx + d * 90, s.my - 14, s.mx + d * 58, s.my + 8); g.stroke(); } }
  if (s.key === 'r_surtr') { oval(s.mx, s.my, 125, 42, 'rgba(25,10,6,.7)'); for (let i = 0; i < 16; i++) { const x = s.mx + Math.cos(i * 2.4) * (40 + i * 5), y = s.my + Math.sin(i * 2.4) * (12 + i * 1.6), h = 8 + Math.sin(t / 120 + i * 3) * 4; shp(g, i % 2 ? '#ff7a1e' : '#ffd45c', [[x - 4, y], [x, y - h * 2], [x + 4, y]], null); } }
  if (s.key === 'r_hrae') { oval(s.mx, s.my, 80, 18, 'rgba(10,14,30,.35)'); g.strokeStyle = 'rgba(225,240,255,.6)'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const x = s.mx - 150 + (t / 5 + i * 47) % 300, y = s.my - 140 + i * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 6, x + 30, y); g.stroke(); } }
}

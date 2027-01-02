/* Chefes de raid: desenho vetorial animado (origem nos pés, ~190x175) e cenário próprio */
const TAU = Math.PI * 2;
function shp(g, fill, pts, line = '#0b0816') { // M + curvas: [x,y] reta, [cx,cy,x,y] curva
  g.beginPath(); pts.forEach((p, i) => !i ? g.moveTo(...p) : p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)); g.closePath();
  g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); }
}
const grad = (g, y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
function glow(g, x, y, r, c) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
function eye(g, x, y, c) { glow(g, x, y, 10, c); shp(g, '#fff6c0', [[x - 5, y - 2], [x, y - 3, x + 5, y + 2], [x, y + 3, x - 5, y - 2]], null); g.fillStyle = '#200'; g.fillRect(x - 1, y - 2, 2, 4); }
function bolt(g, x, y, len, seed) { g.strokeStyle = '#cfffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); for (let i = 1; i <= 7; i++) g.lineTo(x + Math.sin(seed * 7 + i * 13) * 12, y + len * i / 7); g.stroke(); }

const RAID_ART = {
  r_hrae(g, t) {
    const f = Math.sin(t / 380) * 16; g.translate(0, -14 + Math.sin(t / 380) * -5);
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1);
      shp(g, grad(g, -165, -50, '#7d93a8', '#1c2436'), [[12, -100], [40, -158 + f, 98, -160 + f], [88, -140 + f], [102, -132 + f], [82, -118 + f * .7], [92, -104 + f * .7], [68, -98 + f / 2], [74, -82 + f / 2], [46, -82], [48, -66], [14, -68]]);
      for (let i = 0; i < 4; i++) shp(g, '#3c4a62', [[16 + i * 12, -92 - i * 7], [48 + i * 12, -112 - i * 9 + f * .6], [30 + i * 12, -82 - i * 5]], null);
      shp(g, '#d8a53a', [[12, -36], [28, -14], [34, -2], [24, -10], [22, 0], [17, -11], [8, -2], [10, -20]]); g.restore(); }
    shp(g, '#222b3e', [[-22, -50], [0, -14, 22, -50], [12, -30], [0, -22], [-12, -30]]);
    shp(g, grad(g, -125, -30, '#5d7189', '#222b3e'), [[-26, -100], [0, -128, 26, -100], [30, -55, 0, -34], [-30, -55, -26, -100]]);
    shp(g, grad(g, -150, -100, '#f2f6fa', '#9fb3c6'), [[-19, -108], [-22, -148, 0, -147], [22, -148, 19, -108], [10, -98], [0, -106], [-10, -98]]);
    shp(g, '#e5b23c', [[-8, -124], [8, -124], [7, -108, -2, -96], [-2, -110]]); eye(g, -10, -130, '#6ff'); eye(g, 10, -130, '#6ff');
    if (t % 2600 < 220) { bolt(g, -60, -185, 120, t / 2600 | 0); bolt(g, 62, -185, 100, 3 + (t / 2600 | 0)); }
  },
  r_jormun(g, t) {
    const s = Math.sin(t / 600), body = grad(g, -170, 0, '#5fb3a3', '#123a44');
    // Anéis do corpo saindo da água
    shp(g, body, [[-96, 4], [-84, -44, -50, -40], [-20, -38, -14, 4], [-36, 4], [-40, -18, -56, -18], [-72, -18, -72, 4]]);
    shp(g, body, [[30, 4], [40, -58, 82, -54], [112, -48, 112, 4], [86, 4], [86, -28, 74, -28], [58, -28, 56, 4]]);
    const neck = i => [26 + Math.sin(i / 2.6 + t / 600) * 22 - i * 3.2, -6 - i * 13];
    const L_ = [], R_ = [], mid = [];
    for (let i = 0; i <= 10; i++) { const [x, y] = neck(i), [ax, ay] = neck(i - 1), [bx, by] = neck(i + 1), len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len, r = 32 - i * 1.4;
      L_.push([x + nx * r, y + ny * r]); R_.push([x - nx * r, y - ny * r]); mid.push([x, y, nx, ny, r]); }
    for (let i = 1; i < 10; i++) { const [x, y, nx, ny, r] = mid[i]; shp(g, '#2d7f7a', [[x - nx * (r - 3), y - ny * (r - 3) + 7], [x - nx * (r + 17), y - ny * (r + 17) - 7], [x - nx * (r - 3), y - ny * (r - 3) - 7]]); }
    shp(g, body, [...L_, ...R_.reverse()]);
    for (let i = 0; i < 10; i++) { const [x, y, nx, ny, r] = mid[i], [u, v, mx, my, q] = mid[i + 1]; // placas do ventre e escamas
      shp(g, i % 2 ? '#d6cf9a' : '#c2b97f', [[x + nx * r * .95, y + ny * r * .95], [x + nx * r * .25, y + ny * r * .25], [u + mx * q * .25, v + my * q * .25], [u + mx * q * .95, v + my * q * .95]]);
      g.strokeStyle = '#0d2b3366'; g.lineWidth = 2; for (const k of [-.55, -.15]) { g.beginPath(); g.arc(x - nx * r * k * -1, y - ny * r * k * -1, 7, .15, Math.PI - .15); g.stroke(); } }
    const [x, y] = neck(10); g.translate(x, y - 2);
    shp(g, grad(g, -30, 25, '#7fcdbb', '#1f5a60'), [[26, -6], [10, -34, -18, -22], [-58, -6], [-56, 4], [-14, 2], [20, 14]]);
    shp(g, '#5c0f1c', [[-54, 4], [-14, 2], [14, 12], [-10, 22 + s * 5], [-48, 16 + s * 6]]);
    shp(g, '#1f5a60', [[-48, 16 + s * 6], [-10, 22 + s * 5], [16, 12], [6, 32 + s * 3], [-30, 28 + s * 5]]);
    for (const fx of [-50, -38, -26]) shp(g, '#fff4d8', [[fx, 4], [fx + 3, 14], [fx + 6, 4]], null);
    shp(g, '#2d7f7a', [[2, -24], [34, -44], [20, -18], [42, -22], [22, -4]]); eye(g, -18, -11, '#ffd000');
    for (let i = 0; i < 7; i++) { const p = (t / 1400 + i / 7) % 1; g.fillStyle = `rgba(150,255,90,${1 - p})`; g.beginPath(); g.arc(-46 - p * 40 + i * 3, 12 + p * 40, 2 + p * 5, 0, TAU); g.fill(); }
  },
  r_fenrir(g, t) {
    const b = Math.sin(t / 420) * 3, fur = grad(g, -160, 0, '#5a5566', '#15121c');
    shp(g, fur, [[45, -90], [110, -130, 88, -60], [96, -30], [70, -55], [55, -45]]);
    for (const x of [-28, 34, 60]) shp(g, '#1b1724', [[x, -80], [x + 24, -80], [x + 20, -6], [x + 22, 2], [x - 12, 2], [x + 2, -12]]);
    const back = [[-34, -118 + b]]; for (let i = 0; i < 8; i++) back.push([-26 + i * 12, -150 + Math.abs(i - 2) * 6 + b], [-18 + i * 12, -128 + i * 4 + b]);
    shp(g, fur, [...back, [80, -80], [60, -35, 20, -45], [-30, -40, -42, -75]]);
    g.translate(-44, -84 + b);
    shp(g, fur, [[-6, -44], [-2, -76], [16, -44], [24, -46], [40, -70], [40, -30], [48, -6], [30, -4], [34, 14], [12, 8], [6, 24], [-6, 6], [-28, 14], [-24, -8], [-40, -12], [-22, -30]]);
    shp(g, fur, [[-18, -22], [-48, -6], [-46, 8], [-14, 6], [6, -8]]);
    shp(g, '#4a0c12', [[-46, 8], [-14, 6], [-2, 10], [-18, 28 - b], [-40, 22 - b]]);
    for (const x of [-42, -32, -22]) { shp(g, '#fff4d8', [[x, 8], [x + 3, 18], [x + 6, 8]], null); shp(g, '#fff4d8', [[x + 3, 24 - b], [x + 6, 16 - b], [x + 9, 24 - b]], null); }
    shp(g, '#08060c', [[-52, -6], [-42, -10], [-40, 0], [-48, 2]]); eye(g, -12, -20, '#f22'); eye(g, 14, -22, '#f22');
    shp(g, '#b99a4a', [[8, 20], [34, 12], [38, 20], [12, 30]]); // resto da fita Gleipnir
  },
  r_surtr(g, t) {
    const b = Math.sin(t / 500) * 3, lava = grad(g, -170, 0, '#ffd45c', '#e0360a'), rock = grad(g, -170, 0, '#57424a', '#1a1014');
    glow(g, 0, -80, 120, 'rgba(255,90,0,.35)');
    for (const d of [-1, 1]) shp(g, rock, [[d * 8, -60], [d * 42, -60], [d * 40, -24], [d * 54, 2], [d * 12, 2], [d * 18, -30]]);
    g.translate(0, b);
    shp(g, rock, [[-52, -126], [-16, -140], [16, -140], [54, -126], [34, -54], [-34, -54]]);
    shp(g, rock, [[-46, -126], [-82, -104], [-84, -54], [-64, -48], [-58, -90], [-36, -100]]); shp(g, rock, [[46, -126], [76, -102], [70, -76], [52, -78], [36, -100]]);
    shp(g, rock, [[-19, -136], [-22, -170, 0, -172], [22, -170, 19, -136], [0, -126]]);
    g.save(); g.shadowColor = '#f60'; g.shadowBlur = 8;
    shp(g, lava, [[-14, -143], [14, -143], [10, -110], [16, -84], [4, -96], [0, -68], [-6, -96], [-16, -82], [-9, -112]], null);
    for (const l of [[-44, -116, -24, -100, -30, -76], [42, -112, 22, -96, 28, -70], [-74, -98, -66, -82, -76, -64], [-28, -46, -34, -28, -26, -12], [30, -50, 24, -30, 34, -10]]) { g.strokeStyle = lava; g.lineWidth = 3; g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.lineTo(l[4], l[5]); g.stroke(); }
    shp(g, lava, [[50, -76], [62, -190 + b], [76, -200, 86, -176], [78, -160], [88, -130], [76, -76]], '#7a1c00'); g.restore();
    shp(g, '#d8a53a', [[44, -78], [84, -78], [82, -68], [46, -68]]); eye(g, -8, -152, '#fa0'); eye(g, 8, -152, '#fa0');
    for (let i = 0; i < 9; i++) { const p = (t / 900 + i / 9) % 1; g.fillStyle = `rgba(255,150,30,${1 - p})`; g.fillRect(-18 + i * 4.5 + Math.sin(i + t / 300) * 5, -170 - p * 35, 3, 5 * (1 - p) + 1); }
  },
};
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

// The home-screen icon, drawn in code (PLAN.md phase 8 item 1): a night over the polder, the moon, a stellingmolen against it,
// the road coming at you and the bike's warm lamp on it. tools/icon/build.mjs runs this in a headless browser and writes the
// PNGs to assets/icon/ (committed; the game loads no drawing code for it). Plain canvas 2D, no files.
// maskable: the picture keeps to the middle 80 % (the safe zone a launcher may crop to a circle), on a full background.
// eslint-disable-next-line no-unused-vars
function drawIcon(g, S, maskable) {
  const k = maskable ? 0.8 : 1, o = S * (1 - k) / 2, u = v => o + v * S * k;   // u: 0..1 of the picture to pixels
  // sky: deep blue to the haze at the horizon
  const sky = g.createLinearGradient(0, 0, 0, S);
  sky.addColorStop(0, '#05070d'); sky.addColorStop(0.55, '#16202e'); sky.addColorStop(0.72, '#2a3442'); sky.addColorStop(1, '#0a0d13');
  g.fillStyle = sky; g.fillRect(0, 0, S, S);
  // the moon with a soft halo
  const mx = u(0.7), my = u(0.27), mr = S * k * 0.13;
  const halo = g.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 3.2);
  halo.addColorStop(0, 'rgba(232,228,216,0.28)'); halo.addColorStop(1, 'rgba(232,228,216,0)');
  g.fillStyle = halo; g.fillRect(0, 0, S, S);
  g.fillStyle = '#ece6d4'; g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
  // the polder: a flat black line of land
  const hz = u(0.66);
  g.fillStyle = '#07090d'; g.fillRect(0, hz, S, S - hz);
  // the mill against the moon: a tapering body, the cap, four sails at a slant
  g.fillStyle = '#07090d';
  const bx = u(0.62), bw0 = S * k * 0.13, bw1 = S * k * 0.07, bt = u(0.36);
  g.beginPath(); g.moveTo(bx - bw0 / 2, hz + 1); g.lineTo(bx - bw1 / 2, bt); g.lineTo(bx + bw1 / 2, bt); g.lineTo(bx + bw0 / 2, hz + 1); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(bx, bt, bw1 * 0.62, bw1 * 0.42, 0, Math.PI, 0); g.fill();
  const hx = bx, hy = bt + S * k * 0.01, L = S * k * 0.26, w = S * k * 0.035;
  for (let i = 0; i < 4; i++) {
    const a = 0.42 + i * Math.PI / 2;
    g.save(); g.translate(hx, hy); g.rotate(a);
    g.fillRect(-S * k * 0.006, 0, S * k * 0.012, L);   // the stock
    g.strokeStyle = '#07090d'; g.lineWidth = Math.max(1, S * k * 0.006);
    for (let j = 1; j <= 4; j++) { g.strokeRect(S * k * 0.006, L * (0.2 + j * 0.18) - L * 0.18, w, L * 0.18); }   // the lattice
    g.restore();
  }
  // the road from the horizon to you, wet, with the lamp's warm pool on it
  g.fillStyle = '#121720';
  g.beginPath(); g.moveTo(u(0.47), hz); g.lineTo(u(0.53), hz); g.lineTo(u(0.9), u(1)); g.lineTo(u(0.1), u(1)); g.closePath(); g.fill();
  const pool = g.createRadialGradient(u(0.5), u(0.86), 0, u(0.5), u(0.86), S * k * 0.3);
  pool.addColorStop(0, 'rgba(255,210,122,0.75)'); pool.addColorStop(0.45, 'rgba(255,190,100,0.25)'); pool.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = pool; g.beginPath(); g.moveTo(u(0.47), hz); g.lineTo(u(0.53), hz); g.lineTo(u(0.9), u(1)); g.lineTo(u(0.1), u(1)); g.closePath(); g.fill();
  // the dashes down the middle
  g.fillStyle = 'rgba(232,228,216,0.55)';
  for (const [t0, t1] of [[0.7, 0.73], [0.78, 0.83], [0.9, 0.98]]) {
    const y0 = u(t0), y1 = u(t1), w0 = S * k * 0.004 * (1 + (t0 - 0.66) * 14), w1 = S * k * 0.004 * (1 + (t1 - 0.66) * 14);
    g.beginPath(); g.moveTo(u(0.5) - w0, y0); g.lineTo(u(0.5) + w0, y0); g.lineTo(u(0.5) + w1, y1); g.lineTo(u(0.5) - w1, y1); g.closePath(); g.fill();
  }
  // the lamp itself, far off on the road: a small bright point
  const lx = u(0.5), ly = u(0.7);
  const lg = g.createRadialGradient(lx, ly, 0, lx, ly, S * k * 0.07);
  lg.addColorStop(0, 'rgba(255,236,190,1)'); lg.addColorStop(0.25, 'rgba(255,210,122,0.8)'); lg.addColorStop(1, 'rgba(255,210,122,0)');
  g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, S * k * 0.07, 0, Math.PI * 2); g.fill();
}
if (typeof window !== 'undefined') window.drawIcon = drawIcon;

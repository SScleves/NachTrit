// What phase 7 puts on the road between forks (PLAN.md phase 7, BACKLOG A3): the low barrier he jumps, the bar he ducks under,
// the car that comes at him in one lane with its two headlights, and the four power-ups as glowing pickups. The rules (what a
// jump clears, how often, where) are pure, in src/moves.js; src/plan.js lays the stretches out and src/loop.js plays them.
// Every piece is made inside ownDraws (src/payoff.js), shared materials and geometries made once on first use, so the game's
// own Math.random draws, and with them the old road, come out as they did. Draw calls: barrier 3, bar 3, car 4, pickup 2.
import { ownDraws } from './payoff.js?v=47';
import { ROAD_W, THREE } from './engine.js?v=47';
import { GlowMat, glowTex, M, Mat } from './materials.js?v=47';
import { PG } from './props.js?v=47';
import { kadd, kb, KG, kit, kmerge } from './kit.js?v=47';

let H = null;   // the shared pieces, made on first use
const shared = m => { m.userData.shared = true; return m; };
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// the power-ups' icons, drawn in code (no emoji font on the road): a red tulip, a yellow clog, a cup of coffee, a Dutch flag
const ICON = {
  tulip: (g) => {
    g.strokeStyle = '#4f8a3c'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 120); g.lineTo(64, 64); g.stroke();
    g.fillStyle = '#4f8a3c'; g.beginPath(); g.ellipse(46, 96, 9, 24, 0.55, 0, 7); g.fill();
    g.fillStyle = '#e0362a'; g.beginPath(); g.moveTo(36, 20); g.lineTo(50, 40); g.lineTo(64, 14); g.lineTo(78, 40); g.lineTo(92, 20); g.lineTo(90, 56); g.quadraticCurveTo(64, 82, 38, 56); g.closePath(); g.fill();
  },
  clogs: (g) => {
    g.fillStyle = '#f0c040'; g.beginPath(); g.moveTo(10, 92); g.quadraticCurveTo(8, 70, 30, 66); g.lineTo(56, 62); g.quadraticCurveTo(66, 34, 96, 36); g.quadraticCurveTo(122, 40, 120, 70); g.quadraticCurveTo(120, 96, 92, 96); g.closePath(); g.fill();
    g.fillStyle = '#6a4418'; g.beginPath(); g.ellipse(88, 52, 16, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#c8402e'; g.beginPath(); g.arc(34, 78, 6, 0, 7); g.fill();
  },
  coffee: (g) => {
    g.strokeStyle = '#f4ead8'; g.lineWidth = 6; for (const x of [46, 62, 78]) { g.beginPath(); g.moveTo(x, 44); g.quadraticCurveTo(x - 10, 30, x, 12); g.stroke(); }
    g.fillStyle = '#f4ead8'; g.beginPath(); g.moveTo(28, 52); g.lineTo(96, 52); g.lineTo(88, 108); g.lineTo(36, 108); g.closePath(); g.fill();
    g.lineWidth = 8; g.beginPath(); g.arc(100, 72, 13, -1.3, 1.3); g.stroke();
    g.fillStyle = '#5a3420'; g.fillRect(32, 52, 60, 10);
  },
  flag: (g) => {
    g.strokeStyle = '#d8d0c0'; g.lineWidth = 6; g.beginPath(); g.moveTo(24, 122); g.lineTo(24, 10); g.stroke();
    [['#c8302a', 14], ['#f4f0e8', 42], ['#24489a', 70]].forEach(([c, y]) => { g.fillStyle = c; g.beginPath(); g.moveTo(27, y); g.quadraticCurveTo(66, y - 8, 112, y + 2); g.lineTo(112, y + 30); g.quadraticCurveTo(66, y + 20, 27, y + 28); g.closePath(); g.fill(); });
  },
};
const HALO = { tulip: 0xff8a7a, clogs: 0xffd27a, coffee: 0xffe0b0, flag: 0x9ab8ff };
function parts() {
  if (H) return H;
  return (H = ownDraws(() => {
    // red and white, the way the roadworks mark a barrier, a little self-lit so it reads in the lamp's beam
    const stripe = canvasTex(256, 32, (g, w, h) => { for (let i = -2; i < 16; i++) { g.fillStyle = i % 2 ? '#f2eee6' : '#c8282a'; g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 32, h); g.lineTo(i * 32 + 48, 0); g.lineTo(i * 32 + 16, 0); g.closePath(); g.fill(); } });
    stripe.wrapS = THREE.RepeatWrapping;
    const mats = {
      stripe: shared(Mat({ map: stripe, emissive: 0xffffff, emissiveMap: stripe, emissiveIntensity: 0.32 })),
      lampCore: shared(new THREE.MeshBasicMaterial({ color: 0xffd9a0 })),
      amber: shared(GlowMat(glowTex, 0xffa53a, 0.85, false)),
      red: shared(GlowMat(glowTex, 0xff3020, 0.9, false)),
      car: shared(Mat({ color: 0x2a2f38 })),
      glass: shared(new THREE.MeshBasicMaterial({ color: 0x0c1220 })),
      head: shared(new THREE.MeshBasicMaterial({ color: 0xfff1d0 })),
      headGlow: shared(GlowMat(glowTex, 0xffe6b0, 0.9, false)),
      beam: shared(GlowMat(glowTex, 0xffe2b0, 0.22, false)),
      icon: {}, halo: {},
    };
    for (const id of Object.keys(ICON)) {
      mats.icon[id] = shared(new THREE.SpriteMaterial({ map: canvasTex(128, 128, ICON[id]), transparent: true, depthWrite: false, fog: false }));
      mats.halo[id] = shared(GlowMat(glowTex, HALO[id], 0.95, true));
    }
    const W = ROAD_W - 0.4, geo = (name, build) => { const k = kit(); build(k); const out = []; for (const [m, list] of k) { const gq = kmerge(list); PG['hz_' + name + '_' + out.length] = gq; out.push([gq, m]); } return out; };
    // the low barrier: a striped beam across the road at knee height on four A-feet, three amber lamps on it
    const hurdle = geo('hurdle', k => {
      kb(k, mats.stripe, 0, 0.5, 0, W, 0.2, 0.07);
      for (const x of [-W / 2 + 0.3, -1.1, 1.1, W / 2 - 0.3]) for (const s of [-1, 1]) kb(k, M.dark, x, 0.25, s * 0.18, 0.06, 0.55, 0.05, s * 0.55, 0, 0);
      for (const x of [-2.6, 0, 2.6]) { kadd(k, KG.ball, mats.lampCore, x, 0.66, 0.02, 0, 0, 0, 0.1, 0.1, 0.1); kadd(k, KG.plane, mats.amber, x, 0.66, 0.08, 0, 0, 0, 0.9, 0.9); }
    });
    // the bar: a striped boom across the road at head height on two posts, a counterweight, two red lamps under it
    const bar = geo('bar', k => {
      kb(k, mats.stripe, 0, 2.0, 0, W + 0.4, 0.15, 0.1);
      for (const x of [-W / 2 - 0.2, W / 2 + 0.2]) kb(k, M.dark, x, 1.05, 0, 0.16, 2.1, 0.16);
      kb(k, M.dark, -W / 2 - 0.65, 2.0, 0, 0.7, 0.32, 0.3);
      for (const x of [-1.8, 1.8]) { kadd(k, KG.ball, mats.lampCore, x, 1.88, 0.03, 0, 0, 0, 0.1, 0.1, 0.1); kadd(k, KG.plane, mats.red, x, 1.88, 0.1, 0, 0, 0, 1.1, 1.1); }
    });
    // the car: a dark box with its cabin, two headlights toward the bike and their light thrown on the road in front of it
    const car = geo('car', k => {
      kb(k, mats.car, 0, 0.55, 0, 1.8, 0.62, 4.0); kb(k, mats.car, 0, 1.1, 0.35, 1.6, 0.5, 2.0);
      for (const sx of [-1, 1]) for (const z of [-1.3, 1.3]) kb(k, M.dark, sx * 0.86, 0.32, z, 0.18, 0.62, 0.62);
      kb(k, mats.glass, 0, 1.12, -0.66, 1.5, 0.42, 0.02); kb(k, mats.glass, 0, 1.12, 1.36, 1.5, 0.4, 0.02);
      for (const sx of [-1, 1]) { kadd(k, KG.disc, mats.head, sx * 0.62, 0.62, 2.01, 0, 0, 0, 0.42, 0.42, 1); kadd(k, KG.plane, mats.headGlow, sx * 0.62, 0.62, 2.1, 0, 0, 0, 1.7, 1.7); }
      kadd(k, KG.plane, mats.beam, 0, 0.03, 6.5, -Math.PI / 2, 0, 0, 3.2, 9);
    });
    return { mats, hurdle, bar, car };
  }));
}
const fromParts = list => { const g = new THREE.Group(); for (const [geo, m] of list) g.add(new THREE.Mesh(geo, m)); return g; };
function hurdle() { const P = parts(); return ownDraws(() => fromParts(P.hurdle)); }
function bar() { const P = parts(); return ownDraws(() => fromParts(P.bar)); }
function car() { const P = parts(); return ownDraws(() => fromParts(P.car)); }
// a power-up: its icon over a soft halo in its own colour, at wisp height; update() bobs it
function pickup(id) {
  const P = parts();
  return ownDraws(() => {
    const g = new THREE.Group(); g.position.y = 1.1;
    const halo = new THREE.Sprite(P.mats.halo[id]); halo.scale.set(2.2, 2.2, 1); g.add(halo);
    const icon = new THREE.Sprite(P.mats.icon[id]); icon.scale.set(0.95, 0.95, 1); icon.position.z = 0.05; g.add(icon);
    return g;
  });
}
// every new material once, for warmUp (src/loop.js), so the first barrier does not stall the ride
function hazardsWarm() { return ownDraws(() => [hurdle(), bar(), car(), ...Object.keys(ICON).map(pickup)]); }

export { bar, car, hazardsWarm, hurdle, pickup };

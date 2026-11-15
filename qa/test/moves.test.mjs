// Phase 7, moves and hazards (src/moves.js): the jump and the duck, what clears what, what up means where, the spawn rates by
// tier, the stretch layout, and the planner's rule that nothing of a stretch stands in a reading window or its guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP, DUCK, jumpY, duckK, NEED, DUCK_NEED, crossing, clearWindow, upMeaning, rates, pickStretch, POWERS, stretchOf, stretchPieces, CAR, rng,
  rideSeed, guardOf, windowOf, clearOf } from '../../src/moves.js';
import { ITEMS, pickUp, powerTick, clogsTake, carryFrom, TIMED, flagAmounts, FLAG } from '../../src/items.js';
import { WRITE_FARE } from '../../src/write.js';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { ROOT } from './helpers.mjs';

test('the jump: off the road for its time, highest in the middle', () => {
  assert.equal(jumpY(-1), 0); assert.equal(jumpY(0), 0); assert.equal(jumpY(JUMP.dur + 0.01), 0);
  assert.ok(Math.abs(jumpY(JUMP.dur / 2) - JUMP.h) < 1e-9);
  assert.ok(jumpY(0.1) < jumpY(0.2) && jumpY(0.2) < jumpY(JUMP.dur / 2));
});
test('the duck: down fast, held, up again', () => {
  assert.equal(duckK(-1), 0); assert.equal(duckK(0), 0); assert.equal(duckK(DUCK.in), 1); assert.equal(duckK(DUCK.dur / 2), 1);
  assert.equal(duckK(DUCK.dur + 0.01), 0); assert.ok(duckK(DUCK.dur - DUCK.out / 2) > 0.4 && duckK(DUCK.dur - DUCK.out / 2) < 0.6);
});
test('what clears what: the barrier wants a jump, the bar a duck, a jump into the bar is a hit', () => {
  const top = JUMP.dur / 2;
  assert.equal(crossing('hurdle', top, -1), 'jumped'); assert.equal(crossing('hurdle', -1, -1), 'hit'); assert.equal(crossing('hurdle', -1, 0.3), 'hit', 'ducking does not clear a barrier');
  assert.equal(crossing('bar', -1, 0.3), 'ducked'); assert.equal(crossing('bar', -1, -1), 'hit'); assert.equal(crossing('bar', top, -1), 'hit', 'a jump into the bar');
  assert.equal(crossing('fence', top, -1), 'jumped'); assert.equal(crossing('fence', 0.05, -1), '', 'too low over a fence: it is a hit as before');
  assert.equal(crossing('puddle', 0.1, -1), 'jumped'); assert.equal(crossing('dead', top, -1), '', 'no jumping the dead');
});
test('clear windows match crossing, for the bots and for a player', () => {
  for (const kind of ['hurdle', 'bar', 'fence']) {
    const [a, b] = clearWindow(kind); assert.ok(a < b, kind);
    for (let t = a + 0.005; t < b - 0.005; t += 0.01) {
      const r = kind === 'bar' ? crossing(kind, -1, t) : crossing(kind, t, -1);
      assert.ok(r === 'jumped' || r === 'ducked', `${kind} at ${t.toFixed(3)} s`);
    }
    const out = kind === 'bar' ? crossing(kind, -1, b + 0.02) : crossing(kind, b + 0.02, -1);
    assert.ok(out !== 'jumped' && out !== 'ducked', `${kind} just after the window`);
  }
  // a player's hands: the barrier gives close to half a second, the bar more
  const [ha, hb] = clearWindow('hurdle'), [ba, bb] = clearWindow('bar');
  assert.ok(hb - ha > 0.45, 'barrier window'); assert.ok(bb - ba > 0.6, 'bar window');
  assert.ok(NEED.hurdle < JUMP.h && NEED.fence < JUMP.h && DUCK_NEED <= 1);
});
test('up means go in a reading window and under the why card, jump everywhere else', () => {
  assert.equal(upMeaning(false, false), 'jump');
  assert.equal(upMeaning(false, true), 'go');
  assert.equal(upMeaning(true, false), 'go');
  assert.equal(upMeaning(true, true), 'go');
});
test('spawn rates scale with tier; tier 1 only jumps; cars from tier 5; none on a level without obstacles', () => {
  let last = rates(1);
  assert.equal(last.bar, 0); assert.equal(last.car, 0);
  for (let t = 2; t <= 13; t++) {
    const r = rates(t);
    assert.ok(r.move >= last.move, `move tier ${t}`); assert.ok(r.car >= last.car, `car tier ${t}`); assert.ok(r.power >= last.power, `power tier ${t}`);
    assert.ok(r.move + r.car + r.power < 0.95, `room for plain fillers at tier ${t}`);
    assert.equal(r.car > 0, t >= 5, `cars at tier ${t}`);
    last = r;
  }
  assert.deepEqual(rates(9, 'none'), { move: 0, bar: 0, car: 0, power: 0 });
  // drawn: about the rates say
  const rand = rng(7), n = 20000, got = {}; for (let i = 0; i < n; i++) { const k = pickStretch(rates(7), rand) || 'none'; got[k] = (got[k] || 0) + 1; }
  const r7 = rates(7), share = k => (got[k] || 0) / n;
  assert.ok(Math.abs(share('car') - r7.car) < 0.02); assert.ok(Math.abs(share('hurdle') + share('bar') - r7.move) < 0.02);
  assert.ok(Math.abs(POWERS.reduce((a, k) => a + share(k), 0) - r7.power) < 0.02);
});
test('the generator is seeded: the same ride, the same stretches; another ride, others', () => {
  const a = rng(rideSeed(75, 1)), b = rng(rideSeed(75, 1)), c = rng(rideSeed(75, 2));
  const sa = [...Array(8)].map(a), sb = [...Array(8)].map(b), sc = [...Array(8)].map(c);
  assert.deepEqual(sa, sb); assert.notDeepEqual(sa, sc);
});
test('a stretch: everything inside it, the wisps after the barrier, the car parks inside it', () => {
  for (const base of [11, 14, 17, 24]) for (const kind of ['hurdle', 'bar', 'car', ...POWERS]) {
    const { len, pieces } = stretchPieces(kind, base, 1000, rng(base * 31 + kind.length), 3);
    assert.equal(len, stretchOf(kind, base).len);
    for (const p of pieces) { assert.ok(p.from >= 1000 && p.to <= 1000 + len, `${kind} at ${base}: ${p.what} ${p.from}..${p.to} in 1000..${1000 + len}`); assert.ok(p.lane == null || (p.lane >= 0 && p.lane < 3)); }
    const main = pieces[0];
    if (kind === 'hurdle' || kind === 'bar') { assert.equal(main.lane, null, 'across the road'); assert.ok(pieces.slice(1).every(w => w.d > main.d + 3), 'wisps after it'); }
    if (kind === 'car') { assert.ok(main.stopAt >= 1003 && main.stopAt < main.d); assert.ok(pieces.slice(1).every(w => w.lane !== main.lane), 'its wisps in another lane'); }
    // two lanes: never a lane that is not there
    for (const p of stretchPieces(kind, base, 0, rng(3), 2).pieces) assert.ok(p.lane == null || p.lane < 2);
  }
});
test('the planner\'s rule: nothing of a stretch in a reading window or the guard before it', () => {
  assert.equal(guardOf(14, false), 14); assert.equal(guardOf(14, true), 30, 'writing keeps 30 m clear'); assert.equal(guardOf(40, true), 40);
  const gate = { d: 500, armD: 60 }, w = windowOf(gate, 14);
  assert.deepEqual(w, [426, 501]);
  assert.equal(clearOf(420, 425, [w]), true); assert.equal(clearOf(420, 427, [w]), false, 'touches the guard');
  assert.equal(clearOf(450, 452, [w]), false, 'inside'); assert.equal(clearOf(502, 504, [w]), true, 'after the fork');
  // laid out as the planner does (src/plan.js): a stretch at the filler's start, right after the last delivery's forks, then the
  // filler, then the next delivery's forks. Every piece is clear of the forks behind it; a piece touches the next window only
  // when that window reaches back past the end of the filler into the stretch, and then the planner takes it off again
  // (qa/ride.mjs counts those per level, and checks every piece left on the road against every gate).
  for (let seed = 1; seed < 400; seed++) {
    const rand = rng(seed), base = 11 + (seed % 14), kind = pickStretch(rates(1 + (seed % 13)), rand) || 'hurdle';
    const prevFork = { d: 1000, armD: 30 + (seed % 70), write: seed % 3 === 0 }, d0 = prevFork.d + 10 + (seed % 3), st = stretchPieces(kind, base, d0, rand, 3);
    for (const p of st.pieces) assert.ok(clearOf(p.from, p.to, [windowOf(prevFork, guardOf(base, prevFork.write))]), `${kind}: clear of the forks behind`);
    const reach = st.pieces.reduce((m, p) => Math.max(m, p.to), 0);
    assert.ok(reach <= d0 + st.len, 'inside its own stretch');
    for (const start of [d0 + st.len, d0 + st.len + 20]) for (const p of st.pieces) assert.ok(clearOf(p.from, p.to, [[start, start + 90]]), 'clear of a window that starts after the stretch');
    if (kind === 'hurdle' || kind === 'bar') assert.ok(d0 + st.len - st.pieces[0].d >= base * 0.7, 'most of a second of road after the barrier before the stretch ends');
  }
});
test('power-ups share the shop\'s one bag: the clogs are kept in the save, the rest work at once for their seconds', () => {
  assert.deepEqual(TIMED, ['tulip', 'coffee', 'flag']);
  assert.deepEqual(pickUp('clogs', 0, 0), { state: 1, left: 0, keep: true });
  assert.deepEqual(pickUp('coffee', 0, 0), { state: 3, left: 8, keep: false });
  assert.deepEqual(pickUp('coffee', 3, 2.5), { state: 3, left: 10.5, keep: false }, 'a second cup runs on from the first');
  assert.deepEqual(pickUp('flag', 2, 0), { state: 3, left: 20, keep: false }, 'a used flag starts again');
  assert.deepEqual(pickUp('stroop', 1, 0), { state: 1, left: 0, keep: false }, 'shop items are not found on the road');
  assert.equal(powerTick('tulip', 0.1, true), 0, 'the tulip waits at a fork'); assert.equal(powerTick('tulip', 0.1, false), 0.1); assert.equal(powerTick('flag', 0.1, true), 0.1);
  assert.equal(clogsTake(1, 'hurdle'), true); assert.equal(clogsTake(1, 'car'), true); assert.equal(clogsTake(1, 'dead'), true);
  assert.equal(clogsTake(1, 'puddle'), false); assert.equal(clogsTake(1, 'forkfence'), false); assert.equal(clogsTake(2, 'dead'), false, 'used');
  assert.equal(carryFrom({ clogs: 1 }).clogs, 1, 'kept clogs ride along next time');
  for (const it of ITEMS.filter(i => i.road)) { assert.equal(it.k, 0, 'never sold'); assert.ok(!/!/.test(it.nl + it.en)); }
});

test('the flag: every amount a passenger can name under it has a rendered voice file', () => {
  const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(`${ROOT}/fares.js`, 'utf8'), ctx); const F = ctx.window.FARES;
  const amounts = flagAmounts(F, WRITE_FARE);
  // the extremes the game can reach: a one-fork reading at half fare (75 cents, floored to 70) doubled, and a long written gap on
  // a trophy ride at tier 13 (12 euro, x2, x1.5 = 36 euro) doubled, plus the euro handed over with 'Klopt zo.'
  assert.ok(amounts.includes(140) && amounts.includes(7200) && amounts.includes(7300));
  assert.equal(amounts[amounts.length - 1], 7300);
  for (const c of amounts) assert.equal(c % 10, 0, 'whole 10 cents');
  assert.equal(FLAG.k, 2);
  const voice = 'nl-NL-FennaNeural', lines = new Set(JSON.parse(fs.readFileSync(`${ROOT}/voice/lines.json`, 'utf8')).map(l => l.id));
  const missing = [];
  for (const c of [...amounts, ...flagAmounts(F, WRITE_FARE, 1)]) {
    const text = F.euroToWords(c / 100), id = crypto.createHash('sha1').update(voice + '|' + text, 'utf8').digest('hex').slice(0, 12);
    if (!lines.has(id) || !fs.existsSync(`${ROOT}/voice/${id}.mp3`)) missing.push(`${c}: ${text}`);
  }
  assert.deepEqual(missing, [], 'run npm run voice');
});

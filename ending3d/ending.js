// The Amsterdam ending in 3D (STORY.md "Ending", decided 15 Nov 2026; src/ending.js plays it). window.NREND[i] is panel i + 1:
// a shot object as intro3d/README.md describes, or a function ({ paid }) that makes one. Most panels stage the intro's own sets
// again through window.NRSET (the bridge of shot 5, the café of shot 8, the bedroom of shot 6, the book of shot 10) or wrap a
// shot as it is (the front room of shot 9); the canal at first light, the dyke and his front door are staged here. Everything is
// at dawn (W.dawn): the pale haze, every window lit, the dead with faces again. No lights are added; glow is emissive or additive.
(function () {
  const E = window.NREND = window.NREND || [];
  const SET = () => window.NRSET || {};
  const ease = (W, t, t0, len) => W.smooth(W.clamp((t - t0) / len, 0, 1));
  const bump = (W, t, t0, len, hold) => ease(W, t, t0, len) * (1 - ease(W, t, t0 + len + hold, len));
  // a shot from a set factory, with extra steps after its own build and update (dawn, a bubble, his head, the clock)
  function wrap(make, o, extra = {}) {
    let s = null;
    return {
      hold: o.hold || 8, dogs: !!extra.dogs,
      build(W) { s = make(); s.build(W); if (extra.build) extra.build(W, s); },
      update(W, t, dt) { s.update(W, extra.clock ? extra.clock(t) : t, dt); if (extra.update) extra.update(W, t, dt, s); },
      dispose(W) { if (s && s.dispose) s.dispose(W); s = null; },
    };
  }

  // ---------- 1. The last word was de hond. It was also the first. ----------
  // The gracht at first light, him riding toward us with the dogs, low from the front left as in shot 14. The last word comes
  // up the street behind the eye as a golden glyph, over his head, into the dead lamp beside him, and the lamp catches.
  {
    const V = 6, TL = 2.3, LZ = 6, LX = -4.75;   // the lamp: where it stands when the word lands (it rolls toward us with the street)
    let st = null;
    E[0] = {
      hold: 8, dogs: true,
      build(W) {
        const T = W.THREE;
        W.stage({ town: 'amsterdam', theme: 'gracht', fog: 0.5, seed: 1301, preroll: 60 });
        W.dawn(); W.speed(V); W.face('deadpan'); W.beam.visible = false;   // first light: his lamp's pool on the road would only be a blot
        st = { mats: [], tex: [] };
        const own = m => (st.mats.push(m), m);
        // the street's own lamps near where this one stands are put away, so it stands alone
        const z0 = LZ - V * TL;
        W.hide(o => o.position && Math.abs(o.position.x - LX) < 1.2 && Math.abs(o.position.z - z0) < 10 && o.position.y < 1);
        // a plain lantern of our own, built from the kit, so its glass can be dark until the word lands: a pole, a foot, a cap
        const lamp = st.lamp = new T.Group(), k = W.kit();
        W.kadd(k, W.KG.cyl, W.PM.pole, 0, 1.75, 0, 0, 0, 0, 0.11, 3.5, 0.11); W.kadd(k, W.KG.cyl, W.PM.pole, 0, 0.2, 0, 0, 0, 0, 0.3, 0.4, 0.3);
        W.kb(k, W.PM.pole, 0, 3.52, 0, 0.44, 0.05, 0.44); W.kb(k, W.PM.pole, 0, 4.06, 0, 0.5, 0.06, 0.5); W.kadd(k, W.KG.ball, W.PM.pole, 0, 4.2, 0, 0, 0, 0, 0.12, 0.14, 0.12);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) W.kb(k, W.PM.pole, sx * 0.19, 3.79, sz * 0.19, 0.03, 0.5, 0.03);
        W.kbuild(k, lamp); W.add(lamp, LX, 0, z0, 0);
        st.deadGlass = own(new T.MeshBasicMaterial({ color: 0x2b2f35 }));
        st.glass = new T.Mesh(W.KG.box, st.deadGlass); st.glass.scale.set(0.36, 0.48, 0.36); st.glass.position.set(0, 3.79, 0); lamp.add(st.glass);
        const head = st.head = new T.Vector3(0, 3.79, 0);
        const flareM = own(W.GlowMat(W.glowTex, 0xffd27a, 0, true)); st.flare = new T.Sprite(flareM); st.flare.position.copy(head); lamp.add(st.flare);
        const lit = own(W.GlowMat(W.glowTex, 0xffc070, 0, true)); st.lit = new T.Sprite(lit); st.lit.position.copy(head); st.lit.scale.set(1.6, 1.6, 1); lamp.add(st.lit);
        // the word: de hond in gold, a halo round it
        const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
        g.font = 'bold 54px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = 'rgba(255,190,80,0.9)'; g.shadowBlur = 14; g.fillStyle = '#ffe2a0'; g.fillText('de hond', 128, 50);
        const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; st.tex.push(tex);
        st.word = W.add(new T.Sprite(own(W.GlowMat(tex, 0xffffff, 0, true))), 0, 0, 0, null, { ride: true }); st.word.scale.set(1.4, 0.52, 1);
        st.wordHalo = W.add(new T.Sprite(own(W.GlowMat(W.glowTex, 0xffc860, 0, true))), 0, 0, 0, null, { ride: true }); st.wordHalo.scale.set(1.2, 1.2, 1);
        this.update(W, 0, 0);
      },
      update(W, t, dt) {
        if (!st) return;
        const T = W.THREE, lamp = st.lamp, to = lamp.localToWorld(st.head.clone());
        // the word: from up the street behind the eye, over his head, into the lamp, in an arc
        const u = W.clamp((t - (TL - 1.5)) / 1.5, 0, 1), from = new T.Vector3(1.0, 2.4, 17);
        const p = from.clone().lerp(to, W.smooth(u)); p.y += 0.5 * Math.sin(Math.PI * u);
        const show = t > TL - 1.5 && t < TL + 0.05;
        st.word.position.copy(p); st.wordHalo.position.copy(p);
        st.word.material.opacity = show ? Math.min(1, (t - TL + 1.5) * 4) : 0; st.wordHalo.material.opacity = show ? 0.7 : 0;
        // the lamp catches: a flare, then its own glows and a warm halo of ours that stays
        const caught = t >= TL;
        st.glass.material = caught ? W.PM.lampHead : st.deadGlass;
        const f = caught ? Math.exp(-(t - TL) * 3) : 0; st.flare.material.opacity = 0.9 * f; st.flare.scale.setScalar(0.8 + 3 * f);
        st.lit.material.opacity = caught ? 0.5 * Math.min(1, (t - TL) * 3) : 0;
        if (t >= TL + 0.2 && t - dt < TL + 0.2) W.face('smug', 0.6);
        if (t >= TL + 0.9 && t - dt < TL + 0.9) W.face('deadpan');
        // the eye: low at the front left, pushing in a little, the street streaming away behind him
        const k = ease(W, t, 0, 8);
        W.cam(W.lerp(-2.0, -1.7, k), W.lerp(1.0, 1.15, k), W.lerp(-5.8, -5.0, k), -1.1, W.lerp(2.0, 2.05, k), 1.5, 54);
        W.drift(t, 0.6);
      },
      dispose(W) { if (st) { const PG = Object.values(W.PG); st.lamp.traverse(m => { if (m.isMesh && m.geometry && m.geometry.userData.kit && !PG.includes(m.geometry)) m.geometry.dispose(); }); for (const m of st.mats) m.dispose(); for (const x of st.tex) x.dispose(); } st = null; },
    };
  }

  // ---------- 2. By sunrise everyone was a person again. With the tourists you could not tell the difference. ----------
  E[1] = wrap(() => SET().bridge({ mode: 'dawn' }), { hold: 8 });

  // ---------- 3. A tourist asked him if he spoke English. He said: a little. ----------
  E[2] = wrap(() => SET().bridge({ mode: 'tourist' }), { hold: 8 });

  // ---------- 4 to 6. The terrace of shot 8, on the Amsterdam quay, at dawn. Nobody beams; they look. ----------
  const cafe = (o, extra) => wrap(() => SET().cafe(Object.assign({ town: 'amsterdam', fog: 0.75, face: 'deadpan', calm: true, waiter: true }, o)), o, Object.assign({ dogs: true }, extra, {
    build(W, s) { W.dawn(); if (extra && extra.build) extra.build(W, s); },
  }));
  // 4. He orders, in Dutch. The two at the near table look up; the window turns to him and waits.
  E[3] = cafe({ hold: 8, turnAt: 2.6, says: [['Een koffie, graag. En een bakje water voor de honden.', 'him', 0.4, 4.4]] }, {
    clock: t => Math.min(t, 2.6),   // the eye stays in its first creep: the push in belongs to the answer
    update(W, t) { W.rider.head.rotation.y = -0.42 + Math.sin(t * 1.1) * 0.03; W.drift(t, 0.35); },
  });
  // 5. The waiter answers in Dutch. The eye pushes in on him; a flicker of smug, a look at us, deadpan again.
  E[4] = cafe({ hold: 9, turnAt: -1, says: [['Komt eraan. Melk erbij?', 'C', 0.5, 4.0]] }, {
    clock: t => t + 2.2,   // the shot's second beat: the waiter talks, the eye pushes in
    update(W, t, dt) {
      const look = bump(W, t, 4.6, 0.25, 0.5);
      W.rider.head.rotation.y = W.lerp(-0.42, -0.98, look);
      if (t >= 3.7 && t - dt < 3.7) W.face('smug', 0.6);
      if (t >= 4.3 && t - dt < 4.3) W.face('deadpan');
    },
  });
  // 6. The woman at the near table, a head taller than him even sitting down. He looks up at her, at us, at her again.
  E[5] = cafe({ hold: 8, turnAt: -1, tallB: 1.25, says: [] }, {
    clock: t => Math.min(t, 2.6),
    update(W, t, dt, s) {
      const us = bump(W, t, 3.2, 0.3, 0.8), head = W.rider.head;
      head.rotation.order = 'YXZ';
      head.rotation.y = W.lerp(0.75, -0.98, us); head.rotation.x = W.lerp(0.3, 0, us);
      // the eye low, from across the road, with her and him both in the picture, so the difference shows
      const B = s.actor && s.actor('B'); if (!B) return;
      const T = W.THREE, b = B.getWorldPosition(new T.Vector3()), h = W.rider.obj.position, mx = (b.x + h.x) / 2, mz = (b.z + h.z) / 2;
      const k = ease(W, t, 0, 8);
      const lx = W.lerp(h.x, b.x, 0.45), lz = W.lerp(h.z, b.z, 0.45);
      W.cam(h.x + W.lerp(2.2, 1.9, k), 0.95, h.z + W.lerp(-4.2, -3.8, k), lx, 1.55, lz, 50);
      W.drift(t, 0.35);
    },
  });

  // ---------- 7. Nobody ever found out what caused it. The mills turned the right way again. ----------
  // The dyke at Kinderdijk at dawn, the mill field beside it; him riding home with the dogs a length ahead, seen from the side.
  E[6] = {
    hold: 9, dogs: true,
    build(W) {
      W.stage({ town: 'kinderdijk', theme: 'dyke', fog: 0.55, seed: 1307, preroll: 80 });
      W.dawn(); W.speed(8); W.face('deadpan');
      this.update(W, 0, 0);
    },
    update(W, t) {
      const k = ease(W, t, 0, 9);
      W.cam(W.lerp(5.4, 4.6, k), W.lerp(1.2, 1.5, k), W.lerp(3.4, 1.4, k), W.lerp(-1.2, -2.2, k), W.lerp(1.9, 2.4, k), W.lerp(-2.4, -4.4, k), 50);
      W.drift(t, 0.5);
    },
  };

  // ---------- 8. The Tikkie. His bedroom of shot 6 the morning after; paid or already paid ----------
  E[7] = o => SET().bedroom({ ending: true, paid: !!(o && o.paid), time: '08:15', hold: 8 });

  // ---------- 9. The dogs had understood him all along. The front room of shot 9, at dawn outside; he says it. ----------
  E[8] = wrap(() => (window.NRCINE || [])[8], { hold: 8.5 }, {
    build(W) { W.dawn(); W.say('Braaf.', W.rider.obj, { from: 2.6, to: 6.5, dy: 2.2 }); },
    clock: t => (t < 3.9 ? t : 3.9 + 0.1 * (1 - Math.exp(-(t - 3.9)))),   // the first beat only: the eye never rises to the book
    update(W, t) { if (t > 3.9) W.drift(t, 0.35); },
  });

  // ---------- 10. The grammar book off the shelf: on the table, shut, the plastic off beside it ----------
  E[9] = wrap(() => SET().book({ still: true, hold: 7.5 }), { hold: 7.5 });
  // ---------- 11. Page two: the plural ----------
  E[10] = wrap(() => SET().book({ page: 2, hold: 9 }), { hold: 9 });

  // ---------- 12 and 13. His front door on the dike street (the street of shots 6 and 12), at dawn ----------
  // 12: he stands on the pavement at his door with the dogs, his omafiets against the wall. 13: the bike alone against the house,
  // the dogs on the step; the eye cranes up and the title comes up in the pale sky.
  const DOOR = { x: -5.7, z: -20.6 };
  function home(W, o) {
    const H = window.NRHOME || {};
    W.stage({ town: 'alblasserdam', theme: 'street', seed: H.SEED || 615, fog: 0.8, preroll: 50 });
    W.dawn(); W.speed(0); W.beam.visible = false;
    // the dead that walk the street and anything standing on his pavement are put away
    W.hide(m => (m.userData && m.userData.shuffle !== undefined) || (m.position && m.position.x < -4.4 && m.position.x > -7.6 && Math.abs(m.position.z - DOOR.z) < 3.5 && m.position.y < 1.2 && !m.isLight && m !== W.bike));
    const bike = W.add(W.bikeProp(), -7.55, 0, DOOR.z - 1.7, o.bikeRy == null ? 0 : o.bikeRy);
    W.ride(DOOR.z); W.place(DOOR.x); W.rider.showLamp(false);   // off the bike: no headlamp glow at his waist
    return bike;
  }
  E[11] = {
    hold: 8.5, dogs: true,
    build(W) {
      home(W, {});
      // his coat a little self-lit, as the README offers: the dawn behind him would leave him a shape against the windows
      this.coat = W.M.shirt.clone(); if (this.coat.emissive) { this.coat.emissive.setHex(0x4a2008); this.coat.emissiveIntensity = 1; }
      W.rider.coat(this.coat); W.rider.pose('standing'); W.face('deadpan');
      this.update(W, 0, 0);
    },
    update(W, t) {
      W.rider.obj.rotation.set(0, -Math.PI / 2, 0);   // facing the street
      W.lampLight.intensity = 0;   // off the bike his lamp's spot would only burn a hot spot on his coat
      const head = W.rider.head; head.rotation.order = 'YXZ'; head.rotation.y = W.lerp(0, 0.5, bump(W, t, 3.0, 0.4, 1.2)); head.rotation.x = W.lerp(0, -0.25, bump(W, t, 3.0, 0.4, 1.2));
      const k = ease(W, t, 0, 8.5);
      W.cam(W.lerp(-0.6, -1.3, k), W.lerp(1.45, 1.4, k), W.lerp(-16.2, -16.9, k), DOOR.x - 0.3, 1.3, DOOR.z - 0.6, 42);
      W.drift(t, 0.5);
    },
    dispose(W) { W.rider.restore(); if (this.coat) this.coat.dispose(); this.coat = null; },
  };
  E[12] = {
    hold: 9, dogs: true,
    build(W) {
      home(W, {});
      W.rider.pose('hidden');
      W.title('NACHTRIT', '', 3.6);
      this.update(W, 0, 0);
    },
    update(W, t) {
      W.rider.obj.rotation.set(0, -Math.PI / 2, 0);
      W.lampLight.intensity = 0;
      const k = ease(W, t, 0.6, 6.5);
      W.cam(W.lerp(-0.8, 1.6, k), W.lerp(1.1, 5.0, k), W.lerp(-16.6, -12.5, k), W.lerp(DOOR.x - 0.8, DOOR.x + 1, k), W.lerp(0.9, 5.5, k), W.lerp(DOOR.z - 0.8, DOOR.z - 6, k), W.lerp(44, 52, k));
      W.drift(t, 0.4);
    },
  };
})();

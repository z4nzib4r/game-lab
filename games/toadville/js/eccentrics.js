'use strict';
/*
 * Toadville's eccentrics: a roster of oddballs who wander their
 * neighbourhoods and, when they spot you, come after you — each with its own
 * walk, its own chase and its own gag when it catches you.
 *
 *   wander → (sees you) spot! → chase → caught you → gloat → cooldown
 *                                     ↘ ran out of puff → pant → cooldown
 *
 * Sight = within `sight` units AND no wall in between. You can always outrun
 * them by running (Shift / RUN); most of them outpace a walk.
 */
window.TN = window.TN || {};

TN.eccentrics = (function () {
  const A = () => TN.audio;

  // ---- little synth stings, one per character
  const SND = {
    spot() { A().tone({ freq: 320, to: 760, dur: 0.16, gain: 0.08 }); },
    horn() { const t = A().ctx && A().ctx.currentTime; if (!t) return; A().tone({ type: 'square', freq: 440, dur: 0.12, gain: 0.06, when: t }); A().tone({ type: 'square', freq: 440, dur: 0.16, gain: 0.06, when: t + 0.16 }); },
    rattle() { A().noise({ filter: 'bandpass', freq: 900, q: 2, dur: 0.45, gain: 0.25, attack: 0.02 }); },
    tuba() { const t = A().ctx && A().ctx.currentTime; if (!t) return; A().tone({ type: 'sawtooth', freq: 65, dur: 0.32, gain: 0.16, attack: 0.03, when: t }); A().tone({ type: 'sawtooth', freq: 87, dur: 0.45, gain: 0.16, attack: 0.03, when: t + 0.34 }); },
    clip() { A().tone({ type: 'square', freq: 660, dur: 0.05, gain: 0.05 }); },
    squeak() { A().tone({ freq: 1200, to: 1900, dur: 0.12, gain: 0.07 }); },
    shutter() { A().noise({ filter: 'highpass', freq: 3000, dur: 0.05, gain: 0.25 }); A().tone({ type: 'square', freq: 1800, dur: 0.03, gain: 0.04 }); },
    slide() { A().tone({ freq: 900, to: 260, dur: 1.0, gain: 0.06, attack: 0.05 }); },
    yawn() { A().tone({ type: 'triangle', freq: 330, to: 170, dur: 0.9, gain: 0.08, attack: 0.15 }); },
    dingdong() { const t = A().ctx && A().ctx.currentTime; if (!t) return; A().tone({ type: 'square', freq: 784, dur: 0.18, gain: 0.05, when: t }); A().tone({ type: 'square', freq: 622, dur: 0.3, gain: 0.05, when: t + 0.2 }); },
    uke() { const t = A().ctx && A().ctx.currentTime; if (!t) return; [392, 523, 659, 523].forEach((f, i) => A().tone({ type: 'triangle', freq: f, dur: 0.18, gain: 0.06, when: t + i * 0.13 })); },
    puff() { A().noise({ filter: 'lowpass', freq: 700, dur: 0.25, gain: 0.12, attack: 0.05 }); },
  };

  // ---- the roster
  const TYPES = {
    granny: {
      name: 'Hover-cart Gran', look: ['human', { skin: '#f0c8a8', shirt: '#ff8fb2', pants: '#b06bd6', shoe: '#5a3a5a', hair: '#ece8f4', bun: true, glasses: '#c9a040', build: 1.1, height: 0.95, accessory: 'cart' }],
      wander: 'push', chase: 'push', idle: 'push', speed: 1.3, chaseSpeed: 6.6, sight: 8.5, chaseTime: 6.5,
      spot: ['MY COUPONS!', 'Is that a BOGO?!', 'OUTTA MY AISLE!'], gotcha: ['Beep beep!', 'Clean-up on aisle YOU!'], gloat: 'cheer',
      effect: 'bowl', sfxSpot: 'horn', sfxCatch: 'rattle',
    },
    surveyor: {
      name: 'Survey Steve', look: ['human', { skin: '#c9e4ff', shirt: '#f2efe6', vest: '#7a9a4a', pants: '#5a5a6a', hair: '#6b4a2b', glasses: '#222', accessory: 'clipboard', height: 1.05 }],
      wander: 'idle', chase: 'flail', idle: 'mic', speed: 1.0, chaseSpeed: 5.0, sight: 9, chaseTime: 8,
      spot: ['Got a minute?!', 'QUICK SURVEY!', 'Excuse me! Sir! Toad!'], gotcha: ['Q1 of 47: how do you feel about frogs?', 'On a scale of 1 to 10…'], gloat: 'talk',
      effect: 'survey', sfxSpot: 'clip', sfxCatch: 'clip',
    },
    tubakid: {
      name: 'Marching Morty', look: ['alien', { skin: '#ffb070', shirt: '#c33b4a', pants: '#f2efe6', hat: 'shako', hatColor: '#c33b4a', accessory: 'tuba', height: 0.9 }],
      wander: 'march', chase: 'march', idle: 'march', speed: 1.4, chaseSpeed: 4.4, sight: 7.5, chaseTime: 7,
      spot: ['♪ OOM-PAH! ♪', '♪ FALL IN LINE! ♪'], gotcha: ['♪ BWAAAMP ♪'], gloat: 'march',
      effect: 'toot', sfxSpot: 'tuba', sfxCatch: 'tuba',
    },
    gnome: {
      name: 'Lawn Gnome', look: ['human', { skin: '#f0c8a8', shirt: '#2f6fe0', pants: '#5a3a2a', shoe: '#3a2a1a', beard: '#f5f5f5', hat: 'gnome', hatColor: '#d64545', scale: 0.62, build: 1.25 }],
      wander: 'idle', chase: 'hop', idle: 'idle', speed: 0.8, chaseSpeed: 5.4, sight: 6.5, chaseTime: 5.5, freezeWhenWatched: true,
      spot: ['Hee hee!', 'Pinchy time!', 'A TOAD!'], gotcha: ['Pinch!', 'Got yer ankle!'], gloat: 'cheer',
      effect: 'pinch', sfxSpot: 'squeak', sfxCatch: 'squeak',
    },
    skater: {
      name: 'Selfie Skye', look: ['alien', { skin: '#7fe0c8', shirt: '#ff4dc4', pants: '#2b2b3a', skates: '#ffe566', visorShades: true, accessory: 'selfie', height: 1.0 }],
      wander: 'skate', chase: 'skate', idle: 'selfie', speed: 3.0, chaseSpeed: 7.4, sight: 9.5, chaseTime: 6,
      spot: ['OMG a real toad!', 'Content!!', 'Hold still, bestie!'], gotcha: ['Say "ribbit"!', '#toadlife'], gloat: 'selfie',
      effect: 'selfie', sfxSpot: 'shutter', sfxCatch: 'shutter',
    },
    mime: {
      name: 'The Mime', look: ['human', { skin: '#f7f7f7', shirt: '#f7f7f7', stripes: 4, stripeColor: '#111', pants: '#111', glove: '#ffffff', mimeMouth: true, hat: 'beret', hatColor: '#111', height: 1.05, build: 0.85 }],
      wander: 'tiptoe', chase: 'tiptoe', idle: 'mimebox', speed: 1.0, chaseSpeed: 3.6, sight: 8, chaseTime: 9,
      spot: ['(silent gasp)', '(points at you, delighted)'], gotcha: ['…', '(bows silently)'], gloat: 'bow',
      effect: 'mime', sfxSpot: 'slide', sfxCatch: 'slide',
    },
    sleepwalker: {
      name: 'Sleepwalking Sal', look: ['human', { skin: '#e0b0a0', shirt: '#8fb0ff', stripes: 3, stripeColor: '#f2efe6', pants: '#8fb0ff', shoe: '#ff8fb2', eyesClosed: true, hat: 'nightcap', hatColor: '#5a7ad6', accessory: 'pillow' }],
      wander: 'zombie', chase: 'zombie', idle: 'zombie', speed: 1.0, chaseSpeed: 2.6, sight: 5, chaseTime: 10,
      spot: ['zzz… mom?', 'mmf… five more minutes'], gotcha: ['*YAWWWN*'], gloat: 'zombie',
      effect: 'yawn', sfxSpot: 'yawn', sfxCatch: 'yawn',
    },
    salesbot: {
      name: 'Sell-O-Tron 5000', look: ['robot', { skin: '#b8c0cc', shirt: '#d6a84a', visor: '#7bd88f', height: 1.05 }],
      wander: 'idle', chase: 'point', idle: 'wave', speed: 1.6, chaseSpeed: 5.8, sight: 9, chaseTime: 6.5,
      spot: ['VALUED CUSTOMER DETECTED', 'HAVE YOU HEARD OF TIMESHARES?'], gotcha: ['SPECIAL OFFER! SPECIAL OFFER!', 'COUPON DEPLOYED'], gloat: 'wave',
      effect: 'coupon', sfxSpot: 'dingdong', sfxCatch: 'dingdong',
    },
    hula: {
      name: 'Hula Hank', look: ['human', { skin: '#c88a60', shirt: '#ff9f43', pants: '#c88a60', hair: null, fringe: '#f2efe6', mustache: '#f2efe6', skirt: '#7bc45a', lei: '#ff8fd8', build: 1.25, height: 0.98 }],
      wander: 'hula', chase: 'hula', idle: 'hula', speed: 0.7, chaseSpeed: 3.4, sight: 7.5, chaseTime: 8,
      spot: ['Aloha, little buddy!', 'Shake it with me!'], gotcha: ['Hips don\'t lie!'], gloat: 'hula',
      effect: 'hula', sfxSpot: 'uke', sfxCatch: 'uke',
    },
  };

  // Where they hang out (lat/lon boxes on the planet).
  const ROSTER = [
    ['granny', [-4, 4], [-25, 48]], ['granny', [-5, 5], [148, 212]],
    ['surveyor', [-17, -3], [44, 62]], ['surveyor', [-26, 26], [62, 138]],
    ['tubakid', [18, 30], [-25, 45]],
    ['gnome', [18, 30], [25, 45]], ['gnome', [18, 30], [28, 45]], ['gnome', [-26, -14], [62, 100]],
    ['gnome', [-20, 20], [-140, -50]], ['gnome', [-20, 20], [-140, -50]],
    ['skater', [-3, 3], [-30, 60]], ['skater', [28, 34], [-60, 60]],
    ['mime', [-17, -4], [44, 60]],
    ['sleepwalker', [-26, 26], [62, 138]],
    ['salesbot', [-6, 26], [150, 212]], ['salesbot', [-20, 20], [62, 138]], ['salesbot', [-20, 20], [-130, -60]],
    ['hula', [17, 30], [-10, 20]],
  ];

  let W, L, P, rng;
  const list = [];

  function randomIn(area) {
    for (let k = 0; k < 25; k++) {
      const p = P.vec(rng.range(area.lat[0], area.lat[1]), rng.range(area.lon[0], area.lon[1]));
      if (!L.solids.some(s => P.inside(p, s, 0.7))) return p;
    }
    return P.vec(area.lat[0], area.lon[0]);
  }

  function spawn(world, random) {
    W = world; L = W.L; P = TN.planet; rng = random;
    for (const [key, lat, lon] of ROSTER) {
      const def = TYPES[key];
      const c = TN.chars.make(def.look[0], Object.assign({}, def.look[1]));
      c.lookAround = false;
      const anchor = new THREE.Group(); anchor.add(c.root); W.planet.add(anchor); c.anchor = anchor;
      const area = { lat, lon };
      const e = { key, def, c, area, p: randomIn(area), target: null, state: 'wander', t: 0, wait: rng.range(0, 2),
        cooldown: rng.range(0, 3), chaseT: 0, bubble: null, lastD: 1e9, stuck: 0, scan: rng.range(0, 0.25), orbitA: 0 };
      e.target = randomIn(area);
      c.setAction(def.idle);
      list.push(e);
    }
    return list;
  }

  function sees(e, pp) {
    if (e.p.distanceTo(pp) > e.def.sight) return false;
    const q = new THREE.Vector3();
    for (let i = 1; i < 10; i++) { q.copy(e.p).lerp(pp, i / 10); P.snap(q); for (const s of L.blockers) if (P.inside(q, s, 0)) return false; }
    return true;
  }
  function say(e, pool, dur) { e.bubble = { text: Array.isArray(pool) ? rng.pick(pool) : pool, t: 0, dur: dur || 2.2 }; }
  function move(e, target, speed, dt) {
    const before = P.arc(e.p, target);
    e.c.faceTo(P.headingTo(e.p, target));
    P.toward(e.p, target, speed * dt);
    for (const s of L.solids) P.pushOut(e.p, 0.32, s);
    e.c.travel(speed * dt);
    // stuck on a wall? remember it
    if (before > e.lastD - 0.05 * speed * dt) e.stuck += dt; else e.stuck = 0;
    e.lastD = before;
    return before;
  }

  // ctx: { player: {p, fx}, hit(e, effect), flash(), playerFacing }
  function update(dt, ctx) {
    const pp = ctx.player.p;
    for (const e of list) {
      const def = e.def, c = e.c;
      e.t += dt;
      e.cooldown = Math.max(0, e.cooldown - dt);
      if (e.bubble) { e.bubble.t += dt; if (e.bubble.t > e.bubble.dur) e.bubble = null; }
      const dist = e.p.distanceTo(pp);
      const near = dist < 45;
      c.anchor.visible = near;
      let speed = 0, anim = def.idle;

      if (e.state === 'wander') {
        if (e.wait > 0) { e.wait -= dt; anim = def.idle; }
        else {
          const left = move(e, e.target, def.speed, dt);
          speed = def.speed; anim = def.wander;
          if (left < 0.6 || e.stuck > 1.2) { e.target = randomIn(e.area); e.wait = rng.range(0.6, 3.5); e.lastD = 1e9; e.stuck = 0; }
        }
        e.scan -= dt;
        if (e.scan <= 0) {
          e.scan = 0.2;
          if (e.cooldown <= 0 && ctx.player.fx.safe <= 0 && sees(e, pp)) {
            e.state = 'spot'; e.t = 0; say(e, def.spot, 1.8);
            if (near) { SND.spot(); SND[def.sfxSpot](); }
          }
        }
      } else if (e.state === 'spot') {
        c.faceTo(P.headingTo(e.p, pp)); anim = def.key === 'mime' ? 'mimebox' : 'cheer';
        if (e.t > 0.7) { e.state = 'chase'; e.t = 0; e.chaseT = 0; e.lastD = 1e9; e.stuck = 0; }
      } else if (e.state === 'chase') {
        e.chaseT += dt;
        // gnomes freeze like statues while you're looking their way
        if (def.freezeWhenWatched && ctx.watching(e)) { anim = 'idle'; c.faceTo(P.headingTo(e.p, pp)); }
        else { move(e, pp, def.chaseSpeed, dt); speed = def.chaseSpeed; anim = def.chase; }
        if (e.key === 'skater' && dist < 2.6) { e.state = 'orbit'; e.t = 0; e.orbitA = 0; }
        else if (e.key === 'mime' && dist < 4.8) { e.state = 'pull'; e.t = 0; SND.slide(); }
        else if (dist < 0.95 && ctx.player.fx.safe <= 0) {
          ctx.hit(e, def.effect); say(e, def.gotcha, 2.6); SND[def.sfxCatch]();
          e.state = 'gloat'; e.t = 0;
        } else if (e.chaseT > def.chaseTime || dist > def.sight * 2.2 || e.stuck > 2 || ctx.player.fx.safe > 0.5) {
          e.state = 'tired'; e.t = 0; say(e, def.key === 'salesbot' ? 'LOW BATTERY…' : def.key === 'mime' ? '(mimes being tired)' : 'huff… puff…', 2); if (near) SND.puff();
        }
      } else if (e.state === 'orbit') {   // skater: circles you, snapping pics
        e.orbitA += dt * 2.6;
        const f = P.frame(pp);
        const target = pp.clone().addScaledVector(f.east, Math.cos(e.orbitA) * 2.2).addScaledVector(f.north, Math.sin(e.orbitA) * 2.2);
        P.snap(target);
        move(e, target, 9, dt); speed = 1; anim = 'selfie';
        c.faceTo(P.headingTo(e.p, pp));
        ctx.player.fx.slow = Math.max(ctx.player.fx.slow, 0.4);
        if (Math.floor(e.t / 0.6) !== Math.floor((e.t - dt) / 0.6)) { ctx.flash(); SND.shutter(); }
        if (e.t > 3.6) { say(e, def.gotcha, 2.2); e.state = 'gloat'; e.t = 0; ctx.player.fx.safe = Math.max(ctx.player.fx.safe, 2.5); }
      } else if (e.state === 'pull') {     // mime: hauls you in on an invisible rope…
        anim = 'pullrope'; c.faceTo(P.headingTo(e.p, pp));
        ctx.player.fx.pull = { to: e.p, t: 0.1 };
        if (dist < 1.1 || e.t > 3) {      // …then traps you in an invisible box
          ctx.hit(e, 'mime'); say(e, def.gotcha, 2.4); e.state = 'gloat'; e.t = 0;
        }
      } else if (e.state === 'gloat') {
        anim = def.gloat;
        if (e.key === 'skater') { move(e, e.target, def.chaseSpeed, dt); speed = def.chaseSpeed; anim = 'skate'; }
        else c.faceTo(P.headingTo(e.p, pp));
        if (e.t > 2.4) { e.state = 'wander'; e.cooldown = 11; e.target = randomIn(e.area); e.lastD = 1e9; }
      } else if (e.state === 'tired') {
        anim = def.key === 'salesbot' || def.key === 'mime' ? 'slump' : 'pant';
        if (e.t > 2.2) { e.state = 'wander'; e.cooldown = 7; e.target = randomIn(e.area); e.lastD = 1e9; }
      }

      if (c.action !== anim) c.setAction(anim);
      if (near) {
        c.update(dt, { speed: speed > 0 ? Math.min(1.2, speed / 5 + 0.25) : 0, turnRate: 10 });
        W.place(c, e.p);
      }
    }
  }

  return { TYPES, spawn, update, list, SND };
})();

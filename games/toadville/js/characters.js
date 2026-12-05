'use strict';
/*
 * Procedural characters. One biped rig (hips → torso → neck/head, shoulders →
 * elbows, hips → knees) dressed up as toads, humans, aliens and robots, with
 * hats, glasses, beards and props. Animation is pose-based: each action
 * produces a target pose every frame and joints ease toward it. When a
 * character is moving, the walk cycle drives the legs and an "upper body"
 * action (flail, push, zombie, selfie…) can ride on top of it.
 *
 * Local space: character faces +Z, left side is +X, feet on y = 0.
 */
window.TN = window.TN || {};

TN.chars = (function () {
  const G = () => TN.gfx;
  const JOINTS = ['hipsY', 'rootY', 'torsoX', 'torsoY', 'torsoZ', 'headX', 'headY', 'headZ',
    'lShX', 'lShZ', 'lElX', 'rShX', 'rShZ', 'rElX', 'lHipX', 'lHipZ', 'lKneeX', 'rHipX', 'rHipZ', 'rKneeX'];
  // actions that pose the whole body (legs too); the rest layer on the walk cycle
  const FULL = new Set(['post', 'dig', 'scrub', 'drum', 'strum', 'keys', 'cheer', 'dance', 'slump', 'sit', 'sitphone', 'sitstrum',
    'sleep', 'hula', 'pant', 'hop', 'mimebox', 'pullrope', 'dizzy', 'yawn', 'bow']);

  const PRESETS = {
    toad:     { kind: 'toad', skin: '#6fbf73', belly: '#d8efb0', shirt: '#2d2a45', pants: '#2a2a38', shoe: '#e8e2d0', build: 1, height: 1 },
    landlord: { kind: 'human', skin: '#e7a57f', shirt: '#f2efe6', pants: '#5a4630', shoe: '#2c1e14', build: 1.35, height: 1.08,
                hair: null, mustache: '#5a3b22', accessory: 'clipboard', vest: '#ff9f43' },
    exec:     { kind: 'human', skin: '#9ec3ff', shirt: '#2b1f45', pants: '#2b1f45', shoe: '#111', build: 0.9, height: 1.22,
                hair: '#140f20', tie: '#ff3d71', shades: true, accessory: 'briefcase' },
    alien:    { kind: 'alien', skin: '#c68bff', shirt: '#3c5a80', pants: '#2b2b3a', shoe: '#222', build: 1, height: 1 },
  };

  function makeEye(skin, r, pupilColor) {
    const g = new THREE.Group();
    g.add(G().sphere(r * 1.15, skin, [0, 0, 0], 14));
    g.add(G().sphere(r * 0.86, '#ffffff', [0, 0.01, r * 0.42], 14, { rough: 0.3 }));
    const pupil = G().sphere(r * 0.42, pupilColor || '#111', [0, 0.01, r * 1.08], 10, { rough: 0.2 });
    g.add(pupil);
    g.userData.pupil = pupil;
    return g;
  }

  // Hats sit on top of any head. y = top of the skull, r = head radius.
  function addHat(head, type, color, y, r) {
    const g = G();
    if (type === 'gnome') {
      const cone = g.mesh(new THREE.ConeGeometry(r * 0.95, r * 2.6, 14), g.mat(color || '#d64545'));
      cone.position.set(0, y + r * 1.1, -r * 0.1); cone.rotation.x = -0.15; head.add(cone);
    } else if (type === 'beret') {
      const b = g.sphere(1, color || '#111', null, 14); b.scale.set(r * 1.05, r * 0.32, r * 1.05); b.position.set(r * 0.15, y - r * 0.05, 0); b.rotation.z = -0.2; head.add(b);
      head.add(g.cyl(0.015, 0.015, 0.06, color || '#111', [r * 0.15, y + r * 0.28, 0], 6));
    } else if (type === 'nightcap') {
      const cone = g.mesh(new THREE.ConeGeometry(r * 0.95, r * 2.4, 12), g.mat(color || '#5a7ad6'));
      cone.position.set(0, y + r * 0.7, -r * 0.3); cone.rotation.x = -1.0; head.add(cone);
      head.add(g.sphere(r * 0.22, '#ffffff', [0, y + r * 0.9, -r * 1.45], 8));
    } else if (type === 'shako') {
      head.add(g.cyl(r * 0.75, r * 0.82, r * 1.4, color || '#c33b4a', [0, y + r * 0.55, 0], 16));
      head.add(g.box(r * 1.3, 0.025, r * 0.6, '#111', [0, y - r * 0.12, r * 0.5]));
      const plume = g.sphere(r * 0.3, '#ffffff', [0, y + r * 1.5, 0], 10); plume.scale.y = 1.8; head.add(plume);
    } else if (type === 'helmet') {
      const h = g.sphere(r * 1.08, color || '#2f6fe0', [0, y - r * 0.55, 0], 16); h.scale.y = 0.8; head.add(h);
    }
  }

  function make(type, opts) {
    const base = PRESETS[type] || Object.assign({}, PRESETS.toad, { kind: type, shoe: '#2c1e14', pants: '#3a3a48' });
    const o = Object.assign({}, base, opts || {});
    const G_ = G();
    const b = o.build, H = o.height;
    const root = new THREE.Group();
    const body = new THREE.Group();
    body.scale.setScalar(o.scale || 1);
    root.add(body);

    const legLen = 0.46 * H;
    const hips = new THREE.Group(); hips.position.y = legLen; body.add(hips);
    const torso = new THREE.Group(); hips.add(torso);

    // ---- torso
    const torsoH = (o.kind === 'toad' ? 0.42 : 0.5) * H;
    const tw = 0.27 * b;
    if (o.kind === 'toad') {
      const belly = G_.sphere(1, o.shirt, null, 20);
      belly.scale.set(tw * 1.25, torsoH * 0.62, tw * 1.05); belly.position.y = torsoH * 0.45;
      torso.add(belly);
      const front = G_.sphere(1, o.belly, null, 16);
      front.scale.set(tw * 0.8, torsoH * 0.42, tw * 0.5); front.position.set(0, torsoH * 0.38, tw * 0.62);
      torso.add(front);
      if (o.stripe) { const st = G_.torus(tw * 1.12, 0.02, o.stripe, [0, torsoH * 0.55, 0]); st.rotation.x = Math.PI / 2; st.scale.set(1, 0.9, 1); torso.add(st); }
    } else if (o.kind === 'robot') {
      torso.add(G_.box(tw * 2.2, torsoH, tw * 1.6, G_.mat(o.shirt, { metal: 0.6, rough: 0.35 }), [0, torsoH * 0.5, 0]));
      torso.add(G_.box(tw * 1.2, torsoH * 0.45, 0.02, G_.mat('#111', { emissive: '#ff4d6d', ei: 0.6 }), [0, torsoH * 0.55, tw * 0.81]));
    } else {
      const t = G_.capsule(tw, torsoH * 0.55, o.shirt);
      t.scale.set(1, 1, 0.78); t.position.y = torsoH * 0.5; torso.add(t);
      if (o.vest) { const v = G_.capsule(tw * 1.04, torsoH * 0.3, o.vest); v.scale.set(1, 1, 0.8); v.position.y = torsoH * 0.42; torso.add(v); }
      if (o.tie) {
        torso.add(G_.box(0.06, torsoH * 0.5, 0.02, o.tie, [0, torsoH * 0.55, tw * 0.8]));
        torso.add(G_.box(0.18, 0.05, 0.05, '#f2efe6', [0, torsoH * 0.85, tw * 0.7]));
      }
    }
    if (o.stripes) {   // horizontal stripes: mime shirts, pyjamas
      for (let k = 0; k < o.stripes; k++) {
        const st = G_.torus(tw * 1.02, 0.022, o.stripeColor || '#111', [0, torsoH * (0.25 + k * 0.6 / o.stripes), 0]);
        st.rotation.x = Math.PI / 2; st.scale.set(1, 0.8, 1); torso.add(st);
      }
    }
    if (o.lei) { const lei = G_.torus(tw * 0.85, 0.045, o.lei, [0, torsoH * 0.9, 0.02]); lei.rotation.x = Math.PI / 2 - 0.3; torso.add(lei); }

    // ---- head
    const neck = new THREE.Group(); neck.position.y = torsoH * (o.kind === 'toad' ? 0.82 : 0.98); torso.add(neck);
    const head = new THREE.Group(); neck.add(head);
    const eyes = [];
    let hr = 0.2 * H, top = 0.4 * H;
    if (o.kind === 'toad') {
      hr = 0.25 * H; top = hr * 1.25;
      const skull = G_.sphere(1, o.skin, null, 22);
      skull.scale.set(hr * 1.3, hr * 0.78, hr * 1.08); skull.position.y = hr * 0.55; head.add(skull);
      const jaw = G_.sphere(1, o.belly, null, 16);
      jaw.scale.set(hr * 1.1, hr * 0.38, hr * 0.9); jaw.position.set(0, hr * 0.28, hr * 0.22); head.add(jaw);
      const mouth = G_.torus(hr * 0.75, 0.012, '#1e2a1a', [0, hr * 0.42, hr * 0.42], Math.PI * 0.8);
      mouth.rotation.set(Math.PI / 2 + 0.25, 0, Math.PI * 1.1); head.add(mouth);
      for (const s of [-1, 1]) { const e = makeEye(o.skin, hr * 0.36); e.position.set(s * hr * 0.55, hr * 1.05, hr * 0.42); head.add(e); eyes.push(e); }
      if (o.hat === 'beanie') {
        const bn = G_.sphere(1, o.hatColor || '#d64545', null, 16); bn.scale.set(hr * 1.1, hr * 0.5, hr * 0.95); bn.position.set(0, hr * 1.0, -hr * 0.25); head.add(bn);
      } else if (o.hat === 'cap') {
        head.add(G_.cyl(hr * 0.9, hr * 0.95, hr * 0.3, o.hatColor || '#2f6fe0', [0, hr * 1.02, -hr * 0.2], 16));
        head.add(G_.box(hr * 1.1, 0.02, hr * 0.7, o.hatColor || '#2f6fe0', [0, hr * 0.9, hr * 0.45]));
      } else if (o.hat === 'headphones') {
        head.add(G_.torus(hr * 1.05, 0.025, '#222', [0, hr * 0.75, -hr * 0.1], Math.PI));
        for (const s of [-1, 1]) head.add(G_.cyl(0.07, 0.07, 0.06, '#ff5a5a', [s * hr * 1.22, hr * 0.6, -hr * 0.1], 12));
      } else if (o.hat) addHat(head, o.hat, o.hatColor, hr * 0.95, hr);
    } else if (o.kind === 'human') {
      hr = 0.2 * H; top = hr * 2.0;
      head.add(G_.sphere(hr, o.skin, [0, hr * 1.05, 0], 20));
      head.add(G_.sphere(hr * 0.22, o.skin, [0, hr * 0.95, hr * 0.98], 10));
      for (const s of [-1, 1]) { const ear = G_.sphere(hr * 0.25, o.skin, [s * hr * 0.98, hr * 1.0, 0], 8); ear.scale.z = 0.5; head.add(ear); }
      if (o.hair) { const hair = G_.sphere(hr * 1.04, o.hair, [0, hr * 1.12, -hr * 0.08], 18); hair.scale.set(1, 0.75, 1); head.add(hair); }
      if (o.bun) { head.add(G_.sphere(hr * 0.45, o.hair || '#ddd', [0, hr * 1.95, -hr * 0.45], 12)); }
      if (o.fringe) { for (const s of [-1, 1]) { const f = G_.sphere(hr * 0.42, o.fringe, [s * hr * 0.82, hr * 1.1, -hr * 0.25], 10); f.scale.set(0.6, 0.9, 1); head.add(f); } }
      if (o.mustache) head.add(G_.box(hr * 0.9, hr * 0.16, hr * 0.15, o.mustache, [0, hr * 0.74, hr * 0.92]));
      if (o.beard) { const bd = G_.mesh(new THREE.ConeGeometry(hr * 0.75, hr * 1.6, 12), G_.mat(o.beard)); bd.position.set(0, hr * 0.1, hr * 0.55); bd.rotation.x = Math.PI; head.add(bd); }
      if (o.mimeMouth) head.add(G_.box(hr * 0.5, hr * 0.07, hr * 0.06, '#111', [0, hr * 0.62, hr * 0.97]));
      if (o.shades) {
        head.add(G_.box(hr * 1.6, hr * 0.32, hr * 0.12, '#0b0b10', [0, hr * 1.12, hr * 0.92], { rough: 0.15, metal: 0.4 }));
      } else if (o.eyesClosed) {
        for (const s of [-1, 1]) head.add(G_.box(hr * 0.3, hr * 0.05, hr * 0.05, '#222', [s * hr * 0.36, hr * 1.13, hr * 0.94]));
      } else {
        for (const s of [-1, 1]) head.add(G_.sphere(hr * 0.13, '#111', [s * hr * 0.36, hr * 1.15, hr * 0.9], 8));
      }
      if (o.glasses) {
        for (const s of [-1, 1]) { const ring = G_.torus(hr * 0.24, 0.012, o.glasses, [s * hr * 0.36, hr * 1.15, hr * 0.95]); head.add(ring); }
        head.add(G_.box(hr * 0.25, 0.015, 0.015, o.glasses, [0, hr * 1.17, hr * 0.97]));
      }
      if (o.hat) addHat(head, o.hat, o.hatColor, hr * 2.0, hr);
    } else if (o.kind === 'robot') {
      hr = 0.22 * H; top = hr * 2.1;
      const metal = G_.mat(o.skin, { metal: 0.6, rough: 0.3 });
      head.add(G_.box(hr * 1.9, hr * 1.5, hr * 1.6, metal, [0, hr * 0.95, 0]));
      head.add(G_.box(hr * 1.6, hr * 0.42, 0.03, G_.mat('#0a1a22', { emissive: o.visor || '#7fd1ff', ei: 1.2 }), [0, hr * 1.05, hr * 0.81]));
      head.add(G_.cyl(0.012, 0.012, hr * 0.9, '#333', [0, hr * 2.1, 0], 6));
      const bulb = G_.sphere(0.05, '#ff4d6d', [0, hr * 2.6, 0], 10, { emissive: '#ff4d6d', ei: 1 }); head.add(bulb);
      if (o.hat) addHat(head, o.hat, o.hatColor, hr * 1.7, hr);
    } else {   // alien: blobby head, one big eye, antenna
      hr = 0.24 * H; top = hr * 2.2;
      const skull = G_.sphere(1, o.skin, null, 18); skull.scale.set(hr, hr * 1.15, hr); skull.position.y = hr * 1.1; head.add(skull);
      const e = makeEye(o.skin, hr * 0.45); e.position.set(0, hr * 1.25, hr * 0.72); head.add(e); eyes.push(e);
      if (o.visorShades) head.add(G_.box(hr * 1.4, hr * 0.32, hr * 0.12, '#ff4dc4', [0, hr * 1.27, hr * 0.95], { rough: 0.15, metal: 0.4 }));
      if (o.hat) addHat(head, o.hat, o.hatColor, hr * 2.15, hr);
      else {
        head.add(G_.cyl(0.012, 0.012, hr * 0.8, '#333', [0, hr * 2.5, 0], 6));
        head.add(G_.sphere(0.05, o.antenna || '#ffe566', [0, hr * 2.92, 0], 10, { emissive: o.antenna || '#ffe566', ei: 0.8 }));
      }
    }

    // ---- arms
    const armLen = 0.26 * H, armR = 0.065 * Math.min(1.25, b);
    const shoulderX = tw * (o.kind === 'toad' ? 1.12 : o.kind === 'robot' ? 1.2 : 1.05);
    function arm(side) {
      const sh = new THREE.Group(); sh.position.set(side * shoulderX, torsoH * (o.kind === 'toad' ? 0.66 : 0.86), 0); torso.add(sh);
      const upper = G_.capsule(armR, armLen * 0.6, o.kind === 'toad' ? o.skin : o.kind === 'robot' ? '#9aa3b0' : o.shirt); upper.position.y = -armLen * 0.45; sh.add(upper);
      const el = new THREE.Group(); el.position.y = -armLen * 0.9; sh.add(el);
      const fore = G_.capsule(armR * 0.9, armLen * 0.55, o.kind === 'human' ? o.shirt : o.kind === 'robot' ? '#9aa3b0' : o.skin); fore.position.y = -armLen * 0.4; el.add(fore);
      el.add(G_.sphere(armR * 1.35, o.glove || o.skin, [0, -armLen * 0.85, 0], 10));
      const handAnchor = new THREE.Group(); handAnchor.position.y = -armLen * 0.9; el.add(handAnchor);
      return { sh, el, hand: handAnchor };
    }
    const L = arm(1), R = arm(-1);

    // ---- legs
    function leg(side) {
      const hip = new THREE.Group(); hip.position.set(side * tw * 0.5, 0, 0); hips.add(hip);
      const thigh = G_.capsule(0.085 * Math.min(1.3, b), legLen * 0.3, o.kind === 'toad' ? o.skin : o.pants); thigh.position.y = -legLen * 0.25; hip.add(thigh);
      const knee = new THREE.Group(); knee.position.y = -legLen * 0.5; hip.add(knee);
      const shin = G_.capsule(0.075 * Math.min(1.3, b), legLen * 0.3, o.kind === 'toad' ? o.skin : o.pants); shin.position.y = -legLen * 0.22; knee.add(shin);
      const foot = G_.sphere(1, o.kind === 'toad' ? o.skin : o.shoe, null, 12);
      foot.scale.set(o.kind === 'toad' ? 0.11 : 0.085, 0.045, o.kind === 'toad' ? 0.15 : 0.13);
      foot.position.set(0, -legLen * 0.46, 0.05); knee.add(foot);
      if (o.kind === 'toad' && o.shoe) { const sn = G_.sphere(1, o.shoe, null, 12); sn.scale.set(0.1, 0.06, 0.14); sn.position.set(0, -legLen * 0.44, 0.04); knee.add(sn); }
      if (o.skates) { for (const z of [-0.06, 0.06]) knee.add(G_.cyl(0.03, 0.03, 0.03, o.skates, [0, -legLen * 0.5, z + 0.04], 8)); }
      return { hip, knee };
    }
    const LL = leg(1), RL = leg(-1);
    if (o.kind === 'robot') {   // no legs: it hovers
      LL.hip.visible = RL.hip.visible = false;
      const skirt = G_.mesh(new THREE.ConeGeometry(tw * 1.1, legLen * 0.8, 16), G_.mat('#6b7280', { metal: 0.5, rough: 0.4 }));
      skirt.rotation.x = Math.PI; skirt.position.y = -legLen * 0.35; hips.add(skirt);
      const glow = G_.cyl(tw * 0.7, tw * 0.7, 0.03, new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.8, toneMapped: false }), [0, -legLen * 0.78, 0], 16, { noCast: true });
      hips.add(glow);
    }
    if (o.skirt) {   // grass skirt
      const sk = G_.mesh(new THREE.CylinderGeometry(tw * 1.0, tw * 1.35, legLen * 0.55, 14, 1, true), G_.mat(o.skirt, { side: THREE.DoubleSide, flat: true }));
      sk.position.y = -legLen * 0.2; hips.add(sk);
    }

    // ---- props
    let prop = null;
    const acc = o.accessory;
    if (acc === 'clipboard') {
      prop = new THREE.Group();
      prop.add(G_.box(0.22, 0.3, 0.02, '#a07040'));
      prop.add(G_.box(0.18, 0.24, 0.022, '#f5f1e6', [0, -0.01, 0.002]));
      prop.position.set(0, -0.08, 0.06); prop.rotation.x = -1.2;
      L.hand.add(prop);
    } else if (acc === 'briefcase') {
      prop = new THREE.Group();
      prop.add(G_.box(0.34, 0.24, 0.09, '#3a2516', [0, -0.14, 0]));
      prop.add(G_.torus(0.05, 0.012, '#c9a040', [0, 0.0, 0], Math.PI));
      R.hand.add(prop);
    } else if (acc === 'cart') {   // hover shopping cart, pushed in front
      prop = new THREE.Group();
      const wire = G_.mat('#c9ced8', { metal: 0.7, rough: 0.3 });
      prop.add(G_.box(0.55, 0.04, 0.7, wire, [0, 0.42, 0]));
      for (const sx of [-1, 1]) prop.add(G_.box(0.03, 0.35, 0.7, wire, [sx * 0.27, 0.6, 0]));
      prop.add(G_.box(0.55, 0.35, 0.03, wire, [0, 0.6, 0.35]), G_.box(0.55, 0.35, 0.03, wire, [0, 0.6, -0.35]));
      prop.add(G_.cyl(0.02, 0.02, 0.6, '#ff5a5a', [0, 0.85, -0.42], 8)).children;
      prop.children[prop.children.length - 1].rotation.z = Math.PI / 2;
      const goods = ['#ffd166', '#7bd88f', '#ff8fd8', '#7fd1ff'];
      goods.forEach((c, i) => prop.add(G_.box(0.16, 0.16 + (i % 2) * 0.1, 0.14, c, [-0.15 + (i % 2) * 0.3, 0.55 + (i > 1 ? 0.12 : 0), -0.15 + Math.floor(i / 2) * 0.3])));
      prop.add(G_.cyl(0.26, 0.26, 0.03, new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.7, toneMapped: false }), [0, 0.12, 0], 16, { noCast: true }));
      prop.position.set(0, 0, 0.78);
      body.add(prop);
    } else if (acc === 'tuba') {
      prop = new THREE.Group();
      const brass = G_.mat('#e0b84a', { metal: 0.85, rough: 0.25 });
      const coil = G_.torus(0.28, 0.06, brass); coil.rotation.y = Math.PI / 2; prop.add(coil);
      const bell = G_.mesh(new THREE.CylinderGeometry(0.28, 0.06, 0.35, 18, 1, true), brass); bell.position.set(0.05, 0.42, -0.1); bell.rotation.x = -0.4; prop.add(bell);
      prop.position.set(0.05, torsoH * 0.55, 0.12);
      torso.add(prop);
    } else if (acc === 'selfie') {
      prop = new THREE.Group();
      prop.add(G_.cyl(0.012, 0.012, 0.7, '#222', [0, -0.35, 0], 6));
      const ph = G_.box(0.1, 0.16, 0.015, '#111', [0, -0.72, 0.02]); prop.add(ph);
      prop.position.set(0, 0, 0.05);
      R.hand.add(prop);
    } else if (acc === 'pillow') {
      prop = G_.box(0.34, 0.08, 0.24, '#f2efe6', [0, -0.05, 0.05]); prop.rotation.x = 0.4;
      L.hand.add(prop);
    }

    const pose = {}; for (const k of JOINTS) pose[k] = 0;
    const c = {
      root, body, hips, torso, neck, head, L, R, LL, RL, eyes, opts: o, legLen, prop, headTop: legLen + torsoH + top,
      action: 'idle', t: Math.random() * 10, phase: 0, speed: 0,
      hitL: 0, hitR: 0, beat: 0, intensity: 1, facing: 0, targetFacing: null, blink: 0,
      pose, actionT: 0,
      setAction(a) { if (c.action !== a) { c.action = a; c.actionT = 0; } },
      hit(side) { if (side === 'L') c.hitL = 1; else c.hitR = 1; },
      faceTo(angle) { c.targetFacing = angle; },
      travel(dist) { c.phase += dist * (Math.PI * 2) / (1.35 * H * (o.scale || 1)); },
      update(dt, ctx) { animate(c, dt, ctx || {}); },
      attach(obj, where) { (where === 'R' ? R.hand : where === 'L' ? L.hand : torso).add(obj); },
    };
    return c;
  }

  // ------------------------------------------------------------------ poses
  function walkPose(c, P) {
    const ph = c.phase, s = c.speed, A = 0.45 + 0.35 * Math.min(1, s);
    P.lHipX = -Math.sin(ph) * A; P.rHipX = Math.sin(ph) * A;
    P.lKneeX = Math.max(0, Math.cos(ph)) * 1.1 * Math.min(1, s + 0.3);
    P.rKneeX = Math.max(0, -Math.cos(ph)) * 1.1 * Math.min(1, s + 0.3);
    P.lShX = Math.sin(ph) * 0.7 * A; P.rShX = -Math.sin(ph) * 0.7 * A;
    P.lElX = -0.35 - 0.4 * s; P.rElX = -0.35 - 0.4 * s;
    P.hipsY = -0.02 + Math.abs(Math.cos(ph)) * 0.05 * s;
    P.torsoX = 0.06 + 0.14 * s; P.torsoY = Math.sin(ph) * 0.12 * s;
    P.headX = -0.06 * s; P.headY = 0;
  }

  function targetPose(c, P) {
    const t = c.t, a = c.action, beatK = Math.sin(c.beat * Math.PI * 2), ph = c.phase;
    P.torsoX = Math.sin(t * 1.8) * 0.02;
    P.lShZ = 0.12; P.rShZ = -0.12; P.lElX = -0.15; P.rElX = -0.15;
    P.headY = Math.sin(t * 0.37) * 0.25 * (c.lookAround === false ? 0 : 1);
    if (c.speed > 0.05 && !FULL.has(a)) walkPose(c, P);

    switch (a) {
      case 'post':
        P.lShX = -2.35 + Math.sin(t * 7) * 0.12; P.rShX = -2.35 - Math.sin(t * 7) * 0.12;
        P.lShZ = 0.25; P.rShZ = -0.25; P.lElX = -0.35; P.rElX = -0.35; P.headX = -0.25; P.headY = 0; P.torsoX = -0.04; break;
      case 'dig':
        P.torsoX = 0.9; P.headX = 0.25; P.headY = 0;
        P.lShX = -1.5 + Math.sin(t * 9) * 0.55; P.rShX = -1.5 - Math.sin(t * 9) * 0.55; P.lElX = -0.5; P.rElX = -0.5;
        P.lHipX = -0.15; P.rHipX = -0.15; P.lKneeX = 0.25; P.rKneeX = 0.25; P.hipsY = -0.03; break;
      case 'scrub': {
        const k = t * 13 * c.intensity;
        P.rShX = -1.35 + Math.sin(k) * 0.35; P.rShZ = -0.25 + Math.cos(k) * 0.3; P.rElX = -0.7;
        P.lShX = -0.9; P.lElX = -1.3; P.torsoX = 0.25; P.torsoY = Math.sin(k * 0.5) * 0.12;
        P.headX = 0.2; P.headY = 0; P.hipsY = -0.02 + Math.abs(Math.sin(k)) * 0.02; break;
      }
      case 'cheer':
        P.rootY = Math.abs(Math.sin(t * 6)) * 0.22;
        P.lShZ = 2.6 + Math.sin(t * 12) * 0.25; P.rShZ = -2.6 - Math.sin(t * 12) * 0.25;
        P.lElX = -0.2; P.rElX = -0.2; P.headX = -0.3; P.headY = 0;
        P.lKneeX = 0.3 * (1 - Math.abs(Math.sin(t * 6))); P.rKneeX = P.lKneeX; break;
      case 'dance':
        P.hipsY = -Math.abs(Math.sin(t * 5)) * 0.05; P.torsoZ = Math.sin(t * 2.5) * 0.15;
        P.lShX = -1.2 + Math.sin(t * 5) * 0.6; P.rShX = -1.2 - Math.sin(t * 5) * 0.6; P.lElX = -1.2; P.rElX = -1.2;
        P.headX = Math.sin(t * 5) * 0.15; P.headY = 0; P.lKneeX = 0.2 + Math.abs(Math.sin(t * 5)) * 0.2; P.rKneeX = P.lKneeX; break;
      case 'slump':
        P.torsoX = 0.35; P.headX = 0.55; P.headY = 0; P.lShZ = 0.04; P.rShZ = -0.04; P.lElX = 0; P.rElX = 0;
        P.hipsY = -0.03; P.lKneeX = 0.1; P.rKneeX = 0.1; break;
      case 'talk':
        P.rShX = -0.9 + Math.sin(t * 5) * 0.25; P.rElX = -0.9; P.rShZ = -0.3; P.lShX = -0.4; P.lElX = -1.1;
        P.headX = Math.sin(t * 6) * 0.06; P.headY = Math.sin(t * 1.3) * 0.15; break;
      case 'point':
        P.rShX = -1.55; P.rElX = -0.05; P.headY = 0; P.headX = 0; P.lShX = -0.4; P.lElX = -1.2; P.torsoX = 0.08; break;
      case 'wave':
        P.rShZ = -2.5 + Math.sin(t * 9) * 0.35; P.rElX = -0.4; P.headY = 0; P.headX = -0.1; break;
      case 'phone':
        P.rShX = -1.0; P.rElX = -1.35; P.lShX = -0.6; P.lElX = -1.2; P.headX = 0.4; P.headY = 0; break;
      case 'mic':
        P.rShZ = -0.05; P.lShX = -0.3; P.lElX = -1.3; P.headX = -0.12; break;

      // ---- the eccentrics
      case 'flail':   // panicked/excited running: arms windmilling overhead
        P.lShZ = 2.1 + Math.sin(t * 17) * 0.7; P.rShZ = -2.1 - Math.sin(t * 17 + 1.3) * 0.7;
        P.lShX = Math.sin(t * 11) * 0.5; P.rShX = -Math.sin(t * 11) * 0.5;
        P.lElX = -0.5; P.rElX = -0.5; P.headY = Math.sin(t * 9) * 0.35; P.headX = -0.2; P.torsoX = 0.25; break;
      case 'push':    // behind a cart
        P.lShX = -1.35; P.rShX = -1.35; P.lElX = -0.35; P.rElX = -0.35; P.lShZ = 0.2; P.rShZ = -0.2;
        P.torsoX = 0.38 + (c.speed > 0.3 ? 0.15 : 0); P.headX = -0.35; P.headY = 0; break;
      case 'zombie':  // sleepwalking, arms straight out
        P.lShX = -1.5 + Math.sin(t * 1.3) * 0.05; P.rShX = -1.5 + Math.cos(t * 1.1) * 0.05; P.lElX = 0; P.rElX = 0;
        P.lShZ = 0.12; P.rShZ = -0.12; P.headZ = 0.35 + Math.sin(t * 0.8) * 0.15; P.headX = 0.25; P.headY = 0;
        P.torsoZ = Math.sin(t * 1.6) * 0.08; break;
      case 'march': { // high knees, tuba hug
        const up = c.speed > 0.05 ? 1 : 0.4, k = c.speed > 0.05 ? ph : t * 6;
        P.lHipX = -Math.max(0, Math.sin(k)) * 1.5 * up; P.rHipX = -Math.max(0, -Math.sin(k)) * 1.5 * up;
        P.lKneeX = Math.max(0, Math.sin(k)) * 1.6 * up; P.rKneeX = Math.max(0, -Math.sin(k)) * 1.6 * up;
        P.lShX = -0.7; P.rShX = -0.9; P.lElX = -1.5; P.rElX = -1.3; P.lShZ = 0.4; P.rShZ = -0.3;
        P.torsoX = -0.12; P.headX = -0.2; P.headY = 0; P.hipsY = 0; break;
      }
      case 'selfie':  // arm up with the stick, peace sign
        P.rShX = -2.5; P.rShZ = -0.4; P.rElX = -0.15; P.lShZ = 0.9; P.lElX = -1.6; P.lShX = -0.3;
        P.headZ = 0.25; P.headY = -0.2; P.headX = -0.15; break;
      case 'skate':   // gliding side to side
        P.torsoY = Math.sin(t * 3) * 0.45; P.torsoX = 0.3;
        P.lShX = Math.sin(t * 3) * 0.9; P.rShX = -Math.sin(t * 3) * 0.9; P.lShZ = 0.5; P.rShZ = -0.5;
        P.lHipZ = 0.2 + Math.max(0, Math.sin(t * 3)) * 0.4; P.rHipZ = -0.2 - Math.max(0, -Math.sin(t * 3)) * 0.4;
        P.lHipX = -0.2; P.rHipX = -0.2; P.lKneeX = 0.4; P.rKneeX = 0.4; P.hipsY = -0.05; break;
      case 'tiptoe':  // sneaky cartoon tiptoe
        P.torsoX = 0.35; P.lShX = -1.1; P.rShX = -1.1; P.lElX = -2.1; P.rElX = -2.1; P.lShZ = 0.3; P.rShZ = -0.3;
        P.headX = -0.1; P.headY = Math.sin(t * 2) * 0.5; P.hipsY = -0.06;
        if (c.speed > 0.05) { P.lKneeX = 0.5 + Math.max(0, Math.cos(ph)) * 0.8; P.rKneeX = 0.5 + Math.max(0, -Math.cos(ph)) * 0.8; }
        break;
      case 'mimebox': {  // palms on an invisible wall
        const k = Math.sin(t * 4);
        P.lShX = -1.5 + Math.max(0, k) * 0.5; P.rShX = -1.5 + Math.max(0, -k) * 0.5; P.lShZ = 0.45; P.rShZ = -0.45;
        P.lElX = -0.55; P.rElX = -0.55; P.torsoX = 0.05; P.headX = 0.05; P.headY = Math.sin(t * 2) * 0.2;
        P.lHipX = 0; P.rHipX = 0; break;
      }
      case 'pullrope': { // hand over hand on an invisible rope
        const k = Math.sin(t * 7);
        P.lShX = -1.3 + k * 0.55; P.rShX = -1.3 - k * 0.55; P.lElX = -0.7; P.rElX = -0.7;
        P.torsoX = -0.35; P.headX = -0.2; P.headY = 0; P.lKneeX = 0.5; P.rKneeX = 0.5; P.lHipX = -0.55; P.rHipX = -0.15; P.hipsY = -0.06; break;
      }
      case 'hula':
        P.torsoZ = Math.sin(t * 7) * 0.28; P.torsoX = 0.05; P.hipsY = -0.03 - Math.abs(Math.sin(t * 7)) * 0.03;
        P.lHipZ = Math.sin(t * 7) * 0.18; P.rHipZ = Math.sin(t * 7) * 0.18; P.lKneeX = 0.25; P.rKneeX = 0.25;
        P.lShZ = 1.3 + Math.sin(t * 7) * 0.35; P.rShZ = -1.3 + Math.sin(t * 7) * 0.35; P.lElX = -0.9; P.rElX = -0.9;
        P.headZ = -Math.sin(t * 7) * 0.15; P.headY = 0; break;
      case 'pant':    // out of breath, hands on knees
        P.torsoX = 0.75; P.lShX = -0.6; P.rShX = -0.6; P.lElX = -0.3; P.rElX = -0.3; P.lShZ = 0.3; P.rShZ = -0.3;
        P.headX = -0.45; P.headY = 0; P.lKneeX = 0.4; P.rKneeX = 0.4; P.lHipX = -0.3; P.rHipX = -0.3;
        P.hipsY = -0.06 + Math.sin(t * 14) * 0.015; break;
      case 'hop': {   // bouncy gnome hop
        const k = Math.abs(Math.sin(t * 9));
        P.rootY = k * 0.32; P.lKneeX = (1 - k) * 0.9; P.rKneeX = (1 - k) * 0.9; P.lHipX = -(1 - k) * 0.6; P.rHipX = -(1 - k) * 0.6;
        P.lShZ = 0.8 * k; P.rShZ = -0.8 * k; P.headX = -0.2; P.headY = 0; break;
      }
      case 'dizzy':
        P.headZ = Math.sin(t * 8) * 0.35; P.headX = Math.cos(t * 8) * 0.2; P.headY = 0;
        P.torsoZ = Math.sin(t * 4) * 0.15; P.torsoX = Math.cos(t * 4) * 0.1;
        P.lShZ = 0.6 + Math.sin(t * 5) * 0.3; P.rShZ = -0.6 - Math.sin(t * 5) * 0.3; P.lElX = -0.2; P.rElX = -0.2;
        P.lKneeX = 0.25; P.rKneeX = 0.25; P.hipsY = -0.03; break;
      case 'yawn':
        P.lShZ = 2.4; P.rShZ = -2.4; P.lElX = -0.6; P.rElX = -0.6; P.headX = -0.5; P.headY = 0; P.torsoX = -0.15; P.torsoZ = Math.sin(t * 1.5) * 0.06; break;
      case 'bow':
        P.torsoX = 0.9; P.headX = 0.3; P.headY = 0; P.rShX = -0.9; P.rElX = -1.4; P.lShX = 0.4; P.lShZ = 0.3; break;
      default: break;
    }
  }

  function animate(c, dt, ctx) {
    c.t += dt;
    c.actionT += dt;
    c.speed = ctx.speed === undefined ? c.speed : ctx.speed;
    if (ctx.beat !== undefined) c.beat = ctx.beat;
    if (ctx.intensity !== undefined) c.intensity = ctx.intensity;
    c.hitL = Math.max(0, c.hitL - dt * 7);
    c.hitR = Math.max(0, c.hitR - dt * 7);

    const P = {};
    for (const k of JOINTS) P[k] = 0;
    targetPose(c, P);

    const rate = ctx.snap ? 40 : (c.action === 'drum' ? 30 : 12);
    const k = 1 - Math.exp(-rate * dt);
    const pose = c.pose;
    for (const j of JOINTS) pose[j] += (P[j] - pose[j]) * k;

    c.hips.position.y = c.legLen + pose.hipsY;
    c.body.position.y = pose.rootY;
    c.torso.rotation.set(pose.torsoX, pose.torsoY, pose.torsoZ);
    c.head.rotation.set(pose.headX, pose.headY, pose.headZ);
    c.L.sh.rotation.set(pose.lShX, 0, pose.lShZ);
    c.R.sh.rotation.set(pose.rShX, 0, pose.rShZ);
    c.L.el.rotation.x = pose.lElX; c.R.el.rotation.x = pose.rElX;
    c.LL.hip.rotation.set(pose.lHipX, 0, pose.lHipZ); c.RL.hip.rotation.set(pose.rHipX, 0, pose.rHipZ);
    c.LL.knee.rotation.x = pose.lKneeX; c.RL.knee.rotation.x = pose.rKneeX;

    c.blink -= dt;
    if (c.blink < -3 - Math.random() * 3) c.blink = 0.12;
    const open = c.blink > 0 ? 0.15 : 1;
    for (const e of c.eyes) e.scale.y = TN.gfx.damp(e.scale.y, open, 30, dt);

    if (c.targetFacing !== null) {
      c.facing = TN.gfx.dampAngle(c.facing, c.targetFacing, ctx.turnRate || 14, dt);
      c.root.rotation.y = c.facing;
    }
  }

  function guitar(color, bass) {
    const g = new THREE.Group();
    const G_ = G();
    const b1 = G_.sphere(1, color, null, 14); b1.scale.set(0.16, 0.2, 0.05); g.add(b1);
    const b2 = G_.sphere(1, color, null, 14); b2.scale.set(0.12, 0.13, 0.05); b2.position.y = 0.17; g.add(b2);
    g.add(G_.box(0.045, bass ? 0.62 : 0.5, 0.03, '#3b2a1e', [0, bass ? 0.5 : 0.44, 0]));
    g.add(G_.box(0.07, 0.1, 0.035, '#2a1a10', [0, bass ? 0.84 : 0.72, 0]));
    g.add(G_.cyl(0.035, 0.035, 0.02, '#111', [0, 0.05, 0.05], 12));
    return g;
  }

  return { make, guitar, PRESETS };
})();

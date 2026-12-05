'use strict';
/*
 * Toadville — traversal only. Walk around the little planet town: no money,
 * no gigs. Errand spots still play their animations (post a flyer, dig a
 * dumpster, wash a car) so the interactions can be felt; the Landlord and the
 * Label Exec patrol and call out if they spot you.
 *
 * Keyboard: WASD / arrows move (W is always north), Shift runs, E uses,
 * N day/night, R resets errands.  Touch: drag on the left half to move,
 * buttons bottom-right.
 */
{
  const C = TN.CONFIG;
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  if (coarse) C.PIXEL_RATIO_MAX = 1.5;
  TN.state = { district: { used: {} } };

  const gl = document.getElementById('gl');
  const ui = document.getElementById('ui');
  const ctx = ui.getContext('2d');
  const P = TN.planet;
  const U = (px) => px / C.WORLD_SCALE;
  const V = () => new THREE.Vector3();
  let W = null, L = null;
  let cw = 1, ch = 1, dpr = 1;
  let showTouch = coarse;

  // ------------------------------------------------------------- input
  const held = new Set();
  let pressed = [];
  const KEYS_PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  addEventListener('keydown', (e) => {
    if (KEYS_PREVENT.has(e.code)) e.preventDefault();
    TN.audio.unlock();
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    held.add(e.code); pressed.push(e.code);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const btn = { use: { down: false, id: null, tapped: false }, run: { on: false }, night: {}, reset: {} };
  function buttons() {
    const r = Math.max(30, Math.min(44, cw * 0.08));
    const bx = cw - r - 22, by = ch - r - 26;
    return {
      use: { x: bx, y: by, r: r * 1.15, label: 'USE' },
      run: { x: bx - r * 2.6, y: by + r * 0.35, r: r * 0.85, label: 'RUN' },
      night: { x: bx, y: by - r * 2.5, r: r * 0.7, label: '☾' },
      reset: { x: bx - r * 2.2, y: by - r * 2.2, r: r * 0.6, label: '↺' },
      zin: { x: bx, y: by - r * 4.3, r: r * 0.6, label: '+' },
      zout: { x: bx - r * 1.7, y: by - r * 4.3, r: r * 0.6, label: '−' },
    };
  }
  function hit(b, x, y) { return Math.hypot(x - b.x, y - b.y) <= b.r + 8; }
  ui.addEventListener('pointerdown', (e) => {
    TN.audio.unlock();
    if (e.pointerType === 'touch') showTouch = true;
    ui.setPointerCapture && ui.setPointerCapture(e.pointerId);
    const x = e.clientX, y = e.clientY;
    if (showTouch) {
      const B = buttons();
      if (hit(B.use, x, y)) { btn.use.down = true; btn.use.id = e.pointerId; btn.use.tapped = true; return; }
      if (hit(B.run, x, y)) { btn.run.on = !btn.run.on; return; }
      if (hit(B.night, x, y)) { pressed.push('KeyN'); return; }
      if (hit(B.reset, x, y)) { pressed.push('KeyR'); return; }
      if (hit(B.zin, x, y)) { setZoom(zoom / 1.2); return; }
      if (hit(B.zout, x, y)) { setZoom(zoom * 1.2); return; }
    }
    if (joy.id === null && (x < cw * 0.6 || !showTouch)) { joy.id = e.pointerId; joy.ox = joy.x = x; joy.oy = joy.y = y; }
  });
  ui.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) { joy.x = e.clientX; joy.y = e.clientY; } });
  const release = (e) => {
    if (e.pointerId === joy.id) joy.id = null;
    if (e.pointerId === btn.use.id) { btn.use.down = false; btn.use.id = null; }
  };
  ui.addEventListener('pointerup', release);
  ui.addEventListener('pointercancel', release);

  function axis() {
    let x = 0, y = 0;
    if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
    if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
    if (joy.id !== null) {
      const R = 60, dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
      if (d > 8) { const k = Math.min(1, d / R) / d; x += dx * k; y += dy * k; }
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }
  const usePressed = () => pressed.includes('KeyE') || pressed.includes('Space') || btn.use.tapped;
  const useHeld = () => held.has('KeyE') || held.has('Space') || btn.use.down;
  const useCount = () => pressed.filter(c => c === 'KeyE' || c === 'Space').length + (btn.use.tapped ? 1 : 0);

  // -------------------------------------------------------------- state
  const d = { t: 0, floaters: [], toasts: [], interaction: null, prompt: null, night: false, stepPhase: 0, reactT: 0, hint: 6 };

  function toast(text, color) { d.toasts.push({ text, color: color || '#f2efe6', t: 0 }); if (d.toasts.length > 3) d.toasts.shift(); }
  function floater(text, p, color, lift) { d.floaters.push({ text, p: p.clone(), lift: lift || 2.2, color: color || '#ffd166', t: 0 }); }

  function advance(n, dist) {
    let guard = 0;
    while (dist > 1e-4 && guard++ < 50) {
      const target = n.path[(n.seg + 1) % n.path.length];
      n.heading = P.headingTo(n.p, target);
      const before = P.arc(n.p, target);
      if (P.toward(n.p, target, dist) <= 0) { n.seg = (n.seg + 1) % n.path.length; dist -= before; } else dist = 0;
    }
  }
  function makeNpc(key, frac) {
    const path = L.paths[key];
    const n = { key, def: TN.CONTENT.npcs[key], path, seg: 0, p: path[0].clone(), heading: 0, cooldown: 0, alert: 0, stopT: 0,
      radius: U(key === 'landlord' ? C.LANDLORD_RADIUS : C.EXEC_RADIUS), speed: U(key === 'landlord' ? C.LANDLORD_SPEED : C.EXEC_SPEED) };
    let total = 0;
    for (let i = 0; i < path.length; i++) total += P.arc(path[i], path[(i + 1) % path.length]);
    advance(n, frac * total);
    return n;
  }
  function sight(a, b) {
    const q = V();
    for (let i = 1; i < 12; i++) { q.copy(a).lerp(b, i / 12); P.snap(q); for (const s of L.blockers) if (P.inside(q, s, 0)) return false; }
    return true;
  }
  const rng = TN.rng.create(77);
  function randomIn(area) {
    for (let k = 0; k < 20; k++) {
      const p = P.vec(rng.range(area.lat[0], area.lat[1]), rng.range(area.lon[0], area.lon[1]));
      if (!L.solids.some(s => P.inside(p, s, 0.6))) return p;
    }
    return P.vec(area.lat[0], area.lon[0]);
  }
  const npcChar = (n) => n.key === 'landlord' ? W.landlord : W.exec;

  // ------------------------------------------------------------- errands
  function nearestSpot() {
    const R = U(C.INTERACT_RADIUS);
    let best = null, bd = Infinity;
    for (const sp of L.spots) { const dist = d.player.p.distanceTo(sp.pos); if (dist <= R && dist < bd) { best = sp; bd = dist; } }
    return best;
  }
  function startErrand(sp) {
    const type = TN.CONTENT.errandTypes[sp.type];
    const it = { spot: sp, type, kind: type.interaction, t: 0, presses: sp.type === 'oddjob' ? 1 : 0, rate: 0 };
    if (it.kind === 'press') { TN.audio.rummage(); TN.audio.clang(); W.props[sp.host.id].lidT = 1; }
    d.player.ve = d.player.vn = 0;
    W.player.faceTo(P.headingTo(d.player.p, sp.face));
    W.player.setAction(sp.type === 'flyer' ? 'post' : sp.type === 'dumpster' ? 'dig' : 'scrub');
    d.interaction = it;
  }
  function endInteraction() {
    const it = d.interaction;
    if (it && it.spot.type === 'dumpster') W.props[it.spot.host.id].lidT = 0;
    d.interaction = null; W.player.setAction('idle');
  }
  function completeErrand(it) {
    const sp = it.spot;
    TN.state.district.used[sp.id] = true;
    let good = true;
    if (sp.type === 'flyer') {
      W.markPosted(sp.id); TN.audio.slap();
      floater(sp.prime ? '★ Prime spot! Big crowd tonight' : 'Flyer posted!', sp.pos, sp.prime ? '#ffd166' : '#7bd88f');
    } else if (sp.type === 'dumpster') {
      const roll = rng.next();
      const at = W.toWorld(sp.host.c, 1.1, V());
      if (roll < 0.45) { floater('Merch materials!', sp.pos, '#ffd166'); W.burst(at, [0x7bd88f, 0xc69c6d], 10, { size: 0.12 }); TN.audio.coin(); }
      else if (roll < 0.8) { floater('A gear part!', sp.pos, '#7fd1ff'); W.burst(at, [0xb7bcc6, 0xc9a040], 8, { size: 0.1 }); TN.audio.coin(); }
      else { floater(rng.pick(TN.CONTENT.junk), sp.pos, '#c9c3e0'); W.burst(at, [0x6b5a45, 0x8a8f99, 0xff9f43], 14, { size: 0.1 }); TN.audio.blip(); good = false; }
    } else {
      const k = Math.min(1, it.presses / it.type.presses);
      floater(k >= 1 ? 'Shift done! Sparkling.' : 'Half-done (' + it.presses + '/' + it.type.presses + ')', sp.pos, '#ffd166');
      W.burst(W.toWorld(sp.pos, 1.4, V()), [0xffd166, 0xffe9a0], 8, { size: 0.09, up: 4 }); TN.audio.coin();
      good = k >= 0.5;
    }
    endInteraction();
    W.player.setAction(good ? 'cheer' : 'slump'); d.reactT = 0.8;
  }
  function updateInteraction(dt) {
    const it = d.interaction;
    it.t += dt;
    if (it.kind === 'hold') {
      if (!useHeld()) { endInteraction(); return; }
      if (it.t >= it.type.holdSec) completeErrand(it);
    } else if (it.kind === 'press') {
      if (Math.random() < dt * 14) W.burst(W.toWorld(it.spot.host.c, 1.0, V()), [0x6b5a45, 0x8a8f99, 0x3f7a4a], 1, { size: 0.08, up: 2.5 });
      if (it.t >= 0.85) completeErrand(it);
    } else {
      const n = useCount();
      if (n && it.t > 0.05) {
        it.presses += n; TN.audio.bubble(); it.rate = Math.min(1.6, it.rate + 0.35 * n);
        W.burst(W.toWorld(it.spot.host.c, 1.1, V()), [0xffffff, 0xbfe8ff], 3, { size: 0.07, up: 1.5, gravity: 0.5, drag: 1.5 });
      }
      it.rate = Math.max(0.3, it.rate - dt * 1.2); W.player.intensity = it.rate;
      if (it.presses >= it.type.presses || it.t >= it.type.timeSec) completeErrand(it);
    }
  }

  function setNight(on) {
    d.night = on; W.setSession(on ? 2 : 1);
    toast(on ? 'Evening falls over Toadville' : 'Afternoon again', on ? '#b0a0ff' : '#ffd166');
  }
  function resetErrands() {
    TN.state.district.used = {}; W.resetPosters({});
    toast('Errands reset — posters are bare again', '#7fd1ff');
  }

  // --------------------------------------------------- getting caught
  const FORCED = new Set(['dizzy', 'talk', 'cheer', 'mimebox', 'yawn', 'slump', 'hula']);
  function playerSay(text, dur) { d.pbubble = { text, t: 0, dur: dur || 2 }; }
  function hitPlayer(e, effect) {
    const pl = d.player, fx = pl.fx;
    if (d.interaction) endInteraction();
    const f = P.frame(pl.p), away = pl.p.clone().sub(e.p);
    let ae = away.dot(f.east), an = away.dot(f.north);
    const l = Math.hypot(ae, an) || 1; ae /= l; an /= l;
    const knock = (k) => { pl.ve = ae * k; pl.vn = an * k; };
    fx.safe = 3.5; fx.pull = null;
    const at = W.toWorld(pl.p, 1.2, V());
    switch (effect) {
      case 'bowl': knock(9); fx.stun = 1.2; fx.tumble = 0.75; fx.forced = 'dizzy'; playerSay('WHOA-OA-OA!'); break;
      case 'survey': fx.stun = 2.6; fx.forced = 'talk'; playerSay(rng.pick(['uh… four?', 'strongly agree?', 'I\'m a toad, sir'])); break;
      case 'toot': knock(5); fx.stun = 1.4; fx.forced = 'dizzy'; playerSay('my EARS!'); break;
      case 'pinch': knock(3); fx.stun = 0.8; fx.forced = 'cheer'; playerSay('YOWCH!'); break;
      case 'mime': fx.stun = 2.4; fx.forced = 'mimebox'; playerSay('I\'m… in a box??'); break;
      case 'yawn': fx.stun = 1.6; fx.forced = 'yawn'; playerSay('*yaaawn* …contagious'); break;
      case 'coupon': knock(4); fx.stun = 0.9; fx.forced = 'slump'; playerSay('I don\'t want a timeshare!');
        W.burst(at, [0xffffff, 0xffe566, 0x7bd88f], 22, { size: 0.08, up: 4, gravity: -2, drag: 1.2, life: 1.6 }); break;
      case 'hula': fx.stun = 2.6; fx.forced = 'hula'; playerSay('my hips have a mind of their own!'); break;
    }
    W.player.setAction(fx.forced);
    d.caught = (d.caught || 0) + 1;
  }
  function watching(e) {   // is the player facing this one? (gnomes freeze)
    const h = P.headingTo(d.player.p, e.p);
    let diff = h - W.player.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) < 0.85;
  }

  // ------------------------------------------------------------- update
  function update(dt) {
    d.t += dt;
    d.hint = Math.max(0, d.hint - dt);
    d.reactT = Math.max(0, d.reactT - dt);
    if (d.reactT === 0 && !d.interaction && (W.player.action === 'cheer' || W.player.action === 'slump')) W.player.setAction('idle');
    for (const f of d.floaters) f.t += dt; d.floaters = d.floaters.filter(f => f.t < 1.8);
    for (const t of d.toasts) t.t += dt; d.toasts = d.toasts.filter(t => t.t < 2.8);
    if (pressed.includes('KeyN')) setNight(!d.night);
    if (pressed.includes('KeyR')) resetErrands();
    if (pressed.includes('Equal') || pressed.includes('NumpadAdd')) setZoom(zoom / 1.15);
    if (pressed.includes('Minus') || pressed.includes('NumpadSubtract')) setZoom(zoom * 1.15);
    d.zoomT = Math.max(0, (d.zoomT || 0) - dt);

    const pl = d.player, fx = pl.fx;
    for (const k of ['stun', 'safe', 'slow', 'tumble']) fx[k] = Math.max(0, fx[k] - dt);
    if (fx.pull) { fx.pull.t -= dt; if (fx.pull.t <= 0) fx.pull = null; }
    if (d.pbubble) { d.pbubble.t += dt; if (d.pbubble.t > d.pbubble.dur) d.pbubble = null; }
    d.flash = Math.max(0, (d.flash || 0) - dt * 3);
    const stunned = fx.stun > 0;
    if (!stunned && FORCED.has(W.player.action) && d.reactT === 0) W.player.setAction('idle');
    const a = d.interaction || stunned ? { x: 0, y: 0 } : axis();
    const sprint = (held.has('ShiftLeft') || held.has('ShiftRight') || btn.run.on) && !d.interaction ? C.SPRINT_MULT : 1;
    const top = U(C.PLAYER_SPEED) * sprint * (fx.slow > 0 ? 0.45 : 1);
    let tx = a.x * top, ty = -a.y * top;
    if (fx.pull && !stunned) {   // dragged toward the mime
      const f = P.frame(pl.p), dir = fx.pull.to.clone().sub(pl.p);
      const pe = dir.dot(f.east), pn = dir.dot(f.north), l = Math.hypot(pe, pn) || 1;
      tx = tx * 0.3 + pe / l * 3.2; ty = ty * 0.3 + pn / l * 3.2;
    }
    const moving = a.x !== 0 || a.y !== 0 || !!fx.pull;
    // knocked about: slide with low friction instead of the usual snappy stop
    const rate = stunned ? 9 * dt : U(moving ? C.PLAYER_ACCEL : C.PLAYER_DECEL) * dt;
    const dvx = tx - pl.ve, dvy = ty - pl.vn, dl = Math.hypot(dvx, dvy);
    if (dl <= rate) { pl.ve = tx; pl.vn = ty; } else { pl.ve += dvx / dl * rate; pl.vn += dvy / dl * rate; }
    const before = pl.p.clone();
    P.step(pl.p, pl.ve * dt, pl.vn * dt);
    let bumped = false;
    for (const s of L.solids) if (P.pushOut(pl.p, U(C.PLAYER_RADIUS), s)) bumped = true;
    if (P.clampLat(pl.p, TN.CONTENT.town.walkLat)) { bumped = true; pl.vn *= 0.2; if (!d.iceToast) { d.iceToast = true; toast('Too icy up here — the caps are off-limits', '#bfe8ff'); } }
    if (bumped) { pl.ve *= 0.9; pl.vn *= 0.9; }
    const moved = before.distanceTo(pl.p);
    const spd = Math.hypot(pl.ve, pl.vn) / U(C.PLAYER_SPEED);
    W.player.travel(moved);
    if (spd > 0.08 && !stunned && !fx.pull) { W.player.faceTo(Math.atan2(pl.ve, -pl.vn)); if (W.player.action === 'cheer' || W.player.action === 'slump') W.player.setAction('idle'); }
    if (fx.pull) W.player.faceTo(P.headingTo(pl.p, fx.pull.to));
    if (stunned && fx.forced) W.player.setAction(fx.forced);
    W.player.update(dt, { speed: d.interaction || stunned ? 0 : spd });
    // bowled over: a full forward flip with a little air
    if (fx.tumble > 0) {
      const k = 1 - fx.tumble / 0.75;
      W.player.body.rotation.x = k * Math.PI * 2;
      W.player.body.position.y += Math.sin(k * Math.PI) * 1.1;
    } else W.player.body.rotation.x = 0;
    if (spd > 0.2) { const st = Math.floor(W.player.phase / Math.PI); if (st !== d.stepPhase) { d.stepPhase = st; TN.audio.step(); } }
    W.place(W.player, pl.p);
    d.dist = (d.dist || 0) + moved;

    // NPCs: patrol, spot you, call out
    for (const n of d.npcs) {
      const c = npcChar(n);
      n.cooldown = Math.max(0, n.cooldown - dt); n.alert = Math.max(0, n.alert - dt); n.stopT = Math.max(0, n.stopT - dt);
      if (n.stopT > 0) { c.faceTo(P.headingTo(n.p, pl.p)); c.update(dt, { speed: 0 }); }
      else {
        advance(n, n.speed * dt); c.travel(n.speed * dt); c.faceTo(n.heading);
        if (c.action !== 'idle') c.setAction('idle');
        c.update(dt, { speed: Math.min(1, n.speed / 4) + 0.25 });
      }
      W.place(c, n.p); W.placeRing(n.key, n.p);
      const ring = W.rings[n.key], dim = n.cooldown > 0;
      ring.disc.material.opacity = TN.gfx.damp(ring.disc.material.opacity, dim ? 0.03 : (n.alert > 0 ? 0.35 : 0.14), 8, dt);
      ring.edge.material.opacity = TN.gfx.damp(ring.edge.material.opacity, dim ? 0.12 : 0.6, 8, dt);
      if (n.cooldown > 0 || n.p.distanceTo(pl.p) > n.radius || !sight(n.p, pl.p)) continue;
      n.cooldown = C.NPC_COOLDOWN; n.alert = 1.2; n.stopT = 1.6;
      TN.audio.caught();
      if (n.key === 'landlord') { c.setAction('point'); toast('Landlord: "Rent\'s due, Toadnaut."', '#ff9f43'); }
      else { c.setAction('talk'); toast('Label Exec: "Kid. Frog. Sign with Gloop."', '#b07cff'); }
    }
    TN.eccentrics.update(dt, { player: pl, hit: hitPlayer, flash: () => { d.flash = 1; }, watching });

    // wanderers (cosmetic; only animated near you)
    for (const n of d.peds) {
      const near = n.p.distanceTo(pl.p) < 45;
      n.c.anchor.visible = near;
      if (n.wait > 0) { n.wait -= dt; if (near) n.c.update(dt, { speed: 0 }); continue; }
      const left = P.arc(n.p, n.target);
      if (left < 0.6) { n.wait = rng.range(0.5, 3); n.target = randomIn(n.area); n.lastD = 1e9; continue; }
      n.c.faceTo(P.headingTo(n.p, n.target));
      P.toward(n.p, n.target, n.speed * dt);
      for (const s of L.solids) P.pushOut(n.p, 0.3, s);
      if (left > n.lastD - 0.02 * dt) n.stuck += dt; else n.stuck = 0;
      n.lastD = left;
      if (n.stuck > 1) { n.target = randomIn(n.area); n.stuck = 0; n.lastD = 1e9; }
      if (near) { n.c.travel(n.speed * dt); n.c.update(dt, { speed: 0.45 }); W.place(n.c, n.p); }
    }

    W.follow(pl.p, dt);
    W.update(dt, d.t, W.toWorld(pl.p, 1.4, d._head || (d._head = V())));

    // prompts + interactions
    if (d.interaction) { updateInteraction(dt); d.prompt = null; return; }
    d.prompt = null;
    if (stunned) return;
    const useWord = showTouch ? 'USE' : 'E';
    if (pl.p.distanceTo(L.van.c) <= U(C.VAN_RADIUS)) {
      d.prompt = { text: useWord + ': Nap in the van (' + (d.night ? 'wake up' : 'skip to evening') + ')', ok: true };
      if (usePressed()) { TN.audio.confirm(); setNight(!d.night); }
      return;
    }
    const sp = nearestSpot();
    if (sp) {
      const type = TN.CONTENT.errandTypes[sp.type];
      if (TN.state.district.used[sp.id]) d.prompt = { text: sp.label + ' — done (' + (showTouch ? '↺' : 'R') + ' to reset)', ok: false };
      else {
        const how = type.interaction === 'hold' ? ' (hold)' : type.interaction === 'mash' ? ' (mash!)' : '';
        d.prompt = { text: useWord + ': ' + type.verb + how, ok: true };
        if (usePressed()) startErrand(sp);
      }
    }
  }

  // --------------------------------------------------------------- draw
  const FONT = '"Baloo 2", "Trebuchet MS", system-ui, sans-serif';
  function txt(s, x, y, o) {
    o = o || {};
    ctx.font = (o.weight || 600) + ' ' + (o.size || 15) + 'px ' + FONT;
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = o.alpha === undefined ? 1 : o.alpha;
    if (o.shadow !== false) { ctx.fillStyle = 'rgba(10,8,20,0.65)'; ctx.fillText(s, x + 1, y + 2); }
    ctx.fillStyle = o.color || '#f2efe6'; ctx.fillText(s, x, y);
    ctx.globalAlpha = 1;
  }
  function pill(x, y, w, h, fill, stroke) {
    const r = Math.min(h / 2, 12);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  function bubble(text, x, y, t, dur, edge) {
    const a = Math.min(1, t / 0.12, (dur - t) / 0.3);
    if (a <= 0) return;
    ctx.font = '700 14px ' + FONT;
    const w = Math.min(260, ctx.measureText(text).width + 22), h = 28;
    const bx = Math.max(6, Math.min(cw - w - 6, x - w / 2)), by = y - h - 10 - (1 - Math.min(1, t / 0.12)) * 6;
    ctx.globalAlpha = Math.max(0, a);
    pill(bx, by, w, h, 'rgba(255,255,255,0.95)', edge);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.moveTo(x - 6, by + h - 1); ctx.lineTo(x + 6, by + h - 1); ctx.lineTo(x, by + h + 8); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(bx + 4, by, w - 8, h); ctx.clip();
    txt(text, bx + w / 2, by + 19, { size: 14, weight: 700, align: 'center', color: '#1d1a2d', alpha: Math.max(0, a), shadow: false });
    ctx.restore();
  }
  const tmpV = new THREE.Vector3();
  function proj(p, lift) {
    W.toWorld(p, lift, tmpV).project(W.camera);
    return { x: (tmpV.x + 1) / 2 * cw, y: (1 - tmpV.y) / 2 * ch, ok: tmpV.z < 1 && tmpV.z > -1 };
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const small = cw < 640;

    for (const n of d.npcs) {
      const pr = proj(n.p, 2.45);
      if (!pr.ok || pr.y < 0 || pr.y > ch) continue;
      txt(n.def.name, pr.x, pr.y, { size: 13, weight: 700, align: 'center', color: n.def.color, alpha: n.cooldown > 0 ? 0.55 : 1 });
      if (n.alert > 0) txt('!', pr.x, pr.y - 16, { size: 32, weight: 800, align: 'center' });
    }
    const ph = proj(d.player.p, 2.3);
    const it = d.interaction;
    if (it && it.kind === 'hold') {
      const k = Math.min(1, it.t / it.type.holdSec);
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(ph.x, ph.y - 12, 20, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#7bd88f'; ctx.beginPath(); ctx.arc(ph.x, ph.y - 12, 20, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke();
      txt('keep holding…', ph.x, ph.y - 42, { size: 14, weight: 700, align: 'center' });
    } else if (it && it.kind === 'mash') {
      const k = Math.min(1, it.presses / it.type.presses), tl = Math.max(0, it.type.timeSec - it.t);
      pill(ph.x - 86, ph.y - 64, 172, 54, 'rgba(14,12,24,0.9)', '#ffd166');
      txt('MASH ' + (showTouch ? 'USE' : 'E') + '!  ' + it.presses + '/' + it.type.presses, ph.x, ph.y - 42, { size: 16, weight: 800, align: 'center', color: '#ffd166', shadow: false });
      ctx.fillStyle = '#2a2640'; ctx.fillRect(ph.x - 72, ph.y - 33, 144, 10);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(ph.x - 72, ph.y - 33, 144 * k, 10);
      ctx.fillStyle = '#ff7366'; ctx.fillRect(ph.x - 72, ph.y - 19, 144 * tl / it.type.timeSec, 3);
    } else if (it) {
      txt('rummaging…', ph.x, ph.y - 14, { size: 15, weight: 700, align: 'center' });
    }
    if (d.prompt) {
      ctx.font = '700 15px ' + FONT;
      const w = ctx.measureText(d.prompt.text).width + 26;
      const px = Math.max(w / 2 + 8, Math.min(cw - w / 2 - 8, ph.x)), py = ph.y - 18;
      pill(px - w / 2, py - 22, w, 30, 'rgba(14,12,24,0.9)', d.prompt.ok ? '#7bd88f' : '#6d6788');
      txt(d.prompt.text, px, py - 1, { size: 15, weight: 700, align: 'center', color: d.prompt.ok ? '#fff' : '#a9a3c4', shadow: false });
    }
    for (const f of d.floaters) {
      const pr = proj(f.p, f.lift + f.t * 0.9);
      if (pr.ok) txt(f.text, pr.x, pr.y, { size: 18, weight: 800, align: 'center', color: f.color, alpha: f.t < 1.2 ? 1 : 1 - (f.t - 1.2) / 0.6 });
    }

    // eccentrics: name when close or chasing, speech bubbles
    for (const e of TN.eccentrics.list) {
      if (!e.c.anchor.visible) continue;
      const dd = e.p.distanceTo(d.player.p);
      const chasing = e.state === 'chase' || e.state === 'spot' || e.state === 'orbit' || e.state === 'pull';
      if (dd > 14 && !e.bubble) continue;
      const pr = proj(e.p, e.c.headTop * (e.c.opts.scale || 1) + 0.35);
      if (!pr.ok || pr.y < -40 || pr.y > ch + 40) continue;
      if (chasing || dd < 6) txt(e.def.name, pr.x, pr.y + 16, { size: 12, weight: 700, align: 'center', color: chasing ? '#ff7366' : '#d8d2f0', alpha: 0.9 });
      if (e.state === 'spot') txt('!', pr.x, pr.y - 30, { size: 34, weight: 800, align: 'center', color: '#ffe566' });
      if (e.bubble) bubble(e.bubble.text, pr.x, pr.y - 4, e.bubble.t, e.bubble.dur, chasing ? '#ff7366' : '#f2efe6');
    }
    if (d.pbubble) bubble(d.pbubble.text, ph.x, ph.y - 30, d.pbubble.t, d.pbubble.dur, '#7bd88f');
    if (d.player.fx.stun > 0 && (d.player.fx.forced === 'dizzy' || d.player.fx.forced === 'yawn')) {
      for (let i = 0; i < 3; i++) {
        const ang = d.t * 5 + i * 2.09;
        txt(d.player.fx.forced === 'yawn' ? 'z' : '✦', ph.x + Math.cos(ang) * 22, ph.y + 4 + Math.sin(ang) * 7, { size: 16, weight: 800, align: 'center', color: '#ffe566' });
      }
    }
    if (d.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (d.flash * 0.55) + ')'; ctx.fillRect(0, 0, cw, ch); }

    // title chip + status
    const done = Object.keys(TN.state.district.used).length;
    pill(12, 12, small ? 200 : 300, small ? 50 : 56, 'rgba(20,17,38,0.82)');
    txt('Toadville', 26, small ? 38 : 40, { size: small ? 20 : 24, weight: 800, color: '#7bd88f', shadow: false });
    txt((d.night ? 'evening' : 'afternoon') + ' · errands ' + done + '/' + L.spots.length + ' · caught ' + (d.caught || 0) + '×', 26, small ? 54 : 58, { size: 12, weight: 600, color: '#c9c3e0', shadow: false });
    if (!small) txt(Math.round(d.dist || 0) + ' m walked', 300, 40, { size: 12, align: 'right', color: '#8c86a8', shadow: false });

    // controls help (fades after a few seconds, comes back on H)
    const helpA = held.has('KeyH') ? 1 : Math.min(1, d.hint);
    if (helpA > 0) {
      const lines = showTouch
        ? ['Drag the left side to walk', 'USE to interact · RUN to sprint', '☾ day/night · ↺ reset · + − zoom']
        : ['WASD / arrows to walk — W is always north', 'Shift to run (outrun the weirdos) · E to use', 'scroll or + − to zoom · N day/night · R reset · H help'];
      const w = Math.min(cw - 24, 360), x = (cw - w) / 2, y = small ? 80 : ch - 120;
      ctx.globalAlpha = helpA; pill(x, y, w, 26 + lines.length * 20, 'rgba(20,17,38,0.85)'); ctx.globalAlpha = 1;
      lines.forEach((l, i) => txt(l, cw / 2, y + 24 + i * 20, { size: 14, weight: 600, align: 'center', alpha: helpA, shadow: false }));
    }

    // toasts
    d.toasts.forEach((t, i) => {
      const a = Math.min(1, t.t / 0.15, (2.8 - t.t) / 0.4);
      ctx.font = '700 16px ' + FONT;
      const w = Math.min(cw - 24, ctx.measureText(t.text).width + 36), y = (small ? (d.hint > 0 ? 160 : 76) : 20) + i * 40;
      ctx.globalAlpha = Math.max(0, a); pill(cw / 2 - w / 2, y, w, 32, 'rgba(14,12,24,0.92)', t.color); ctx.globalAlpha = 1;
      txt(t.text, cw / 2, y + 22, { size: 16, weight: 700, align: 'center', color: t.color, alpha: Math.max(0, a), shadow: false });
    });

    if (d.zoomT > 0) txt('zoom ' + Math.round(100 / zoom * 0.62) + '%', cw / 2, ch / 2 + 90, { size: 15, weight: 700, align: 'center', alpha: Math.min(1, d.zoomT * 2) });
    drawMinimap(small);
    if (showTouch) drawTouch();
  }

  function drawMinimap(small) {
    const w = small ? Math.min(150, cw * 0.4) : 300, h = w / 3;
    const x0 = cw - w - 14, y0 = small ? 18 : ch - h - 16;
    if (showTouch && !small) return drawMini(x0, 18, w, h);
    drawMini(x0, y0, w, h);
  }
  function drawMini(x0, y0, w, h) {
    const LAT = 60, me = P.latlon(d.player.p);
    pill(x0 - 6, y0 - 6, w + 12, h + 12, 'rgba(20,17,38,0.85)');
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
    const img = W.minimap, sy = (90 - LAT) / 180 * img.height, sh = (2 * LAT) / 180 * img.height;
    const off = ((me.lon + 180) / 360) * w;
    for (const k of [-1, 0, 1]) ctx.drawImage(img, 0, sy, img.width, sh, x0 + w / 2 - off + k * w, y0, w, h);
    const dot = (p, col, r, sq) => {
      const ll = P.latlon(p);
      const x = x0 + w / 2 + (((ll.lon - me.lon) % 360 + 540) % 360 - 180) / 360 * w, y = y0 + h / 2 - ll.lat / LAT * h / 2;
      ctx.fillStyle = col; ctx.beginPath(); if (sq) ctx.rect(x - r, y - r, 2 * r, 2 * r); else ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#120f1c'; ctx.lineWidth = 1; ctx.stroke();
    };
    for (const sp of L.spots) if (!TN.state.district.used[sp.id]) dot(sp.pos, sp.type === 'flyer' ? (sp.prime ? '#ffd166' : '#f5eedc') : sp.type === 'dumpster' ? '#7bd88f' : '#7fd1ff', 3);
    for (const e of TN.eccentrics.list) {
      const chasing = e.state === 'chase' || e.state === 'orbit' || e.state === 'pull';
      dot(e.p, chasing ? '#ff5a5a' : '#e8d8ff', chasing ? 3.5 : 2);
    }
    dot(L.van.c, '#6a9bd1', 4, true);
    for (const n of d.npcs) dot(n.p, n.def.color, 3.5);
    dot(d.player.p, '#ffffff', 4.5);
    ctx.restore();
  }

  function drawTouch() {
    const B = buttons();
    if (joy.id !== null) {
      ctx.globalAlpha = 0.5; ctx.fillStyle = 'rgba(20,17,38,0.6)'; ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 60, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7bd88f'; ctx.lineWidth = 2; ctx.stroke();
      const dx = joy.x - joy.ox, dy = joy.y - joy.oy, dd = Math.hypot(dx, dy), k = dd > 60 ? 60 / dd : 1;
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#7bd88f'; ctx.beginPath(); ctx.arc(joy.ox + dx * k, joy.oy + dy * k, 24, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const key of ['use', 'run', 'night', 'reset', 'zin', 'zout']) {
      const b = B[key];
      const on = (key === 'use' && btn.use.down) || (key === 'run' && btn.run.on);
      ctx.fillStyle = on ? 'rgba(123,216,143,0.9)' : 'rgba(20,17,38,0.72)';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      ctx.strokeStyle = key === 'use' && d.prompt && d.prompt.ok ? '#ffd166' : 'rgba(242,239,230,0.6)'; ctx.lineWidth = 2; ctx.stroke();
      txt(b.label, b.x, b.y + b.r * 0.22, { size: Math.round(b.r * 0.55), weight: 800, align: 'center', color: on ? '#10261a' : '#f2efe6', shadow: false });
    }
  }

  // ------------------------------------------------------------- resize
  function resize() {
    cw = innerWidth; ch = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    ui.width = Math.round(cw * dpr); ui.height = Math.round(ch * dpr);
    TN.gfx.resize(cw, ch);
    if (W) {
      const aspect = cw / ch;
      W.camera.aspect = aspect;
      applyCamera();
    }
  }
  // Zoom scales the camera's offset from the player. Portrait phones also
  // look more straight down so the tall screen fills with town around you.
  let zoom = 0.62;
  const ZMIN = 0.35, ZMAX = 1.3;
  function applyCamera() {
    const aspect = cw / ch, R = P.R, k = Math.max(0, Math.min(1, (1.2 - aspect) / 0.75));
    W.camera.fov = C.CAM_FOV + 18 * k;
    W.camera.position.set(0, R + (C.CAM_HEIGHT + 6 * k) * zoom, (C.CAM_BACK - 6 * k) * zoom);
    W.camera.lookAt(0, R, (-C.CAM_LOOKAHEAD + 1.5 * k) * zoom);
    W.camera.updateProjectionMatrix();
  }
  function setZoom(z) {
    zoom = Math.max(ZMIN, Math.min(ZMAX, z));
    if (W) applyCamera();
    d.zoomT = 1.2;
  }
  ui.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  addEventListener('resize', resize);

  // --------------------------------------------------------------- boot
  function boot() {
    TN.rng.seed(C.SEED === null ? 7 : C.SEED);
    TN.gfx.init(gl);
    W = TN.world('town'); L = W.L;
    resize();
    const T = TN.CONTENT.town;
    d.player = { p: P.vec(T.playerStart.lat, T.playerStart.lon), ve: 0, vn: 0,
      fx: { stun: 0, safe: 0, slow: 0, tumble: 0, pull: null, forced: null } };
    TN.eccentrics.spawn(W, TN.rng.create(1234));
    d.npcs = [makeNpc('landlord', 0.12), makeNpc('exec', 0.4)];
    d.peds = W.peds.map(pd => ({ c: pd.c, area: pd.area, p: randomIn(pd.area), target: randomIn(pd.area), speed: rng.range(1.0, 1.5), wait: 0, stuck: 0, lastD: 1e9 }));
    W.player.facing = Math.PI; W.player.root.rotation.y = Math.PI; W.player.faceTo(Math.PI);
    W.place(W.player, d.player.p);
    W.follow(d.player.p, 0, true);
    TN.traversal = { d, W, L, teleport(lat, lon) { P.vec(lat, lon, d.player.p); d.player.ve = d.player.vn = 0; },
      ecc: TN.eccentrics.list, setZoom,
      toSpot(id) { d.player.p.copy(L.spots.find(s => s.id === id).pos); d.player.ve = d.player.vn = 0; } };
    document.getElementById('load').classList.add('gone');
    ui.focus();
    let last = performance.now(), frames = 0, acc = 0;
    TN.fps = 0;
    function frame(now) {
      let dt = (now - last) / 1000; last = now;
      if (!(dt > 0)) dt = 0;
      acc += dt; frames++; if (acc > 0.5) { TN.fps = Math.round(frames / acc); frames = 0; acc = 0; }
      dt = Math.min(dt, 0.05);
      TN.audio.update && TN.audio.update();
      update(dt);
      pressed = []; btn.use.tapped = false;
      TN.gfx.render(W);
      draw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  // let the loading card paint before the (synchronous) planet build
  requestAnimationFrame(() => setTimeout(() => {
    try { boot(); }
    catch (e) {
      console.error(e);
      document.getElementById('loadmsg').textContent = 'This device could not start WebGL (' + (e && e.message ? e.message : e) + ').';
    }
  }, 30));
}

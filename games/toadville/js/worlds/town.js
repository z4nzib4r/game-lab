'use strict';
/*
 * Toadville — the district as a tiny planet.
 *
 * Camera rig ("rolling planet"): the camera and the lights never move. The
 * whole planet group rotates so that the player's spot is always at the top
 * of the globe with north pointing up-screen. The result is a fixed-angle,
 * top-down-ish view that follows the player, with the town curving away into
 * a horizon arc at the top of the screen.
 *
 * Everything on the surface is placed with an "anchor" group whose local axes
 * are X = east, Y = up, Z = south at that point (TN.planet.basis).
 */
window.TN = window.TN || {};
TN.worlds = TN.worlds || {};

(function () {
  const W = {};
  const G = () => TN.gfx;
  const P = () => TN.planet;
  const TEX_W = 4096, TEX_H = 2048, PXD = TEX_W / 360;   // px per degree

  // ------------------------------------------------------------ ground paint
  function paintGround(ctx) {
    const T = TN.CONTENT.town, Pl = P();
    const X = (lon) => (((lon + 180) % 360 + 360) % 360) * PXD;
    const Yp = (lat) => (90 - lat) * PXD;
    const r = TN.rng.create(42);
    const speck = (x0, y0, w, h, cols, n, size) => {
      for (let i = 0; i < n; i++) { ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = 0.25 + r.next() * 0.35; const s = (size || 2) * (0.5 + r.next()); ctx.fillRect(x0 + r.next() * w, y0 + r.next() * h, s, s); }
      ctx.globalAlpha = 1;
    };
    // base moon dust
    ctx.fillStyle = '#948da8'; ctx.fillRect(0, 0, TEX_W, TEX_H);
    speck(0, 0, TEX_W, TEX_H, ['#857e9a', '#a39cb8', '#7c7690', '#9a93ae'], 160000, 3);
    // craters in the open
    for (let i = 0; i < 110; i++) {
      const la = r.range(-55, 55), lo = r.range(-180, 180);
      const rad = r.range(4, 22), sx = 1 / Math.max(0.3, Math.cos(la * Pl.D2R));
      ctx.save(); ctx.translate(X(lo), Yp(la)); ctx.scale(sx, 1);
      ctx.fillStyle = 'rgba(70,64,90,0.28)'; ctx.beginPath(); ctx.arc(2, 2, rad, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(190,184,210,0.35)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-1, -1, rad, 0, 7); ctx.stroke();
      ctx.restore();
    }
    const rect = (z, fill) => {
      let x0 = X(z.lon[0]), x1 = X(z.lon[1]);
      const y0 = Yp(z.lat[1]), y1 = Yp(z.lat[0]);
      ctx.fillStyle = fill;
      if (x1 < x0) { ctx.fillRect(x0, y0, TEX_W - x0, y1 - y0); ctx.fillRect(0, y0, x1, y1 - y0); }
      else ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      return { x0, x1: x1 < x0 ? x1 + TEX_W : x1, y0, y1 };
    };
    for (const z of T.zones) {
      if (z.kind === 'paved') {
        const b = rect(z, '#7d7989');
        ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
        for (let x = b.x0; x < b.x1; x += 10) { ctx.beginPath(); ctx.moveTo(x % TEX_W, b.y0); ctx.lineTo(x % TEX_W, b.y1); ctx.stroke(); }
        for (let y = b.y0; y < b.y1; y += 10) { ctx.beginPath(); ctx.moveTo(b.x0, y); ctx.lineTo(Math.min(TEX_W, b.x1), y); ctx.stroke(); }
      } else if (z.kind === 'park') {
        const b = rect(z, '#4fa577'); speck(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, ['#3f9067', '#62b886', '#479c6e'], 22000, 3);
      } else if (z.kind === 'lawn') {
        const b = rect(z, '#6cb87e'); speck(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, ['#5ca86e', '#7cc88e', '#64b076'], 30000, 3);
      } else if (z.kind === 'concrete') {
        const b = rect(z, '#8a8892');
        for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(40,36,50,0.18)'; ctx.beginPath(); ctx.ellipse(b.x0 + r.next() * (b.x1 - b.x0), b.y0 + r.next() * (b.y1 - b.y0), r.range(4, 14), r.range(3, 8), r.next() * 3, 0, 7); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,255,255,0.07)'; for (let x = b.x0; x < b.x1; x += 24) { ctx.beginPath(); ctx.moveTo(x, b.y0); ctx.lineTo(x, b.y1); ctx.stroke(); }
      } else if (z.kind === 'dirt') {
        const b = rect(z, '#8a6e55'); speck(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, ['#7a5e45', '#9a7e65'], 8000, 3);
      } else if (z.kind === 'field') {
        const b = rect(z, '#8f7a5a');
        for (let y = b.y0; y < b.y1; y += 9) {
          const band = Math.floor((y - b.y0) / 90) % 3;
          ctx.fillStyle = ['#b0609a', '#d4a04a', '#6cb0a0'][band]; ctx.fillRect(b.x0, y, b.x1 - b.x0, 4.5);
        }
      } else if (z.kind === 'parking') {
        const b = rect(z, '#4f4c5e');
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
        for (let x = b.x0 + 6; x < b.x1; x += 30) { ctx.beginPath(); ctx.moveTo(x, b.y0 + 4); ctx.lineTo(x, b.y0 + (b.y1 - b.y0) * 0.45); ctx.stroke(); }
      }
    }
    // plazas and ponds (ellipses: compensate for longitude squeeze)
    const blob = (lat, lon, rUnits, fill, stroke) => {
      const ry = Pl.deg(rUnits) * PXD, rx = ry / Math.cos(lat * Pl.D2R);
      ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(X(lon), Yp(lat), rx, ry, 0, 0, 7); ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 5; ctx.stroke(); }
      return { rx, ry };
    };
    for (const pl of T.plazas) {
      const e = blob(pl.lat, pl.lon, pl.r, '#bdb7cc', '#d9d3e6');
      ctx.strokeStyle = 'rgba(120,112,140,0.4)'; ctx.lineWidth = 2;
      for (let k = 0.35; k < 1; k += 0.22) { ctx.beginPath(); ctx.ellipse(X(pl.lon), Yp(pl.lat), e.rx * k, e.ry * k, 0, 0, 7); ctx.stroke(); }
    }
    for (const pd of T.ponds) { blob(pd.lat, pd.lon, pd.r + 0.8, '#c9bf8f'); blob(pd.lat, pd.lon, pd.r, '#2f6fa8'); }
    // roads
    const asphalt = '#3e3b4a';
    for (const ring of T.roads.rings) {
      const h = Pl.deg(ring.w) * PXD, y = Yp(ring.lat) - h / 2;
      if (ring.lat === 0) { ctx.fillStyle = '#a7a2b6'; ctx.fillRect(0, y - 9, TEX_W, h + 18); }
      ctx.fillStyle = asphalt; ctx.fillRect(0, y, TEX_W, h);
      ctx.fillStyle = '#ffd166';
      for (let x = 0; x < TEX_W; x += 26) ctx.fillRect(x, y + h / 2 - 1.2, 13, 2.4);
    }
    for (const m of T.roads.meridians) {
      for (let lat = m.lat[0]; lat < m.lat[1]; lat += 0.5) {
        const wpx = Pl.deg(m.w) * PXD / Math.cos(lat * Pl.D2R);
        ctx.fillStyle = asphalt; ctx.fillRect(X(m.lon) - wpx / 2, Yp(lat + 0.5), wpx, 0.5 * PXD + 1);
        if (Math.floor(lat * 2) % 4 < 2) { ctx.fillStyle = '#ffd166'; ctx.fillRect(X(m.lon) - 1.2, Yp(lat + 0.5), 2.4, 0.5 * PXD + 1); }
      }
    }
    // ice caps
    for (const sgn of [1, -1]) {
      const edge = T.walkLat + 1.5;
      for (let lat = edge; lat <= 90; lat += 0.5) {
        const k = Math.min(1, (lat - edge) / 6);
        ctx.fillStyle = 'rgba(' + Math.round(200 + 40 * k) + ',' + Math.round(220 + 25 * k) + ',255,' + (0.75 + 0.25 * k) + ')';
        ctx.fillRect(0, Yp(sgn * lat) - (sgn > 0 ? 0 : 0.5 * PXD), TEX_W, 0.5 * PXD + 1);
      }
    }
  }

  // ------------------------------------------------------------- textures
  function windowTex(seed, cols, rows, base) {
    const r = TN.rng.create(seed);
    const lit = [];
    const w = 64 * cols, h = 64 * rows;
    const col = G().canvasTex(w, h, (ctx) => {
      ctx.fillStyle = base || '#ffffff'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const on = r.next() < 0.5; lit.push([x, y, on]);
        ctx.fillStyle = on ? '#e0cf98' : '#3b3850'; ctx.fillRect(x * 64 + 16, y * 64 + 14, 32, 36);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x * 64 + 14, y * 64 + 50, 36, 5);
      }
    });
    const emi = G().canvasTex(w, h, (ctx) => {
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
      for (const [x, y, on] of lit) if (on) { ctx.fillStyle = (x + y) % 3 ? '#ffcf7a' : '#8fd0ff'; ctx.fillRect(x * 64 + 16, y * 64 + 14, 32, 36); }
    });
    return { map: col.tex, emi: emi.tex };
  }
  function neon(text, color) {
    return (ctx, w, h) => {
      ctx.fillStyle = '#120f1c'; ctx.fillRect(0, 0, w, h);
      let size = Math.round(h * 0.6); ctx.font = 'bold ' + size + 'px sans-serif';
      while (ctx.measureText(text).width > w - 24 && size > 10) { size -= 2; ctx.font = 'bold ' + size + 'px sans-serif'; }
      ctx.textAlign = 'center'; ctx.shadowColor = color; ctx.shadowBlur = 16; ctx.fillStyle = color;
      ctx.fillText(text, w / 2, h * 0.5 + size * 0.36); ctx.shadowBlur = 0;
    };
  }
  function bandPoster(prime) {
    return (ctx, w, h) => {
      const gr = ctx.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b145a'); gr.addColorStop(1, '#e8457a');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(w / 2, h * 0.36, Math.min(w, h) * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#7bd88f';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(w * (0.2 + i * 0.2), h * 0.62, Math.min(w, h) * 0.07, 0, 7); ctx.fill(); }
      ctx.font = 'bold ' + Math.round(w * (prime ? 0.11 : 0.15)) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.fillText('TOADNAUTS', w / 2, h * 0.84);
      ctx.font = Math.round(w * 0.055) + 'px sans-serif'; ctx.fillText(prime ? 'LIVE TONIGHT · ALL AGES · ALL SPECIES' : 'LIVE TONIGHT', w / 2, h * 0.94);
    };
  }
  function oldPoster(seed) {
    return (ctx, w, h) => {
      const r = TN.rng.create(seed);
      ctx.fillStyle = '#4a4458'; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = ['#8a7f6a', '#6f7a8c', '#7d6070', '#a09070'][i % 4];
        ctx.save(); ctx.translate(r.range(0, w), r.range(0, h)); ctx.rotate(r.range(-0.3, 0.3)); ctx.fillRect(-w * 0.3, -h * 0.2, w * 0.6, h * 0.4); ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = 'bold ' + Math.round(Math.min(w, h) * 0.14) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('POST', w / 2, h * 0.47); ctx.fillText('HERE', w / 2, h * 0.63);
    };
  }

  // Anchor a group at a shape/point: local X = east, Y = up, Z = south, then yaw.
  function anchorAt(p, yaw, lift) {
    const a = new THREE.Group();
    const f = P().frame(p);
    a.position.copy(p).addScaledVector(f.up, lift || 0);
    P().basis(f, a.quaternion);
    const inner = new THREE.Group(); inner.rotation.y = yaw || 0;
    a.add(inner);
    W.planet.add(a);
    return inner;
  }

  // ------------------------------------------------------------ buildings
  function makeBuilding(s, i) {
    const g = G(), b = s.data;
    const w = s.hw * 2, d = s.hd * 2, h = b.h, style = b.style;
    const grp = anchorAt(s.c, s.yaw);
    const own = [];   // materials that fade when the building hides the player
    const M = (c, o) => { const m = g.newMat(c, o); own.push(m); return m; };
    let winMat = null;
    if (style === 'house') {
      const body = g.mesh(new THREE.BoxGeometry(w, h + 1.2, d), M(b.color, { rough: 0.85 }));
      body.position.y = (h - 1.2) / 2; grp.add(body);
      const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.3, 0); shape.lineTo(w / 2 + 0.3, 0); shape.lineTo(0, 1.6); shape.closePath();
      const roofG = new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }); roofG.translate(0, 0, -(d + 0.4) / 2);
      const roof = g.mesh(roofG, M(b.roof || '#8a4a3a', { rough: 0.8, flat: true })); roof.position.y = h; grp.add(roof);
      grp.add(g.box(0.5, 1.1, 0.5, M('#6a5a5a'), [w * 0.25, h + 1.1, -d * 0.15]));
      grp.add(g.box(0.9, 1.6, 0.06, M('#4a3426'), [0, 0.8, d / 2 + 0.02]));
      winMat = g.newMat('#3b3850', { emissive: '#ffcf7a', ei: 0 }); own.push(winMat);
      for (const x of [-w * 0.3, w * 0.3]) grp.add(g.box(0.8, 0.7, 0.06, winMat, [x, 1.7, d / 2 + 0.02]));
      for (const z of [-d * 0.2, d * 0.2]) for (const sx of [-1, 1]) grp.add(g.box(0.06, 0.7, 0.8, winMat, [sx * (w / 2 + 0.02), 1.7, z]));
      if (b.name) {
        const sign = g.panel(2.6, 0.5, 256, 50, neon(b.name, '#ffd166'), { lit: true }); sign.position.set(0, h - 0.4, d / 2 + 0.05); grp.add(sign); own.push(sign.material);
      }
    } else if (style === 'warehouse' || style === 'barn') {
      const stripes = g.canvasTex(256, 128, (ctx, cw, ch) => {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
        for (let x = 0; x < cw; x += 16) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x, 0, 6, ch); }
      });
      stripes.tex.wrapS = THREE.RepeatWrapping; stripes.tex.repeat.set(w / 4, 1);
      const body = g.mesh(new THREE.BoxGeometry(w, h + 1.2, d), M(b.color, { map: stripes.tex, rough: 0.6, metal: style === 'barn' ? 0 : 0.35 }));
      body.position.y = (h - 1.2) / 2; grp.add(body);
      if (style === 'barn') {
        const shape = new THREE.Shape(); shape.moveTo(-w / 2 - 0.2, 0); shape.lineTo(-w * 0.32, 1.4); shape.lineTo(0, 2.3); shape.lineTo(w * 0.32, 1.4); shape.lineTo(w / 2 + 0.2, 0); shape.closePath();
        const roofG = new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false }); roofG.translate(0, 0, -(d + 0.4) / 2);
        const roof = g.mesh(roofG, M('#5a4a44', { flat: true })); roof.position.y = h; grp.add(roof);
        const door = g.box(3, 3.2, 0.08, M('#f2efe6'), [0, 1.6, d / 2 + 0.03]); grp.add(door);
        for (const rz of [0.8, -0.8]) { const x = g.box(0.18, 4.2, 0.09, M('#a8443a'), [0, 1.6, d / 2 + 0.05]); x.rotation.z = rz; grp.add(x); }
      } else {
        grp.add(g.box(w + 0.2, 0.25, d + 0.2, M('#4a4c58'), [0, h + 0.12, 0]));
        const door = g.box(w * 0.4, h * 0.6, 0.08, M('#c9a040', { metal: 0.4 }), [-w * 0.18, h * 0.3, d / 2 + 0.03]); grp.add(door);
        for (let k = 0; k < 6; k++) grp.add(g.box(w * 0.4, 0.05, 0.1, M('#9a7a30'), [-w * 0.18, 0.4 + k * h * 0.09, d / 2 + 0.06]));
      }
      const label = g.panel(Math.min(w * 0.8, 9), 0.9, 512, 52, (ctx, cw, ch) => { ctx.fillStyle = '#1d1a26'; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = '#f2efe6'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(b.name || '', cw / 2, 38); });
      label.position.set(0, h - 0.7, d / 2 + 0.06); grp.add(label); own.push(label.material);
      winMat = g.newMat('#3b3850', { emissive: '#ffcf7a', ei: 0 }); own.push(winMat);
      for (let k = 0; k < 4; k++) grp.add(g.box(1.0, 0.5, 0.06, winMat, [w * 0.12 + k * 1.4, h * 0.5, d / 2 + 0.03]));
    } else {   // shop: windowed block with neon sign + awning
      const cols = Math.max(2, Math.round(w / 1.6)), rows = Math.max(2, Math.round(h / 1.6));
      const wt = windowTex(i * 13 + 7, cols, rows);
      const mat = M(b.color, { map: wt.map, rough: 0.85, emissive: '#ffffff', ei: 0 });
      mat.emissiveMap = wt.emi; winMat = mat;
      const body = g.mesh(new THREE.BoxGeometry(w, h + 1.2, d), mat);
      body.position.y = (h - 1.2) / 2; grp.add(body);
      // the buried part gets the window texture too; fine — it's underground
      grp.add(g.box(w + 0.2, 0.3, d + 0.2, M('#2b2838'), [0, h + 0.15, 0]));
      grp.add(g.box(1.1, 0.7, 0.9, M('#8a8f99'), [-w * 0.25, h + 0.6, -d * 0.2]));
      grp.add(g.box(1.2, 1.9, 0.08, M('#1d1a26'), [w * 0.22, 0.95, d / 2 + 0.03]));
      const awn = g.box(w * 0.7, 0.08, 1.0, M(b.neon || '#c94f6d'), [0, 2.25, d / 2 + 0.5]); awn.rotation.x = 0.22; grp.add(awn);
      const sign = g.panel(Math.min(w * 0.85, 7), 0.85, 512, 64, neon(b.name || '', b.neon || '#ff8fd8'), { lit: true });
      sign.position.set(0, Math.min(h - 0.6, 3.3), d / 2 + 0.06); grp.add(sign); own.push(sign.material);
      if (Math.abs(s.yaw) > 1.5) {   // front faces away from the camera: add a rooftop sign facing it
        const roofSign = g.panel(Math.min(w * 0.85, 7), 1.0, 512, 64, neon(b.name || '', b.neon || '#ff8fd8'), { lit: true, side: THREE.DoubleSide });
        roofSign.position.set(0, h + 1.0, -d / 2 + 0.3); roofSign.rotation.y = Math.PI; grp.add(roofSign); own.push(roofSign.material);
        for (const sx of [-1, 1]) grp.add(g.box(0.08, 1.0, 0.08, M('#3a3845'), [sx * Math.min(w * 0.4, 3.2), h + 0.6, -d / 2 + 0.35]));
      }
    }
    const entry = { s, grp, mats: own, fade: 1, winMat, h, radius: Math.hypot(s.hw, s.hd, h / 2) };
    W.buildings.push(entry);
    return grp;
  }

  // ---------------------------------------------------------------- props
  function makeProp(s) {
    const g = G(), pr = s.data;
    const grp = anchorAt(s.c, s.yaw);
    const entry = { s, grp };
    if (pr.kind === 'dumpster') {
      const w = s.hw * 2, d = s.hd * 2;
      const dm = g.newMat('#3f7a4a', { rough: 0.6, metal: 0.3 });
      grp.add(g.box(w, 1.05, d, dm, [0, 0.42, 0]));
      grp.add(g.box(w + 0.06, 0.08, d + 0.06, '#2e5c37', [0, 0.92, 0]));
      const lid = new THREE.Group(); lid.position.set(0, 0.96, -d / 2);
      lid.add(g.box(w + 0.04, 0.05, d, '#24472b', [0, 0, d / 2])); grp.add(lid);
      const label = g.panel(0.6, 0.2, 128, 44, (ctx, cw, ch) => { ctx.fillStyle = '#f2efe6'; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = '#222'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('NO DIVING', cw / 2, 31); });
      label.position.set(0, 0.6, d / 2 + 0.01); grp.add(label);
      entry.lid = lid; entry.lidT = 0;
    } else if (pr.kind === 'kiosk') {
      const w = s.hw * 2, d = s.hd * 2;
      grp.add(g.box(w, 1.4, d, '#e8e2d0', [0, 0.45, 0]));
      grp.add(g.box(w + 0.2, 0.1, d + 0.5, '#d64545', [0, 2.2, 0.1]));
      for (const sx of [-1, 1]) grp.add(g.cyl(0.04, 0.04, 1.1, '#888', [sx * w * 0.45, 1.65, -d * 0.4], 6));
      const sg = g.panel(1.8, 0.45, 256, 64, neon('PIZZA POD', '#ffd166'), { lit: true }); sg.position.set(0, 2.55, d / 2 + 0.15); grp.add(sg);
      grp.add(g.box(0.8, 0.12, 0.4, '#b7bcc6', [0, 1.18, d / 2 - 0.15], { metal: 0.6, rough: 0.3 }));
      for (let k = 0; k < 6; k++) grp.add(g.cyl(0.14, 0.14, 0.025, '#f5f5f5', [-0.25 + (k % 2) * 0.4, 1.26 + Math.floor(k / 2) * 0.03, d / 2 - 0.15], 14));
    } else if (pr.kind === 'car') {
      const car = new THREE.Group();
      const bodyM = g.newMat(pr.color || '#ff5a5a', { rough: 0.35, metal: 0.4 });
      const b1 = g.capsule(0.55, 1.6, bodyM); b1.rotation.z = Math.PI / 2; b1.scale.set(0.7, 1, 1); b1.position.y = 0.55; car.add(b1);
      const dome = g.sphere(0.55, g.newMat('#9fe8ff', { rough: 0.1, transparent: true, opacity: 0.6 }), [0.1, 0.85, 0]); dome.scale.set(1.2, 0.6, 0.9); car.add(dome);
      const glow = g.cyl(0.6, 0.6, 0.04, new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.7, toneMapped: false }), [0, 0.12, 0], 20, { noCast: true });
      glow.scale.set(1.6, 1, 0.8); car.add(glow);
      grp.add(car); entry.bob = car;
      if (pr.id === 'washcar') {
        grp.add(g.cyl(0.18, 0.14, 0.32, '#3a6fd6', [-1.8, 0.16, 0.6], 12));
        const sg = g.panel(1.6, 0.4, 256, 64, neon('SUDZ', '#7fd1ff'), { lit: true });
        const post = g.cyl(0.05, 0.05, 2.2, '#555', [2.0, 1.1, -0.2], 6); grp.add(post); sg.position.set(2.0, 2.3, -0.2); grp.add(sg);
      }
    } else if (pr.kind === 'billboard') {
      const w = 3.2, h = 2.0;
      for (const sx of [-1, 1]) grp.add(g.cyl(0.08, 0.08, 2.4, '#3a3845', [sx * 1.0, 1.2, -0.1], 8));
      grp.add(g.box(w + 0.2, h + 0.2, 0.12, '#c9a040', [0, 2.4 + h / 2, -0.05], { metal: 0.5 }));
      const poster = g.panel(w, h, 512, 320, oldPoster(77), { glow: 0.25 });
      poster.position.set(0, 2.4 + h / 2, 0.02); grp.add(poster);
      entry.poster = poster; entry.prime = true;
      const spot = new THREE.SpotLight(0xfff0c0, 0, 7, 0.7, 0.5, 1.5);
      spot.position.set(0, 4.8, 1.8); spot.target.position.set(0, 3.2, 0); grp.add(spot, spot.target);
      W.primeSpot = spot;
    } else if (pr.kind === 'statue') {
      grp.add(g.cyl(0.9, 1.0, 1.0, '#9a94b0', [0, 0.3, 0], 16));
      const gold = g.newMat('#e0b84a', { metal: 0.8, rough: 0.25 });
      const bod = g.sphere(0.55, gold, [0, 1.35, 0], 16); bod.scale.set(1.1, 1, 1); grp.add(bod);
      grp.add(g.sphere(0.45, gold, [0, 2.05, 0.1], 16));
      for (const sx of [-1, 1]) grp.add(g.sphere(0.16, gold, [sx * 0.22, 2.4, 0.2], 10));
      const gtr = TN.chars.guitar('#e0b84a'); gtr.position.set(0.1, 1.4, 0.45); gtr.rotation.z = 1.1; grp.add(gtr);
    } else if (pr.kind === 'tower') {
      for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) { const leg = g.cyl(0.06, 0.06, 9, '#c94f4f', [x * 0.5, 4.5, z * 0.5], 6); leg.rotation.set(z * 0.06, 0, -x * 0.06); grp.add(leg); }
      for (let k = 1; k < 9; k++) grp.add(g.box(0.8 - k * 0.05, 0.05, 0.8 - k * 0.05, '#e8e2d0', [0, k, 0]));
      const blink = g.sphere(0.18, new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false }), [0, 9.2, 0], 10, { noCast: true }); grp.add(blink);
      W.blinkers.push(blink);
    } else if (pr.kind === 'rocket') {
      const hull = g.newMat('#d7dce8', { rough: 0.35, metal: 0.5 });
      const rk = new THREE.Group();
      rk.add(g.cyl(1.0, 1.15, 4.6, hull, [0, 2.3, 0], 24));
      const nose = g.mesh(new THREE.ConeGeometry(1.0, 2.0, 24), g.newMat('#ff5a5a', { rough: 0.4 })); nose.position.y = 5.6; rk.add(nose);
      const win = g.cyl(0.3, 0.3, 0.08, g.newMat('#7fd1ff', { emissive: '#7fd1ff', ei: 0.6 }), [0, 3.4, 1.06], 16); win.rotation.x = Math.PI / 2; rk.add(win);
      rk.rotation.set(0.15, 0, -0.55); rk.position.y = -0.7; grp.add(rk);
      const sign = g.panel(2.4, 0.6, 256, 64, (ctx, cw, ch) => { ctx.fillStyle = '#f4f1e8'; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = '#c0262d'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CRASH SITE · TANK 7', cw / 2, 42); });
      sign.position.set(2.6, 1.0, 1.4); grp.add(sign); grp.add(g.cyl(0.05, 0.05, 1.0, '#6b4a2b', [2.6, 0.5, 1.35], 6));
      W.smokeAt = s;
    } else if (pr.kind === 'tank') {
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) grp.add(g.cyl(0.08, 0.08, 4, '#5a5a66', [x * 0.9, 2, z * 0.9], 6));
      grp.add(g.cyl(1.6, 1.6, 2.4, '#8fb0c8', [0, 5.1, 0], 20));
      const cap = g.mesh(new THREE.ConeGeometry(1.7, 0.9, 20), g.mat('#6a8aa0')); cap.position.y = 6.75; grp.add(cap);
      const lbl = g.panel(2.4, 0.6, 256, 64, (ctx, cw, ch) => { ctx.clearRect(0, 0, cw, ch); ctx.fillStyle = '#1d2d4a'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TOADVILLE', cw / 2, 44); }, { transparent: true });
      lbl.position.set(0, 5.2, 1.62); grp.add(lbl);
    }
    W.props[s.id] = entry;
    return grp;
  }

  function makeVan(s) {
    const g = G();
    const van = anchorAt(s.c, s.yaw);
    const vanMat = g.newMat('#6a9bd1', { rough: 0.5, metal: 0.2 });
    van.add(g.box(2.0, 2.0, 3.8, vanMat, [0, 1.2, 0.4]));
    van.add(g.box(2.0, 1.4, 1.0, vanMat, [0, 0.95, -1.9]));
    van.add(g.box(1.9, 0.6, 0.05, g.newMat('#223355', { rough: 0.1 }), [0, 1.45, -2.42]));
    van.add(g.box(2.02, 0.35, 4.7, '#7bd88f', [0, 0.85, -0.05]));
    for (const [x, z] of [[-1.0, -1.6], [1.0, -1.6], [-1.0, 1.6], [1.0, 1.6]]) { const wh = g.cyl(0.38, 0.38, 0.25, '#1a1a1f', [x, 0.38, z], 14); wh.rotation.z = Math.PI / 2; van.add(wh); }
    const logo = g.panel(2.4, 0.9, 512, 192, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.font = 'bold 84px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#1d2d1f'; ctx.fillText('TOADNAUTS', w / 2, 110);
      ctx.font = '34px sans-serif'; ctx.fillText('on tour (stranded)', w / 2, 160);
    }, { transparent: true });
    logo.position.set(1.02, 1.55, 0.6); logo.rotation.y = Math.PI / 2; van.add(logo);
    van.add(g.box(0.04, 1.6, 1.3, '#1d1a26', [1.01, 1.1, -0.6]));
    // a glow by the side door so "home" is easy to spot at night
    W.vanGlow = new THREE.PointLight(0xffc98a, 1, 5, 2); W.vanGlow.position.set(1.8, 1.2, -0.6); van.add(W.vanGlow);
  }

  // -------------------------------------------------------- instanced stuff
  function instanced(geo, mat, list, place) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    im.castShadow = true; im.receiveShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
    list.forEach((it, i) => {
      const o = place(it, i);
      const f = P().frame(it.c);
      P().basis(f, q);
      qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.yaw || 0); q.multiply(qy);
      if (o.tilt) { qy.setFromAxisAngle(new THREE.Vector3(1, 0, 0), o.tilt); q.multiply(qy); }
      v.copy(it.c).addScaledVector(f.up, o.lift || 0);
      sc.set(o.sx || o.s || 1, o.sy || o.s || 1, o.sz || o.s || 1);
      m.compose(v, q, sc); im.setMatrixAt(i, m);
      if (o.color !== undefined) im.setColorAt(i, col.set(o.color));
    });
    im.instanceMatrix.needsUpdate = true;
    W.planet.add(im);
    return im;
  }

  // ---------------------------------------------------------------- build
  W.build = function () {
    const g = G(), Pl = P(), T = TN.CONTENT.town, C = TN.CONFIG;
    const L = Pl.layout();
    W.L = L;
    const R = Pl.R;
    const scene = new THREE.Scene();
    W.scene = scene;
    W.sky = new THREE.Color(0x9aa6d8);
    scene.background = W.sky;
    W.camera = g.camera(C.CAM_FOV, 0.5, 500);
    W.camera.position.set(0, R + C.CAM_HEIGHT, C.CAM_BACK);
    W.camera.lookAt(0, R, -C.CAM_LOOKAHEAD);

    // fixed lights (they don't rotate with the planet, so shading stays stable)
    const hemi = new THREE.HemisphereLight(0xb8c4ff, 0x4a3f55, 1.25);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1dd, 2.6);
    sun.position.set(-16, R + 34, 12); sun.target.position.set(0, R, -2);
    sun.castShadow = true;
    const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 5; sc.far = 90;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    scene.add(sun, sun.target);
    W.light = { hemi, dir: sun };
    // a soft lamp that hangs over the player (matters at night)
    W.playerLight = new THREE.PointLight(0xffd8a8, 0, 9, 1.6); W.playerLight.position.set(0, R + 3.5, 0.5); scene.add(W.playerLight);

    // sky dressing (fixed): stars, a ringed giant, and an atmosphere glow on the rim
    W.stars = g.starfield(1600, 300, 4); W.stars.material.fog = false; W.stars.position.set(0, R - 160, 0); scene.add(W.stars);
    const giant = new THREE.Mesh(new THREE.SphereGeometry(42, 48, 32), new THREE.MeshBasicMaterial({ color: 0xff9f6b, fog: false }));
    giant.position.set(-120, R - 70, -300); scene.add(giant);
    const ring = new THREE.Mesh(new THREE.RingGeometry(56, 76, 64), new THREE.MeshBasicMaterial({ color: 0xffd1a8, side: THREE.DoubleSide, transparent: true, opacity: 0.55, fog: false }));
    ring.position.copy(giant.position); ring.rotation.set(1.25, 0.25, 0); scene.add(ring);
    W.atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 96, 48), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false }));
    scene.add(W.atmo);

    // the planet
    W.planet = new THREE.Group();
    scene.add(W.planet);
    W.groundCt = g.canvasTex(TEX_W, TEX_H, paintGround);
    W.groundCt.tex.anisotropy = 8;
    const ground = new THREE.Mesh(new THREE.SphereGeometry(R, 256, 128), new THREE.MeshStandardMaterial({ map: W.groundCt.tex, roughness: 0.95 }));
    ground.receiveShadow = true;
    W.planet.add(ground);
    // a minimap image painted from the same canvas
    W.minimap = document.createElement('canvas'); W.minimap.width = 512; W.minimap.height = 256;
    W.minimap.getContext('2d').drawImage(W.groundCt.canvas, 0, 0, 512, 256);

    W.buildings = []; W.props = {}; W.blinkers = [];
    L.buildings.forEach((s, i) => makeBuilding(s, i));
    L.houses.forEach((s, i) => makeBuilding(s, 100 + i));
    L.props.forEach(makeProp);
    makeVan(L.van);
    // footprints on the minimap
    const mm = W.minimap.getContext('2d');
    mm.fillStyle = 'rgba(30,26,44,0.85)';
    for (const s of L.buildings.concat(L.houses)) {
      const ll = Pl.latlon(s.c), wDeg = Pl.deg(s.hw * 2) / Math.cos(ll.lat * Pl.D2R), hDeg = Pl.deg(s.hd * 2);
      mm.fillRect((ll.lon + 180) / 360 * 512 - wDeg / 360 * 256, (90 - ll.lat) / 180 * 256 - hDeg / 180 * 128, Math.max(2, wDeg / 360 * 512), Math.max(2, hDeg / 180 * 256));
    }

    // ponds: a shimmering water disc above the painted water
    W.water = [];
    for (const pd of L.ponds) {
      const wg = anchorAt(pd.c, 0, 0.05);
      const m = new THREE.Mesh(new THREE.CircleGeometry(pd.r, 40), new THREE.MeshStandardMaterial({ color: 0x4aa8ff, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.75 }));
      m.rotation.x = -Math.PI / 2; m.receiveShadow = true; wg.add(m); W.water.push(m);
      // a couple of lily pads, obviously
      for (let k = 0; k < 5; k++) { const lp = g.cyl(0.35, 0.35, 0.03, '#5fae6e', [Math.cos(k * 1.3) * pd.r * 0.6, 0.03, Math.sin(k * 1.3) * pd.r * 0.55], 12, { noCast: true }); wg.add(lp); }
    }

    // trees, rocks, lamps (instanced)
    const trunkG = new THREE.CylinderGeometry(0.09, 0.16, 2.2, 6); trunkG.translate(0, 1.1, 0);
    const canopyG = new THREE.IcosahedronGeometry(0.85, 0); canopyG.translate(0, 2.55, 0);
    const blobG = new THREE.IcosahedronGeometry(0.5, 0); blobG.translate(0.45, 2.95, 0.2);
    const TREE_COLS = ['#b06bd6', '#5fd1c1', '#ff8fb2', '#7bd88f', '#d6a84a', '#8f7bd6'];
    instanced(trunkG, g.newMat('#5a3f5c', { rough: 0.9 }), L.trees, (t) => ({ s: t.data.size, yaw: t.data.hue * 6 }));
    instanced(canopyG, g.newMat('#ffffff', { rough: 0.8, flat: true }), L.trees, (t) => ({ s: t.data.size, yaw: t.data.hue * 6, color: TREE_COLS[Math.floor(t.data.hue * TREE_COLS.length)] }));
    instanced(blobG, g.newMat('#ffffff', { rough: 0.8, flat: true }), L.trees, (t) => ({ s: t.data.size, yaw: t.data.hue * 6, color: TREE_COLS[(Math.floor(t.data.hue * TREE_COLS.length) + 2) % TREE_COLS.length] }));
    instanced(new THREE.DodecahedronGeometry(1, 0), g.newMat('#7a7490', { rough: 1, flat: true }), L.rocks, (rk) => ({ s: rk.data.size, yaw: rk.data.spin, lift: rk.data.size * 0.25, sy: rk.data.size * 0.7 }));
    const poleG = new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6); poleG.translate(0, 1.7, 0);
    instanced(poleG, g.newMat('#3a3845', { rough: 0.6, metal: 0.4 }), L.lamps, () => ({}));
    const bulbG = new THREE.SphereGeometry(0.17, 10, 8); bulbG.translate(0, 3.45, 0);
    W.bulbMat = new THREE.MeshBasicMaterial({ color: 0x777777 });
    const bulbs = instanced(bulbG, W.bulbMat, L.lamps, () => ({})); bulbs.castShadow = false;

    // poster panels on the flyer walls (the billboard has its own)
    W.posters = {};
    for (const sp of L.spots) {
      if (sp.type !== 'flyer') continue;
      if (sp.host.data.kind === 'billboard') { W.posters[sp.id] = { panel: W.props[sp.host.id].poster, prime: true }; continue; }
      const b = W.buildings.find(e => e.s === sp.host);
      const frame = g.box(1.15, 1.5, 0.05, '#3b3445', [0, 1.6, sp.host.hd + 0.03]);
      b.grp.add(frame);
      const panel = g.panel(1.0, 1.35, 256, 346, oldPoster(sp.id.charCodeAt(1) * 7));
      panel.position.set(0, 1.6, sp.host.hd + 0.065); b.grp.add(panel);
      W.posters[sp.id] = { panel, prime: false };
    }

    // floating gem + ground ring over every errand spot
    W.markers = {};
    for (const sp of L.spots) {
      const col = sp.type === 'flyer' ? (sp.prime ? 0xffd166 : 0xf5eedc) : sp.type === 'dumpster' ? 0x7bd88f : 0x7fd1ff;
      const grp = anchorAt(sp.pos, 0, 0.06);
      const ringM = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.56, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, depthWrite: false }));
      ringM.rotation.x = -Math.PI / 2; grp.add(ringM);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(sp.prime ? 0.32 : 0.24, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, roughness: 0.3, flatShading: true }));
      gem.position.y = 2.5; gem.scale.y = 1.4; grp.add(gem);
      W.markers[sp.id] = { grp, ring: ringM, gem, phase: sp.pos.x };
    }

    // NPC sight rings
    W.rings = {};
    for (const key of ['landlord', 'exec']) {
      const def = TN.CONTENT.npcs[key];
      const rad = (key === 'landlord' ? C.LANDLORD_RADIUS : C.EXEC_RADIUS) / C.WORLD_SCALE;
      const anchor = new THREE.Group(); W.planet.add(anchor);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(rad, 48), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.14, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2; disc.position.y = 0.14; anchor.add(disc);
      const edge = new THREE.Mesh(new THREE.RingGeometry(rad - 0.07, rad, 64), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.6, depthWrite: false }));
      edge.rotation.x = -Math.PI / 2; edge.position.y = 0.15; anchor.add(edge);
      W.rings[key] = { anchor, disc, edge };
    }

    // characters (each in an anchor that sits on the surface)
    const actor = (c) => { const anchor = new THREE.Group(); anchor.add(c.root); W.planet.add(anchor); c.anchor = anchor; return c; };
    W.player = actor(TN.chars.make('toad', { shirt: '#2d2a45', stripe: '#7bd88f', shoe: '#f2f2f2', hat: 'cap', hatColor: '#7bd88f' }));
    W.landlord = actor(TN.chars.make('landlord'));
    W.exec = actor(TN.chars.make('exec'));
    W.landlord.lookAround = W.exec.lookAround = false;
    // the player's ring draws on top of everything, so you never lose yourself under a tree
    W.playerMarker = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 32), new THREE.MeshBasicMaterial({ color: 0x7bd88f, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false }));
    W.playerMarker.rotation.x = -Math.PI / 2; W.playerMarker.position.y = 0.06; W.playerMarker.renderOrder = 10; W.player.anchor.add(W.playerMarker);
    W.peds = [];
    const r = TN.rng.create(9);
    const PED_SKINS = ['#c68bff', '#ff9fb2', '#7fd1ff', '#ffd166', '#9ee6a0', '#ff8f5a', '#b0c4ff', '#f0a0ff'];
    for (const area of TN.CONTENT.pedestrianAreas) {
      for (let k = 0; k < area.n; k++) {
        const c = actor(TN.chars.make(r.next() < 0.25 ? 'toad' : 'alien', { skin: r.pick(PED_SKINS), shirt: r.pick(['#3c5a80', '#80503c', '#3c8060', '#6a3c80', '#80803c', '#c33b4a']), height: r.range(0.85, 1.1) }));
        W.peds.push({ c, area });
      }
    }

    W.fx = g.particles(scene, 300);
    W.setSession(1, true);
    // static content never moves relative to the planet: skip per-frame local matrix work
    W.planet.traverse(o => { if (o !== W.planet && !o.isLight) { o.updateMatrix(); } });
  };

  // Put a character on the sphere at p, facing `heading` (radians, 0 = south).
  W.place = function (c, p, lift) {
    const f = P().frame(p, c._f || (c._f = P().frame(p)));
    c.anchor.position.copy(p).addScaledVector(f.up, lift || 0);
    P().basis(f, c.anchor.quaternion);
  };
  W.placeRing = function (key, p) {
    const a = W.rings[key].anchor;
    const f = P().frame(p);
    a.position.copy(p); P().basis(f, a.quaternion);
  };

  // Roll the planet so that p sits at the top, north up-screen.
  W.follow = function (p, dt, snap) {
    const q = P().basis(P().frame(p), W._q || (W._q = new THREE.Quaternion())).invert();
    if (snap) W.planet.quaternion.copy(q);
    else W.planet.quaternion.slerp(q, 1 - Math.exp(-TN.CONFIG.CAM_FOLLOW * dt));
  };

  // planet-local point (+ lift along the normal) → world position
  W.toWorld = function (p, lift, out) {
    out = out || new THREE.Vector3();
    out.copy(p);
    if (lift) out.addScaledVector(TN.planet.frame(p, W._tf || (W._tf = TN.planet.frame(p))).up, lift);
    return W.planet.localToWorld(out);
  };

  // ---------------------------------------------------------- day / evening
  W.setSession = function (session, instant) {
    W.timeTarget = session >= 2 ? 1 : 0;
    if (instant || W.timeK === undefined) W.timeK = W.timeTarget;
    W.applyTime();
  };
  W.applyTime = function () {
    const k = W.timeK;
    W.sky.setHex(0x9aa6d8).lerp(new THREE.Color(0x15112b), k);
    W.light.dir.intensity = 2.6 * (1 - k) + 0.45 * k;
    W.light.dir.color.setHex(0xfff1dd).lerp(new THREE.Color(0x9a8aff), k);
    W.light.hemi.intensity = 1.25 * (1 - k) + 0.55 * k;
    W.light.hemi.color.setHex(0xb8c4ff).lerp(new THREE.Color(0x6a5aa8), k);
    W.stars.material.transparent = true; W.stars.material.opacity = k; W.stars.visible = k > 0.05;
    W.atmo.material.color.setHex(0xbfd8ff).lerp(new THREE.Color(0x6a4ab0), k);
    W.bulbMat.color.setHex(0x777777).lerp(new THREE.Color(0xffe2a8), k);
    for (const b of W.buildings) if (b.winMat) b.winMat.emissiveIntensity = 0.04 + 0.95 * k;
    if (W.primeSpot) W.primeSpot.intensity = 4 + 30 * k;
    W.vanGlow.intensity = 0.5 + 3 * k;
    W.playerLight.intensity = 18 * k;
  };

  // Per-frame ambience + fading. `head` is the player's head in world space.
  W.update = function (dt, t, head) {
    if (W.timeK !== W.timeTarget) {
      W.timeK = G().damp(W.timeK, W.timeTarget, 1.5, dt);
      if (Math.abs(W.timeK - W.timeTarget) < 0.002) W.timeK = W.timeTarget;
      W.applyTime();
    }
    for (const id in W.props) {
      const e = W.props[id];
      if (e.bob) { e.bob.position.y = 0.25 + Math.sin(t * 1.6 + id.length) * 0.06; e.bob.updateMatrix(); }
      if (e.lid) { e.lid.rotation.x = -G().damp(-e.lid.rotation.x, e.lidT ? 1.9 : 0, 8, dt); e.lid.updateMatrix(); }
    }
    for (const b of W.blinkers) b.visible = Math.sin(t * 4) > 0;
    for (const m of W.water) m.material.color.setHSL(0.58, 0.75, 0.55 + Math.sin(t * 1.3) * 0.04);
    for (const id in W.markers) {
      const m = W.markers[id];
      m.grp.parent.visible = !TN.state.district.used[id];
      m.gem.rotation.y = t * 1.6 + m.phase; m.gem.position.y = 2.5 + Math.sin(t * 2.2 + m.phase) * 0.12;
      m.ring.material.opacity = 0.45 + 0.3 * Math.sin(t * 3 + m.phase);
      m.gem.updateMatrix(); m.grp.parent.updateMatrix();
    }
    if (W.smokeAt && Math.random() < dt * 5) {
      const p = W.toWorld(W.smokeAt.c, 1.0, W._sv || (W._sv = new THREE.Vector3()));
      if (p.y > TN.planet.R - 30) W.fx.spawn({ x: p.x + 1.2, y: p.y, z: p.z, vx: 0.2, vy: 0.8, vz: 0, color: 0x8a8498, size: 0.25, grow: 0.8, life: 3, gravity: 0.05, drag: 0.2 });
    }
    W.fx.update(dt);
    // fade anything standing between the camera and the player
    const cam = W.camera.position;
    const ray = W._ray || (W._ray = new THREE.Ray());
    ray.origin.copy(cam); ray.direction.copy(head).sub(cam);
    const dist = ray.direction.length(); ray.direction.normalize();
    const sph = W._sph || (W._sph = new THREE.Sphere());
    for (const b of W.buildings) {
      W.toWorld(b.s.c, b.h / 2, sph.center); sph.radius = b.radius * 0.85;
      let hide = false;
      if (sph.center.distanceTo(cam) < dist && ray.intersectsSphere(sph)) hide = true;
      b.fade = G().damp(b.fade, hide ? 0.22 : 1, 9, dt);
      const tr = b.fade < 0.98;
      for (const mat of b.mats) {
        if (mat.transparent !== tr) { mat.transparent = tr; mat.depthWrite = !tr; mat.needsUpdate = true; }
        mat.opacity = b.fade;
      }
    }
  };

  W.markPosted = function (id) {
    const p = W.posters[id];
    if (!p) return;
    p.panel.userData.ct.draw(bandPoster(p.prime));
    const pos = new THREE.Vector3(); p.panel.getWorldPosition(pos);
    W.burst(pos, [0xff8fd8, 0xffd166, 0x7bd88f, 0x7fd1ff], 18, { size: 0.06, up: 2.5 });
  };
  W.resetPosters = function (used) {
    for (const id in W.posters) {
      const p = W.posters[id];
      p.panel.userData.ct.draw(used[id] ? bandPoster(p.prime) : oldPoster(p.prime ? 77 : id.charCodeAt(1) * 7));
    }
  };
  W.burst = function (pos, colors, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) W.fx.spawn({ x: pos.x, y: pos.y, z: pos.z, vx: (Math.random() - 0.5) * (o.spread || 2.5), vy: (o.up || 3) * (0.5 + Math.random()), vz: (Math.random() - 0.5) * (o.spread || 2.5),
      color: colors[i % colors.length], size: o.size || 0.07, life: o.life || 0.9, gravity: o.gravity === undefined ? -8 : o.gravity, spin: 6, drag: o.drag || 0 });
  };

  TN.worlds.town = W;
})();

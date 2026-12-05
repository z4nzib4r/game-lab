'use strict';
/*
 * TN.gfx — the three.js side: renderer, shared materials/geometry helpers,
 * canvas textures (signs, screens, posters), screen projection, raycasting,
 * and a pooled particle system. No art assets: everything is primitives.
 *
 * Every scene owns a "world" ({ scene, camera, update }) built once and
 * reused; main.js renders TN.scene.world each frame, then draws the 2D
 * overlay canvas (HUD, menus, note lane) on top.
 */
window.TN = window.TN || {};

TN.gfx = (function () {
  const matCache = new Map();
  const geoCache = new Map();
  const tmpV = new THREE.Vector3();

  const g = {
    renderer: null,
    W: 1280, H: 720,
    ASPECT: 1280 / 720,

    init(canvas) {
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      r.shadowMap.enabled = !!TN.CONFIG.SHADOWS;
      r.shadowMap.type = THREE.PCFShadowMap;
      r.toneMapping = THREE.ACESFilmicToneMapping;
      r.toneMappingExposure = 1.05;
      r.setClearColor(0x0b0912, 1);
      g.renderer = r;
    },

    resize(cssW, cssH) {
      if (!g.renderer) return;
      g.renderer.setPixelRatio(Math.min(TN.CONFIG.PIXEL_RATIO_MAX, window.devicePixelRatio || 1));
      g.renderer.setSize(cssW, cssH, false);
    },

    render(world) {
      if (!g.renderer) return;
      if (world && world.scene && world.camera) g.renderer.render(world.scene, world.camera);
      else g.renderer.clear();
    },

    camera(fov, near, far) {
      return new THREE.PerspectiveCamera(fov || 55, g.ASPECT, near || 0.05, far || 400);
    },

    // ---------------------------------------------------------- materials
    // Cached by colour + options so hundreds of props share a few materials.
    mat(color, o) {
      o = o || {};
      const key = String(color) + JSON.stringify(o);
      let m = matCache.get(key);
      if (!m) { m = g.newMat(color, o); matCache.set(key, m); }
      return m;
    },
    // A fresh (uncached) material — for things that get highlighted/animated.
    newMat(color, o) {
      o = o || {};
      if (o.basic) {
        return new THREE.MeshBasicMaterial({ color, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity,
          side: o.side || THREE.FrontSide, depthWrite: o.depthWrite !== false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
          map: o.map || null });
      }
      return new THREE.MeshStandardMaterial({
        color, roughness: o.rough === undefined ? 0.75 : o.rough, metalness: o.metal || 0,
        emissive: o.emissive || 0x000000, emissiveIntensity: o.ei === undefined ? 1 : o.ei,
        flatShading: !!o.flat, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity,
        side: o.side || THREE.FrontSide, map: o.map || null,
      });
    },

    geo(key, make) {
      let x = geoCache.get(key);
      if (!x) { x = make(); geoCache.set(key, x); }
      return x;
    },

    mesh(geometry, material, o) {
      const m = new THREE.Mesh(geometry, material);
      m.castShadow = !(o && o.noCast);
      m.receiveShadow = !(o && o.noReceive);
      return m;
    },

    // Quick primitive helpers: (dims…, colour or material, [x,y,z]).
    box(w, h, d, colorOrMat, pos, o) {
      const geom = g.geo('box' + w + ',' + h + ',' + d, () => new THREE.BoxGeometry(w, h, d));
      const m = g.mesh(geom, colorOrMat && colorOrMat.isMaterial ? colorOrMat : g.mat(colorOrMat, o), o);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      return m;
    },
    cyl(rt, rb, h, colorOrMat, pos, seg, o) {
      seg = seg || 16;
      const geom = g.geo('cyl' + rt + ',' + rb + ',' + h + ',' + seg, () => new THREE.CylinderGeometry(rt, rb, h, seg));
      const m = g.mesh(geom, colorOrMat && colorOrMat.isMaterial ? colorOrMat : g.mat(colorOrMat, o), o);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      return m;
    },
    sphere(r, colorOrMat, pos, seg, o) {
      seg = seg || 16;
      const geom = g.geo('sph' + r + ',' + seg, () => new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75))));
      const m = g.mesh(geom, colorOrMat && colorOrMat.isMaterial ? colorOrMat : g.mat(colorOrMat, o), o);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      return m;
    },
    capsule(r, len, colorOrMat, pos, o) {
      const geom = g.geo('cap' + r + ',' + len, () => new THREE.CapsuleGeometry(r, len, 4, 10));
      const m = g.mesh(geom, colorOrMat && colorOrMat.isMaterial ? colorOrMat : g.mat(colorOrMat, o), o);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      return m;
    },
    torus(r, tube, colorOrMat, pos, arc, o) {
      const geom = g.geo('tor' + r + ',' + tube + ',' + (arc || 'f'), () => new THREE.TorusGeometry(r, tube, 8, 24, arc || Math.PI * 2));
      const m = g.mesh(geom, colorOrMat && colorOrMat.isMaterial ? colorOrMat : g.mat(colorOrMat, o), o);
      if (pos) m.position.set(pos[0], pos[1], pos[2]);
      return m;
    },

    // ------------------------------------------------------ canvas textures
    // Returns { canvas, ctx, tex, draw(fn) } — call draw() to repaint.
    canvasTex(w, h, drawFn) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const o = {
        canvas: c, ctx, tex, w, h,
        draw(fn) { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; },
      };
      if (drawFn) o.draw(drawFn);
      return o;
    },

    // A flat sign/poster/screen: plane of size (w,h) world units, painted by drawFn.
    // o.lit = unaffected by lighting (screens, neon); o.transparent for cut-outs.
    panel(w, h, pxW, pxH, drawFn, o) {
      o = o || {};
      const ct = g.canvasTex(pxW, pxH, drawFn);
      const mat = o.lit
        ? new THREE.MeshBasicMaterial({ map: ct.tex, transparent: !!o.transparent, toneMapped: false, side: o.side || THREE.FrontSide })
        : new THREE.MeshStandardMaterial({ map: ct.tex, roughness: 0.85, transparent: !!o.transparent, side: o.side || THREE.FrontSide,
          emissive: o.glow ? 0xffffff : 0x000000, emissiveMap: o.glow ? ct.tex : null, emissiveIntensity: o.glow || 0 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.receiveShadow = !o.lit;
      m.userData.ct = ct;
      return m;
    },

    // Tiling noise texture (asphalt, carpet, moon dust…)
    noiseTex(base, speck, size, repeat, extra) {
      const ct = g.canvasTex(size, size, (ctx, w, h) => {
        ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
        const r = TN.rng.create(size * 7 + base.length);
        for (let i = 0; i < w * h * 0.04; i++) {
          ctx.fillStyle = speck[Math.floor(r.next() * speck.length)];
          ctx.globalAlpha = 0.25 + r.next() * 0.4;
          const s = 1 + r.next() * 2.5;
          ctx.fillRect(r.next() * w, r.next() * h, s, s);
        }
        ctx.globalAlpha = 1;
        if (extra) extra(ctx, w, h, r);
      });
      ct.tex.wrapS = ct.tex.wrapT = THREE.RepeatWrapping;
      ct.tex.repeat.set(repeat, repeat);
      return ct.tex;
    },

    // Helper for canvas drawing on textures.
    rr(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    },
    wrapText(ctx, text, maxW) {
      const words = String(text).split(' ');
      const lines = []; let line = '';
      for (const wd of words) {
        const t = line ? line + ' ' + wd : wd;
        if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t;
      }
      if (line) lines.push(line);
      return lines;
    },

    // ------------------------------------------------------ screen space
    // World position → 1280x720 logical overlay coordinates.
    project(pos, camera) {
      tmpV.copy(pos).project(camera);
      return { x: (tmpV.x + 1) / 2 * 1280, y: (1 - tmpV.y) / 2 * 720, visible: tmpV.z > -1 && tmpV.z < 1 };
    },
    raycast(camera, lx, ly, objects) {
      const rc = g._rc || (g._rc = new THREE.Raycaster());
      rc.setFromCamera(new THREE.Vector2(lx / 1280 * 2 - 1, -(ly / 720 * 2 - 1)), camera);
      return rc.intersectObjects(objects, true);
    },

    // ---------------------------------------------------------- lighting
    sun(scene, o) {
      o = o || {};
      const hemi = new THREE.HemisphereLight(o.sky || 0xb8c4ff, o.ground || 0x3a2f45, o.hemi === undefined ? 0.9 : o.hemi);
      scene.add(hemi);
      const dir = new THREE.DirectionalLight(o.color || 0xfff1dd, o.intensity === undefined ? 1.6 : o.intensity);
      dir.position.set(o.x || 8, o.y || 16, o.z || 6);
      dir.castShadow = true;
      const s = o.size || 20;
      dir.shadow.camera.left = -s; dir.shadow.camera.right = s; dir.shadow.camera.top = s; dir.shadow.camera.bottom = -s;
      dir.shadow.camera.near = 1; dir.shadow.camera.far = 80;
      dir.shadow.mapSize.set(o.map || 2048, o.map || 2048);
      dir.shadow.bias = -0.0005;
      dir.shadow.normalBias = 0.02;
      scene.add(dir); scene.add(dir.target);
      return { hemi, dir };
    },

    starfield(n, radius, seed) {
      const r = TN.rng.create(seed || 5);
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const u = r.next() * 2 - 1, th = r.next() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        pos[i * 3] = Math.cos(th) * s * radius;
        pos[i * 3 + 1] = Math.abs(u) * radius * 0.9 + radius * 0.05;
        pos[i * 3 + 2] = Math.sin(th) * s * radius;
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      return new THREE.Points(geom, new THREE.PointsMaterial({ color: 0xdcd6ff, size: radius * 0.006, sizeAttenuation: true, fog: false }));
    },

    // ---------------------------------------------------------- particles
    // One InstancedMesh for a whole pool: confetti, bubbles, sparks, smoke…
    particles(scene, max, o) {
      o = o || {};
      const geom = o.geometry || new THREE.IcosahedronGeometry(1, 0);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o.opacity || 1,
        blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.additive, toneMapped: false });
      const im = new THREE.InstancedMesh(geom, mat, max);
      im.frustumCulled = false;
      im.castShadow = false;
      const pool = [];
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      const col = new THREE.Color();
      for (let i = 0; i < max; i++) { pool.push({ life: 0 }); im.setMatrixAt(i, zero); im.setColorAt(i, col.set(0xffffff)); }
      scene.add(im);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
      let next = 0;
      return {
        mesh: im,
        spawn(p) {
          const i = next; next = (next + 1) % max;
          const s = pool[i];
          s.x = p.x; s.y = p.y; s.z = p.z;
          s.vx = p.vx || 0; s.vy = p.vy || 0; s.vz = p.vz || 0;
          s.life = s.max = p.life || 1;
          s.size = p.size || 0.05; s.grow = p.grow || 0;
          s.g = p.gravity === undefined ? -9 : p.gravity;
          s.drag = p.drag || 0;
          s.spin = p.spin || 0; s.rot = Math.random() * 6;
          im.setColorAt(i, col.set(p.color || 0xffffff));
          im.instanceColor.needsUpdate = true;
        },
        update(dt) {
          let any = false;
          for (let i = 0; i < max; i++) {
            const s = pool[i];
            if (s.life <= 0) continue;
            any = true;
            s.life -= dt;
            if (s.life <= 0) { im.setMatrixAt(i, zero); continue; }
            s.vy += s.g * dt;
            const k = Math.max(0, 1 - s.drag * dt);
            s.vx *= k; s.vy *= k; s.vz *= k;
            s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
            s.rot += s.spin * dt;
            const f = s.life / s.max;
            const size = Math.max(0.0001, (s.size + s.grow * (1 - f)) * Math.min(1, f * 3));
            q.setFromEuler(e.set(s.rot, s.rot * 0.7, 0));
            m4.compose(pv.set(s.x, s.y, s.z), q, sv.set(size, size, size));
            im.setMatrixAt(i, m4);
          }
          if (any) im.instanceMatrix.needsUpdate = true;
        },
        clear() { for (let i = 0; i < max; i++) { pool[i].life = 0; im.setMatrixAt(i, zero); } im.instanceMatrix.needsUpdate = true; },
      };
    },

    // Exponential smoothing helper that is frame-rate independent.
    damp(cur, target, rate, dt) { return cur + (target - cur) * (1 - Math.exp(-rate * dt)); },
    dampAngle(cur, target, rate, dt) {
      let d = target - cur;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return cur + d * (1 - Math.exp(-rate * dt));
    },
  };
  return g;
})();

// Worlds are built lazily, once, then reused across visits.
TN.worlds = TN.worlds || {};
TN.world = function (name) {
  const w = TN.worlds[name];
  if (!w) throw new Error('No world ' + name);
  if (!w.built) { w.build(); w.built = true; }
  return w;
};

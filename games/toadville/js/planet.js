'use strict';
/*
 * TN.planet — maths for walking around a small spherical town.
 *
 * Positions are THREE.Vector3 points on a sphere of radius R (planet-local
 * space). Latitude/longitude are in degrees; +Y is the north pole. The
 * lat/lon → vector mapping matches THREE.SphereGeometry's UVs, so an
 * equirectangular canvas (x = lon, y = lat) paints straight onto the globe.
 *
 * Every point has a local frame: up (away from the centre), north (towards
 * +Y) and east. The camera keeps north = up-screen, so WASD always means
 * north/west/south/east and the town never spins on screen.
 *
 * Collision shapes live in the tangent plane at their own centre:
 *   box    { c, f, yaw, hw, hd }   (half width along local X, half depth along local Z)
 *   circle { c, f, r }
 * Local Z points south when yaw = 0, so a building's front (+Z) faces south.
 *
 * TN.planet.layout() turns TN.CONTENT.town into concrete shapes, spot
 * positions, scattered houses/trees and NPC paths, once, for both the 3D
 * world and the gameplay logic.
 */
window.TN = window.TN || {};

TN.planet = (function () {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const Y = new THREE.Vector3(0, 1, 0);
  const tA = new THREE.Vector3(), tB = new THREE.Vector3();

  const P = {
    R: 42,
    D2R, R2D,

    vec(lat, lon, out) {
      const th = (90 - lat) * D2R, ph = (lon + 180) * D2R;
      out = out || new THREE.Vector3();
      return out.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)).multiplyScalar(P.R);
    },
    latlon(p) {
      const n = tA.copy(p).normalize();
      const lat = Math.asin(Math.max(-1, Math.min(1, n.y))) * R2D;
      let lon = Math.atan2(n.z, -n.x) * R2D - 180;
      if (lon < -180) lon += 360;
      return { lat, lon };
    },
    snap(p) { return p.normalize().multiplyScalar(P.R); },
    // units of arc ↔ degrees of latitude
    deg(units) { return units / (P.R * D2R); },
    units(deg) { return deg * P.R * D2R; },

    frame(p, out) {
      out = out || { up: new THREE.Vector3(), north: new THREE.Vector3(), east: new THREE.Vector3(), south: new THREE.Vector3() };
      out.up.copy(p).normalize();
      out.north.copy(Y).addScaledVector(out.up, -out.up.y);
      if (out.north.lengthSq() < 1e-8) out.north.set(0, 0, -1);
      out.north.normalize();
      out.east.crossVectors(out.north, out.up).normalize();
      out.south.copy(out.north).negate();
      return out;
    },
    // Rotation that maps local (X=east, Y=up, Z=south) into planet space.
    basis(f, out) {
      const m = new THREE.Matrix4().makeBasis(f.east, f.up, f.south);
      return (out || new THREE.Quaternion()).setFromRotationMatrix(m);
    },

    // Shape-local coordinates of point q (X along the shape's width, Z along its depth).
    toLocal(q, s) {
      tB.copy(q).sub(s.c);
      const ax = tB.dot(s.f.east), az = tB.dot(s.f.south);
      const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
      return { x: ax * c - az * sn, z: ax * sn + az * c };
    },
    // Shape-local (x, z) → point on the sphere.
    fromLocal(s, x, z, out) {
      const c = Math.cos(s.yaw || 0), sn = Math.sin(s.yaw || 0);
      const ax = x * c + z * sn, az = -x * sn + z * c;
      out = out || new THREE.Vector3();
      out.copy(s.c).addScaledVector(s.f.east, ax).addScaledVector(s.f.south, az);
      return P.snap(out);
    },
    shape(kind, lat, lon, o) {
      const c = P.vec(lat, lon);
      return Object.assign({ kind, c, f: P.frame(c), lat, lon, yaw: (o && o.yawDeg || 0) * D2R }, o || {});
    },

    // Push a walker (radius rad) out of a shape. Returns true if it moved.
    pushOut(p, rad, s) {
      if (p.distanceToSquared(s.c) > Math.pow((s.r || Math.hypot(s.hw, s.hd)) + rad + 1, 2)) return false;
      if (s.kind === 'circle') {
        tB.copy(p).sub(s.c);
        tB.addScaledVector(s.f.up, -tB.dot(s.f.up));
        const d = tB.length(), min = s.r + rad;
        if (d >= min) return false;
        if (d < 1e-6) tB.copy(s.f.east); else tB.multiplyScalar(1 / d);
        p.copy(s.c).addScaledVector(tB, min);
        P.snap(p);
        return true;
      }
      const l = P.toLocal(p, s);
      const cx = Math.max(-s.hw, Math.min(s.hw, l.x)), cz = Math.max(-s.hd, Math.min(s.hd, l.z));
      let dx = l.x - cx, dz = l.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rad * rad) return false;
      let nx, nz;
      if (d2 < 1e-10) {   // centre inside: leave by the shallowest side
        const pen = [[s.hw - l.x, 1, 0], [l.x + s.hw, -1, 0], [s.hd - l.z, 0, 1], [l.z + s.hd, 0, -1]].sort((a, b) => a[0] - b[0])[0];
        nx = l.x + pen[1] * (pen[0] + rad); nz = l.z + pen[2] * (pen[0] + rad);
      } else {
        const d = Math.sqrt(d2);
        nx = cx + dx / d * rad; nz = cz + dz / d * rad;
      }
      P.fromLocal(s, nx, nz, p);
      return true;
    },
    inside(q, s, pad) {
      pad = pad || 0;
      // far points (incl. the antipode, which projects onto the centre) are never inside
      if (q.distanceToSquared(s.c) > Math.pow((s.r || Math.hypot(s.hw, s.hd)) + pad + 0.5, 2)) return false;
      if (s.kind === 'circle') { tB.copy(q).sub(s.c); tB.addScaledVector(s.f.up, -tB.dot(s.f.up)); return tB.length() < s.r + pad; }
      const l = P.toLocal(q, s);
      return Math.abs(l.x) < s.hw + pad && Math.abs(l.z) < s.hd + pad;
    },

    // Move p toward target along the great circle by `step` units. Returns remaining distance.
    toward(p, target, step) {
      const a = tA.copy(p).normalize(), b = tB.copy(target).normalize();
      const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
      const dist = ang * P.R;
      if (dist <= step || ang < 1e-6) { p.copy(target); return 0; }
      const axis = new THREE.Vector3().crossVectors(a, b).normalize();
      p.applyAxisAngle(axis, step / P.R);
      P.snap(p);
      return dist - step;
    },
    arc(a, b) { return Math.acos(Math.max(-1, Math.min(1, tA.copy(a).normalize().dot(tB.copy(b).normalize())))) * P.R; },
    // Heading (character rotation.y in its anchor) to face from p toward q.
    headingTo(p, q) {
      const f = P.frame(p, P._hf || (P._hf = P.frame(p)));
      tB.copy(q).sub(p);
      return Math.atan2(tB.dot(f.east), tB.dot(f.south));
    },
    // Step a point along its tangent plane by (east, north) units.
    step(p, ve, vn) {
      const f = P.frame(p, P._sf || (P._sf = P.frame(p)));
      p.addScaledVector(f.east, ve).addScaledVector(f.north, vn);
      return P.snap(p);
    },
    clampLat(p, max) {
      const ll = P.latlon(p);
      if (Math.abs(ll.lat) <= max) return false;
      P.vec(Math.sign(ll.lat) * max, ll.lon, p);
      return true;
    },
  };

  // ---------------------------------------------------------------- layout
  const PROP_DIMS = {
    dumpster: { hw: 0.65, hd: 0.43 }, kiosk: { hw: 0.95, hd: 0.5 }, car: { hw: 1.35, hd: 0.6 },
    billboard: { hw: 1.6, hd: 0.25 }, statue: { r: 0.9 }, tower: { r: 1.1 }, rocket: { r: 1.7 }, tank: { r: 1.6 },
  };

  P.layout = function () {
    if (P._layout) return P._layout;
    const T = TN.CONTENT.town;
    P.R = T.radius;
    const r = TN.rng.create(20261204);
    const L = { buildings: [], props: [], houses: [], trees: [], rocks: [], lamps: [], solids: [], blockers: [], spots: [], paths: {}, ponds: [] };

    for (const b of T.buildings) {
      const s = P.shape('box', b.lat, b.lon, { yawDeg: b.yaw, hw: b.w / 2, hd: b.d / 2, data: b, id: b.id });
      L.buildings.push(s); L.solids.push(s); L.blockers.push(s);
    }
    for (const pr of T.props) {
      const dims = PROP_DIMS[pr.kind];
      const s = P.shape(dims.r ? 'circle' : 'box', pr.lat, pr.lon, Object.assign({ yawDeg: pr.yaw, data: pr, id: pr.id }, dims));
      L.props.push(s); L.solids.push(s);
    }
    const van = P.shape('box', T.van.lat, T.van.lon, { yawDeg: T.van.yaw, hw: 1.1, hd: 2.45, id: 'van' });
    L.van = van; L.solids.push(van);
    for (const pd of T.ponds) { const s = P.shape('circle', pd.lat, pd.lon, { r: pd.r, id: 'pond' }); L.ponds.push(s); L.solids.push(s); }

    // NPC paths as vectors
    // (long legs are subdivided along lat/lon lines so NPCs follow the roads
    // instead of cutting great-circle corners)
    for (const k in TN.CONTENT.npcs) {
      const src = TN.CONTENT.npcs[k].path, out = [];
      for (let i = 0; i < src.length; i++) {
        const [la0, lo0] = src[i], [la1, lo1] = src[(i + 1) % src.length];
        let dlo = ((lo1 - lo0) % 360 + 540) % 360 - 180;
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(la1 - la0), Math.abs(dlo)) / 6));
        for (let j = 0; j < n; j++) out.push(P.vec(la0 + (la1 - la0) * j / n, lo0 + dlo * j / n));
      }
      L.paths[k] = out;
    }

    // spots: where the player stands + what they face
    const byId = {};
    for (const s of L.buildings.concat(L.props)) byId[s.id] = s;
    for (const sp of TN.CONTENT.spots) {
      const host = byId[sp.on || sp.prop];
      const s = Object.assign({}, sp);
      s.host = host;
      if (host.kind === 'circle') { s.pos = P.fromLocal(host, 0, host.r + 0.8); s.face = host.c.clone(); }
      else { s.pos = P.fromLocal(host, 0, host.hd + 0.75); s.face = P.fromLocal(host, 0, 0); }
      L.spots.push(s);
    }

    // keep-out samples for scattering: roads, NPC paths, spots, the van lot
    const keep = [];
    for (const k in L.paths) {
      const path = L.paths[k];
      for (let i = 0; i < path.length; i++) {
        const a = path[i].clone(), b = path[(i + 1) % path.length];
        let guard = 0;
        while (P.toward(a, b, 1.5) > 0 && guard++ < 400) keep.push({ p: a.clone(), r: 2.4 });
      }
    }
    for (const s of L.spots) keep.push({ p: s.pos, r: 2.6 });
    keep.push({ p: van.c, r: 6 });
    const onRoad = (lat, lon, pad) => {
      for (const ring of T.roads.rings) if (Math.abs(lat - ring.lat) < P.deg(ring.w / 2 + pad)) return true;
      for (const m of T.roads.meridians) {
        let dl = Math.abs(((lon - m.lon) % 360 + 540) % 360 - 180);
        if (lat > m.lat[0] - 1 && lat < m.lat[1] + 1 && dl * Math.cos(lat * D2R) < P.deg(m.w / 2 + pad)) return true;
      }
      return false;
    };
    const free = (p, rad) => {
      for (const s of L.solids) if (P.inside(p, s, rad + 0.6)) return false;
      for (const k of keep) if (p.distanceTo(k.p) < k.r + rad) return false;
      return true;
    };
    const inPlaza = (p) => T.plazas.some(pl => p.distanceTo(P.vec(pl.lat, pl.lon)) < pl.r + 1);
    L.free = free; L.onRoad = onRoad;

    // scattered houses, in rows either side of each block's alley
    const HOUSE_COLS = ['#e8c9a0', '#a8c8e0', '#e0a8b8', '#b8e0a8', '#f0e0a0', '#c8b0e8', '#e8e8e8', '#a0d8d0'];
    const boxFree = (s) => {
      for (const k of keep) if (P.inside(k.p, s, 1.0)) return false;
      for (const x of L.solids) {
        if (s.c.distanceTo(x.c) > Math.hypot(s.hw, s.hd) + (x.r || Math.hypot(x.hw, x.hd)) + 1.5) continue;
        if (P.inside(x.c, s, (x.r || 0) + 0.8) || P.inside(s.c, x, 0.8)) return false;
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 1], [0, -1], [1, 0], [-1, 0]]) {
          if (P.inside(P.fromLocal(s, sx * s.hw, sz * s.hd), x, 0.8)) return false;
        }
      }
      return true;
    };
    for (const blk of T.houseBlocks) {
      for (const lat of blk.rows) {
        for (let lon = blk.lon[0] + 3; lon <= blk.lon[1] - 3; lon += 8) {
          const la = lat + r.range(-0.6, 0.6), lo = lon + r.range(-1.2, 1.2);
          const w = r.range(4.2, 5.2), d = r.range(4, 4.8), h = r.range(2.8, 3.6);
          const yaw = (Math.abs(la) < 14 ? (la > 0 ? 0 : 180) : (la > 0 ? 180 : 0)) + r.range(-8, 8);
          if (onRoad(la, lo, Math.hypot(w, d) / 2)) continue;
          const s = P.shape('box', la, lo, { yawDeg: yaw, hw: w / 2, hd: d / 2, id: 'house' + L.houses.length,
            data: { h, color: r.pick(HOUSE_COLS), roof: r.pick(['#8a4a3a', '#4a5a8a', '#5a7a4a', '#7a5a8a']), style: 'house' } });
          if (!boxFree(s)) continue;
          L.houses.push(s); L.solids.push(s); L.blockers.push(s);
        }
      }
    }

    // trees: dense in the park and yards, sparse elsewhere
    const treeIn = (n, lat0, lat1, lon0, lon1) => {
      let tries = 0, made = 0;
      while (made < n && tries++ < n * 30) {
        const la = r.range(lat0, lat1), lo = r.range(lon0, lon1);
        if (onRoad(la, lo, 0.8)) continue;
        const c = P.vec(la, lo);
        if (inPlaza(c) || !free(c, 0.6)) continue;
        if (L.trees.some(t => t.c.distanceTo(c) < 1.8)) continue;
        const s = P.shape('circle', la, lo, { r: 0.3, id: 'tree', data: { size: r.range(0.8, 1.35), hue: r.next() } });
        L.trees.push(s); L.solids.push(s); made++;
      }
    };
    treeIn(46, 17, 32, -30, 48);
    treeIn(36, -28, 28, 58, 142);
    treeIn(10, -17, 17, -30, 48);
    treeIn(12, -26, 28, 148, 215);
    treeIn(26, -45, 45, -148, -42);
    treeIn(30, -48, 48, -180, 180);

    // rocks in the open (bigger ones are solid)
    for (let i = 0; i < 70; i++) {
      const la = r.range(-50, 50), lo = r.range(-180, 180);
      if (onRoad(la, lo, 1)) continue;
      const c = P.vec(la, lo);
      const size = r.range(0.25, 1.2);
      if (!free(c, size)) continue;
      const s = P.shape('circle', la, lo, { r: size * 0.8, id: 'rock', data: { size, spin: r.next() * 6 } });
      L.rocks.push(s);
      if (size > 0.6) L.solids.push(s);
    }
    // street lamps along the main road
    for (let lon = -180; lon < 180; lon += 11) {
      for (const side of [-1, 1]) {
        const la = side * (P.deg(4.2 / 2) + 0.8);
        const c = P.vec(la, lon + (side > 0 ? 0 : 5.5));
        if (L.solids.some(s => P.inside(c, s, 0.5))) continue;
        L.lamps.push({ c, f: P.frame(c), side });
      }
    }

    P._layout = L;
    return L;
  };

  return P;
})();

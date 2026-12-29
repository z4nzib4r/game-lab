// Shared rig for cover.js and video.js: serves the repo and loads Volt Ronin in headless Chromium with
//   - a virtual clock (window.__tick(ms) runs one frame), so every captured frame is exactly 1/60 s of game time;
//   - the title-screen autopilot riding during play;
//   - the frame-rate quality step-down switched off, and hooks for pixel ratio, bloom strength and a custom camera.
// These are applied to the page as it is served, by matching lines of games/volt-ronin/index.html. Nothing in the game
// itself changes; if one of those lines is edited, the rig stops with "patch miss" and the match here needs updating.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
// Files go to the media folder of one portal: PORTAL=y8 for Y8, CrazyGames otherwise.
exports.PORTAL = process.env.PORTAL || 'crazygames';
exports.OUT = path.join(ROOT, 'dist', 'portal', exports.PORTAL, 'volt-ronin-media');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
function patch(h) {
  const rep = (a, b) => { if (!h.includes(a)) throw new Error('patch miss: ' + a); h = h.replace(a, b); };
  rep("thr = throttleHeld();\n    stepRider(dt, thr, steer);", "if (window.__demo) { const a = autopilot(dt); thr = a.thr; steer = a.steer; } else thr = throttleHeld();\n    stepRider(dt, thr, steer);");
  rep("if (avg > 1 / 38 && qualityStep < 3)", "if (false)");
  rep("let pr = Math.min(window.devicePixelRatio || 1, 1.5);", "let pr = window.__pr || 1;");
  rep("function draw() {", "function draw() { if (window.__skip) return;");
  rep("  camera.lookAt(camLook);\n", "  camera.lookAt(camLook);\n  if (window.__camFn) window.__camFn(camera, rider, track);\n");
  rep("bloom.strength = baseBloom + bloomKick;", "bloom.strength = (window.__bloomK ?? 1) * (baseBloom + bloomKick);");
  return h;
}
exports.open = async (w, h, opts = {}) => {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } let body = fs.readFileSync(f); if (p === '/games/volt-ronin/index.html') body = patch(body.toString());
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(body); });
  await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dsf || 1 });
  pg.on('pageerror', e => console.log('PAGEERROR', e.message));
  await pg.addInitScript(`(() => { let vt = 0; const q = []; window.requestAnimationFrame = f => { q.push(f); return q.length; }; performance.now = () => vt;
    window.__tick = ms => { vt += ms; const r = q.splice(0); for (const f of r) f(vt); }; window.__demo = true; window.__pr = ${opts.pr || 1};
    try { localStorage.setItem('voltronin.settings', JSON.stringify(${JSON.stringify(opts.settings || {})})); } catch (e) {} })()`);
  await pg.goto(`http://localhost:${srv.address().port}/games/volt-ronin/`);
  await pg.waitForFunction(() => window.__vr, null, { timeout: 60000 });
  await pg.evaluate(() => document.fonts.ready);
  const tick = (n, ms = 1000 / 60, skip = false) => pg.evaluate(([n, ms, skip]) => { window.__skip = skip; for (let i = 0; i < n; i++) { if (i === n - 1) window.__skip = false; __tick(ms); } }, [n, ms, skip]);
  return { pg, tick, close: async () => { await b.close(); srv.close(); } };
};

// Renders Volt Ronin's covers to dist/portal/<portal>/volt-ronin-media. Needs Playwright.
//   node tools/portal/media/cover.js [land|port|square ...]            CrazyGames: 1920x1080, 800x1200, 800x800
//   PORTAL=y8 node tools/portal/media/cover.js [land|tall|card ...]    Y8 promos: 1920x1080, 1080x1920, 760x570
const rig = require('./rig.js'); const fs = require('fs'), path = require('path');
// cam: [dx,dy,dz, lookdx,lookdy,lookdz, fov]; logo: css for the title block
const ALL = {
  land:   { w: 1920, h: 1080, cam: [13.5, 6.5, 27, -16, 4.6, -10.8, 40], logo: 'left:70px;bottom:60px;font-size:180px;text-align:left' },
  port:   { w: 800, h: 1200, cam: [10, 9.5, 40, 0, 0.9, -8, 46], logo: 'left:0;right:0;bottom:70px;font-size:150px;text-align:center' },
  square: { w: 800, h: 800, cam: [12, 8, 31, -1.3, 0.5, -8, 44], logo: 'left:0;right:0;bottom:30px;font-size:122px;text-align:center' },
  tall:   { w: 1080, h: 1920, cam: [10, 9.5, 44, 0, 0.9, -8, 50], logo: 'left:0;right:0;bottom:150px;font-size:200px;text-align:center' },
  card:   { w: 760, h: 570, cam: [12.5, 7, 28, -7, 2.6, -9.5, 42], logo: 'left:0;right:0;bottom:24px;font-size:104px;text-align:center' },
};
const F = Object.fromEntries((rig.PORTAL === 'y8' ? ['land', 'tall', 'card'] : ['land', 'port', 'square']).map(n => [n, ALL[n]]));
const only = process.argv.slice(2);
(async () => {
  for (const [name, f] of Object.entries(F)) {
    if (only.length && !only.includes(name)) continue;
    const { pg, tick, close } = await rig.open(f.w, f.h, { pr: 2 });
    await pg.addStyleTag({ content: `#hud,#flash,#wind,#edgeL,#edgeR,#touchhint,#fx{display:none!important}
      #cv{position:fixed;z-index:99;font-family:"Zen Dots";line-height:.92;color:#fff;letter-spacing:.01em;transform:skewX(-8deg);${f.logo};
        text-shadow:0 0 6px #fff,0 0 26px #ff2bd6,0 0 60px #ff2bd6,0 0 120px #7a00ff,0 10px 40px rgba(10,0,30,.9)}
      #cv b{display:block;font-weight:400;color:#8ff6ff;text-shadow:0 0 6px #fff,0 0 26px #00f0ff,0 0 60px #00c8ff,0 0 120px #7a00ff,0 10px 40px rgba(10,0,30,.9)}
      #shade{position:fixed;inset:0;z-index:98;background:linear-gradient(to top,rgba(8,0,24,.8) 0%,rgba(8,0,24,.4) 22%,rgba(8,0,24,0) 40%)}` });
    await pg.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="shade"></div><div id="cv">VOLT<b>RŌNIN</b></div>'); window.__bloomK = 0.62; __vr.startRun(); for (const g of __vr.scene.children) if (g.children.length && g.children.every(m => m.renderOrder === 20)) g.visible = false; });
    await tick(60 * 22, 1000 / 60, true);
    await pg.evaluate(c => { window.__camFn = (cam, r, t) => { const p = t.pt(r.s, r.u); cam.fov = c[6]; cam.updateProjectionMatrix(); cam.position.set(p.x + c[0], r.y + c[1], p.z + c[2]); cam.lookAt(p.x + c[3], r.y + c[4], p.z + c[5]); }; }, f.cam);
    await tick(2);
    fs.mkdirSync(rig.OUT, { recursive: true });
    await pg.screenshot({ path: path.join(rig.OUT, `cover-${f.w}x${f.h}.png`) });
    console.log('wrote', name);
    await close();
  }
})();

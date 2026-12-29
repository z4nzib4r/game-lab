// Takes Volt Ronin's gameplay screenshots for Y8 (three each at 1280x720 and 760x570) to dist/portal/y8/volt-ronin-media.
// Usage: PORTAL=y8 node tools/portal/media/shots.js   (needs Playwright)
const rig = require('./rig.js'); const fs = require('fs'), path = require('path');
const AT = [12, 24, 40]; // seconds into the run
(async () => {
  fs.mkdirSync(rig.OUT, { recursive: true });
  for (const [w, h] of [[1280, 720], [760, 570]]) {
    const { pg, tick, close } = await rig.open(w, h, { pr: 2 });
    await pg.addStyleTag({ content: '#msg,#sub,#flash{display:none!important}' });
    await pg.evaluate(() => __vr.startRun());
    let t = 0;
    for (const [i, s] of AT.entries()) {
      await tick(60 * (s - t), 1000 / 60, true); t = s;
      await pg.screenshot({ path: path.join(rig.OUT, `screenshot-${w}x${h}-${i + 1}.png`) });
      console.log(w + 'x' + h, s + 's', await pg.evaluate(() => __vr.state() + ' ' + Math.round(__vr.dist())));
    }
    await close();
  }
})();

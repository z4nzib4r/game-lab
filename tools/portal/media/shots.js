// Takes Volt Ronin's gameplay screenshots for Y8 (six each at 1280x720 and 760x570) to dist/portal/y8/volt-ronin-media.
// Usage: PORTAL=y8 node tools/portal/media/shots.js [seconds ...]   (needs Playwright)
// The seconds into the run to shoot at, in order. The defaults were picked on the track of the week of 27 December 2026,
// for bikes near the middle of the screen and a different colour and road shape each time. The track changes weekly, so
// look through a run and pick new ones before retaking them.
const rig = require('./rig.js'); const fs = require('fs'), path = require('path');
const AT = process.argv.length > 2 ? process.argv.slice(2).map(Number) : [9.5, 21.5, 41.25, 51, 62.25, 67.25];
(async () => {
  fs.mkdirSync(rig.OUT, { recursive: true });
  for (const [w, h] of [[1280, 720], [760, 570]]) {
    const { pg, tick, close } = await rig.open(w, h, { pr: 2 });
    await pg.addStyleTag({ content: '#msg,#sub,#flash{display:none!important}' });
    await pg.evaluate(() => __vr.startRun());
    let t = 0;
    for (const [i, s] of AT.entries()) {
      await tick(Math.round(60 * (s - t)), 1000 / 60, true); t = s;
      await pg.screenshot({ path: path.join(rig.OUT, `screenshot-${w}x${h}-${i + 1}.png`) });
      console.log(w + 'x' + h, s + 's', await pg.evaluate(() => __vr.state() + ' ' + Math.round(__vr.dist())));
    }
    await close();
  }
})();

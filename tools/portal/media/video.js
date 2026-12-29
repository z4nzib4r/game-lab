// Records Volt Ronin's silent preview videos (land 1920x1080, port 1080x1620, 30 fps) to
// dist/portal/<portal>/volt-ronin-media. CrazyGames takes both; for Y8 make `land` with PORTAL=y8 set. Usage: node tools/portal/media/video.js land port   (needs Playwright and ffmpeg)
// SECS=<n> sets the length (default 18). Frames are captured one at a time on the rig's virtual clock, so the video is
// smooth however slowly the machine renders.
const rig = require('./rig.js'); const fs = require('fs'), path = require('path'), os = require('os'); const { execFileSync } = require('child_process');
const V = {
  land: { w: 1920, h: 1080, pr: 1, dsf: 1, clip: null, out: [1920, 1080] },
  // the portrait cut is a 2:3 window on a larger landscape render, placed so the bike and the road ahead of it are in view
  port: { w: 1920, h: 1080, pr: 1.5, dsf: 1.5, clip: { x: 620, y: 0, width: 720, height: 1080 }, out: [1080, 1620] },
};
const FPS = 30, SECS = +(process.env.SECS || 18), START = 10;
(async () => {
  for (const name of process.argv.slice(2)) {
    const v = V[name], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vr-frames-')), mp4 = path.join(rig.OUT, `preview-${v.out[0]}x${v.out[1]}.mp4`);
    fs.mkdirSync(rig.OUT, { recursive: true });
    const { pg, tick, close } = await rig.open(v.w, v.h, { pr: v.pr, dsf: v.dsf });
    await pg.addStyleTag({ content: '#msg,#sub,#flash' + (v.clip ? ',#hud .tr,#hud .bl,#hud .br' : '') + '{display:none!important}' });
    await pg.evaluate(() => __vr.startRun());
    await tick(60 * START, 1000 / 60, true);
    const t0 = Date.now();
    for (let i = 0; i < FPS * SECS; i++) {
      await tick(2);
      await pg.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.jpg`, quality: 96, ...(v.clip ? { clip: v.clip } : {}) });
      if (i % 90 === 0) console.log(name, i, await pg.evaluate(() => __vr.state()), Math.round((Date.now() - t0) / 1000) + 's');
    }
    console.log(name, 'end state', await pg.evaluate(() => __vr.state() + ' ' + __vr.dist()));
    await close();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, '-vf', `scale=${v.out[0]}:${v.out[1]}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
    fs.rmSync(dir, { recursive: true, force: true });
    console.log('wrote', mp4, Math.round(fs.statSync(mp4).size / 1e6 * 10) / 10 + ' MB');
  }
})();

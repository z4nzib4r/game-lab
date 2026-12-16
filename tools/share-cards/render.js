// Share cards (1200x630 og.jpg) for link previews.
//   node render.js badge [slug ...]   stamp the "Reid Software Arcade" badge on games/<slug>/og.jpg (all games if none given)
//   node render.js arcade             shoot the arcade floor and write the root og.jpg
// Run from this folder. Needs Playwright and Python with Pillow, like tools/title-cards.
// The badge goes where each game's old "Code Lab" pill was (PILL in compose.html), so stamping twice is harmless.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.css': 'text/css' };
const [mode, ...args] = process.argv.slice(2);
if (!['badge', 'arcade'].includes(mode)) { console.log('usage: node render.js badge [slug ...] | node render.js arcade'); process.exit(1); }

// The arcade uses ES modules, so it needs a real server, not file://.
const server = http.createServer((req, res) => {
  let p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data);
  });
});

const toJpg = (png, out) => execFileSync('python3', ['-c',
  'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=85, optimize=True, progressive=True)', png, out]);

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  const b = await chromium.launch();
  try {
    const card = await b.newPage({ viewport: { width: 1200, height: 630 } });
    const compose = async (query, out) => {
      await card.goto(`${base}/tools/share-cards/compose.html?${query}`);
      await card.waitForSelector('body[data-ready]'); await card.waitForTimeout(200);
      const png = path.join(__dirname, 'card.png');
      await card.screenshot({ path: png }); toJpg(png, out); fs.unlinkSync(png);
      console.log('wrote', path.relative(process.cwd(), out));
    };
    if (mode === 'badge') {
      const slugs = args.length ? args : fs.readdirSync(path.join(ROOT, 'games')).filter(s => fs.existsSync(path.join(ROOT, 'games', s, 'og.jpg')));
      for (const g of slugs) await compose('badge=' + encodeURIComponent(g), path.join(ROOT, 'games', g, 'og.jpg'));
    } else {
      // The floor at 2x, with the arcade's own buttons and hints hidden, then the title block on top.
      const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
      await p.goto(base + '/');
      await p.waitForFunction(() => document.getElementById('boot').classList.contains('gone'), null, { timeout: 60000 });
      await p.addStyleTag({ content: '#top,#hint,#zoom,#prompt,#tip,#boot{display:none!important}' });
      await p.waitForTimeout(4000); // let the camera settle and the cabinet title cards load
      await p.screenshot({ path: path.join(__dirname, 'shot.png') });
      await compose('arcade', path.join(ROOT, 'og.jpg'));
      fs.unlinkSync(path.join(__dirname, 'shot.png'));
    }
  } finally { await b.close(); server.close(); }
});

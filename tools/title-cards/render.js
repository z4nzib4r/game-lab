// Renders each game's arcade title card (960x720) from compose.html and its art plate in art/<slug>.jpg.
// Usage, from this folder: node render.js [slug ...]   (needs Playwright and Python with Pillow)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const all = ['cat-burglar', 'tiny-orbits', 'slingshot', 'unit-flip', 'mukbang-asmr', 'backyard-boom', 'sushi-rush', 'x-ray-lane', 'gutter-run', 'load-out', 'slap-jake', 'nukeshot', 'dead-miles', 'volt-ronin'];
const gs = process.argv.slice(2).length ? process.argv.slice(2) : all;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 960, height: 720 } });
  for (const g of gs) {
    await p.goto('file://' + path.join(__dirname, 'compose.html') + '?' + g);
    await p.waitForSelector('body[data-ready]'); await p.waitForTimeout(300);
    const png = path.join(__dirname, g + '.png'), out = path.join(__dirname, '../../games', g, 'arcade.jpg');
    await p.screenshot({ path: png });
    execFileSync('python3', ['-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2], quality=82, optimize=True, progressive=True)', png, out]);
    console.log('wrote', path.relative(process.cwd(), out));
  }
  await b.close();
})();

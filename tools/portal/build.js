#!/usr/bin/env node
// Packages games for a web game portal (CrazyGames or Y8). Usage, from the repo root:
//
//   node tools/portal/build.js                 every game in GAMES
//   node tools/portal/build.js volt-ronin      just the ones named
//   node tools/portal/build.js --portal y8 volt-ronin     the same for Y8 (the default is crazygames)
//
// Each game comes out as a self-contained folder, dist/portal/<portal>/<game>/, plus <game>.zip beside it (when the
// `zip` command is installed). The folder is what gets uploaded. Compared with the arcade page it:
//   - loads the portal's SDK and switches portal.js on (window.PORTAL), which also hides links back to the arcade;
//   - drops analytics, favicons and link-preview tags;
//   - bundles three.js and the web fonts instead of loading them from CDNs.
// Downloads are cached in tools/portal/.cache. To try a build: serve dist/portal/<portal> and open
// http://localhost:<port>/<game>/ — on localhost the SDK runs in its test mode and shows placeholder ads.
//
// Y8 gives each game an App ID and a Game ID when it is created in its developer portal. Put them in
// tools/portal/y8-ids.json, as {"<game>": {"appId": "...", "gameId": "..."}}, before making the build that gets uploaded.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const GAMES = ['volt-ronin', 'nukeshot', 'dead-miles', 'mukbang-asmr', 'load-out'];
const SDKS = {
  crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
  y8: '<script src="https://cdn.y8.com/minimal-sdk/2-0/y8.min.js" async></script>',
};
const args = process.argv.slice(2), flag = args.indexOf('--portal');
const PORTAL = flag < 0 ? 'crazygames' : args.splice(flag, 2)[1], SDK = SDKS[PORTAL];
if (!SDK) { console.error('--portal must be one of: ' + Object.keys(SDKS).join(', ')); process.exit(1); }
const Y8_IDS = JSON.parse(fs.readFileSync(path.join(__dirname, 'y8-ids.json'), 'utf8'));
const ROOT = path.join(__dirname, '..', '..'), CACHE = path.join(__dirname, '.cache'), OUT = path.join(ROOT, 'dist', 'portal', PORTAL);
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

async function get(url) {
  const f = path.join(CACHE, url.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9._-]+/g, '_'));
  if (fs.existsSync(f)) return fs.readFileSync(f);
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} for ${url}`);
  const b = Buffer.from(await r.arrayBuffer());
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(f, b);
  return b;
}
const put = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); };

// ES-module three.js: copy the core and every addon the game imports, following relative imports between files.
async function vendorModules(html, dir) {
  const m = html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  if (!m) return html;
  const map = JSON.parse(m[1]).imports, base = map['three/addons/'].replace(/examples\/jsm\/$/, '');
  const want = [map.three.slice(base.length)];
  for (const a of html.matchAll(/from\s+['"]three\/addons\/([^'"]+)['"]/g)) want.push('examples/jsm/' + a[1]);
  const seen = new Set();
  while (want.length) {
    const rel = want.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    const src = (await get(base + rel)).toString();
    put(path.join(dir, 'lib/three', rel), src);
    for (const i of src.matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+)['"]/g)) want.push(path.posix.join(path.posix.dirname(rel), i[1]));
  }
  const local = { three: './lib/three/' + map.three.slice(base.length), 'three/addons/': './lib/three/examples/jsm/' };
  return html.replace(m[0], `<script type="importmap">${JSON.stringify({ imports: local })}</script>`);
}

// Classic <script src="https://..."> libraries (three.min.js from cdnjs).
async function vendorScripts(html, dir) {
  for (const m of [...html.matchAll(/<script src="(https:\/\/[^"]+\/([^"\/]+\.js))"><\/script>/g)]) {
    put(path.join(dir, 'lib', m[2]), await get(m[1]));
    html = html.replace(m[0], `<script src="lib/${m[2]}"></script>`);
  }
  return html;
}

// Google Fonts: keep the latin and latin-ext faces and ship their woff2 files with the game.
async function vendorFonts(html, dir) {
  html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.g[^>]*>/g, '');
  const m = html.match(/<link href="(https:\/\/fonts\.googleapis\.com\/[^"]+)" rel="stylesheet">/);
  if (!m) return html;
  const css = (await get(m[1].replace(/&amp;/g, '&'))).toString();
  let out = '';
  for (const b of css.matchAll(/\/\* ([a-z-]+) \*\/\s*(@font-face\s*{[^}]*})/g)) {
    if (b[1] !== 'latin' && b[1] !== 'latin-ext') continue;
    const u = b[2].match(/url\((https:[^)]+)\)/)[1], name = u.split('/').pop();
    put(path.join(dir, 'fonts', name), await get(u));
    out += b[2].replace(u, name).replace(/\s+/g, ' ') + '\n';
  }
  if (!out) throw new Error('no font faces found in ' + m[1]);
  put(path.join(dir, 'fonts', 'fonts.css'), out);
  return html.replace(m[0], '<link href="fonts/fonts.css" rel="stylesheet">');
}

async function build(game) {
  const src = path.join(ROOT, 'games', game), dir = path.join(OUT, game);
  fs.rmSync(dir, { recursive: true, force: true });
  let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  if (!html.includes('<script src="../../portal.js"></script>')) throw new Error(`${game} does not load portal.js`);

  html = html
    .replace(/<script src="\.\.\/\.\.\/analytics\.js"><\/script>\n?/, '')
    .replace('<script src="../../touch-guard.js"></script>', '<script src="touch-guard.js"></script>')
    .replace(/<link rel="(?:icon|apple-touch-icon|canonical)"[^>]*>\n?/g, '')
    .replace(/<a\b[^>]*href="\.\.\/\.\.\/"[^>]*>[\s\S]*?<\/a>/g, '') // links back to the arcade
    .replace(/<meta (?:property="og:|name="twitter:)[^>]*>\n?/g, '');
  html = await vendorFonts(await vendorScripts(await vendorModules(html, dir), dir), dir);
  // the SDK goes in after the bundling pass: it has to come from the portal's own server
  const ids = PORTAL === 'y8' ? Y8_IDS[game] || {} : null;
  html = html.replace('<script src="../../portal.js"></script>', `<script>window.PORTAL=${JSON.stringify(PORTAL)}${ids ? ';window.PORTAL_IDS=' + JSON.stringify(ids) : ''}</script>\n${SDK}\n<script src="portal.js"></script>`);

  // nothing but the SDK may be left pointing off the bundle
  const stray = [...html.matchAll(/(?:src|href)="((?:https?:)?\/\/[^"]+|\.\.\/[^"]*)"/g)].map(m => m[1]).filter(u => !SDK.includes(u));
  if (stray.length) throw new Error(`${game} still points outside its folder: ${stray.join(', ')}`);

  put(path.join(dir, 'index.html'), html);
  for (const f of ['touch-guard.js', 'portal.js']) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
  // game assets other than the arcade's own cards and notes
  for (const f of fs.readdirSync(src, { recursive: true })) {
    const from = path.join(src, f);
    if (fs.statSync(from).isDirectory() || /^(index\.html|README\.md|og\.jpg|arcade\.jpg|cover\.jpg)$/.test(f)) continue;
    put(path.join(dir, f), fs.readFileSync(from));
  }

  const files = fs.readdirSync(dir, { recursive: true }).filter(f => fs.statSync(path.join(dir, f)).isFile());
  const kb = Math.round(files.reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0) / 1024);
  let zipped = '';
  try {
    fs.rmSync(dir + '.zip', { force: true });
    execFileSync('zip', ['-qr', '../' + game + '.zip', '.'], { cwd: dir });
    zipped = `, ${game}.zip`;
  } catch (e) {}
  console.log(`${game}: ${files.length} files, ${kb} KB${zipped}`);
  if (ids && !(ids.appId && ids.gameId)) console.log(`  not ready to upload: no Y8 App ID and Game ID for ${game} in tools/portal/y8-ids.json, so the SDK and ads are off`);
}

(async () => {
  const pick = args;
  for (const g of pick.length ? pick : GAMES) await build(g);
  console.log('→ ' + path.relative(ROOT, OUT));
})().catch(e => { console.error(e.message); process.exit(1); });

# Code Lab

Small browser game prototypes from [Reid Software](https://reidsoftware.com). Each game lives in its own folder under `games/` and runs as a static page, with no build step and nothing to install.

| Game | Folder | What it is |
|---|---|---|
| Cat Burglar: Night Shift | [`games/cat-burglar`](games/cat-burglar) | 3D stealth Pac-Man with flashlight vision cones |
| Tiny Orbits | [`games/tiny-orbits`](games/tiny-orbits) | Pocket solar system flight sim with slingshot racing |
| Slingshot | [`games/slingshot`](games/slingshot) | One-shot gravity puzzle: whip a rocket around planets to the portal |
| Unit Flip | [`games/unit-flip`](games/unit-flip) | 3D storage auction: peek by flashlight, outbid rivals, open every box |
| Mukbang ASMR | [`games/mukbang-asmr`](games/mukbang-asmr) | 3D eating game: bite, chew, dip and swallow six huge dishes |
| Backyard Boom | [`games/backyard-boom`](games/backyard-boom) | 3D fireworks sandbox: tape a bundle together, light the fuse, duck |
| Sushi Rush | [`games/sushi-rush`](games/sushi-rush) | 3D match-three at a sushi counter: fill each order before the moves run out |
| X-Ray Lane | [`games/x-ray-lane`](games/x-ray-lane) | 3D airport bag screening: inspect X-rays, tag hidden threats, clear or search |
| Nukeshot | [`games/nukeshot`](games/nukeshot) | Turn-based artillery in a solar system: planets lob nukes at each other while gravity bends every shot |
| Gutter Run | [`games/gutter-run`](games/gutter-run) | Arcade trench run: fly low with a squadron, dodge wall guns and interceptors, torpedo the target |
| Load Out | [`games/load-out`](games/load-out) | Moving-truck packing puzzle with boxes and odd-shaped household stuff |
| Pack Rat | [`games/pack-rat`](games/pack-rat) | Inventory-grid packing puzzle |
| Slap Jake | [`games/slap-jake`](games/slap-jake) | Carnival slap-o-meter with a rubber-necked 3D bust |
| Dead Miles | [`games/dead-miles`](games/dead-miles) | Zombie apocalypse road trip: ration fuel, food and ammo across 3,150 miles before the last ship leaves |
| Volt Rōnin | [`games/volt-ronin`](games/volt-ronin) | Side-scrolling neon light-bike runner: steer with the mouse wheel, hold the throttle, stay on the skyway; new track and scores every Sunday |

`index.html` at the root is Jake's Arcade: an isometric three.js arcade room where each game is a cabinet. Walk up to one (arrow keys, or click/tap) and press start to play it full screen in the page. The browser's back button closes a running game and returns to its cabinet, rather than leaving the arcade. The snack bar holds the about blurb, contact links and a tip jar; its bartender is a soda-jerk robot (`makeSnackBot()`) in front of a wall of prize shelves. The claw machine in the back corner is playable: walk up to it (or click it) to steer the claw with the arrow keys or the on-screen pad and drop it with Space or DROP. Wins come from a shuffled bag of one win and two losses, so every three grabs over the pile land exactly one prize; its game lives in `makeClaw()`. The rest of the room's dressing (token changer, plants, gumball machine, bin, wall posters, clock and a spilled drink) is built in `makeClutter()`; props that stand on the floor add a collision box with `block()`. The player avatar is chosen from `AVATARS` in the script (Space Cadet, the little astronaut, by default); add `?avatar=<id>` to the URL to try another (`bolt`, `token`, `tube`, `gummy`, `cat`, `stick`). Without JavaScript the page shows a plain list of links.

## Sharing a game

Every game has a share link at `https://arcade.reidsoftware.com/play/<folder>/`. Pasted into a text, Slack, Discord or a social post, it previews with that game's `og.jpg` card, title and description, and it opens the game's cabinet in the arcade. (Pack Rat has no cabinet, so its link goes straight to the game.) While a cabinet is open the arcade's address bar shows that link, so copying the address works, and the booth has a **Share link** button that copies it (or opens the phone's share sheet). Links to `/games/<folder>/` also preview as the game and open it on its own page. Old `/#<folder>` links still open the cabinet, but they preview as the arcade, because link previewers never see the part after `#`.

The `play/` pages are generated from each game's own Open Graph tags by `node tools/share-pages/build.js`. Don't edit them by hand: change the game's tags, then run the script again.

The cards themselves are made with `tools/share-cards/`. From that folder, `node render.js badge <folder>` stamps the "Jake's Arcade" badge in the bottom-right corner of a game's `og.jpg`, and `node render.js arcade` shoots the arcade floor for the root `og.jpg`. Link previewers cache images by URL, so after changing a card, bump the `?v=` on its `og:image` URL (and rerun `build.js`).

## Analytics

`analytics.js` at the root adds Google Analytics (GA4) to the arcade and every game; each page loads it with a `<script>` tag at the top of its `<head>`. The measurement ID (`G-4TNF9ZHWXS`) lives in `GA_ID` in that file. Anywhere but the live domain (localhost, previews), the script does nothing.

Plays are counted with a `game_start` event. Its `game` parameter is the game's folder name and `source` says where the play started: `arcade` when someone presses start on a cabinet, `direct` when a game page is opened on its own. A game running inside the arcade's frame sends nothing, so a play is counted once. Opening a cabinet without pressing start shows up as a page view of `/play/<folder>/`, because the arcade swaps that into the address bar.

To see plays per game in GA, register `game` (and optionally `source`) as event-scoped custom dimensions under Admin → Custom definitions, then look at Reports → Engagement → Events → `game_start`, or build an exploration with `game` as the dimension and Event count as the metric. Custom dimensions only fill in from the moment they are registered.

When you add a game, put `<script src="../../analytics.js"></script>` right after `<meta charset="utf-8">` in its `index.html`.

## Touch guard

`touch-guard.js` at the root keeps touch controls from going dead mid-game. The arcade and every game load it with a `<script>` tag right after `analytics.js`. It does three things:

- switches off the browser's own gestures on play surfaces (pinch and double-tap zoom, the long-press menu), because when the browser takes a touch for itself the game loses the finger that was holding a control;
- sends a `pointercancel` for a finger that left the screen without the page being told, so a control waiting for the lift is released;
- releases everything held when the page is hidden.

For a new game: add `<script src="../../touch-guard.js"></script>` after the analytics line, put `touch-action:none` on anything a finger holds or drags (the canvas, joysticks, hold buttons), and handle `pointercancel` the same way as `pointerup`. A touch that starts on an element without `touch-action:none` is cancelled by the browser as soon as it moves.

While a game is open the arcade floor stops drawing, since the game's frame shares the page's thread and GPU.

Adding `?touchlog` to the arcade's address shows a small log in the corner of what the guard saw: cancelled touches, repaired ones, lost focus, page zoom, a lost WebGL context.

## Portal builds

`node tools/portal/build.js` packages games for [CrazyGames](https://developer.crazygames.com/). Each game in the script's `GAMES` list comes out as a self-contained folder in `dist/portal/crazygames/<folder>/`, with a zip beside it; the folder (or zip) is what gets uploaded. Name games on the command line to build only those. `dist/` is not committed.

A portal build is the arcade page with a few changes: it loads the CrazyGames SDK, drops analytics, favicons, link-preview tags and every link back to the arcade, and ships three.js and the web fonts inside the folder instead of loading them from CDNs. The script stops if anything but the SDK still points outside the folder.

Games talk to the portal through `portal.js` at the root, loaded right after `touch-guard.js`. On the arcade every call does nothing, so the same game code runs in both places:

- `Portal.start()` and `Portal.stop()` mark when play begins and breaks off (a run starts, a menu opens, the game ends);
- `Portal.afterAd(fn)` asks for an ad at a natural break and then runs `fn`: on the arcade it runs `fn` straight away;
- `Portal.onQuiet(fn)` and `Portal.quiet` say when the game must be silent, because the portal's mute is on or an ad is showing; apply it on top of the game's own sound setting;
- `Portal.happy()` marks a rare big moment, such as a new best;
- `Portal.on` is true in a portal build, and anything marked `data-arcade` is hidden there.

To try a build, serve `dist/portal/crazygames` on localhost and open `/<folder>/`. On localhost the SDK runs in a test mode that logs each call to the console and shows a placeholder for ads; add `?muteAudio=true` to test the portal's mute.

For [Y8](https://developer.y8.com/), run `node tools/portal/build.js --portal y8 volt-ronin`; it writes to `dist/portal/y8/`. Create the game in Y8's developer portal first and put its App ID and Game ID in `tools/portal/y8-ids.json` (they are public, since they ship in the page). Without them the build plays but the SDK and ads stay off, and the script says so. On Y8, `Portal.quiet` is also on while the player is in another tab or has clicked outside the game, and losing focus pauses the countdown as well as the run, because Y8 requires it. An ad may only follow a player's own press, which is where `Portal.afterAd` is used.

To prepare another game: load `portal.js`, add those calls, and add its folder to `GAMES`.

CrazyGames also asks for three covers and two silent preview videos. For Volt Rōnin, `node tools/portal/media/cover.js` renders the covers and `node tools/portal/media/video.js land port` records the videos, both into `dist/portal/crazygames/volt-ronin-media/`. They drive the game itself in headless Chromium (Playwright; the videos also need ffmpeg): the covers use a close camera on the bike with the title set over it, and the videos are 18 seconds of the autopilot riding, captured frame by frame. Run them again after the game's look changes. For Y8, set `PORTAL=y8`: `cover.js` then makes Y8's three promo sizes, `shots.js` takes twelve gameplay screenshots (six moments in two sizes), and `video.js land` records the gameplay video, all into `dist/portal/y8/volt-ronin-media/`.

## Favicon and tab titles

`favicon.svg` at the root is the arcade's icon (a neon joystick), with `favicon.ico` and the 180×180 `apple-touch-icon.png` rendered from it for browsers and home screens that don't take SVG. Every page links all three right after its `<title>`; the `play/` pages get them from `tools/share-pages/build.js`. When you add a game, copy those three `<link>` tags from another game's `index.html`.

The arcade's tab title follows what's open: `<Game> · Jake's Arcade` while a cabinet or its game is up, `Snack bar · Jake's Arcade` at the snack bar, and plain `Jake's Arcade` on the floor. A game page opened on its own uses its own `<title>`.

## Run locally

The games need a web server. Most of them use ES modules, which browsers block on `file://`. From the repo root, run:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish with GitHub Pages

The lab is served at https://arcade.reidsoftware.com, and each game at `https://arcade.reidsoftware.com/games/<folder>/`. It used to live at `lab.reidsoftware.com`; that name now redirects to the new one at the DNS provider, keeping the path.

Pages deploys from the `main` branch, `/ (root)`, so pushing to `main` publishes. The `CNAME` file holds the custom domain, and DNS has a `CNAME` record pointing `arcade` at `z4nzib4r.github.io`. The `.nojekyll` file tells Pages to serve the files as they are, without running Jekyll.

## Shared high scores

GitHub Pages can't store anything, so shared high scores live in a small Cloudflare Worker with a D1 database, in [`server/scores`](server/scores). It is deployed by hand, separately from the site. Volt Rōnin is the only game using it so far.

## Dependencies

Most games load three.js from a CDN (jsDelivr or cdnjs), pinned to an exact version in each game's `index.html`. Fonts come from Google Fonts. Offline, the games fall back to system fonts but still need the CDN for three.js.

## Adding a game

1. Create `games/<new-game>/` with an `index.html` (with the favicon `<link>` tags, see above), a `README.md` and a 960×540 `cover.jpg`.
2. Add a 1200×630 `og.jpg` share card (the game's title art over its scene, with the arcade badge from `node tools/share-cards/render.js badge <new-game>`, run from that folder) and the Open Graph tags in the `<head>`: copy the block from another game and change the title, description, URLs and alt text. Text messages, Slack and social sites use these for the link preview. Then run `node tools/share-pages/build.js` from the repo root to make its `play/<new-game>/` share page (after step 4, so the page knows the game has a cabinet).
3. Add a 960×720 `arcade.jpg` title card for its arcade cabinet and booth: clean key art with the game's title in its own font, and no buttons or instructions (the booth shows the blurb under the screen). Cards are made with `tools/title-cards/`: put a 960×720 art plate in `tools/title-cards/art/<new-game>.jpg` (a screenshot of the game's scene with its UI hidden, or a clean crop of its cover), add an entry for the game to `compose.html`, then run `node render.js <new-game>` from that folder. Keep titles out of the top ~8% of the card, where the cabinet's marquee can hide them in the floor view.
4. Add it to the `GAMES` list near the top of the script in the root `index.html` (slug, title, one-line tag, three colours and a drawn placeholder `art`), add it to the `<noscript>` list there, and add a row to the table above. The arcade has 14 cabinet spots in `layoutCabinets()`, and Volt Rōnin took the last one, so the next game needs a new spot. Then refresh the root `og.jpg` (`node render.js arcade` in `tools/share-cards/`) so the new cabinet shows on the arcade's card.
5. Put an `<a href="../../">← Exit to arcade</a>` link in the game's title screen and its pause or main menu. The arcade has no bar over a playing game: it catches clicks on links back to `/` and closes the game, so this link is the only way out besides Esc.

When a game outgrows the lab (collaborators, its own issues or releases, a portal submission), move it to its own repo with its history:

```sh
git subtree split --prefix=games/<game> -b <game>-only
# then push that branch to a new, empty repo
```

## License

No license yet: all rights reserved. Add a `LICENSE` file (MIT is common for showcase code) if you want others to be able to reuse the code. three.js is MIT-licensed.

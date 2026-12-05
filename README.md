# Game Lab

Small browser game prototypes from [Reid Software](https://reidsoftware.com). Each game lives in its own folder under `games/` and runs as a static page, with no build step and nothing to install.

| Game | Folder | What it is |
|---|---|---|
| Cat Burglar: Night Shift | [`games/cat-burglar`](games/cat-burglar) | 3D stealth Pac-Man with flashlight vision cones |
| Tiny Orbits | [`games/tiny-orbits`](games/tiny-orbits) | Pocket solar system flight sim with slingshot racing |
| Chewing Simulator: Chomp Rush | [`games/chomp-rush`](games/chomp-rush) | 3D jaw-physics timing game |
| It'll Fit | [`games/itll-fit`](games/itll-fit) | Station wagon packing puzzle with a Shove mechanic |
| Load Out | [`games/load-out`](games/load-out) | Moving-truck box packing puzzle |
| Pack Rat | [`games/pack-rat`](games/pack-rat) | Inventory-grid packing puzzle |
| Toadville | [`games/toadville`](games/toadville) | Traversal slice from *We Are The Toadnauts* |

`index.html` at the root is the gallery page that links to every game.

## Run locally

The games need a web server. Most of them use ES modules, which browsers block on `file://`. From the repo root, run:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish with GitHub Pages

1. Push this repo to GitHub.
2. Go to **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.
3. The gallery goes live at `https://<user>.github.io/<repo>/`, and each game at `https://<user>.github.io/<repo>/games/<folder>/`.

The `.nojekyll` file tells Pages to serve the files as they are, without running Jekyll.

To serve the lab from a subdomain such as `lab.reidsoftware.com`, add it under **Settings → Pages → Custom domain**, then point a `CNAME` DNS record at `<user>.github.io`.

## Dependencies

Most games load three.js (and Chomp Rush loads planck.js) from a CDN, pinned to an exact version in each game's `index.html`. Toadville bundles its own copy of three.js in `vendor/` (MIT license included). Fonts come from Google Fonts. Offline, the games fall back to system fonts but still need the CDN for three.js.

## Adding a game

1. Create `games/<new-game>/` with an `index.html`, a `README.md` and a 960×540 `cover.jpg`.
2. Add a card for it to the root `index.html` and a row to the table above.

When a game outgrows the lab (collaborators, its own issues or releases, a portal submission), move it to its own repo with its history:

```sh
git subtree split --prefix=games/<game> -b <game>-only
# then push that branch to a new, empty repo
```

## License

No license yet: all rights reserved. Add a `LICENSE` file (MIT is common for showcase code) if you want others to be able to reuse the code. three.js and planck.js are MIT-licensed.

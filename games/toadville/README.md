# Toadville (We Are The Toadnauts: traversal slice)

A traversal-only prototype from *We Are The Toadnauts*. Walk around a tiny planet town with no money, gigs or rhythm game, just exploring. A cast of eccentric locals wanders the streets, and when they spot you, they chase you with a gag of their own.

## Controls

- **Walk:** WASD or arrow keys (W is always north)
- **Run:** Shift (outrun the weirdos)
- **Use:** E
- **Zoom:** scroll wheel, or + and −
- **N:** toggle day and night
- **R:** reset
- **H:** show the help again

## Tech

- Multi-file, plain `<script>` tags with everything on one global (`window.TN`), no build step
- `js/`: config, content, audio, input, planet, characters, eccentrics and the traversal scene, plus `worlds/town.js`
- `vendor/three.min.js`: a bundled copy of three.js (license in `vendor/THREE-LICENSE.txt`)

This is a slice of the larger Toadnauts prototype (band management plus a rhythm game), which isn't in this folder yet.

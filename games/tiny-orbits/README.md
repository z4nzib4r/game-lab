# Tiny Orbits

A slingshot racing game in a pocket solar system. Race Vesper, your rival ghost, by diving through each world's glowing sling zone and letting gravity fling you toward the finish. Full thrust-vector control and a trajectory predictor, at toy scale.

## Slingshot Cup (the main game)

Seven courses, from Easy to Expert:

| # | Course | Level | Worlds |
|---|---|---|---|
| 1 | Cradle Sling | Easy | Cradle |
| 2 | Dune Drop | Easy | Dune |
| 3 | Ember Dive | Medium | Ember, Glacia |
| 4 | Sunward | Medium | Cradle, Ember |
| 5 | Pebble Whip | Hard | Cradle, Pebble |
| 6 | Ring Runner | Hard | Ember, Dune |
| 7 | Grand Tour | Expert | Cradle, Ember, Glacia, Dune |

Every race starts on a line that gravity alone will carry through each slingshot to the finish. Coasting ties Vesper for silver. To beat her for gold, coast through every zone and burn after your last slingshot. Rings along the way take 0.5 s off your time. The cup screen tracks your medals, your best times and the course to try next. Get gold on all seven to become cup champion.

## Free Flight (side mode)

Wander the system at your own pace and hunt fifteen starlight shards. Press G to get back to racing.

The controls are listed on the title screen and in the help card. Click the sky to capture the mouse, and press Esc to release it.

## Tech

- One self-contained `index.html`
- three.js 0.170 (ES modules from jsDelivr)
- Simplified orbital physics, tuned so orbits stay predictable
- Each course's coast line was found by searching start orbits with the game's own physics, then checked with scripted test pilots: a pure coast finishes for silver, and a burn after the last slingshot wins gold

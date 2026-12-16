# Nukeshot

Turn-based artillery across a solar system. Every commander holds a planet, and the planets take turns lobbing nukes at each other. The sun, a ringed gas giant, moons and a dead world all bend every shot, so you dial in an angle and a power, fire, then adjust from where the last one went. The last planet standing wins.

## How to play

- **Set up:** the title screen has four commanders (Verdance, Cinder, Glacia and Dune). Tap each one to make it a human, a CPU (easy, normal or hard) or an empty slot. You need at least two. Two options sit underneath, both on by default: **Orbits drift each round** moves the planets along their orbits between rounds, and **Aim guide** shows a short dotted preview of a human player's shot.
- **Aim:** set the angle and power with the sliders at the bottom (each has step buttons), then press **Fire**. While a shot is in the air the Fire button turns into Faster / Slower.
- **Gravity:** everything pulls, your own planet included. The sun swallows anything that touches it. Shots that leave the system or run out of fuel are lost.
- **Walk it in:** your last shot stays on the board as a dashed trail, and a toast after each turn tells you how close you got. Nudge from there.
- **Damage:** a direct hit does full damage, and warheads fuse on a close pass. Near misses still splash nearby planets, yours too. Hits blast jagged craters into the planet and throw debris. Asteroids in the belt block shots, and blasts clear them away.
- **Weapons:** **Nuke** is unlimited. **MIRV** splits into three warheads mid-flight (2 per game). **Tsar** is the big one (1 per game).
- **CPU players** search for a shot that reaches their target, then aim with some error that shrinks with each shot at the same target. Hard CPUs are very accurate.
- **The view:** drag to pan, scroll or pinch to zoom, double-click to reset. The camera follows each shot in flight.

Keyboard: ← → angle, ↑ ↓ power, Shift for fine steps, 1 to 3 picks a weapon, Space fires (and toggles fast-forward during a shot), Escape opens the menu.

Every match generates a new system. The generator tries to put a gravity body between every pair of players, so a straight shot is rare.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs, with a tilted perspective camera over the orbital plane
- Fixed-step 2D gravity simulation with softened wells; the CPU and the aim guide run the same physics
- The neon gravity grid is a line mesh that sags toward each body and eases into shape when the system changes
- Planets, the sun and the gas giant use canvas-drawn textures; craters deform the sphere's vertices with a noisy outline
- Blasts aim their sparks off the struck surface, age through a heat ramp into smoke, ripple the gravity grid and kick the camera on a spring; direct hits briefly freeze the action
- A dying planet cracks and trembles, then flashes and shatters into textured chunks that fly through the system under the same gravity as the shots, while its well snaps out of the grid
- Sound effects are synthesized with the Web Audio API; the mute setting is saved in the browser (through a compressor, so stacked blasts don't clip)

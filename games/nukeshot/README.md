# Nukeshot

Turn-based artillery across a solar system. Every commander holds a planet, and the planets take turns lobbing nukes at each other. The sun, a gas giant, moons and dead worlds all bend every shot, so you dial in an angle and a power, fire, then adjust from where the last one went. The last planet standing wins.

## How to play

- **Set up:** the title screen has four commanders (Verdance, Cinder, Glacia and Dune). Tap each one to make it a human, a CPU (easy, normal or hard) or an empty slot. You need at least two. The default is you against an easy CPU. Two options sit underneath, both on by default: **Orbits drift each round** moves the planets along their orbits between rounds, and **Aim guide** previews the start of a human player's shot.
- **Practice:** the Practice button on the title screen puts you against a target dummy that never fires back. Damage is shown but never applied, so nobody dies. Each shot counts as a round, and orbits (if drifting) move every third shot. The turn pill keeps a running count of hits.
- **Aim:** set the angle and power with the sliders at the bottom (each has step buttons), then press **Fire**. While a shot is in the air the Fire button turns into Faster / Slower.
- **Aim guide:** a thin dashed line that follows the real flight physics for the first 9 units of the shot, a quarter to a third of a typical hit. It reaches the same distance at any power and in every round. If the shot would hit an asteroid, a moon, a dead world, the gas giant, the sun or your own planet inside that stretch, a pulsing red ✕ marks the spot.
- **Gravity:** everything pulls, your own planet included. The sun swallows anything that touches it. Shots that leave the system or run out of fuel are lost.
- **Walk it in:** your last shot stays on the board as a dashed trail. Callouts pop up in place to show what each shot (yours and the CPU's) did: damage numbers over a planet it hit, or a red ✕ label where it ended (✕ Asteroid, ✕ Sun, ✕ Moon, ✕ Left the system…). On a miss, "Missed by 1.2" marks where it came closest to an enemy planet, if that was within 6 units. Nudge from there.
- **Damage:** a direct hit does full damage, and warheads fuse on a close pass. Near misses still splash nearby planets, yours too. Hits blast jagged craters into the planet and throw debris. Asteroids in the belt block shots, and blasts clear them away. Moons block shots too, and break up on their second direct hit, taking their gravity with them.
- **Weapons:** **Nuke** is unlimited. **MIRV** splits into three warheads mid-flight (2 per game). **Tsar** is the big one (1 per game).
- **CPU players** search for a shot that reaches their target, then aim with some error that shrinks with each shot at the same target. Easy starts at about ±7° and never gets better than about ±3°. Normal starts at ±4° and bottoms out at ±1.4°. Hard is very accurate. With drifting orbits the CPU improves at half the rate, since its target keeps moving. CPUs hold the MIRV until round 2 (round 3 on Easy) and the Tsar until round 3 (round 4 on Easy). The tuning lives in the `A` table in `plan()`.
- **Instant replay:** when a shot ends the game, it plays again in slow motion, slowest as it reaches the planet, before the result screen. Fire (or Space) skips it, and **Watch replay** on the result screen plays it again. Each shot saves the world just before it fires. The physics is deterministic, so the replay re-fires that shot and the same thing happens.
- **The view:** drag to pan, scroll or pinch to zoom, double-click to reset. The camera follows each shot in flight. On desktop each turn starts centred on the planet that's firing. On phones and other narrow or touch screens it starts framed on every planet, the sun and the big neutral bodies, labels included (`frameTurn()` / `fitView()`), and a double-tap reframes. While the orbits drift, the camera pulls back only if a player's planet would otherwise be out of view (`frameDrift()`).

Keyboard: ← → angle, ↑ ↓ power, Shift for fine steps, 1 to 3 picks a weapon, Space fires (and toggles fast-forward during a shot), Escape opens the menu.

Every match generates a new system (`layout()` / `genWorld()`). Each body and the asteroid belt gets an orbit lane of its own, in a shuffled order with uneven gaps, so orbits never cross as they drift (dead worlds may share a ring with another body when the system is crowded, and a moon is dropped when there is no room for it). Players start a long shot apart: at least 24 units in a two-player game, on the same side of the sun or across it. The system is kept compact (`SYS_R`) and turned so its long side runs along the long side of the screen (`turnToScreen()`), so the camera can sit close on a phone. Every system has exactly one gas giant, ringed half the time, in a range of sizes and with a possible moon. A two-player system adds three dead worlds, three players get two or three, and four get one. The gas giant and each dead world get a random colour from its own palette (`NPC_COL`), kept clear of the player colours. The neutral bodies are strung along the route between the players, one close to the direct line and the rest flanking it at different distances, so a shot crosses several gravity wells on the way. A system is only used if every pair of players has a body on the direct line and at least three neutrals (one with more players) along the route.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs, with a tilted perspective camera over the orbital plane
- Fixed-step 2D gravity simulation with softened wells; the CPU and the aim guide run the same physics (the guide uses the missile's own step, so its ✕ is exact)
- The neon gravity grid is a line mesh that sags toward each body and eases into shape when the system changes
- Planets, the sun and the gas giant use canvas-drawn textures; craters deform the sphere's vertices with a noisy outline
- Blasts aim their sparks off the struck surface, age through a heat ramp into smoke, ripple the gravity grid and kick the camera on a spring; direct hits briefly freeze the action
- A dying planet cracks and trembles, then flashes and shatters into textured chunks that fly through the system under the same gravity as the shots, while its well snaps out of the grid
- Sound effects are synthesized with the Web Audio API; the mute setting is saved in the browser

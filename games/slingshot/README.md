# Slingshot

A gravity playground on a neon rubber-sheet grid. Aim a rocket, fire once, and whip around planets and black holes to reach the portal. Eighteen levels, from a single planet to a rock maze with three wells, each with three hidden stars that mark the best path. Levels 13 to 18 run corner to corner across the whole board: weave through a pinwheel of planets, snake down a diagonal of black holes, arc over a wall, zigzag between two walls, circle into a ring of rocks, and lap the entire board to reach a portal just above the pad.

## Controls

- **Aim**: drag anywhere on the board in the direction you want to fly (farther = more power), then fine-tune with the angle and power sliders (each has step buttons and shows its value on the right) (or the arrow keys; hold Shift for finer steps). The dotted line previews the start of the flight.
- **Fire**: the Fire button, Space or Enter.
- **In flight**: Boost and Brake each spend one of a few charges (W / S or Up / Down). R or Escape ends the shot.
- **Hints**: off by default. Turn on Hints in the Levels menu to reveal the stars, which trace the best path; with hints on, each star you grab is worth bonus points.
- **Title screen**: the game opens on a title screen with Play, Levels, How to play and a link back to all games. The Levels menu has a "Title" button to return to it.
- **Fresh start**: every level starts from the same neutral aim; retrying keeps your last aim. "Reset progress" in the Levels menu clears best scores and returns to level 1 (sound and hint settings are kept).
- **Scoring**: points for the portal, a bonus for clearing the level in few shots (1000 on the first try, then 700, 450, 250, 100, and nothing from the sixth shot on; the counter resets when you load a level or retry after a win), each star (with hints on), every slingshot of 45° or more around a well, and each boost you didn't use. Best scores, stars and settings are saved in the browser.

Works with a mouse, touch or keyboard. On a tall phone screen the board turns sideways to fit.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs, with an orthographic camera; planets, the warped grid and the portal are built in code
- Fixed-step physics with softened gravity wells; the aim preview runs the same simulation
- Sound effects are synthesized with the Web Audio API

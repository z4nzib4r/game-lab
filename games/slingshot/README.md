# Slingshot

A gravity playground on a neon rubber-sheet grid. Aim a rocket, fire once, and whip around planets and black holes to reach the portal. Twelve levels, from a single planet to a rock maze with three wells, each with three stars to collect.

## Controls

- **Aim**: drag anywhere on the board in the direction you want to fly (farther = more power), then fine-tune with the angle buttons and the power slider (or the arrow keys; hold Shift for finer steps). The dotted line previews the start of the flight.
- **Fire**: the Fire button, Space or Enter.
- **In flight**: Boost and Brake each spend one of a few charges (W / S or Up / Down). R or Escape ends the shot.
- **Scoring**: points for the portal, each star, every slingshot of 45° or more around a well, and each boost you didn't use. Best scores and stars are saved in the browser.

Works with a mouse, touch or keyboard. On a tall phone screen the board turns sideways to fit.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs, with an orthographic camera; planets, the warped grid and the portal are built in code
- Fixed-step physics with softened gravity wells; the aim preview runs the same simulation
- Sound effects are synthesized with the Web Audio API

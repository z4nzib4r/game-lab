# Slap Jake

A carnival strength-tester booth with a 3D bust of Jake on a curtained stage. Wind up a slap, let go near the top of the meter, and watch his rubber neck wobble. Over 95% rings the bell.

## Controls

- **Hold to wind up** (or hold Space / Enter): the meter swings up and down; let go to slap.
- **Drag the stage**: pull sideways like a pool cue and release. Longer pulls hit harder.
- **Swing from**: left, right or alternate (arrow keys also pick a side).
- **Ice pack** clears the red hand prints and the dizzy stars. Your best slap is saved in the browser.

Works with a mouse, touch or keyboard.

## Tech

- One self-contained `index.html`
- three.js 0.149 from jsDelivr; the head, beard, hand and rubber neck are built in code, with spring physics for the wobble
- Sound effects are synthesized with the Web Audio API

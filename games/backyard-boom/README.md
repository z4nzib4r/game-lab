# Backyard Boom

A cartoon backyard on a summer night, four friends with beers, and a pile of fireworks. Duct-tape your own bundle of rockets, roman candles, mortars, fountains, firecrackers and spinners together, then take the lighter and light the fuse yourself. The camera pulls back to the crowd while it goes off. Some of it goes up. Some of it tips over and goes sideways. Sometimes the whole bundle takes off. Trees, the fence, the grill, the cooler, the house and your friends can all catch fire. A scorecard at the end sums up the night.

## How to play

- **Build:** tap a firework to tape it on (up to 19). Drag the scene to spin the bundle.
- **Duct tape:** more wraps hold the tubes steady, but too much and a rocket gets stuck and drags the bundle into the air.
- **Lean:** tilt the bundle toward or away from your friends. The wobble risk readout shows how likely it is to tip.
- **Surprise me** tapes on a random bundle. **Undo** takes the last one off.
- **Grab the lighter** (or Space): hold to flick the lighter and touch the flame to the fuse. The closer to the bundle you light it, the shorter the fuse. Light it too close and you lose the hand.
- During the show: **Slow-mo**, or **Back to the bench** to start over with the same bundle.

Works with touch or a mouse and keyboard.

## The fireworks

| Firework | What it does |
|---|---|
| Sky Rocket | Goes up and bursts. Usually. |
| Bottle Rocket | Small, fast and wobbly |
| Roman Candle | Six fireballs, one at a time |
| Mortar Shell | Big burst, big kick on the bundle |
| Fountain | A spray of sparks, and a push down on the bundle |
| Firecrackers | Rapid bangs that rattle everything |
| Ground Spinner | Breaks free and sometimes chases ankles |
| Uncle Dave's Special | No label. Could be a dud, a delayed blast, a swarm or a monster shell |

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs. The yard, friends, hand, lighter and every firework are built in code
- Bursts, sparks, fire and smoke are additive point-sprite particle pools
- All sound is synthesized with the Web Audio API, so there are no audio files. The mute setting is saved in the browser

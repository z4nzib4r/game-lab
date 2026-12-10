# Mukbang ASMR

A late-night mukbang stream shot tight on one very hungry mouth. Six huge procedural dishes come in one at a time: fried chicken, a pepperoni pizza slice, candied strawberry tanghulu, a double-cheese burger, watermelon and strawberry mochi. Hold to bite while the lips stretch and the teeth sink in, then chew and swallow. Each bite carves a real bite mark out of the food and shows the cross-section inside. Clear all six plates to finish.

## Controls

- **Bite** (hold, or hold Space): the food moves to the mouth and the teeth press in. Let go early to back off.
- **Chew** (tap, or C): chew in a steady rhythm for a combo. The Gulp ring turns gold once you've chewed enough.
- **Gulp** (S): swallow. If the lips are messy, a lip lick follows.
- **Dip** (D): pick cheese, fire sauce, ranch or chocolate (keys 1–4) and dunk the food in the bowl.
- **Drag** (or the arrow keys) turns the food so you can pick where to bite.
- **Menu** (Esc): jump to any dish, wipe your face, and toggle sound, open-mouth chewing, sound-cue words and vibration. Settings are saved in the browser.

Works with touch, a mouse or a keyboard.

## Sound

All sound effects are synthesized with the Web Audio API, so there are no audio files. To use recorded sounds instead, put files in an `sfx/` folder and list them in `SOUND_BANK` at the top of the script, keyed by event and texture (for example `'bite_snap.crispy'`). Turn on "Show sound event names" in the menu to see which event fires when.

## Tech

- One self-contained `index.html`
- three.js 0.160 from jsDelivr. The face, lips, teeth, tongue and all six foods are built in code; bites deform and carve the food mesh
- Cheese strands, saliva and sauce drips are simulated tubes; crumbs, juice and candy shards are instanced particles

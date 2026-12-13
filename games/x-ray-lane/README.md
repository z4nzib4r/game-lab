# X-Ray Lane

A 3D airport security game. You run the carry-on bag scanner at Lane 3 while the passenger queue keeps growing. Feed bags through the X-ray tunnel, read each passenger and the colour-coded monitor, then open suspicious bags in a rotatable 3D X-ray view to find what's hidden inside. Clear the bag, or send it to a hand search and watch it get emptied onto the table.

## How to play

- **Run the belt** to move bags into the tunnel, and **stop** it to hold a bag under the beam. Back and Fast are there too.
- **Read the monitor.** Orange is organic (food, liquids, clothes), green is inorganic (plastics, electronics), blue is metal, and near-black is dense metal like blades, guns and tools.
- **Inspect a bag in 3D.** Drag to rotate, filter by material, peel layers from the top, raise the penetration to hide soft items, and tap suspicious items to tag them. Each shift gives you three deep scans.
- **Decide.** Clear the bag, or send it to a hand search. Tagged threats earn a bonus; false alarms cost points, double for a VIP.
- **Don't trust anything completely.** The scanner assist, the sniffer dog and radio intel all help, and all can be wrong. Cast-iron pans and lead-lined film bags can hide threats underneath, and some threats are disguised: ceramic knives, gun parts, a blade in an umbrella, a knife in a book.
- **Watch for test images.** The scanner sometimes projects a fake threat. Tap it in 3D for a bonus; let it through and you lose points.
- Every three correct calls in a row raise the multiplier, up to ×3. Rush hours fill the queue fast but add a bonus, and an overflowing queue costs you.

Each shift brings more passengers, new rules (snow globes, lighters, big power banks, tools), sneakier threats and a less reliable assist. Your score carries over.

Works with touch or a mouse. Keyboard: ← → belt, Space stop, E inspect, C clear, S search, Esc back, 1–4 filters.

## Tech

- One self-contained `index.html`
- three.js 0.160 from jsDelivr, with OrbitControls and RoundedBoxGeometry
- The X-ray look is a custom shader with multiplicative blending, per-material filters, a density threshold and a clipping plane for peeling layers
- The belt view, X-ray monitor, 3D inspection and hand-search table share one WebGL canvas through scissored viewports
- All sound is synthesized with the Web Audio API, so there are no audio files

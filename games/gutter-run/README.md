# Gutter Run

An arcade space-fighter game in a gritty late-70s sci-fi style. You're Ochre Three, flying a torpedo fighter with the rest of Ochre Squadron against the Bastion, a moon-sized battle station. Skim low over its plating, dive into "the gutter" (a three-kilometre trench lined with gun nests), and put one torpedo on a target two metres wide.

Made for phones first. It plays in portrait or landscape, and with a keyboard or gamepad on desktop.

## How to play

- **Steer:** drag anywhere on the left half of the screen. The stick appears under your thumb and follows it.
- **Fire:** hold anywhere on the right half. Lasers lock onto whatever is near the reticle.
- **Blaster heat:** every shot adds heat, shown as a ring around the FIRE button and an arc under the reticle. Ease off and it cools. Hold the trigger too long and the guns overheat: they lock for about two seconds while they vent.
- **Speed:** you fly fast, around 135 m/s (about 490 KPH) on the first sortie, and the run is built around handling it. The VEL gauge under your hull bar is your momentum. It builds while you fly clean: every obstacle you clear, every second you skim low over the plating or hug the gutter walls. Full momentum adds about a third to your speed, which closes the gaps between obstacles. Crashing into something knocks most of it off and slows you hard; getting shot and scraping the walls bleed it away.
- **Close shaves:** clear an obstacle by less than about a metre for a CLOSE SHAVE, or half that for a RAZOR. Both pay points that scale with your speed and give a big shot of momentum.
- **Approach:** stay low, dodge towers and flak, and shoot down the interceptors coming head-on.
- **The gutter:** fly through the gaps in beams, bulkheads, pipes and blast windows. Hitting one costs a big chunk of hull. Gun nests on the walls and rim fire on you; shoot them or slide past.
- **Bandits on your six:** a warning shows when interceptors sit behind you. You can't shoot back, so keep moving to throw off their aim. Followers that clip an obstacle crash. When they overtake they go after your wingmen; shoot a hunter off a wingman's tail to save them. A wingman who's shot down rolls out of control on fire, then breaks apart just like your own ship, and the burning wreckage tumbles down the gutter ahead of you. Interceptors you shoot down blow apart the same way: the pod, wing panels and struts tumble off on the interceptor's own course, burning briefly, which means wreckage from a head-on kill comes straight at you.
- **Shields and hull:** deflector shields soak up hits before the hull does, flaring blue and rippling with a deep warble as they take fire. Leave them alone for a few seconds without taking a hit and they recharge. The hull doesn't, and when it's gone so are you. Your ship rolls out of control on fire, drops into slow motion as it breaks apart into its fuselage, wings and engines, and the pieces tumble down the gutter, bouncing off the floor and walls and glancing off obstacles before the fuselage blows.
- **The target:** the targeting computer comes up about five seconds out (700 m on the first sortie). The exhaust port sits somewhere across the gutter floor, not always in the middle. Line it up under the centre line, hold release height (the ALT ladder), and fire inside the range window (RNG). The window is open for only about half a second, whatever speed you arrive at. The computer aims where the torpedo will land, and the torpedo keeps your sideways drift, so you have to be steady as well as centred. Turbulence over the target and every hit you take knock you off the line. The run isn't quiet either: two last obstacles sit in it, and gun nests on the walls keep firing. You carry two torpedoes. Too early, too late, off-centre, too high or too low and it hits the plating. Overshoot and you're sent on to a second target, in a new spot, with more interceptors behind you.
- **Hit grades:** hits are graded on how close you were to dead centre, ideal height and the middle of the window. A grazing hit scores the base torpedo bonus, a clean hit ×1.5 and a perfect hit ×2.

A hit ends the sortie with a bonus for the torpedo, remaining hull, wingmen brought home, a clean first pass, and how much momentum you held on average (up to +3000). Each sortie has a higher cruise speed and a longer gutter, with tighter obstacles, more guns, rougher turbulence and a tighter aim at the target. Your score carries over until you're shot down.

Keyboard: WASD or arrows steer, Space fires, F fires a torpedo, P pauses. The title screen has toggles for sound, inverted vertical controls and detail level.

## Tech

- One self-contained `index.html`
- three.js 0.160 from jsDelivr, plus `BufferGeometryUtils` for merging geometry
- Everything is procedural: hull panel and hazard-stripe textures are drawn on canvases, ships and gun nests are built from merged primitives, and the trench is made of recycled segments with mirrored variants
- The scene renders to a low-resolution target, then a post shader adds film grain, scanlines, chromatic fringing, a cheap mipmap bloom, colour grading, damage glitches and the final whiteout
- Explosions, trails and smoke are two GPU point systems; lasers are instanced meshes
- Ships that die come apart into their real parts: each fighter and interceptor model is also built as separate pieces (fuselage, fin, engines and wings; pod, wing panels and struts) that tumble, burn and bounce off the trench. You and each wingman have a wreck set, and interceptors share a pool of six that is reused oldest first
- Speed comes across through dust drawn as streaks that lengthen with airspeed, a radial blur in the post shader, a field of view that widens with speed and punches out on a close shave, and a fine airframe buffet. Collisions are swept along each frame's travel so nothing gets skipped at speed
- The HUD readouts and the wireframe targeting computer are drawn on a 2D canvas
- All sound is synthesized with the Web Audio API: an engine drone that bends and pans as you bank and climbs in pitch with airspeed, an air-rush bed that roars when you skim the plating, panned whooshes as obstacles tear past, lasers, shields, blaster heat and targeting beeps. Impacts (explosions, hull and shield hits, laser strikes, flak) run through a soft-clipping bus and are randomized on every call, so no two sound quite alike
- `?shot` exposes a small `window.GR` hook for staging screenshots

# Dead Miles

A zombie apocalypse road trip in the spirit of the old wagon-trail games. Boston is gone, and a looping radio broadcast says the Coronado Safe Zone in San Diego is taking survivors until the evacuation ships leave at noon on Day 14. You have a plated-up station wagon, a dog, room for three more, and not nearly enough of anything. Drive 3,150 miles across a ruined America and get as many of them through the gates as you can.

Made for phones first. It plays in portrait or landscape.

## How to play

- **Set up:** pick who you were before (ex-soldier, paramedic, mechanic or office worker). It sets your starting gear, your scrap and your score multiplier. Then pick up to three companions from eight survivors (two each of medic, mechanic, scavenger and shooter); the dog always comes. Name the group, then spend your scrap at the Boston harbor black market.
- **On the road:** the wagon drives itself, an hour of game time every second and a half. The HUD tracks the day, the time, fuel, food, ammo, meds, parts, scrap and the car's condition, and the strip at the bottom shows each survivor's health and sanity and how far you are along the route. The two chips under the HUD show the pace and rations; tap them to change either without stopping.
- **Pace:** fuel and time pull against each other. Creep (30 mph, 28 mpg) stretches the fuel but won't reach Coronado before the ships leave on its own; Steady (36 mph, 22 mpg) makes it with a couple of days to spare; Floor it (52 mph, 15 mpg) buys days but needs far more fuel than the road gives you. Fuel comes from outpost markets, siphoning wrecks, hand-pumping gas station tanks and scavenging, and most of it costs hours.
- **Pull over:** tap **Stop** to set the pace and rations, scavenge, tend to the group, repair the car, sort your pack, or make camp. The Stop menu also has **Exit to arcade** and **Reset run**, both with a confirmation.
- **Stops:** outposts trade, recruit survivors and sometimes offer a car; Fort Albany and Omaha check everyone for bites at the gate, hidden ones included, and the bitten don't get in; ruins are worth scavenging; blocked cities and the Denver wall have to be fought or driven around; raiders want a toll.
- **Scavenging:** first pick who goes in. Every bite, claw and scare in the fight lands on that person alone, and their role counts: a shooter's shots hit twice as hard, a scavenger finds an extra stash, and someone badly hurt moves slower. Then it's a fight in a ruined store or street: open the stashes, pick rounds off the dead, and clear the whole area to search it properly, or run for it. On a phone, steer with the joystick at bottom left and hold the attack button at bottom right (it aims at the nearest walker); tapping the ground to attack and holding to walk still work. On a computer, use WASD or the arrow keys and click to attack. At night the area is close to pitch black: your flashlight points the way you're facing, so turn to sweep it around, and a small glow keeps you and the ground at your feet in view. The dead are faster in the dark, and there are more of them.
- **Nights:** barricade a building (costs scrap), sleep in the car, or drive through the dark for time at the cost of crashes and sanity. Outposts rent bunks.
- **Camp:** stopping for the night cuts away from the road to wherever you've holed up: a boarded-up house with the fireplace going, the car pulled off the road around a lantern, a fire in the open, or an outpost bunkhouse. You get the evening before anyone sleeps. The camp menu lets you tend to the group, change rations, deal with the bitten, repair the car and sort the pack, and tapping a survivor's card opens them directly. The scene shows the group as it is: the fit sit by the light, the sick and badly hurt lie down, one stands watch, and the light outside follows the clock. **Sleep until morning** runs the night; you wake to a dead fire, daylight, and whatever the night left behind.
- **Bites:** there is no cure. A bitten survivor has a day, maybe less, before they turn. End it, leave them by the road, or wait and risk it. Survivors can also hide a bite.
- **Losing the car:** run out of fuel or wreck the wagon and you go on by bicycle or on foot, slower and only with what you can carry.
- **Other cars:** a pickup truck, a minivan or a beater sedan can turn up along the way (a driveway with the keys somewhere inside, a running car after yours dies, a beater for sale at an outpost). Each has its own model on the road. The pickup hauls the most and burns the most fuel, the sedan is the reverse, and the minivan sits in between.
- **It's meant to be hard:** fights hurt even with ammo, wounds go bad without meds, and nerves wear down every day on the road. Expect to bury people. Most runs lose someone, many lose everyone, and reaching Coronado at all is rare.
- **Sanity:** people who break once are shaken; break again and they walk off with some of your supplies.

Reach the safe zone before the last ship sails. Your score counts the miles you covered and the dead you put down; making it adds the survivors, the supplies left and the days to spare. Your background's multiplier applies to the lot, and the game keeps your personal best.

## Sound

Everything you hear is synthesized in the browser with WebAudio, so there are no audio files. The music is a slow, sparse folk loop with lots of space between the notes: plucked guitar left to ring, a quiet reed-organ drone and a far-off whistle, all heavy on reverb with a little tape wobble. Every other verse swaps the plain D-major chords for darker borrowed ones over the same drone, so it sounds familiar but slightly off. Camp plays it softer and warmer, with the fire popping. Scavenging drops the guitar for a low, beating drone and a heartbeat, with the dead groaning louder as they close in.

Effects cover gunshots, bat swings and hits, walkers going down or grabbing you, stashes opening, an area cleared, hits and bites, deaths (a bell; a turning adds a groan), a sting when something stops the car, arrivals, thunder in the rain, the engine (its pitch follows the pace), and wind and rain on the road.

The **Sound** option on the title screen and in the Stop menu cycles between music and effects, effects only, and off, and the M key does the same. The setting is kept between visits. Audio starts on the first tap or key press, because browsers block it until then, and pauses while the tab is hidden.

## Saving

The run is saved to the browser's local storage at calm moments (while driving, in the Stop menu and in camp). After a reload the title screen offers **Continue the run**, which picks up at the Stop menu from the last save, or back in camp if that's where you were. Finishing a run, or **Reset run**, clears it. The personal best is kept separately.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs: a side-scrolling low-poly road with recycled scenery pools, biomes (burned Northeast, plains, Rockies, desert, coast), weather and a day-night sky
- Camps are their own small three.js scene (four sets, built the first time each is used), framed to fit whatever part of the screen the menu and HUD leave free
- Survivor portraits and every icon are inline SVG that change with each survivor's mood, wounds and bites
- When someone is put down, a small separate three.js scene renders a still of the body, graded like an old photo
- All the sound is synthesized with WebAudio: plucked strings rendered with Karplus-Strong, a lookahead scheduler for the music and noise-based effects (see the `sound` section of the script)

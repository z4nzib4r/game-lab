# Dead Miles

A zombie apocalypse road trip in the spirit of the old wagon-trail games. Boston is gone, and a looping radio broadcast says the Coronado Safe Zone in San Diego is taking survivors until the evacuation ships leave at noon on Day 14. You have a plated-up station wagon, three strangers, a dog, and not nearly enough of anything. Drive 3,150 miles across a ruined America and get as many of them through the gates as you can.

Made for phones first. It plays in portrait or landscape.

## How to play

- **Set up:** pick who you were before (ex-soldier, paramedic, mechanic or office worker). It sets your starting gear, your scrap and your score multiplier. Name the group, then spend your scrap at the Boston harbor black market.
- **On the road:** the wagon drives itself, an hour of game time every second and a half. The HUD tracks the day, the time, fuel, food, ammo, meds and scrap, and the strip at the bottom shows each survivor's health and sanity and how far you are along the route.
- **Pull over:** tap **Stop** to set the pace (faster burns fuel and nerves), set rations, scavenge, tend to the group, repair the car, sort your pack, or make camp.
- **Stops:** outposts trade, recruit survivors and sometimes offer a car; ruins are worth scavenging; blocked cities and the Denver wall have to be fought or driven around; raiders want a toll.
- **Scavenging:** a fight in a ruined store or street. Grab supplies and get out before the dead close in. On a phone, steer with the joystick at bottom left and hold the attack button at bottom right (it aims at the nearest walker); tapping the ground to attack and holding to walk still work. On a computer, use WASD or the arrow keys and click to attack.
- **Nights:** barricade a building (costs scrap), sleep in the car, or drive through the dark for time at the cost of crashes and sanity.
- **Bites:** there is no cure. A bitten survivor has a day, maybe less, before they turn. End it, leave them by the road, or wait and risk it. Survivors can also hide a bite.
- **Losing the car:** run out of fuel or wreck the wagon and you go on by bicycle or on foot, slower and only with what you can carry.
- **Sanity:** people who break once are shaken; break again and they walk off with some of your supplies.

Reach the safe zone before the last ship sails. Your score counts the survivors, the supplies left, the days to spare, and your background's multiplier.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs: a side-scrolling low-poly road with recycled scenery pools, biomes (burned Northeast, plains, Rockies, desert, coast), weather and a day-night sky
- Survivor portraits and every icon are inline SVG that change with each survivor's mood, wounds and bites
- When someone is put down, a small separate three.js scene renders a still of the body, graded like an old photo

# Unit Flip

A 3D storage auction game. You start with $10,000. Cut the lock on a unit, get 25 seconds to look around by flashlight, then bid against two or three computer regulars in a live auction. If you win, open every box, tote, crate, trunk and safe one at a time and see whether the haul beats what you paid. Your cash carries over from unit to unit.

## How it plays

- **Peek**: aim the flashlight with your finger or mouse. You see the containers and any furniture, but not what's inside. The bidding starts when the timer runs out, or tap "Start the bidding".
- **Auction**: Bid raises by the next increment, Jump raises by four. The rivals have their own styles (Big Lou bids big, Marisol has a sharp eye, Dutch is a cheapskate, Tammy is a wild card) and each has a private ceiling based on what's visible. Going once, going twice, sold.
- **Unpack**: tap a container to open it, with a reveal that scales with the find's rarity (Junk, Common, Uncommon, Rare, Legendary). Furniture is appraised where it stands. "Open the rest for me" runs through the remaining lots.
- **Lost the auction?** Watch the winner open it, or skip to the next unit.
- **Results**: what you paid against what it was worth, a letter grade, and every find sorted by value. Go broke and you start over with $10,000.

Unit themes (a downsized grandparents' house, college dorm overflow, a collector behind on rent, a shop closing down, an unknown tenant) shift the odds of finding something good. Cash, units won and your best flip are saved in the browser.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs; the unit, containers, furniture and every loot item are built in code, with canvas-drawn textures
- Sound effects are synthesized with the Web Audio API
- Fonts: Barlow, Barlow Condensed and Permanent Marker from Google Fonts

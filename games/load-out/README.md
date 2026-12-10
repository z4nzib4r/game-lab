# Load Out

A moving-truck packing puzzle. Each level brings a different-size truck and a curb full of stuff: cardboard boxes plus odd-shaped household things like armchairs, a coffee table, a floor lamp, a bookshelf, a TV, a guitar, golf clubs, a scooter, a potted fern and a kite. Turn and tip each piece to find where it fits. Pieces drop straight down from above, so anything with an overhang (a table's legs, an armchair's back, the lamp's arm) leaves space underneath that you have to fill first.

The next piece (biggest first) is already in hand at the start and after every drop; open the Stuff tray to pick a different one. Fit everything into the truck. There are six levels, from a studio apartment to the big move; pick one from the Level menu in the top right.

Every level packs the truck exactly full, and each one was built by actually packing it: the generator drops every piece from above without leaving gaps, so a solution always exists (stored with the level as `sol`).

Finished levels get a check mark in the Level menu, and a full truck gets a confetti celebration and a jingle.

## Tech

- One self-contained `index.html` (built output with the level data inlined)
- three.js 0.170 (ES modules from jsDelivr)
- Built for phones and works with a mouse
- Respects reduced-motion settings

The odd-shaped pieces came from It'll Fit, which has been retired. The level generator (Node) lived in a scratch working copy and isn't included here.

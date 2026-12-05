# Load Out

A moving-truck packing puzzle. Open the Boxes tray, tap a box to pick it up, then fit every box into the truck. There are six levels, starting with a studio apartment; pick one from the Level menu in the top right. A solver checked that every level can be solved.

Finished levels get a check mark in the Level menu, and a full truck gets a confetti celebration and a jingle.

## Tech

- One self-contained `index.html` (built output with the level data inlined)
- three.js 0.170 (ES modules from jsDelivr)
- Built for phones and works with a mouse
- Respects reduced-motion settings

The level solver (Python) lived in the original working copy and isn't included here.

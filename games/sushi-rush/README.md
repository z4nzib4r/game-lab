# Sushi Rush

A 3D match-three set at a quiet sushi counter. Glossy salmon and tuna nigiri, tamago, maki, onigiri and dango sit on a dark slate board over a pale hinoki counter. Each level is an order written on washi paper: serve the pieces it asks for before your moves run out. Six hand-made levels, then the orders keep coming.

## How to play

- **Swap** two neighbouring pieces to line up three or more of a kind. Drag a piece toward its neighbour, or tap one and then the other.
- **Four in a row** sets down chopsticks that sweep the whole row or column.
- **An L or T** ties a red cord that clears a 3×3 square.
- **Five in a row** makes a wasabi bomb. Swap it with any piece to clear every piece of that kind.
- Swap two specials together to set both off.
- **Chains:** fresh pieces tend to land next to their own kind, so cascades come often. A chain of three or more makes the chef drop a free special on the board (chopsticks, then a red cord at four, a wasabi bomb at five), and a chain of four or more gives back a move.
- When the order is done, leftover moves turn into chopsticks that all go off at once, plus bonus points.
- **Stars:** one for serving the order. A second for finishing with at least 35% of the level's moves to spare, or reaching the first mark on the score bar. A third for 60% to spare, or filling the bar.
- After a few seconds of no moves, a possible swap starts to pulse.

Works with touch or a mouse. With a keyboard, the arrow keys move a cursor and Enter picks a piece, then Enter on a neighbour swaps them. Unlocked levels, best stars and the sound setting are saved in the browser.

## Tech

- One self-contained `index.html`
- three.js r128 from cdnjs. Every piece is built in code with canvas-drawn textures (rice grains, salmon fat lines, nori), and the fish has a wet clearcoat
- Goal icons are the 3D pieces rendered once to images at startup
- All sound is synthesized with the Web Audio API, so there are no audio files

# Volt Rōnin

A side-scrolling 3D endless runner. You ride a neon light bike left to right along a floating skyway through a glowing synthwave cyber-city. The screen scrolls on its own; stay on the road and on screen for as long as you can. One crash ends the run, and your score is the distance you covered.

## How to play

- **Steer:** mouse wheel or trackpad scroll, ↑ ↓ or W S, mouse movement after you click, or drag on the left half of a touch screen. The road runs straight, with pieces missing; steer around them.
- **Throttle:** Space, →, D, the left mouse button, or hold the right half of a touch screen. Hold it to surge forward; let go and you drift back.
- **Gamepad:** left stick steers, right trigger or A is the throttle.
- **Keys:** M toggles sound, P (or Esc) pauses.
- Red stripes on the road mean a gap is coming. Gaps and the ground off the road slow you by a fixed amount until you are back on it.
- Long gaps come after a long run of red stripes. Hold full throttle all the way over, and don't start one from the left edge.
- Go completely off the front or back of the screen, or hit a guard rail, and the run is over.
- It is one long course with no stages. The screen scrolls steadily faster and the colours drift as you go.
- There is little warning at speed, so getting far means learning the week's course.

## Weekly track

The track is a chain of long, dead-straight sections on a mostly narrow road. Each has at most one feature: an edge that falls away, a split around a hole half the road wide (the road widens first), a narrow strip, a short full break, or a long one. A long break's length comes from `VOID_LEN`; the speed lost off the road is the constant `OFF_SLOW`. Its position, width, length and distance from the last one are all random. Every couple of sections a bend moves the road up or down the screen. Sections are built in `Track.seg()`; if you change them, bump the number in `board()` so old distances don't share a table with the new layout.

The track is generated from a seed tied to the week, so everyone gets the same track until Sunday at midnight, when a new one and a fresh high-score table arrive. The How to play screen can switch to a random practice track (no scores) and has options to invert the wheel, mute the sound and turn off the crash strobe (it is off by default when the system asks for reduced motion).

The top ten distances for the week, with three initials each, are shared by everyone through the arcade's score server ([`server/scores`](../../server/scores)), whose address is `SCORES_URL`. Each browser also keeps its own top ten in local storage, along with the settings, and the game shows that one whenever the server can't be reached. A score saved while the server is down stays in that browser only. A run that makes the table goes straight to initial entry, then shows the table; the High scores button on the title screen shows it any time.

In a portal build (see Portal builds in the root README) there is no initials table: the crash screen and the title screen show a personal best for the week, kept in the same storage key.

## Tech

One self-contained `index.html`: three.js 0.160 (from jsDelivr, through an import map) with bloom post-processing, custom shaders for the road, towers and sky, blurred building shapes that sweep past in front of the ground below the road (hidden when the system asks for reduced motion), and a soundtrack synthesized live with the Web Audio API. If the frame rate drops, it lowers the pixel ratio and then turns bloom off.

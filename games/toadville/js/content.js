'use strict';
/*
 * TN.CONTENT — data, not code: beat charts, the district map, errand spots,
 * and social-feed templates. Hand-edit freely.
 */
window.TN = window.TN || {};
TN.CONTENT = {};

// ---------------------------------------------------------------- charts
// 'd' = type 0 (red), 'k' = type 1 (blue), '.' = rest, spaces ignored.
// note beat = startBeat + index * step   (index counts non-space chars)
// Patterns are written one 4/4 bar (8 eighth notes) per space-separated group.
TN.CONTENT.charts = {
  warmup: {
    name: 'Landing Gear Blues', bpm: 110, step: 0.5, startBeat: 4,
    pattern:
      'd...d... k...k... d...k... d.d.k... ' +
      'd...d... k...k... d.k.d.k. d...k... ' +
      'd.d.k.k. d...k... dd..kk.. d.k.d.k. ' +
      'd...k... d....... ',
  },
  groove: {
    name: 'Swamp Orbit', bpm: 128, step: 0.5, startBeat: 4,
    pattern:
      'd.k.d.k. d.k.d.k. d.d.k.k. d.d.k.k. ' +
      'd.k.dkk. d.k.d.k. dd.kdd.k d.k.k... ' +
      'd.d.k.k. k.k.d.d. dk.dk.d. k.k.d... ' +
      'd.k.d.k. dd.k.dd. k.k.d.k. dkkd.k.. ' +
      'd.d.k.k. d.k.dkd. k.d.k.d. dd.kk.d. ' +
      'd...k... ',
  },
  shred: {
    name: 'Fuel Line Freakout', bpm: 140, step: 0.5, startBeat: 4,
    pattern:
      'dkdkd.k. dkdkd.k. ddkkddk. kkddkkd. ' +
      'dkd.kdk. dddk.kkk d.dkd.kd kdkdk... ' +
      'ddkkddkk d.k.dkdk ddd.kkk. dkdkdkd. ' +
      'kdkd.dkd kkdd.kdd dkkdkkd. dddkkkd. ' +
      'dkdkdkdk kdkdkdk. ddkk.ddk kkdd.kkd ' +
      'dkd.dkd. kdk.kdk. dkdkddkk dkdkd.k. ' +
      'ddkkdkdk d...k... ',
  },
  // Mirrors the Unity generated pattern: 48 eighth notes from beat 4,
  // alternating types, every 8th slot skipped. For sync debugging.
  test: {
    name: 'Sync Test', bpm: 120, step: 0.5, startBeat: 4,
    pattern: (function () {
      let p = '';
      for (let i = 0; i < 48; i++) p += (i % 8 === 7) ? '.' : (i % 2 ? 'k' : 'd');
      return p;
    })(),
  },
};
// Cycle n plays chartOrder[min(n-1, last)], then stays on the last one.
TN.CONTENT.chartOrder = ['warmup', 'groove', 'shred'];


// ------------------------------------------------------------------ town
// The district is a small planet. Everything is placed by latitude/longitude
// in degrees (lon 0 = the van; north = up on screen). At radius 42 world
// units, 1 degree of latitude ≈ 0.73 units; a toad is ~1.35 units tall.
//
// Buildings: yaw 0 = front faces south, yaw 180 = front faces north. Their
// front ('s' side) faces the nearest road; flyer spots name a building + side.
TN.CONTENT.town = {
  radius: 42,
  walkLat: 54,                 // ice caps beyond this latitude
  van: { lat: -5.2, lon: -4, yaw: 90 },
  playerStart: { lat: -1.6, lon: -4 },

  // painted ground zones (lat0, lat1, lon0, lon1) in draw order
  zones: [
    { kind: 'paved',   lat: [-17, 17],  lon: [-30, 48] },
    { kind: 'park',    lat: [17, 32],   lon: [-30, 48] },
    { kind: 'lawn',    lat: [-28, 28],  lon: [58, 142] },
    { kind: 'concrete', lat: [-26, 28], lon: [148, 215] },
    { kind: 'dirt',    lat: [14, 28],   lon: [193, 215] },
    { kind: 'field',   lat: [-28, 28],  lon: [-148, -42] },
    { kind: 'parking', lat: [-11, -2.4], lon: [-13, 6] },
  ],
  plazas: [ { lat: -11, lon: 52, r: 7 } ],         // r in world units
  ponds: [ { lat: 23.5, lon: 8, r: 5 } ],          // r in world units
  roads: {
    // road widths are in world units
    rings: [ { lat: 0, w: 4.2 }, { lat: 31, w: 3 }, { lat: -31, w: 3 } ],
    meridians: [ { lon: 90, lat: [-31, 31], w: 3 }, { lon: 170, lat: [-31, 31], w: 3 }, { lon: -90, lat: [-31, 31], w: 3 }, { lon: 55, lat: [0, 31], w: 2.4 } ],
  },

  // style: shop | house | warehouse | tower | barn
  buildings: [
    // downtown, north side of the main road
    { id: 'bank',   lat: 9,   lon: -17, w: 7,  d: 6,  h: 7,   yaw: 0,   style: 'shop', name: 'MOON BANK', color: '#8f8aa8', neon: '#ffd166' },
    { id: 'gloop',  lat: 9.4, lon: -3,  w: 9,  d: 7,  h: 6,   yaw: 0,   style: 'shop', name: 'GLOOP RECORDS', color: '#6d5c8f', neon: '#ff8fd8' },
    { id: 'mart',   lat: 9.4, lon: 11,  w: 9,  d: 7,  h: 5,   yaw: 0,   style: 'shop', name: 'CRATER MART', color: '#4f6d8a', neon: '#7fd1ff' },
    { id: 'club',   lat: 9.8, lon: 26,  w: 10, d: 8,  h: 6.5, yaw: 0,   style: 'shop', name: 'RUSTY AIRLOCK', color: '#4a3a52', neon: '#ff5a5a' },
    { id: 'arcade', lat: 9,   lon: 40,  w: 7,  d: 6,  h: 5,   yaw: 0,   style: 'shop', name: 'ZAP ARCADE', color: '#3b5a6e', neon: '#7bd88f' },
    // downtown, south side
    { id: 'diner',  lat: -8.6, lon: -22, w: 8, d: 6, h: 4,   yaw: 180, style: 'shop', name: 'SAUCER DINER', color: '#b0605a', neon: '#ffe566' },
    { id: 'laundro', lat: -8.6, lon: 13, w: 7, d: 6, h: 4,   yaw: 180, style: 'shop', name: 'SPIN CYCLE', color: '#5a8a8f', neon: '#9fe8ff' },
    { id: 'hotel',  lat: -9.4, lon: 26, w: 8, d: 7, h: 8.5, yaw: 180, style: 'shop', name: 'HOTEL ORBIT', color: '#7a6a90', neon: '#ff9f43' },
    // residential corner shop + the landlord's place
    { id: 'corner', lat: -8.4, lon: 101, w: 6, d: 5, h: 4,  yaw: 180, style: 'shop', name: 'BUGS & BITS', color: '#9a7a50', neon: '#ffd166' },
    { id: 'manor',  lat: 21,  lon: 121, w: 9,  d: 7, h: 5.5, yaw: 0,  style: 'house', name: 'GRUBB MANOR', color: '#c9a27a' },
    // industrial
    { id: 'ware1',  lat: 10.5, lon: 157, w: 14, d: 9, h: 6, yaw: 0,   style: 'warehouse', name: 'DOCK 4', color: '#6a7080' },
    { id: 'ware2',  lat: 10.5, lon: 183, w: 14, d: 9, h: 6, yaw: 0,   style: 'warehouse', name: 'GLOOP PRESSING PLANT', color: '#5d6478' },
    { id: 'ware3',  lat: -10.5, lon: 158, w: 14, d: 9, h: 5, yaw: 180, style: 'warehouse', name: 'HANGAR 9', color: '#727a6a' },
    { id: 'ware4',  lat: -10.5, lon: 199, w: 12, d: 9, h: 5, yaw: 180, style: 'warehouse', name: 'SCRAP CO.', color: '#6e6270' },
    // farm on the far side
    { id: 'barn',   lat: 12,  lon: -100, w: 9,  d: 7, h: 5.5, yaw: 0, style: 'barn', name: 'ZORP FARM', color: '#a8443a' },
    { id: 'farmhouse', lat: 12, lon: -115, w: 6, d: 5, h: 3.6, yaw: 0, style: 'house', color: '#e8e0c8' },
  ],
  // procedural houses are scattered through these blocks (avoiding roads)
  houseBlocks: [
    { rows: [7.6, 21.2], lon: [60, 140] },
    { rows: [-7.6, -21.2], lon: [60, 140] },
  ],

  // solid props (kinds: dumpster, kiosk, car, billboard, statue, tower, rocket, tank, fence)
  props: [
    { id: 'd1', kind: 'dumpster', lat: 17.4, lon: 22, yaw: 180 },
    { id: 'd2', kind: 'dumpster', lat: 21, lon: 204, yaw: 90 },
    { id: 'd3', kind: 'dumpster', lat: 16.8, lon: 104, yaw: 0 },
    { id: 'kiosk', kind: 'kiosk', lat: -6.8, lon: 38, yaw: 180 },
    { id: 'washcar', kind: 'car', lat: -6.4, lon: 182, yaw: 0, color: '#ff5a5a' },
    { id: 'billboard', kind: 'billboard', lat: -5.2, lon: 52, yaw: 0 },
    { id: 'statue', kind: 'statue', lat: -12, lon: 52, yaw: 180 },
    { id: 'tower', kind: 'tower', lat: 16, lon: -70, yaw: 0 },
    { id: 'rocket', kind: 'rocket', lat: -14, lon: -138, yaw: 30 },
    { id: 'watertank', kind: 'tank', lat: 22, lon: 158, yaw: 0 },
    { id: 'car2', kind: 'car', lat: -3.6, lon: 20, yaw: 0, color: '#4aa8ff' },
    { id: 'car3', kind: 'car', lat: 3.6, lon: 128, yaw: 180, color: '#ffd166' },
    { id: 'car4', kind: 'car', lat: -3.6, lon: 147, yaw: 0, color: '#9fe8ff' },
  ],
};

// Errand spots: a flyer sits on a building/billboard face; other spots sit
// next to their prop (the player stands at the spot's point).
TN.CONTENT.spots = [
  { id: 'f1', type: 'flyer',    on: 'gloop',     label: 'Gloop Records wall' },
  { id: 'f2', type: 'flyer',    on: 'laundro',   label: 'Laundromat wall' },
  { id: 'f3', type: 'flyer',    on: 'corner',    label: 'Corner shop wall' },
  { id: 'f4', type: 'flyer',    on: 'billboard', label: 'Plaza billboard', prime: true },
  { id: 'd1', type: 'dumpster', prop: 'd1',      label: 'Club dumpster' },
  { id: 'd2', type: 'dumpster', prop: 'd2',      label: 'Junkyard dumpster' },
  { id: 'd3', type: 'dumpster', prop: 'd3',      label: 'Alley dumpster' },
  { id: 'j1', type: 'oddjob',   prop: 'kiosk',   label: 'Pizza Pod (dishes)' },
  { id: 'j2', type: 'oddjob',   prop: 'washcar', label: 'Hover-car wash' },
];

// Patrol loops (lat, lon), walked in order along great circles.
TN.CONTENT.npcs = {
  landlord: {
    name: 'Landlord', color: '#ff9f43',
    path: [[-1.4, -24], [-1.4, 89], [14.4, 89], [14.4, 138], [-14.4, 138], [-14.4, 91], [1.4, 91], [1.4, -24]],
  },
  exec: {
    name: 'Label Exec', color: '#b07cff',
    path: [[1.5, 8], [1.5, 64], [-21, 64], [-21, 42], [-1.6, 42], [-1.6, 8]],
  },
};

// Ambient wanderers: count per neighbourhood box (cosmetic).
TN.CONTENT.pedestrianAreas = [
  { n: 3, lat: [-6, 6], lon: [-28, 48] },
  { n: 1, lat: [18, 30], lon: [-25, 45] },
  { n: 2, lat: [-30, 30], lon: [62, 138] },
  { n: 1, lat: [-6, 6], lon: [150, 212] },
];

TN.CONTENT.errandTypes = {
  flyer:    { verb: 'Post flyer', energy: 1, interaction: 'hold',  holdSec: 1.0 },
  dumpster: { verb: 'Dig',        energy: 1, interaction: 'press', rummageSec: 0.5 },
  oddjob:   { verb: 'Work shift', energy: 3, interaction: 'mash',  presses: 12, timeSec: 3 },
};

TN.CONTENT.junk = [
  'One moon boot. Left foot only.',
  'Half a keytar. The boring half.',
  'A cassette labelled "DO NOT".',
  'A sad space pretzel.',
  'A raccoon. It found you first.',
  'Soggy rubber ducks. So many.',
  'An expired coupon for gravity.',
  'A tambourine with no jingles. A tam.',
];

// ------------------------------------------------------------------ feed
// Placeholders: {handle} {band} {venue} {song} {item}
TN.CONTENT.feed = {
  band: 'The Toadnauts',
  handles: [
    'crater_kid', 'moonpie_marge', 'xenogoth99', 'swamp_dad', 'zorblax_fan',
    'ringworld_rita', 'void_snacks', 'tadpole_tina', 'gravwell_gary',
    'nebula_nate', 'orbit_olive', 'quasar_queen',
  ],
  venues: [
    'The Rusty Airlock', 'the Crater Mart parking lot', 'Club Low Orbit',
    'The Gloop Lounge', 'Moonbase Bowl-O-Rama', 'The Wet Rock', 'Hangar 9',
    'Space Bingo Hall', 'The Sputnik Sports Bar', 'Grandma Zorp\'s basement',
    'The Ion Room', 'Dock 4 (the weird one)',
  ],
  songs: ['Landing Gear Blues', 'Swamp Orbit', 'Fuel Line Freakout', 'Ribbit Ribbit Liftoff', 'Lily Pad Supernova'],
  Legendary: [
    '@{handle}: {band} just melted my face off at {venue} 🔥',
    '@{handle}: i have seen god and he is a frog with a cowbell. {venue}, tonight.',
    '@{handle}: {venue} floor is structurally compromised after that set. worth it',
    '@{handle}: cancel my plans for six rotations, i am following {band} on tour',
    '@{handle}: "{song}" live is a religious experience. no notes',
  ],
  Solid: [
    '@{handle}: solid set from {band} at {venue}. the green one can really hit things',
    '@{handle}: came for the cheap drinks, stayed for {band}. respect',
    '@{handle}: {venue} was bumping tonight. "{song}" goes hard',
    '@{handle}: ok {band} are kind of good?? adding to playlist',
  ],
  Meh: [
    '@{handle}: {band} were... fine? {venue} was out of swamp cola',
    '@{handle}: one (1) good song from {band} tonight. it was the soundcheck',
    '@{handle}: saw {band} at {venue}. i was there. they were there. that\'s the review',
    '@{handle}: 6/10 frogs. would croak again maybe',
  ],
  Bombed: [
    '@{handle}: {band} at {venue} sounded like a dropped dishwasher. in space.',
    '@{handle}: asked {venue} for a refund. got a coupon for a different band',
    '@{handle}: the drummer of {band} discovered a new tempo tonight. several, actually',
    '@{handle}: left {venue} early to watch paint dry. the paint was tighter',
    '@{handle}: whoever booked {band} owes me 40 minutes of my life',
  ],
  events: {
    repossessed: [
      '@repo_bot_3000: RECLAIMED: one (1) {item} from {band}. pay your rent, kids',
      '@{handle}: watched a repo drone fly a {item} out of the {band} van. grim',
    ],
    practiceLost: [
      '@{handle}: saw {band}\'s gear piled on the curb outside their practice space. yikes',
      '@{handle}: {band} got locked out of their practice space lol. hope they can still play',
    ],
    execDeal: [
      '@gloop_records: thrilled to welcome {band} to the Gloop family 🐸✍️ (terms apply)',
      '@{handle}: {band} signed with Gloop Records?? sellouts (affectionate)',
    ],
    forcedDeal: [
      '@gloop_records: {band} have "chosen" to partner with us. exciting for everyone',
      '@{handle}: heard {band} got squeezed into a Gloop deal. hang in there frogs',
    ],
    primeFlyer: [
      '@{handle}: the {band} poster on the main drag is UNREAL. who are these guys',
      '@{handle}: walked past a {band} flyer three times today. i think it\'s following me',
    ],
    fuel25: ['@{handle}: rumor is {band} are saving up to fly home. 25% fueled apparently'],
    fuel50: [
      '@spaceport_ops: Tank 7 ({band}): 50% fuel. please stop calling us about it',
      '@{handle}: {band}\'s ship is half fueled. don\'t leave us 😭',
    ],
    fuel75: ['@{handle}: {band} tank at 75%. the end of an era is near'],
    win: ['@spaceport_ops: Tank 7 cleared for launch. godspeed, {band} 🚀'],
  },
  intro: ['@spaceport_ops: reminder that Tank 7 ({band}) is still EMPTY. 100 units to launch'],
};

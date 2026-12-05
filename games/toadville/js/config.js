'use strict';
/*
 * TN.CONFIG — the single source of every tunable number.
 *
 * Quick tuning without editing this file: any numeric or boolean key can be
 * overridden from the URL, e.g.  index.html?GOOD_WINDOW=0.13&RENT=20
 * (Tables such as TIER_MULT or UPGRADES are edited here only.)
 */
window.TN = window.TN || {};

TN.CONFIG = {
  // ---------------------------------------------------------------- gig
  LEAD_IN: 2.0,               // s of count-in before song time 0
  APPROACH_TIME: 2.0,         // s for a note to travel spawn -> hit circle
  PERFECT_WINDOW: 0.045,      // s; |error| <= this is Perfect
  GOOD_WINDOW: 0.11,          // s; |error| <= this is Good, later is a Miss
  MISS_CULL: 0.35,            // s past its time a missed note is removed
  MISS_GRACE: 0.06,           // s of input-delivery slack before declaring a miss (hit window unchanged)
  GIG_END_PAD: 1.5,           // s after the last note before the gig ends
  GIG_INTRO_SEC: 2.0,         // s the intro/modifier card shows before lead-in
  VIBE_START: 0.5,
  VIBE_START_NO_PRACTICE: 0.35,
  VIBE_PERFECT: 0.06,
  VIBE_GOOD: 0.03,
  VIBE_MISS: 0.08,            // subtracted on a Miss
  AMP_VIBE_MULT: 1.25,        // Amp upgrade multiplies vibe *gains* only
  TIER_THRESHOLDS: [0.25, 0.5, 0.75],
  INPUT_OFFSET_MS: 0,         // subtracted from input times; [ / ] in a gig
  METRONOME: true,
  BACKING: true,              // synthesized kick/snare/bass under the chart
  MASTER_VOLUME: 0.7,
  CROWD_AMP_COLD: 0.1, CROWD_AMP_HOT: 0.8, CROWD_AMP_PX: 34,
  CROWD_SPEED_COLD: 3, CROWD_SPEED_HOT: 10,   // rad/s
  SHAKE_MISS_STREAK: 3,       // misses in a row before the screen shakes
  POP_PERFECT_STREAK: 8,      // every N perfects in a row the crowd pops

  // ----------------------------------------------------------- district
  PLAYER_SPEED: 220, PLAYER_ACCEL: 1800, PLAYER_DECEL: 2400,
  PLAYER_RADIUS: 14,
  WORLD_SCALE: 40,          // px of the district logic grid per 3D world unit
  ENERGY_PER_SESSION: 6, SHOES_ENERGY_BONUS: 2, SESSIONS_PER_CYCLE: 2,
  INTERACT_RADIUS: 50, VAN_RADIUS: 100,
  SPRINT_MULT: 1.6,         // hold Shift to run (the town is big)
  // planet camera: fixed angle, follows the player (world units)
  CAM_HEIGHT: 25, CAM_BACK: 17, CAM_LOOKAHEAD: 7, CAM_FOV: 40,
  CAM_FOLLOW: 7,            // how quickly the planet rolls to keep up (higher = tighter)
  NPC_COOLDOWN: 12, LANDLORD_DEMAND: 10,
  LANDLORD_RADIUS: 90, LANDLORD_SPEED: 80,
  EXEC_RADIUS: 110, EXEC_SPEED: 60,
  // FLYER_BUZZ tuned 0.05 → 0.03 (spec default): at 0.05, four flyers a
  // cycle snowballed buzz to the cap and runs ended in ~4 cycles.
  FLYER_TURNOUT: 4, FLYER_TURNOUT_PRIME: 8, FLYER_BUZZ: 0.03,
  DUMPSTER_MERCH_ODDS: 0.45, DUMPSTER_PART_ODDS: 0.35,   // rest is junk
  DUMPSTER_MERCH_UNITS: 2,
  ODDJOB_PAY: 18,

  // ------------------------------------------------------------ economy
  START: { money: 40, fans: 20, buzz: 1.0 },
  // FUEL_PRICE tuned 4 → 10 (spec default) so a decent run (Solid, flyers,
  // rent paid) fills the tank in ~7–8 cycles per TN.debug.simulate (§7.5).
  RENT: 30, FUEL_PRICE: 10, FUEL_TANK: 100, FUEL_CHUNK: 10,
  TICKET_PRICE: 2, MERCH_PRICE: 7, MERCH_COST: 3, MERCH_BUNDLE: 5,
  MERCH_RATE: 0.35, MERCH_RATE_TABLE: 0.5,
  BUZZ_MIN: 0.5, BUZZ_MAX: 2.0, BUZZ_DECAY: 0.1,
  UPGRADES: { amp: 80, table: 60, shoes: 50 }, GEAR_PART_DISCOUNT: 10,
  UPGRADE_FLOOR: 10,
  EXEC_ADVANCE: 100, EXEC_CUT: 0.25, EXEC_GIGS: 4, FORCED_DEAL_DEBT: 90,
  TIER_MULT:  { Bombed: 0.5, Meh: 0.8, Solid: 1.0, Legendary: 1.4 },
  // Bombed is a fraction of *fans*; the others are fractions of *turnout*.
  FAN_DELTA:  { Bombed: -0.10, Meh: 0.05, Solid: 0.15, Legendary: 0.30 },
  BUZZ_DELTA: { Bombed: -0.2, Meh: 0, Solid: 0.1, Legendary: 0.25 },
  FUEL_MILESTONES: [25, 50, 75],   // % — each posts to the feed once

  // rendering (lower these on weak GPUs: ?SHADOWS=false&PIXEL_RATIO_MAX=1)
  SHADOWS: true, PIXEL_RATIO_MAX: 2,

  SEED: null,   // null = random; set (or ?seed=123) for reproducible runs
};

// ---- URL overrides --------------------------------------------------------
// Only keys that already exist and hold a number/boolean are accepted, so a
// typo can't silently add junk. ?seed= is accepted as an alias for SEED.
(function applyUrlOverrides() {
  let params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { return; }
  TN.CONFIG_OVERRIDES = {};
  for (const [rawKey, rawVal] of params) {
    const key = rawKey === 'seed' ? 'SEED' : rawKey;
    if (!(key in TN.CONFIG)) continue;
    const cur = TN.CONFIG[key];
    if (key === 'SEED' || typeof cur === 'number') {
      const n = Number(rawVal);
      if (rawVal !== '' && Number.isFinite(n)) { TN.CONFIG[key] = n; TN.CONFIG_OVERRIDES[key] = n; }
    } else if (typeof cur === 'boolean') {
      const v = rawVal === '1' || rawVal.toLowerCase() === 'true';
      TN.CONFIG[key] = v; TN.CONFIG_OVERRIDES[key] = v;
    }
  }
})();

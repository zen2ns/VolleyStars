// =====================================================================
//  VolleyStars rules: all the math for serves, passes, sets, spikes,
//  blocks, combos, abilities and the CPU's brain. Tweak CONFIG to balance.
// =====================================================================

const CONFIG = {
  pointsToWin: 15,          // first to this many points...
  winBy: 2,                 // ...and must lead by this many
  teamSize: 6,
  errorBelow: 10,           // a ball quality under this is an error (shank / bad set)
  receiveBase: 54,          // higher = everyone digs more
  // A dug spike still shakes the team that dug it, for the rest of that possession:
  // level 1 for any spike, 2 for a solid one, 3 for a big one. Their set and their counter-spike suffer.
  shake: { shaky: 75, rocked: 105, setLoss: [0, 8, 12, 18], spikeMult: [1, 0.96, 0.94, 0.9], outAdd: [0, 0.045, 0.065, 0.1],
    words: ["", "A bit shaky", "Shaky!", "Rocked!"] },
  spikeDigBonus: 3,         // extra dig quality against spikes (so rallies go back and forth)
  aceRelief: 12,            // each ace in a row makes the next serve easier to pass: +12, +36, +84 ... quality

  classBonus: 1.15,         // doing your class's job
  classPenalty: 0.82,       // receiving / setting without that class
  backdraft: 0.9,
  nightVision: 75,          // Batrix: his sets treat any pass worse than this as this good
  nightfall: 0.55,
  twilight: 0.78,           // Nibbat's Twilight: half of Nightfall's effect
  blackout: 15,             // Vampyrix's Blackout: passes and sets in the dark lose this much quality
  bloodsucker: 2,
  bloodsuckerMom: 2,        // Vampyrix: extra momentum per perfect set           // Vampyrix: ultimate charge drained from the other team per perfect set          // Batrix's Nightfall: the timing bar's green zone shrinks to this (CPU: timing skill x this)
  heavyShell: 0.6,          // Turtillery: blocks against him are this much weaker
  bombard: 1.5,             // Turtillery's charged Bombard shot: this much stronger, and unblockable           // Cindroar's Backdraft hit: between a setter's spike (0.82) and a full spike
  backRowSpikeMult: 0.75,   // spiking from the back row is weaker (but harder to block)
  backRowSetAdjust: -6,     // setting from the back row is a bit worse
  windedMult: 0.8,          // a spiker who spiked recently hits weaker
  blitzDig: 0.92,            // Skippet's Blitz Kick: diggers read the ball this much worse
  blitzPower: 1.08,          // ...and it hits this much harder
  ironFistsBack: 0.82,         // Punchimp: back-row spike power (everyone else: backRowSpikeMult)
  updraft: 1.1,              // Flarrow's Updraft Set: next spike power (and no back-row penalty)
  haymaker: { power: 1.25, block: 1.4 }, // Punchimp: a much stronger spike that's easier to block
  crystalLash: { power: 1.12, block: 0.55 }, // Amethrax: a stronger spike that whips around blockers
  rockShell: 1.2,           // Amethrax: digs spikes this much better
  razorEdge: 0.93,          // Obsiblade: diggers read its spikes this much worse
  shardStorm: 1.15,         // Obsiblade's Shard Storm: unblockable and this much stronger
  longNeck: 0.85,           // Ringraff: blockers facing its spikes
  tubeBounce: { power: 1.15, dig: 0.95 }, // Ringraff's Tube Bounce
  hauntedCoils: 6,          // Jackonda: set quality bonus
  hypnoticWings: 0.6,       // Papillon: the other team's block chance for the rally
  pigsFly: 0.12,            // Hamflap: chance any set is perfect
  nineLives: 0.15,          // Felimelon: chance to save each ball the team would shank
  bigSqueal: 3,             // Hamflap: momentum swing
  blubberBounce: { from: 70, per: 0.35 },  // Blubrus: dig bonus per point of spike power above 70
  glacialBlubber: { from: 60, per: 0.45 }, // Glacirus
  enGarde: 1.25,            // Squirk: block chance
  lanceCharge: 1.12,        // Squirk's Lance Charge: power (and nobody can cover it)
  risingVoltage: 0.5,       // Zappelope: chance your spike Shocks whoever digs it (blocks always Shock the spiker)
  littleSpark: 1.2,         // Finnip: power when he attacks on the 2nd touch
  gridBlock: {              // grid play (offline): blocks vs timing and back-row attacks
    mult: 0.55,             // an ordinary correct block (raw ~0.6) stops ~33% of ok swings
    strongFrom: 0.6, strongSlope: 0.75, strongSpan: 0.35, strongKeep: 0.8, // stronger than that: blocks more, and good timing helps less
    timing: { perfect: 0.3, good: 0.6, ok: 1, poor: 1.2, miss: 1.4 },
    backRow: 0.5,
  },
  quickHooves: { r0: 5, rmax: 10, cover: 0.12 }, // Zappelope: extra range diving for balls (aimed play) / cover chance (classic)
  wind: { hardCombo: 2, hardPower: 85, bigCombo: 4, bigPower: 110 }, // what counts as a tiring spike

  // Momentum: one shared tug-of-war meter per rally (-6 CPU ... +6 you).
  // Good touches swing it your way; every level on your side makes your spikes this much stronger.
  momentumMax: 6,
  comboPowerPerLevel: 0.07,
  adaptPerLevel: 0.08,      // "Adapting": each recent spike at a creature makes it dig this much better

  // Blocking: the defending team picks ONE front-row blocker (or none) before each spike.
  // A blocker guards its whole row: spikes aimed into that row are very likely blocked.
  blockBase: 0.68,           // head-on block chance for an average blocker vs an average spike: aim around blocks!
  blockPowerWeight: 0.8,    // how much spike power pushes through a block
  blockMin: 0.45, blockMax: 0.85, blockCap: 0.87, // limits on one blocker's chance
  blockNeighborRow: 0.15,   // how much of that chance carries to the row next door
  leapRow: 0.55,            // Drylion's Leaping Block: share of the chance it keeps on other rows
  thornWall: { block: 1.3, slow: 0.85 }, // Bramblet: blocker x1.3, a spike that gets past is 15% weaker
  noBlockDigBonus: 1.15,    // "No block": everyone stays back and digs better
  recoverCoverMult: 0.85,

  // Ultimates: good plays (momentum you gain) charge your meter; it stays between rallies
  ultMax: 11,
  ultimates: {
    nuclear:  { name: "Nuclear Spike", text: "One spike with crazy power. Use it when any of your spikers is about to spike." },
    comboStar:{ name: "Combo Star", text: "Doubles all the momentum your team gains for the rest of the rally." },
    fortress: { name: "Iron Fortress", text: "Your whole front row blocks with huge power for the rest of the rally. Attackers will have to free ball." },
  },
  // Extra ultimates found only in Roguelike runs (Training cards)
  rogueUltimates: {
    blizzard:    { name: "Blizzard",     text: "Chills the whole other team for 3 rallies: their spikes are 20% weaker." },
    toxicCloud:  { name: "Toxic Cloud",  text: "Poisons the whole other team for 3 rallies: they pass and dig worse." },
    secondWind:  { name: "Second Wind",  text: "Your whole team catches its breath: no more winded, every ability ready, statuses cured." },
    safetyNet:   { name: "Safety Net",   text: "This rally, the next ball your team would drop gets popped up instead (a weak, scrappy pass)." },
    fullThrottle:{ name: "Full Throttle",text: "Momentum swings all the way to your side, right now." },
  },

  // Explosions: only spikes at least this strong get a big explosion (tuned to ~1 every 3 rallies)
  boomPower: 100,
  epicLevel: 6,          // momentum level at which a spike gets the slow-motion windup...
  epicPower: 130,        // ...or a spike this powerful
  blockHoldMs: 900,      // how long blockers stay up after the ball goes by
  bounceSpikePower: 80,  // spikes this hard that aren't dug slam the floor and bounce away
  serveBouncePower: 80,  // hard serves this strong (with good/perfect timing) that aren't passed blast the floor and skim away
  // receivers diving to cover a neighbor: chance = (avg of DEF & PER - floor) / scale, capped
  coverStatFloor: 55, coverStatScale: 150, coverMax: 0.3, coverDiveMult: 0.92,
  // extra momentum for cleanly digging a hard spike (power >= first number: +1, >= second: +2)
  digMomentum: [60, 80],
  bigBoomPower: 120,
  comboPerfectPass: 75,     // pass/dig quality needed for a combo level
  comboPerfectSet: 80,      // set quality needed for a combo level

  // Timing bar results (spikes and hard serves)
  timing: {
    perfect: { power: 1.17, out: 0,    serveOut: 0,    combo: 2, label: "PERFECT!" }, // a perfect never goes out
    good:    { power: 1.08, out: 0,    serveOut: 0.06, combo: 1, label: "Good hit" },
    ok:      { power: 1.0,  out: 0.02, serveOut: 0.14, combo: 0, label: "Okay hit" },
    poor:    { power: 0.85, out: 0.10, serveOut: 0.35, combo: 0, label: "Mistimed" },
    miss:    { power: 0.7,  out: 0.25, serveOut: 0.6,  combo: 0, label: "Whiffed!" },
  },

  // CPU difficulty only changes how WELL the CPU plays, never the rules or its stats:
  //   smart  = how good its choices are (targets, passes, blocks, abilities), 0-1
  //   timing = how well it hits its spike/serve timing bar, 0-1
  difficulty: {
    // team = how likely the CPU is to pick each rank when building its team
    easy:   { smart: 0.1,  timing: 0.05, team: { D: 6, C: 3, B: 0.6, A: 0.1, S: 0 } },
    normal: { smart: 0.3,  timing: 0.25, team: { D: 1.5, C: 4, B: 3, A: 0.8, S: 0.3 } },
    hard:   { smart: 0.85, timing: 0.78, team: { D: 0.1, C: 0.8, B: 3, A: 6, S: 8 } },
  },
};

const Rules = {};
// Game dice. Offline this is Math.random; in an online match both players' browsers switch it to the
// same seeded generator, so every roll comes out identical on both screens. (AI choices use their own
// local randomness via AI.rand, so they never disturb the shared dice.)
Rules.random = Math.random;
Rules.seed = (seed) => {
  let s = seed >>> 0;
  Rules.rngState = () => s;
  Rules.setRngState = (v) => { s = v >>> 0; };
  Rules.random = () => { // mulberry32
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
Rules.unseed = () => { Rules.random = Math.random; Rules.rngState = () => 0; };
Rules.rngState = () => 0;
Rules.rand = (min, max) => min + Rules.random() * (max - min);
Rules.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
Rules.POSITIONS = [1, 2, 3, 4, 5, 6];
Rules.FRONT = [2, 3, 4];

// ---------- court geometry ----------
// Volleyball positions: 1 = back right (server), 2 = front right, 3 = front middle,
// 4 = front left, 5 = back left, 6 = back middle. "Right" is from the team's view
// facing the net, so the two sides mirror each other on screen.
// lane = screen row (0 top, 1 middle, 2 bottom). Lanes line up across the net.
const LAYOUT = {
  player: { 4: [0, true], 3: [1, true], 2: [2, true], 5: [0, false], 6: [1, false], 1: [2, false] },
  cpu:    { 2: [0, true], 3: [1, true], 4: [2, true], 1: [0, false], 6: [1, false], 5: [2, false] },
};
Rules.lane = (side, pos) => LAYOUT[side][pos][0];
Rules.isFront = (pos) => pos >= 2 && pos <= 4;
Rules.dist = (side, a, b) =>
  Math.abs(Rules.lane(side, a) - Rules.lane(side, b)) + (Rules.isFront(a) === Rules.isFront(b) ? 0 : 1);
Rules.otherSide = (side) => (side === "player" ? "cpu" : "player");

// Clockwise rotation: whoever is in 2 moves to 1, 1 moves to 6, and so on.
Rules.rotate = (team) => {
  const old = { ...team.at };
  Rules.POSITIONS.forEach((p) => { team.at[p] = old[(p % 6) + 1]; });
};

Rules.has = (c, cls) => c.classes.includes(cls);
// Poison / Burn / Chill / Shock a creature (Thick Hide is immune to all but Chill). Returns true if it stuck.
// src / srcC: the team and Star causing it (Roguelike powerups can make it last longer and set off other effects)
Rules.STATUSES = ["burn", "poison", "chill", "shock"];
Rules.afflict = (c, kind, rallies = 3, src = null, srcC = null) => {
  if (c.immune || (c.immuneTo && c.immuneTo.includes(kind))) return false; // Roguelike: Iron Will, Fireproof...
  if (c.passive.id === "thickHide" && kind !== "chill") return false;
  if (c.passive.id === "warmFeathers" && kind === "chill") return false; // Flarrow can't be Chilled
  if (src) rallies += Rules.rgAdd(src, srcC, "statusLen", { kind });
  if (c._team) rallies -= Rules.rgAdd(c._team, c, "resist", { kind });
  rallies = Math.max(1, rallies);
  const fresh = !(c[kind] > 0);
  c[kind] = Math.max(c[kind] || 0, rallies); // a shorter one never cuts a longer one short
  if (Rules.onAfflict) Rules.onAfflict(c, kind, src, srcC, fresh);
  return true;
};
Rules.isAfflicted = (c) => c.poison > 0 || c.burn > 0;
Rules.eff = (team, c, stat) => c[stat] * team.mult;

Rules.makeInstance = (base, lookIndex = 0) => ({
  ...base,
  classes: [...base.classes],
  img: base.looks[lookIndex] || base.looks[0],
  cooldown: 0,      // rallies until the active can be used again
  winded: 0,        // > 0 means it spiked recently and hits weaker
  spikes: 0,        // spikes this game (for Heating Up)
  read: 0,          // Adapting: goes up when spiked at, fades each rally
  poison: 0,        // Poisoned: rallies left of digging/passing worse
  burn: 0,          // Burned: same effect as poison, from lava abilities
  chill: 0,         // Chilled: spikes 20% weaker (ice abilities)
  shock: 0,         // Shocked: blocks much worse and its ability doesn't recharge (Roguelike powerups)
  recovering: false,// blocked and is getting back into position: can't play the next possession
});

Rules.makeTeam = (side, at, mult, ult = "nuclear") => ({ side, at, mult, buffs: {}, nineLivesUsed: false, ult, ultCharge: 0, blockerPos: null, aceStreak: 0, rg: [], streak: 0 });

// ---------- Roguelike powerups ----------
// team.rg holds team-wide effects (Training cards, Curses); c.rg holds one Star's own (Skills).
// Each effect: { h: hook name, v: value, when: { conditions }, per: "streak" (optional) }
// Hooks add up: a "spike" of 0.1 and another of 0.05 make spikes 15% stronger. With no effects
// everything here returns 0 (or x1), so Story, Free Play and Online play exactly as before.
function rgMatch(team, c, w, ctx) {
  if (!w) return true;
  if (w.tag && !(c && (c.tags || []).some((t) => w.tag.includes(t)))) return false;
  if (w.cls && !(c && c.classes.includes(w.cls))) return false;
  if (w.notCls && !(c && !c.classes.includes(w.notCls))) return false;
  if (w.back && (ctx.pos == null || Rules.isFront(ctx.pos))) return false;
  if (w.front && (ctx.pos == null || !Rules.isFront(ctx.pos))) return false;
  if (w.kind && !w.kind.includes(ctx.kind)) return false;
  if (w.type && ctx.type !== w.type) return false;
  if (w.behind && !team.behind) return false;
  if (w.clutch && !team.gamePoint) return false;
  if (w.dug && !(team.buffs && team.buffs.dug)) return false;
  if (w.first && c && c.spikes > 0) return false;
  const hasSt = (x, st) => !!x && (st === "any" ? Rules.STATUSES.some((k) => x[k] > 0) : x[st] > 0);
  if (w.foeSt && !hasSt(ctx.foe, w.foeSt)) return false;   // the Star on the other side has this status
  if (w.selfSt && !hasSt(c, w.selfSt)) return false;       // this Star has this status
  if (w.st && !(Array.isArray(w.st) ? w.st.includes(ctx.kind) : ctx.kind === w.st)) return false; // which status (procs)
  if (w.min && !(ctx.q >= w.min)) return false;            // pass / set quality at least this
  return true;
}
Rules.rgMatch = (team, c, w, ctx = {}) => rgMatch(team, c, w, ctx);
Rules.rgAdd = (team, c, h, ctx = {}) => {
  let sum = 0;
  const one = (list) => {
    if (!list || !list.length) return;
    for (const e of list) {
      if (e.h !== h || !rgMatch(team, c, e.when, ctx)) continue;
      sum += e.per === "streak" ? e.v * Math.min(e.cap || 6, team.streak || 0) : e.v;
    }
  };
  if (team) one(team.rg);
  if (c) one(c.rg);
  return sum;
};
Rules.rgMul = (team, c, h, ctx = {}) => Math.max(0.1, 1 + Rules.rgAdd(team, c, h, ctx));
Rules.ultMax = (team) => team.ultMax || CONFIG.ultMax;
Rules.clearRecovering = (team) => Rules.POSITIONS.forEach((p) => { team.at[p].recovering = false; });
// Who can play a ball aimed at pos? Recovering blockers can't; the nearest free teammate dives.
Rules.availablePos = (team, pos) => {
  if (!team.at[pos].recovering) return pos;
  let best = pos, bd = 99;
  Rules.POSITIONS.forEach((p) => {
    if (team.at[p].recovering) return;
    const d = Rules.dist(team.side, p, pos);
    if (d < bd) { bd = d; best = p; }
  });
  return best;
};

// End of every rally: tick down cooldowns and winded, clear rally buffs
Rules.endRally = (team) => {
  // Baboom's Sage Advice wears off: swapped Stars go back to their own spots
  (team.swaps || []).reverse().forEach(([a, b]) => { const t = team.at[a]; team.at[a] = team.at[b]; team.at[b] = t; });
  team.swaps = [];
  Rules.POSITIONS.forEach((p) => {
    const c = team.at[p];
    c.bombard = null; // Turtillery's charge is lost when the rally ends
    if (c.cooldown > 0 && !(c.shock > 0)) c.cooldown--; // Shocked: the ability doesn't recharge
    if (c.winded > 0) c.winded--;
    if (c.read > 0) c.read--;
    if (c.poison > 0) c.poison--;
    if (c.burn > 0) c.burn--;
    if (c.chill > 0) c.chill--;
    if (c.shock > 0) c.shock--;
    c.buffOn = false;
  });
  team.buffs = {};
  team.buffBy = {};
  team.lastSet = null;
  team.blockerPos = null;
  team.blockers = [];
  Rules.clearRecovering(team);
};

// ---------- abilities ----------
// When an active can be pressed. ctx = { holderPos, touch, canSpike, serve }
Rules.abilityReady = (team, pos, ctx) => {
  const c = team.at[pos];
  const holding = ctx.holderPos === pos && !ctx.serve;
  // Turtillery's Bombard: charge it any time in a rally; once the ball has come back to your side, fire it
  if (c.active.id === "bombard" && c.bombard) return c.bombard === "ready" && c.shock <= 0 && holding && !!ctx.canSpike;
  if (c.cooldown > 0 || c.shock > 0) return false;
  switch (c.active.id) {
    case "fireball":
    case "eruption":
    case "magmaSpit":
    case "venomSpike":
    case "groundPound":
    case "blitzKick":
    case "haymaker":
    case "crystalLash":
    case "lanceCharge":
    case "shardStorm":
    case "tubeBounce":
    case "shadowStrike": return holding && ctx.canSpike;
    case "bombard":      return !ctx.serve; // start charging
    case "nightfall":    return !!team.opp && !team.opp.buffs.nightfall; // Batrix: any time, once a rally
    case "blackout":     return !!team.opp && !team.opp.buffs.blackout;  // Vampyrix
    case "twilight":     return !!team.opp && !team.opp.buffs.twilight && !team.opp.buffs.nightfall; // Nibbat
    case "lanternSet":
    case "tripleLantern":
    case "joltSet":
    case "thunderSet":
    case "frostfireSet":
    case "undertowSet":
    case "updraftSet":
    case "blazeSet":
    case "setterDump":
    case "headbutt":
    case "tidalSet":     return holding && ctx.touch === 2;
    case "sneakySeed":   return holding && ctx.touch === 2;
    case "hornWall":     return Rules.isFront(pos) && !c.buffOn;
    case "thornWall":    return !team.buffs.thornWall;
    case "blazeHowl":    return !ctx.serve && !!team.opp && Rules.FRONT.some((p) => !(team.opp.at[p].burn > 0)); // any time on your turn
    case "sageAdvice":   return true; // any time you have a decision (even while they line up a spike)
    case "stampede":     return !team.buffs.stampede;
    case "cactusCover":  return !c.buffOn;
    case "leapBlock":    return Rules.isFront(pos) && !c.buffOn;
    case "greatWall":    return Rules.isFront(pos) && !c.buffOn;
    case "bubblePass":   return !c.buffOn;
    case "slipstream":   return !team.buffs.slipstream; // a team buff now: any time on your turn
    case "splashGuard":  return !c.buffOn;
    case "highTide":     return !team.buffs.highTide;
    case "coldSnap":     return !team.buffs.coldSnap;
    case "snowdrift":    return !c.buffOn;
    case "glacier":      return !team.buffs.glacier;
    case "hypnoticWings": return !team.buffs.hypnoticWings;
    case "iceFloe":      return !team.buffs.iceFloe;
    case "risingVoltage": return !team.buffs.risingVoltage;
    case "bigSqueal":    return true; // any time
    case "airHose":      return !ctx.serve && Rules.airHoseTarget(team) !== null; // someone needs a breather
  }
  return false;
};
Rules.BUFF_ABILITIES = ["hornWall", "thornWall", "stampede", "cactusCover", "leapBlock", "greatWall", "bubblePass", "slipstream", "splashGuard",
  "highTide", "coldSnap", "snowdrift", "glacier", "hypnoticWings", "iceFloe", "risingVoltage"];
// Abilities that belong to the Star that used them (its own block, row or pass): every copy on a team
// can use its own in the same rally. All other buff abilities help the whole team and work once per rally.
Rules.PERSONAL_BUFFS = ["hornWall", "leapBlock", "greatWall", "cactusCover", "bubblePass", "splashGuard", "snowdrift"];
const STEADY = ["steadyHooves", "frillyFins"];

// Splash Guard: the next spike into Frillet's row loses 25% power (returns the new power)
Rules.splashGuard = (team, pos, power) => {
  const f = Rules.POSITIONS.find((p) => team.at[p].active.id === "splashGuard" && team.at[p].buffOn && Rules.lane(team.side, p) === Rules.lane(team.side, pos));
  if (!f) return null;
  team.at[f].buffOn = false; // each Frillet guards its own row, once
  return power * 0.75;
};

// Cactus Cover: a spike aimed at a teammate next to Desacti gets dug by Desacti instead
Rules.coverPos = (team, pos, kind) => {
  if (kind !== "spike") return pos;
  const d = Rules.POSITIONS.find((p) => team.at[p].active.id === "cactusCover" && team.at[p].buffOn && p !== pos && Rules.dist(team.side, p, pos) === 1);
  return d || pos;
};
// Every receiver can dive to cover a spike aimed at a teammate next to it.
// Better receivers (higher DEF and PER) cover more often; only covers if it would dig better.
Rules.autoCoverInfo = (team, pos, kind) => {
  if (kind !== "spike") return null;
  const tSkill = receiveSkill(team, pos, kind).skill;
  let best = null;
  Rules.POSITIONS.forEach((p) => {
    const c = team.at[p];
    const hooves = c.passive.id === "quickHooves";
    if (p === pos || c.recovering || !(Rules.has(c, "receiver") || hooves) || Rules.dist(team.side, p, pos) !== 1) return;
    const skill = receiveSkill(team, p, kind).skill * CONFIG.coverDiveMult;
    if (skill <= tSkill) return;
    const avg = (Rules.eff(team, c, "def") + Rules.eff(team, c, "per")) / 2;
    let chance = Rules.clamp((avg - CONFIG.coverStatFloor) / CONFIG.coverStatScale, 0, CONFIG.coverMax);
    if (c.passive.id === "lightningReflexes") chance = Math.min(0.5, Math.max(chance, 0.06) * 2);
    if (hooves) chance = Math.max(chance, CONFIG.quickHooves.cover);
    if (chance > 0 && (!best || chance > best.chance)) best = { pos: p, chance };
  });
  return best;
};
Rules.autoCover = (team, pos, kind) => {
  const b = Rules.autoCoverInfo(team, pos, kind);
  return b && Rules.random() < b.chance ? b.pos : null;
};

// Receiver abilities used right after digging a spike upgrade that dig on the spot.
// personal: only the Star holding the ball can do it; team-wide ones work from anyone.
Rules.DIG_BOOST = {
  bubblePass: { personal: true, q: (q) => Math.max(85, q + 25) },
  highTide: { personal: false, q: (q) => q + 12 },
  stampede: { personal: false, q: (q) => q + 12 },
  jumpstart: { personal: true, q: (q) => q + 10 },   // Zaplet
  deepFreeze: { personal: true, q: () => 100 },     // Glacirus: a perfect dig (and the spiker gets Chilled: see game.js)
  overcharge: { personal: true, q: (q) => q + 18 },  // Zigazolt: also slows the next spike's timing bar
};
Rules.digBoostReady = (team, pos, ctx) => {
  if (!ctx || !ctx.justDug || ctx.touch !== 1) return false;
  const c = team.at[pos];
  const b = Rules.DIG_BOOST[c.active.id];
  return !!b && c.cooldown <= 0 && !(c.shock > 0) && !team.buffs[c.active.id] && (!b.personal || ctx.holderPos === pos);
};
// Applies the ability and returns the upgraded dig quality
Rules.digBoost = (team, pos, q) => {
  const c = team.at[pos];
  const nq = Rules.clamp(Rules.DIG_BOOST[c.active.id].q(q), 0, 100);
  c.cooldown = Rules.cooldownFor(team, c);
  team.buffs[c.active.id] = true;
  return Math.max(q, nq);
};
// some abilities set a longer wait; Roguelike skills can shorten it (never below 1 rally)
Rules.cooldownFor = (team, c) => Math.max(1, (c.active.cooldown || ABILITY_COOLDOWN) + Rules.rgAdd(team, c, "cooldown"));
// Divot's Air Hose: fresh air for the teammate who needs it most (clears winded and every status)
Rules.airNeed = (c) => (c.winded > 0 ? 3 : 0) + (c.shock > 0 ? 2 : 0) + (c.burn > 0 || c.poison > 0 ? 2 : 0) + (c.chill > 0 ? 1 : 0);
Rules.airHoseTarget = (team) => {
  let best = null, bn = 0;
  Rules.POSITIONS.forEach((p) => { const n = Rules.airNeed(team.at[p]); if (n > bn) { bn = n; best = p; } });
  return best;
};
Rules.airHose = (c) => { c.winded = 0; c.burn = 0; c.poison = 0; c.chill = 0; c.shock = 0; };
Rules.useAbility = (team, pos, target = null) => {
  const c = team.at[pos];
  if (c.active.id === "bombard") { // Turtillery: the first use charges (and starts the cooldown), the second fires
    if (c.bombard === "ready") { c.bombard = null; return; } // each Turtillery keeps his own charge
    c.bombard = "charging";
  }
  c.cooldown = Rules.cooldownFor(team, c);
  if (Rules.PERSONAL_BUFFS.includes(c.active.id)) c.buffOn = true;
  else if (Rules.BUFF_ABILITIES.includes(c.active.id)) { team.buffs[c.active.id] = true; (team.buffBy = team.buffBy || {})[c.active.id] = pos; }
  if (c.active.id === "slipstream") team.buffs.slipBoost = true; // Aquivern: the next spike rides the current too
  if (c.active.id === "twilight" && team.opp) team.opp.buffs.twilight = true; // Nibbat: their half dims a little
  if (c.active.id === "nightfall" && team.opp) team.opp.buffs.nightfall = true; // Batrix: their half goes dark this rally
  if (c.active.id === "blackout" && team.opp) { team.opp.buffs.nightfall = true; team.opp.buffs.blackout = true; } // Vampyrix: pitch black
  if (c.active.id === "airHose") { const t = target != null && Rules.airNeed(team.at[target]) > 0 ? target : Rules.airHoseTarget(team); team.airHoseTo = t; if (t !== null) Rules.airHose(team.at[t]); } // Divot
  if (c.active.id === "blazeHowl" && team.opp) Rules.FRONT.forEach((p) => Rules.afflict(team.opp.at[p], "burn", 2, team, c)); // Cindroar
};

// ---------- serves ----------
// type "float": always goes in, but is easy to receive.
// type "hard": timing bar; strong, but can go out.
Rules.serve = (team, type, timing = "ok", geo = false) => {
  const s = team.at[1];
  const boost = Rules.rgMul(team, s, "serve", { pos: 1, type });
  if (type === "float") {
    return { power: (Rules.eff(team, s, "str") * 0.45 + 15 + Rules.rand(0, 10)) * boost };
  }
  const t = CONFIG.timing[timing];
  const outChance = timing === "perfect" ? 0 : (t.serveOut + (100 - Rules.eff(team, s, "ctrl")) * 0.001) * Rules.rgMul(team, s, "serveOut", { pos: 1, type }); // perfect never goes out
  if (!geo && Rules.random() < outChance) return { fault: true }; // aimed play: where it lands decides
  return { power: (Rules.eff(team, s, "str") * 0.85 + Rules.rand(0, 15)) * t.power * boost };
};
// Hard serves can only be aimed at the back row; floats can go anywhere
Rules.serveTargets = (type) => (type === "hard" ? [1, 5, 6] : Rules.POSITIONS);
Rules.servePowerEstimate = (team, type) => {
  const s = team.at[1];
  return (type === "float" ? Rules.eff(team, s, "str") * 0.45 + 20 : (Rules.eff(team, s, "str") * 0.85 + 7) * 1.1) * Rules.rgMul(team, s, "serve", { pos: 1, type });
};

// ---------- receiving ----------
function receiveSkill(team, pos, kind) {
  const c = team.at[pos];
  const stat = kind === "spike" ? "def" : "per";
  let skill = Rules.eff(team, c, stat) * 0.7 + Rules.eff(team, c, "ctrl") * 0.3;
  let rooted = false;
  if (c.passive.id === "rooted" && !Rules.isFront(pos) && kind === "spike") { skill *= 1.15; rooted = true; }
  if (c.passive.id === "rockShell" && kind === "spike") skill *= CONFIG.rockShell; // Amethrax's shell
  if (team.buffs.stampede) skill *= 1.15;
  if (team.buffs.highTide) skill *= 1.12;
  if (team.buffs.rattled) skill *= 0.85; // Rexlet's Ground Pound
  if (kind === "spike" && team.buffs.allBack) skill *= CONFIG.noBlockDigBonus;
  if (Rules.isAfflicted(c)) skill *= 0.72; // Poisoned or Burned
  if (c.passive.id === "slippery" && kind !== "spike") skill *= 1.1;
  const adapting = kind === "spike" && c.read > 0;
  if (adapting) skill *= 1 + CONFIG.adaptPerLevel * c.read;
  skill *= Rules.rgMul(team, c, "receive", { pos, kind, foe: rcvFoe });
  const cls = Rules.has(c, "receiver") ? CONFIG.classBonus : CONFIG.classPenalty;
  return { skill: skill * cls, spread: STEADY.includes(c.passive.id) ? 10 : 20, rooted, adapting };
}

// Receiving a ball from the other side. kind = "serve" | "spike" | "free".
// Spikes are dug with Defense; serves and free balls are read with Perception.
// aimMult < 1 means the ball was aimed somewhere awkward.
// After each ace in a row, the receiving team reads the next serve much better (doubles each time)
const aceRelief = (team, kind) => (kind === "serve" ? CONFIG.aceRelief * (2 ** (team.aceStreak || 0) - 1) : 0);
const extraDig = (kind) => (kind === "spike" ? CONFIG.spikeDigBonus : 0);
Rules.shakeLevel = (power, attacker) => {
  const S = CONFIG.shake;
  let lvl = power >= S.rocked ? 3 : power >= S.shaky ? 2 : 1;
  if (attacker && attacker.passive.id === "tremor") lvl = Math.min(3, lvl + 1);
  return lvl;
};
let rcvFoe = null; // who hit the ball being received (Roguelike powerups look at their statuses)
Rules.receive = (team, pos, power, kind, aimMult = 1, attacker = null, miss = false) => {
  rcvFoe = attacker;
  const r = receiveBall(team, pos, power, kind, aimMult, miss);
  rcvFoe = null;
  if (team.buffs.blackout && !r.error && !r.ability) { r.quality = Math.max(0, r.quality - CONFIG.blackout); (r.passives = r.passives || []).push("Blackout"); } // Vampyrix: digging blind
  // digging a spike (without an ability doing it perfectly) leaves the team shaken this possession
  team.buffs.shaken = kind === "spike" && !r.error && !r.ability ? Rules.shakeLevel(power, attacker) : 0;
  r.shaken = team.buffs.shaken;
  if (kind === "serve") team.aceStreak = r.error ? (team.aceStreak || 0) + 1 : 0;
  return r;
};
function receiveBall(team, pos, power, kind, aimMult, miss = false) {
  team.lastSet = null; // a new possession
  const c = team.at[pos];
  const passives = [];
  if (!miss && c.active.id === "bubblePass" && c.buffOn) {
    c.buffOn = false;
    return { quality: 92, ability: "Bubble Pass!", passives };
  }
  Rules.POSITIONS.forEach((p) => { if (team.at[p].bombard === "charging") team.at[p].bombard = "ready"; }); // Turtillery: the ball came back to his side
  if (!miss && kind === "tip" && c.passive.id === "anchored") return { quality: 80, ability: "Anchored!", passives }; // Divot never lets a tip drop
  const r = receiveSkill(team, pos, kind);
  if (kind === "spike") c.read = Math.min(3, c.read + 1); // reads the next one better
  if (r.adapting) passives.push("Adapting");
  if (c.poison > 0) passives.push("Poisoned…");
  if (c.burn > 0) passives.push("Burned…");
  if (c.passive.id === "slippery" && kind !== "spike") passives.push("Slippery");
  if (r.rooted) passives.push("Rooted");
  if (c.passive.id === "rockShell" && kind === "spike") passives.push("Rock Shell");
  if (STEADY.includes(c.passive.id)) passives.push(c.passive.name);
  const relief = aceRelief(team, kind);
  if (relief) passives.push("Reading the serve!");
  let quality = CONFIG.receiveBase + extraDig(kind) + relief + (r.skill * aimMult - power) + Rules.rand(-r.spread, r.spread);
  if (miss) quality = 0; // aimed play: nobody got there in time (saves below can still rescue it)
  if (c.passive.id === "hardHead" && kind !== "spike" && quality < 25) { quality = 25; passives.push("Hard Head"); }
  if (c.passive.id === "blubberBounce" && kind === "spike" && power > CONFIG.blubberBounce.from) { // Blubrus
    quality += (power - CONFIG.blubberBounce.from) * CONFIG.blubberBounce.per; passives.push("Blubber Bounce");
  }
  if (c.passive.id === "glacialBlubber" && kind === "spike" && power > CONFIG.glacialBlubber.from) { // Glacirus
    quality += (power - CONFIG.glacialBlubber.from) * CONFIG.glacialBlubber.per; passives.push("Glacial Blubber");
  }
  if (quality < CONFIG.errorBelow && team.buffs.iceFloe) { // saves the first shank this rally, then melts
    quality = CONFIG.errorBelow + 5; team.buffs.iceFloe = false; passives.push("Ice Floe!");
  }
  if (quality < CONFIG.errorBelow && team.buffs.safetyNet > 0) { // Safety Net (ultimate) / Safety Pad (item): one save each
    quality = CONFIG.errorBelow + 2; passives.push("Safety Net!"); // barely kept alive
    team.buffs.safetyNet--;
  }
  if (quality < CONFIG.errorBelow) {
    const save = Rules.rgAdd(team, c, "save", { pos, kind }); // Roguelike: Lucky Socks and friends
    if (save > 0 && Rules.random() < save) return { quality: 35, passives: [...passives, "Lucky save!"] };
    // Nine Lives: every Felimelon on the team has a chance to save it, every time
    const feliPos = Rules.POSITIONS.find((p) => team.at[p].passive.id === "nineLives" && Rules.random() < CONFIG.nineLives);
    if (feliPos) return { quality: 45, savedBy: feliPos, passives: ["Nine Lives!"] };
    return { quality: 0, error: true, passives };
  }
  return { quality: Rules.clamp(quality, 0, 100), passives };
};

// Chance that a ball of this power, aimed at pos, gets shanked (used for the red target glow)
Rules.shankChance = (team, pos, power, kind, aimMult = 1) => {
  pos = Rules.coverPos(team, pos, kind);
  if (team.at[pos].recovering) { pos = Rules.availablePos(team, pos); aimMult *= CONFIG.recoverCoverMult; }
  const one = (p, aim) => {
    const c = team.at[p];
    const r = receiveSkill(team, p, kind);
    const mean = CONFIG.receiveBase + extraDig(kind) + aceRelief(team, kind) + r.skill * aim - power;
    return Rules.clamp((CONFIG.errorBelow - mean + r.spread) / (2 * r.spread), 0, 1);
  };
  const base = one(pos, aimMult);
  const cov = Rules.autoCoverInfo(team, pos, kind);
  return cov ? (1 - cov.chance) * base + cov.chance * one(cov.pos, aimMult * CONFIG.coverDiveMult) : base;
};

function farPenalty(team, c, from, to) {
  if (c.passive.id === "longBody" || c.passive.id === "hauntedCoils") return 0;
  const d = Rules.dist(team.side, from, to);
  return Math.max(0, (d - 1) * 14 * (1 - Rules.eff(team, c, "str") / 130));
}

// Touch 1 -> 2: a bump to a teammate (usually the setter)
Rules.bump = (team, from, to, inQ) => {
  const c = team.at[from];
  if (c.active.id === "bubblePass" && c.buffOn) {
    c.buffOn = false;
    return { quality: 92, passives: ["Bubble Pass!"] };
  }
  const spread = STEADY.includes(c.passive.id) ? 5 : 10;
  const poisoned = Rules.isAfflicted(c) ? 12 : 0;
  const q = inQ * 0.55 + Rules.eff(team, c, "ctrl") * 0.45 - poisoned - farPenalty(team, c, from, to) + Rules.rgAdd(team, c, "bump", { pos: from }) + (team.buffs.slipstream ? 12 : 0) + Rules.rand(-spread, spread);
  return { quality: Rules.clamp(q, 0, 100), error: q < CONFIG.errorBelow, passives: spread === 5 ? [c.passive.name] : [] };
};

// Touch 2 -> 3: a set. Setters are much better at it.
Rules.set = (team, from, to, inQ, tidal = false, lantern = false, special = null) => {
  const c = team.at[from];
  if (c.passive.id === "conductor") team.buffs.conductor = true; // next spike +10%
  if (special === "thunderSet") { team.buffs.thunder = true; return { quality: 100, passives: [] }; }
  if (special === "joltSet") team.buffs.jolt = true;
  team.lastSet = c;
  if (special === "frostfireSet") { team.buffs.frostfire = true; return { quality: 100, passives: [] }; }
  // Flarrow: its sets thaw a Chilled spiker
  const thawed = c.passive.id === "warmFeathers" && team.at[to] && team.at[to].chill > 0;
  if (thawed) team.at[to].chill = 0;
  if (special === "updraftSet") { team.buffs.updraft = true; return { quality: 100, passives: thawed ? ["Warm Feathers"] : [] }; }
  if (special === "blazeSet") { team.buffs.blaze = true; return { quality: 95, passives: thawed ? ["Warm Feathers"] : [] }; } // Cindroar
  if (special === "undertowSet") team.buffs.undertow = true; // their block goes up late
  if (tidal) { team.buffs.tidal = true; return { quality: 100, passives: [] }; }
  if (special === "tripleLantern") { team.buffs.spooked = true; return { quality: 100, passives: [] }; } // Jackonda
  if (lantern) team.buffs.spooked = true; // the other team's blockers are too scared to block
  const passives = thawed ? ["Warm Feathers"] : [];
  if (c.passive.id === "longBody" && Rules.dist(team.side, from, to) > 1) passives.push("Long Body");
  const coils = c.passive.id === "hauntedCoils";
  const cls = Rules.has(c, "setter") ? CONFIG.classBonus : CONFIG.classPenalty;
  if (c.passive.id === "dimSight" && inQ < CONFIG.nightVision) { inQ += (CONFIG.nightVision - inQ) / 2; passives.push("Dim Sight"); } // Nibbat: bad passes hurt half as much
  if (c.passive.id === "nightVision" && inQ < CONFIG.nightVision) { inQ = CONFIG.nightVision; passives.push("Night Vision"); } // Batrix: bad passes don't hurt his sets
  let q = (inQ * 0.4 + Rules.eff(team, c, "ctrl") * 0.6) * cls - farPenalty(team, c, from, to);
  if (coils) q += CONFIG.hauntedCoils;
  if (!Rules.isFront(from)) {
    if (c.passive.id === "flowingSets") { q += 8; passives.push("Flowing Sets"); }
    else q += CONFIG.backRowSetAdjust;
  }
  if (c.passive.id === "tidePool" && team.buffs.dug) { q += 12; passives.push("Tide Pool"); }
  const sh = team.buffs.shaken || 0;
  if (sh) { q -= CONFIG.shake.setLoss[sh]; passives.push(CONFIG.shake.words[sh]); }
  q += Rules.rgAdd(team, c, "set", { pos: from });
  q += Rules.rand(-10, 10);
  if (c.passive.id === "pigsFly" && Rules.random() < CONFIG.pigsFly) { q = 100; passives.push("When Pigs Fly!"); } // Hamflap: pure luck
  if (c.passive.id === "softLanding" && q < CONFIG.errorBelow) { q = CONFIG.errorBelow; passives.push("Soft Landing"); } // never botches
  const chem = q >= 80 ? Rules.rgAdd(team, c, "chem", { pos: from }) : 0; // Roguelike: Perfect Chemistry
  if (chem > 0) { team.buffs.chem = chem; passives.push("Chemistry!"); }
  if (team.buffs.blackout) { q -= CONFIG.blackout; passives.push("Blackout"); } // Vampyrix: setting blind
  return { quality: Rules.clamp(q, 0, 100), error: q < CONFIG.errorBelow, passives };
};

// ---------- combos ----------
// How many combo levels a touch adds to the current chain
Rules.comboGain = (kind, quality) => {
  if (kind === "pass") return quality >= CONFIG.comboPerfectPass ? 1 : 0;
  if (kind === "set") return quality >= CONFIG.comboPerfectSet ? 1 : 0;
  return 0;
};

// ---------- spikes ----------
// How risky / rewarding is aiming at targetPos from fromPos?
// Corners and cross-court shots are harder to dig but easier to hit out.
Rules.aim = (atkSide, fromPos, defSide, targetPos) => {
  const sLane = Rules.lane(atkSide, fromPos);
  const tLane = Rules.lane(defSide, targetPos);
  const laneDiff = Math.abs(sLane - tLane);
  const deep = !Rules.isFront(targetPos);
  const edge = tLane !== 1;
  // Front row: harder to dig (but more likely to get blocked, see blockChances).
  // Back row: easier to dig, rarely blocked.
  return {
    sLane, tLane, line: laneDiff === 0, deep,
    risk: (deep ? 0.02 : 0) + (edge ? 0.02 : 0) + laneDiff * 0.015,
    aimMult: 1 - (deep ? -0.02 : 0.08) - (edge ? 0.03 : 0) - laneDiff * 0.025,
  };
};

// Spike power before randomness and timing. combo = combo level of this touch chain.
Rules.spikeBasePower = (atk, fromPos, inQ, combo, special) => {
  const c = atk.at[fromPos];
  let power = Rules.eff(atk, c, "str") * (0.6 + inQ / 250);
  if (atk.buffs.updraft) power *= Rules.isFront(fromPos) ? CONFIG.updraft : 1; // Updraft Set: stronger, and no back-row penalty
  else if (c.passive.id === "longReach") { /* Baboom: the staff reaches from anywhere, no back-row penalty */ }
  else if (!Rules.isFront(fromPos)) power *= Math.min(1, (c.passive.id === "ironFists" ? CONFIG.ironFistsBack : CONFIG.backRowSpikeMult) + Rules.rgAdd(atk, c, "backSpike", { pos: fromPos })); // Iron Fists: smaller back-row penalty
  if (c.winded > 0) power *= CONFIG.windedMult;
  // anyone can spike a set ball, but Setters and Receivers hit weaker (same penalty as playing any role off-class)
  // (a setter attacking its own touch, Setter Dump / Backdraft, hits at full strength)
  const dumping = special === "setterDump" || special === "dump" || !!atk.buffs.dumping; // "dump": Backdraft, for previews
  if (!Rules.has(c, "spiker") && special !== "headbutt" && !dumping) power *= Math.min(1, CONFIG.classPenalty + Rules.rgAdd(atk, c, "offClass", { pos: fromPos }));
  if (dumping && c.passive.id === "littleSpark") power *= CONFIG.littleSpark; // Finnip
  if (dumping && special !== "setterDump" && c.passive.id === "backdraft") power *= CONFIG.backdraft; // Cindroar: strong, but not a full spike
  if (special === "fireball") power *= 1.35;
  if (special === "venomSpike" || special === "magmaSpit") power *= 1.1;
  if (special === "eruption") power *= 1.6;
  if (special === "groundPound") power *= 1.3;
  if (special === "blitzKick") power *= CONFIG.blitzPower;
  if (special === "crystalLash") power *= CONFIG.crystalLash.power;
  if (special === "shardStorm") power *= CONFIG.shardStorm;
  if (special === "lanceCharge") power *= CONFIG.lanceCharge;
  if (special === "bombard") power *= CONFIG.bombard;
  if (special === "tubeBounce") power *= CONFIG.tubeBounce.power;
  if (special === "haymaker") power *= CONFIG.haymaker.power; // Skippet: a little stronger, and harder to dig (CONFIG.blitzDig)
  if (atk.buffs.slipBoost) power *= 1.25; // Aquivern's Slipstream
  if (c.passive.id === "kindling" && combo > 0) power *= 1.1;
  if (c.chill > 0) power *= 0.8;               // Chilled
  if (atk.buffs.jolt) power *= 1.15;           // Jolt Set
  if (atk.buffs.thunder) power *= 1.25;        // Thunder Set
  if (atk.buffs.conductor) power *= 1.1;       // Thundroak's Conductor
  if (special === "headbutt") power *= 0.95;
  if (atk.nuke) power *= 1.8; // Nuclear Spike
  if (atk.buffs.tidal) power *= 1.15;
  if (c.passive.id === "heatingUp") power *= 1 + Math.min(0.2, 0.02 * c.spikes);
  power *= 1 + CONFIG.comboPowerPerLevel * (1 + Rules.rgAdd(atk, c, "combo", { pos: fromPos })) * combo;
  power *= CONFIG.shake.spikeMult[atk.buffs.shaken || 0]; // still shaky from digging their spike
  power *= Rules.rgMul(atk, c, "spike", { pos: fromPos }); // Roguelike skills and training
  if (atk.buffs.chem) power *= 1 + atk.buffs.chem;
  return power;
};

// Block chance for each blocking creature. A blocker guards its whole ROW (lane):
// spiking straight into that row (at the blocker or the receiver behind it) is very
// likely to get blocked; the next row over has a small chance; the far row none.
Rules.blockersOf = (def) => (def.buffs.fortress ? Rules.FRONT : def.blockers && def.blockers.length ? def.blockers : def.blockerPos ? [def.blockerPos] : []);
// geo (aimed play): { crossY: where the ball crosses the net, front: lands in the front zone }
Rules.gridMode = false; // offline grid play: a block covers the path from the hitter to the target (set by the game)
Rules.blockChances = (atk, fromPos, def, targetPos, power, geo = null) => {
  if (atk.buffs.spooked) return []; // Jack-o'-Lantern: unblockable
  if (!geo && Rules.gridMode) {
    // the ball crosses the net between the hitter's row and the target's row: block the HITTER, not just a row
    geo = { crossY: Rules.crossY(Rules.homeFeet(atk.side, fromPos), Rules.homeFeet(def.side, targetPos)), front: Rules.isFront(targetPos), grid: true };
  }
  const fortress = !!def.buffs.fortress;
  const list = Rules.blockersOf(def);
  if (!list.length) return []; // "No block"
  const spiker = atk.at[fromPos];
  const tLane = Rules.lane(def.side, targetPos);
  const out = [];
  Rules.FRONT.forEach((bp) => {
    if (!list.includes(bp)) return; // only the chosen blockers jump
    const b = def.at[bp];
    const gap = Math.abs(Rules.lane(def.side, bp) - tLane);
    const leap = gap > 0 && b.active.id === "leapBlock" && !!b.buffOn;
    const wall = b.active.id === "greatWall" && !!b.buffOn; // guards every row head-on
    const rgN = gap === 1 ? Rules.rgAdd(def, b, "neighborBlock", { pos: bp }) : 0;
    let weight;
    if (geo) {
      // how close the ball passes to this blocker's hands: full inside its row, fading across the line into the next
      // grid play: two or more blockers group up toward the hitter (closing the seam in front of it,
      // but leaving the far rows open for a cross-court shot)
      let by = 24 + 28 * Rules.lane(def.side, bp);
      if (geo.grid && list.length >= 2) {
        const hy = 24 + 28 * Rules.lane(atk.side, fromPos);
        by += Rules.clamp(hy - by, -GEO.groupShift, GEO.groupShift);
      }
      const dy = Math.abs(geo.crossY - by);
      weight = dy <= GEO.blockFull ? 1 : Math.max(0, 1 - (dy - GEO.blockFull) / GEO.blockFade);
      if (wall) weight = 1; else if (leap) weight = Math.max(weight, CONFIG.leapRow); else if (rgN) weight = Math.max(weight, Math.min(0.8, rgN));
      if (!geo.grid) weight *= GEO.blockMult; // (grid play scales the chance itself, below)
    } else weight = gap === 0 || wall ? 1 : leap ? CONFIG.leapRow : gap === 1 ? Math.min(0.8, CONFIG.blockNeighborRow + rgN) : 0;
    if (!weight) return;
    // blocking: Defense matters most, then Perception (reading the hitter), a little Strength
    const blockSkill = Rules.eff(def, b, "def") * 0.5 + Rules.eff(def, b, "per") * 0.35 + Rules.eff(def, b, "str") * 0.15;
    let chance = Rules.clamp(CONFIG.blockBase + (blockSkill - power * CONFIG.blockPowerWeight) * 0.006, CONFIG.blockMin, CONFIG.blockMax);
    if (b.passive.id === "ironShell") chance *= 1.2;
    if (b.passive.id === "fortified" || b.passive.id === "frozenWall") chance *= 1.4;
    if (b.passive.id === "hardHorns") chance *= 1.25;
    if (b.active.id === "hornWall" && b.buffOn) chance *= 1.35;
    if (b.passive.id === "enGarde") chance *= CONFIG.enGarde; // Squirk
    if (def.buffs.thornWall) chance *= CONFIG.thornWall.block; // Bramblet's vines back up whoever blocks
    if (spiker.passive.id === "menacing") chance *= 0.65;
    if (spiker.passive.id === "longNeck") chance *= CONFIG.longNeck;
    if (spiker.passive.id === "heavyShell") chance *= CONFIG.heavyShell; // Turtillery: the shell takes the hit
    if (!Rules.isFront(fromPos)) chance *= geo && geo.grid ? CONFIG.gridBlock.backRow : 0.8; // a back-row attack comes in deeper and higher
    chance *= Rules.rgMul(def, b, "block", { pos: bp, foe: spiker }) * Rules.rgMul(atk, spiker, "blockVs", { pos: fromPos });
    if (b.shock > 0) chance *= 0.5; // Shocked: can't get the hands up in time
    chance *= (geo ? geo.front : Rules.isFront(targetPos)) ? 1.1 : 0.9;
    if (geo && !geo.grid && !fortress && list.length > 1) chance *= 1 + GEO.stackBonus * (list.length - 1); // a double / triple block closes the gaps
    if (fortress) chance = Math.max(chance * 1.25, 0.55);
    if (atk.nuke) chance *= 0.5;
    if (atk.buffs.undertow) chance *= 0.5; // Lochlo's Undertow Set
    if (atk.buffs.hypnoticWings) chance *= CONFIG.hypnoticWings; // Papillon: blockers mesmerized
    // grid play: a well-timed swing hits through the block... unless it's a monster block (those still mostly hold)
    if (geo && geo.grid) {
      const G = CONFIG.gridBlock, raw = chance;
      // an ordinary block stops about a third of ok swings; a monster block (Fortress, buffed walls) a lot more
      const base = raw <= G.strongFrom ? raw * G.mult : G.strongFrom * G.mult + (raw - G.strongFrom) * G.strongSlope;
      const strong = Rules.clamp((raw - G.strongFrom) / G.strongSpan, 0, 1);
      const tm = G.timing[atk._timing || "ok"] ?? 1;
      chance = base * (tm < 1 ? tm + (1 - tm) * strong * G.strongKeep : tm);
    }
    out.push({ pos: bp, chance: Math.min(fortress ? 0.9 : CONFIG.blockCap, chance * weight), leap });
  });
  return out;
};

Rules.spikeOutChance = (atk, fromPos, inQ, aimRisk, timing) => {
  const c = atk.at[fromPos];
  return (0.01 + (100 - Rules.eff(atk, c, "ctrl")) * 0.001 + (100 - inQ) * 0.0008 + aimRisk + CONFIG.timing[timing].out
    + CONFIG.shake.outAdd[atk.buffs.shaken || 0]) // a shaken team sprays its counter more often
    * Rules.rgMul(atk, c, "spikeOut", { pos: fromPos });
};

// How long a spike leaves the spiker winded. Easy spikes (little combo, little power) cost
// nothing; a hard hit off a combo ball winds for this rally's end, a huge one through the next.
Rules.windFrom = (c, power, combo = 0, nuke = false) => {
  const W = CONFIG.wind;
  const light = c.passive.id === "lightFeet"; // Skippet kicks: even a huge spike only winds it briefly
  if (nuke || combo >= W.bigCombo || power >= W.bigPower) return light ? 1 : 2;
  if (combo >= W.hardCombo || power >= W.hardPower) return 1;
  return 0;
};

// Spike! timing = "perfect" | "good" | "ok" | "poor" | "miss"
// special = "fireball" | "shadowStrike" | null
// geo (aimed play): { land: tile nearest the landing spot, out: it landed out, crossY, front }
Rules.spike = (atk, fromPos, inQ, def, targetPos, timing, special, combo = 0, geo = null) => {
  const foePos = geo ? geo.land : targetPos;
  const c = atk.at[fromPos];
  const passives = [];
  if (c.passive.id === "heatingUp" && c.spikes > 0) passives.push("Heating Up");
  let power = Rules.spikeBasePower(atk, fromPos, inQ, combo, special) + Rules.rand(0, 12);
  power *= CONFIG.timing[timing].power;
  // Roguelike: spikes aimed at a Star with a status (Predator, Shatter...), and Counterpunch-style "next spike" boosts
  power *= Rules.rgMul(atk, c, "spikeVs", { pos: fromPos, foe: def.at[foePos] });
  if (atk.buffs.rgNext) { power *= 1 + atk.buffs.rgNext; atk.buffs.rgNext = 0; passives.push("Counterpunch!"); }
  // the defending team's ice
  let chillAttacker = false;
  if (def.buffs.coldSnap) { power *= 0.8; def.buffs.coldSnap = false; passives.push("Cold Snap!"); }
  if (def.buffs.glacier) { power *= 0.8; chillAttacker = true; passives.push("Glacier!"); }
  // Snowdrift: each Frostone covers its own row
  if (Rules.POSITIONS.some((p) => def.at[p].active.id === "snowdrift" && def.at[p].buffOn && Rules.lane(def.side, p) === Rules.lane(def.side, foePos))) {
    power *= 0.75; passives.push("Snowdrift!");
  }
  atk.buffs.jolt = false; atk.buffs.conductor = false; atk.buffs.overcharge = false; atk.buffs.updraft = false;
  const frostfire = !!atk.buffs.frostfire; atk.buffs.frostfire = false;
  const blaze = !!atk.buffs.blaze; atk.buffs.blaze = false; // Cindroar's Blaze Set: whoever touches this spike gets Burned
  atk.buffs.dumping = false;
  const setBy = atk.lastSet; atk.lastSet = null;
  if (special === "groundPound") { def.buffs.rattled = true; passives.push("Ground Pound!"); }
  atk.buffs.tidal = false;
  atk.buffs.slipBoost = false;
  c.spikes++;
  c.winded = Math.max(0, Rules.windFrom(c, power, combo, atk.nuke) + Rules.rgAdd(atk, c, "wind", { pos: fromPos })); // only big swings tire a spiker out
  atk.buffs.chem = 0;

  const a = geo ? { aimMult: 1, risk: 0 } : Rules.aim(atk.side, fromPos, def.side, targetPos); // aimed play: distance to the digger decides instead
  a.aimMult *= Rules.rgMul(atk, c, "pierce", { pos: fromPos }); // Roguelike: harder to dig
  const chillCh = Rules.rgAdd(atk, c, "chillHit", { pos: fromPos });
  const chillTarget = chillCh > 0 && Rules.random() < chillCh;
  if (special === "blitzKick") { a.aimMult *= CONFIG.blitzDig; passives.push("Blitz Kick!"); }
  if (c.passive.id === "razorEdge") a.aimMult *= CONFIG.razorEdge;
  if (special === "shardStorm") passives.push("Shard Storm!");
  if (special === "bombard") passives.push("BOMBARD!");
  if (special === "tubeBounce") { a.aimMult *= CONFIG.tubeBounce.dig; passives.push("Tube Bounce!"); }
  // a PERFECT on the timing bar never goes out
  if (geo ? geo.out : timing !== "perfect" && Rules.random() < Rules.spikeOutChance(atk, fromPos, inQ, a.risk, timing) * (atk.nuke ? 0.5 : 1)) {
    return { out: true, power, aimMult: a.aimMult, passives };
  }
  const spooked = !!atk.buffs.spooked;
  if (special !== "shadowStrike" && special !== "shardStorm" && special !== "bombard") { // these can't be blocked
    atk._timing = timing;
    const blocks = Rules.blockChances(atk, fromPos, def, targetPos, power, geo);
    atk._timing = null;
    if (special === "haymaker") blocks.forEach((b) => { b.chance = Math.min(0.95, b.chance * CONFIG.haymaker.block); });
    if (special === "crystalLash") { blocks.forEach((b) => { b.chance *= CONFIG.crystalLash.block; }); passives.push("Crystal Lash!"); }
    atk.buffs.spooked = false;
    if (blocks.length && c.passive.id === "menacing") passives.push("Menacing");
    atk.buffs.thunder = false;
    for (const b of blocks) {
      if (Rules.random() < b.chance) {
        const bpid = def.at[b.pos].passive.id;
        const bp = bpid === "ironShell" ? ["Iron Shell"] : bpid === "fortified" ? ["Fortified"] : bpid === "frozenWall" ? ["Frozen Wall"] : bpid === "hardHorns" ? ["Hard Horns"] : [];
        if (def.buffs.thornWall) bp.push("Thorn Wall");
        atk.buffs.undertow = false; def.buffs.rattled = false;
        return { blocked: true, blockerPos: b.pos, power, passives, blockerPassives: bp, chillAttacker: chillAttacker || bpid === "frozenWall", chillBlocker: frostfire, burnBlocker: blaze };
      }
    }
    // got past the block: Bramblet's thorns still slow it down
    if (blocks.length && def.buffs.thornWall) { power *= CONFIG.thornWall.slow; passives.push("Thorn Wall"); }
  }
  atk.buffs.spooked = false;
  if (spooked) passives.push("Blockers spooked!");
  atk.buffs.thunder = false; atk.buffs.undertow = false;
  return { power, aimMult: a.aimMult, passives, poison: special === "venomSpike", burn: special === "eruption" || special === "magmaSpit" || frostfire || blaze || c.passive.id === "searingSpikes",
    burnRallies: special === "eruption" || special === "magmaSpit" || frostfire ? 3 : 2, chillAttacker, setBy, chillTarget };
};

// Estimated chance a spike at targetPos wins the point (for the red target glow)
Rules.killChance = (atk, fromPos, inQ, def, targetPos, combo, special) => {
  const power = Rules.spikeBasePower(atk, fromPos, inQ, combo, special) * 1.1 + 6;
  const a = Rules.aim(atk.side, fromPos, def.side, targetPos);
  if (special === "blitzKick") a.aimMult *= CONFIG.blitzDig;
  if (atk.at[fromPos].passive.id === "razorEdge") a.aimMult *= CONFIG.razorEdge;
  if (special === "tubeBounce") a.aimMult *= CONFIG.tubeBounce.dig;
  a.aimMult *= Rules.rgMul(atk, atk.at[fromPos], "pierce", { pos: fromPos });
  const out = Rules.spikeOutChance(atk, fromPos, inQ, a.risk, "good");
  const blocks = special === "shadowStrike" || special === "shardStorm" || special === "bombard" ? [] : Rules.blockChances(atk, fromPos, def, targetPos, power);
  if (special === "haymaker") blocks.forEach((b) => { b.chance = Math.min(0.95, b.chance * CONFIG.haymaker.block); });
  if (special === "crystalLash") blocks.forEach((b) => { b.chance *= CONFIG.crystalLash.block; });
  const notBlocked = blocks.reduce((s, b) => s * (1 - b.chance), 1);
  return {
    kill: (1 - out) * notBlocked * Rules.shankChance(def, targetPos, power, "spike", a.aimMult),
    blocks,
    out,
  };
};

// Felimelon's Sneaky Seed: attack on the 2nd touch. Soft, but catches them off guard.
Rules.sneaky = (atk, fromPos, combo = 0) => {
  const c = atk.at[fromPos];
  if (Rules.random() < 0.03) return { out: true };
  return { power: (40 + Rules.eff(atk, c, "str") * 0.35 + Rules.rand(0, 10)) * (1 + CONFIG.comboPowerPerLevel * combo), aimMult: 0.75 };
};

// Free ball: a soft, easy-to-receive hit over the net.
Rules.freeBall = (team, pos) => {
  const c = team.at[pos];
  if (Rules.random() < 0.02 + (100 - Rules.eff(team, c, "ctrl")) * 0.0005) return { out: true };
  return { power: 25 + Rules.eff(team, c, "str") * 0.2 + Rules.rand(0, 10) };
};

// ---------- aimed play (offline): spikes, tips and serves aim at a SPOT and land somewhere in a circle ----------
// Court coordinates are % of the court (x across, y down); the court is twice as wide as it is tall,
// so distances use "units" where 1% of x counts double. A tile is about 43 x 28 units.
const GEO = {
  XS: { player: { back: 17.75, front: 39.25 }, cpu: { front: 60.75, back: 82.25 } },
  LANE_Y: [31, 59, 87],
  r0: 13, rmax: 34,          // anyone: no penalty inside r0, can dive out to rmax (units)
  rcvR0: 19, rcvRmax: 46,    // Receivers cover a lot more ground
  minF: 0.6, rcvMinF: 0.72,  // dig skill left at the very edge of the range
  homeKeep: 0.12,                  // shifting: how much of their usual spot the others keep while spreading out
  sep: 24,                         // Stars never stand closer than this to each other
  standY: [19, 91],                // feet stay in this band (the headroom above the court fits even tall Stars)
  blockFull: 11, blockFade: 18, stackBonus: 0.1,
  netGap: 1.2,               // a ball landing this close to the net hits the tape
  tipZone: 15,               // tips land within this far of the net (x %)
  tipReach: 12,              // a tip floats: everyone gets this much more range for it
  spikeDig: 0.81,            // spikes are hard to dig wherever they land
  blockMult: 0.75,           // aimed play: blocks a bit less sure (you can aim around them)
  gridBlockMult: 1,          // (grid play: see CONFIG.gridBlock)
  groupShift: 13,            // grid play: how far (y %) extra blockers slide toward the hitter
};
Rules.GEO = GEO;
Rules.homeFeet = (side, pos) => ({ x: GEO.XS[side][Rules.isFront(pos) ? "front" : "back"], y: GEO.LANE_Y[Rules.lane(side, pos)] });
Rules.standAt = (team, pos, home = false) => {
  const h = Rules.homeFeet(team.side, pos), o = !home && team.at[pos]._off;
  return o ? { x: h.x + o.x, y: h.y + o.y } : h;
};
Rules.half = (side) => (side === "player" ? { x0: 7, x1: 50, y0: 10, y1: 94 } : { x0: 50, x1: 93, y0: 10, y1: 94 });
Rules.gdist = (a, b) => Math.hypot((a.x - b.x) * 2, a.y - b.y);
// in = lands on that half (not past the lines, not into the net)
Rules.landsIn = (side, p) => {
  const h = Rules.half(side);
  const x0 = side === "player" ? h.x0 : h.x0 + GEO.netGap, x1 = side === "player" ? h.x1 - GEO.netGap : h.x1;
  return p.x >= x0 && p.x <= x1 && p.y >= h.y0 && p.y <= h.y1;
};
Rules.clampIn = (side, p, m = 1.5) => {
  const h = Rules.half(side);
  return { x: Rules.clamp(p.x, h.x0 + m + (side === "cpu" ? GEO.netGap : 0), h.x1 - m - (side === "player" ? GEO.netGap : 0)), y: Rules.clamp(p.y, h.y0 + m, h.y1 - m) };
};
// where a Star can STAND: feet low enough that the whole body stays on the court picture
// (a ball near the top line gets played overhead, a ball near the bottom line from just inside it)
Rules.clampStand = (side, p) => {
  const h = Rules.half(side);
  return { x: Rules.clamp(p.x, h.x0 + 3 + (side === "cpu" ? 2 : 0), h.x1 - 3 - (side === "player" ? 2 : 0)), y: Rules.clamp(p.y, GEO.standY[0], GEO.standY[1]) };
};
// tips land just behind the block; hard serves aim deep
Rules.aimZone = (side, kind) => {
  const h = Rules.half(side);
  if (kind === "tip") return side === "cpu" ? { ...h, x1: 50 + GEO.tipZone } : { ...h, x0: 50 - GEO.tipZone };
  if (kind === "hard") return side === "cpu" ? { ...h, x0: 71.5 } : { ...h, x1: 28.5 };
  return h;
};
Rules.clampZone = (side, kind, p) => {
  const z = Rules.aimZone(side, kind), m = 1.5;
  const net = (side === "cpu" ? z.x0 : z.x1) === 50;
  return { x: Rules.clamp(p.x, z.x0 + m + (side === "cpu" && net ? GEO.netGap : 0), z.x1 - m - (side === "player" && net ? GEO.netGap : 0)), y: Rules.clamp(p.y, z.y0 + m, z.y1 - m) };
};
// Accuracy circle radius (units). kind: "spike" | "tip" | "float" | "hard"
Rules.aimRadius = (team, pos, inQ, timing, kind) => {
  const c = team.at[pos];
  const ctrl = Rules.eff(team, c, "ctrl");
  const tf = { perfect: 0.45, good: 0.72, ok: 1, poor: 1.35, miss: 1.8 }[timing] || 1;
  let r;
  // Control matters a lot: a sharp Star puts it almost exactly where it aims
  if (kind === "tip") r = 8.5 - ctrl * 0.05;
  else if (kind === "float") r = 26 - ctrl * 0.17;
  else if (kind === "hard") r = (29 - ctrl * 0.19) * tf;
  else r = (31 - ctrl * 0.23 + (70 - (inQ ?? 70)) * 0.08) * tf;
  if (kind === "spike" || kind === "tip") r *= Rules.has(c, "spiker") ? 0.8 : 1.12; // Spikers are the accurate hitters
  r += [0, 2, 3, 5][team.buffs.shaken || 0];
  if (c.chill > 0) r *= 1.1;
  if (kind === "spike" || kind === "tip") r *= Rules.rgMul(team, c, "spikeOut", { pos }); // powerups that cut mistakes tighten the circle
  else r *= Rules.rgMul(team, c, "serveOut", { pos, type: kind === "float" ? "float" : "hard" });
  return Rules.clamp(r, 3, 34);
};
// a random spot in the circle (rnd: Rules.random for the real thing)
Rules.landPoint = (aim, r, rnd = Rules.random) => {
  const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
  return { x: aim.x + (Math.cos(a) * d) / 2, y: aim.y + Math.sin(a) * d };
};
// where a spike from the spiker to the landing spot crosses the net
Rules.crossY = (from, land) => {
  const t = Rules.clamp((50 - from.x) / ((land.x - from.x) || 0.001), 0, 1);
  return from.y + (land.y - from.y) * t;
};
Rules.laneOfY = (y) => Rules.clamp(Math.floor((y - 10) / 28), 0, 2);
Rules.posAt = (side, lane, front) => Rules.POSITIONS.find((p) => Rules.lane(side, p) === lane && Rules.isFront(p) === front);
Rules.nearestPos = (side, pt) => Rules.POSITIONS.reduce((b, p) => (Rules.gdist(Rules.homeFeet(side, p), pt) < Rules.gdist(Rules.homeFeet(side, b), pt) ? p : b), 1);
// everything a spike needs to know about a landing spot
Rules.geoSpike = (atkSide, fromPos, defSide, land) => {
  const cy = Rules.crossY(Rules.homeFeet(atkSide, fromPos), land);
  const front = Math.abs(land.x - 50) < 21.5;
  return { land: Rules.nearestPos(defSide, land), out: !Rules.landsIn(defSide, land), crossY: cy, front, cross: Rules.posAt(defSide, Rules.laneOfY(cy), true) };
};
// how far a Star can get to a ball
Rules.reachOf = (team, c, kind = "spike") => {
  const rcv = Rules.has(c, "receiver");
  const per = Rules.eff(team, c, "per");
  const slow = kind === "tip" ? GEO.tipReach : kind === "free" ? GEO.tipReach : 0; // soft balls hang in the air
  return {
    r0: (rcv ? GEO.rcvR0 : GEO.r0) + (per - 60) * 0.05 + slow * 0.5 + (c.passive.id === "quickHooves" ? CONFIG.quickHooves.r0 : 0),
    rmax: (rcv ? GEO.rcvRmax : GEO.rmax) + (per - 60) * 0.12 + (c.passive.id === "lightningReflexes" ? 6 : 0) + (c.passive.id === "quickHooves" ? CONFIG.quickHooves.rmax : 0) - (Rules.isAfflicted(c) ? 4 : 0) + slow,
    minF: rcv ? GEO.rcvMinF : GEO.minF,
  };
};
// Who can get to a ball landing at `land`, and how well? opts: { exclude: [pos], home: ignore their shift, noCover }
Rules.diggers = (team, land, kind, opts = {}) => {
  const out = [];
  Rules.POSITIONS.forEach((p) => {
    if ((opts.exclude || []).includes(p)) return;
    const c = team.at[p];
    const d = Rules.gdist(Rules.standAt(team, p, opts.home), land);
    const R = Rules.reachOf(team, c, kind);
    const rmax = opts.noCover ? R.r0 + 3 : R.rmax;
    if (d > rmax) return;
    let f = d <= R.r0 ? 1 : 1 - (1 - R.minF) * (d - R.r0) / Math.max(1, rmax - R.r0);
    if (kind === "spike") f *= GEO.spikeDig;
    // whoever gets there first plays it: closest for their range (so wide-ranging Receivers take more balls)
    out.push({ pos: p, d, f, far: d > R.r0, score: -d / rmax });
  });
  return out.sort((a, b) => b.score - a.score);
};
// chance the defense fails to keep this ball up (for the CPU's aim and the aim readout)
Rules.geoMissChance = (team, land, kind, power, aimMult, opts) => {
  const ds = Rules.diggers(team, land, kind, opts);
  if (!ds.length) return 1;
  const b = ds[0];
  const r = receiveSkill(team, b.pos, kind === "tip" ? "free" : kind);
  const mean = CONFIG.receiveBase + extraDig(kind) + aceRelief(team, kind) + r.skill * aimMult * b.f - power;
  return Rules.clamp((CONFIG.errorBelow - mean + r.spread) / (2 * r.spread), 0, 1);
};
// Shift your court toward a spot. The whole formation slides that way together (so it keeps its
// shape), the Stars nearest the spot lean in a little more, and nobody ends up on top of anyone.
const offFrom = (team, p, pt) => { const h = Rules.homeFeet(team.side, p); return { x: pt.x - h.x, y: pt.y - h.y }; };
// push apart any two Stars standing closer than GEO.sep (fixed ones don't move)
Rules.separate = (side, pts, fixed = []) => {
  const all = [...pts.map((q) => ({ q, move: true })), ...fixed.map((q) => ({ q, move: false }))];
  for (let it = 0; it < 8; it++) {
    let moved = false;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const A = all[i], B = all[j];
      if (!A.move && !B.move) continue;
      const vx = (B.q.x - A.q.x) * 2, vy = B.q.y - A.q.y, d = Math.hypot(vx, vy) || 0.01;
      if (d >= GEO.sep) continue;
      const push = GEO.sep - d, ux = vx / d, uy = vy / d;
      const ka = A.move ? (B.move ? 0.5 : 1) : 0, kb = B.move ? (A.move ? 0.5 : 1) : 0;
      A.q.x -= (ux * push * ka) / 2; A.q.y -= uy * push * ka;
      B.q.x += (ux * push * kb) / 2; B.q.y += uy * push * kb;
      moved = true;
    }
    all.forEach((o) => { if (o.move) Object.assign(o.q, Rules.clampStand(side, o.q)); });
    if (!moved) break;
  }
};
// Shift toward a read: the Star best placed to get to the spot goes there, and everyone else
// spreads out to cover the rest of the court around it (so you don't leave a big hole behind).
Rules.applyLean = (team, lean, exclude = [], kind = "spike") => {
  const ps = Rules.POSITIONS.filter((p) => !exclude.includes(p));
  if (!lean || !ps.length) { ps.forEach((p) => { team.at[p]._off = null; }); return; }
  const side = team.side, half = Rules.half(side);
  // who takes the spot: closest for their range (wide-ranging Receivers win ties)
  let taker = ps[0], best = Infinity;
  ps.forEach((p) => {
    const R = Rules.reachOf(team, team.at[p], kind);
    const sc = Rules.gdist(Rules.homeFeet(side, p), lean) / R.rmax;
    if (sc < best) { best = sc; taker = p; }
  });
  const pts = {};
  ps.forEach((p) => { pts[p] = { ...Rules.homeFeet(side, p) }; });
  const th = pts[taker], R = Rules.reachOf(team, team.at[taker], kind);
  const d = Rules.gdist(th, lean), go = Math.min(1, (R.rmax * 0.9) / Math.max(d, 0.01)); // can't run further than it could dive
  pts[taker] = Rules.clampStand(side, { x: th.x + (lean.x - th.x) * go, y: th.y + (lean.y - th.y) * go });
  Rules.separate(side, [pts[taker]], exclude.map((p) => Rules.standAt(team, p))); // not on top of a blocker
  // everyone else: spread over the court (a few rounds of "move to the middle of the patch you cover"),
  // keeping a little of their usual spot so the formation still looks like itself
  const others = ps.filter((p) => p !== taker);
  const grid = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) grid.push({ x: half.x0 + ((i + 0.5) * (half.x1 - half.x0)) / 12, y: half.y0 + ((j + 0.5) * (half.y1 - half.y0)) / 12 });
  for (let it = 0; it < 12; it++) {
    const acc = {}; others.forEach((p) => { acc[p] = { x: 0, y: 0, n: 0 }; });
    grid.forEach((g) => {
      let who = taker, bd = Rules.gdist(pts[taker], g);
      others.forEach((p) => { const dd = Rules.gdist(pts[p], g); if (dd < bd) { bd = dd; who = p; } });
      if (acc[who]) { acc[who].x += g.x; acc[who].y += g.y; acc[who].n++; }
    });
    others.forEach((p) => {
      const h = Rules.homeFeet(side, p), a = acc[p];
      if (!a.n) return;
      const cx = a.x / a.n, cy = a.y / a.n;
      pts[p] = { x: h.x * GEO.homeKeep + cx * (1 - GEO.homeKeep), y: h.y * GEO.homeKeep + cy * (1 - GEO.homeKeep) };
    });
  }
  const list = others.map((p) => pts[p]);
  Rules.separate(side, list, [pts[taker], ...exclude.map((p) => Rules.standAt(team, p))]);
  others.forEach((p, i) => { pts[p] = list[i]; });
  ps.forEach((p) => { team.at[p]._off = offFrom(team, p, pts[p]); });
  return taker;
};
// After a dig: everyone heads back to their spot, but makes room around the Star holding the ball
// (and drifts toward the gap it left behind)
Rules.settle = (team, keepPos) => {
  const keep = Rules.standAt(team, keepPos), gap = Rules.homeFeet(team.side, keepPos);
  const ps = Rules.POSITIONS.filter((p) => p !== keepPos);
  const pts = ps.map((p) => {
    const h = Rules.homeFeet(team.side, p);
    const close = Rules.gdist(h, keep) < GEO.sep;
    // a teammate whose spot the digger is standing on slides toward the digger's empty spot
    return close ? { x: h.x + (gap.x - h.x) * 0.35, y: h.y + (gap.y - h.y) * 0.35 } : { ...h };
  });
  Rules.separate(team.side, pts, [keep]);
  ps.forEach((p, i) => {
    const o = offFrom(team, p, pts[i]);
    team.at[p]._off = Math.abs(o.x) < 0.05 && Math.abs(o.y) < 0.05 ? null : o;
  });
};
// A soft tip over the block: no power, can't be blocked
Rules.tip = (atk, fromPos) => {
  const c = atk.at[fromPos];
  return { power: 16 + Rules.eff(atk, c, "str") * 0.1 + Rules.rand(0, 6) };
};

// ---------- CPU brain ----------
const AI = {};

AI.rand = (min, max) => min + Math.random() * (max - min); // local only: never the shared game dice
AI.randomPos = () => Rules.POSITIONS[Math.floor(Math.random() * 6)];

// Serve / free ball target: the weakest passer
AI.easyTarget = (def, smart, power = 50, options = Rules.POSITIONS) => {
  if (Math.random() > smart) return options[Math.floor(Math.random() * options.length)];
  let best = options[0], bestScore = -Infinity;
  options.forEach((p) => {
    const sc = Rules.shankChance(def, p, power, "serve") + AI.rand(0, 0.05);
    if (sc > bestScore) { bestScore = sc; best = p; }
  });
  return best;
};

AI.serveType = (smart) => (Math.random() < 0.25 + 0.45 * smart ? "hard" : "float");

// Spike target: the spot with the best chance to win the point
AI.spikeTarget = (atk, fromPos, inQ, def, smart, combo, special) => {
  if (Math.random() > smart) return AI.randomPos();
  let best = 1, bestScore = -Infinity;
  Rules.POSITIONS.forEach((p) => {
    const k = Rules.killChance(atk, fromPos, inQ, def, p, combo, special);
    const sc = k.kill - k.out * 0.5 + AI.rand(0, 0.04);
    if (sc > bestScore) { bestScore = sc; best = p; }
  });
  return best;
};

// How the CPU does on the timing bar. skill 0 = often mistimes, 1 = mostly perfect.
AI.timing = (skill) => {
  const r = Math.random();
  if (r < 0.03 + 0.3 * skill) return "perfect";
  if (r < 0.2 + 0.45 * skill) return "good";
  if (r < 0.72 + 0.18 * skill) return "ok";
  return r < 0.93 + 0.05 * skill ? "poor" : "miss";
};

// Pick a blocker before the other team spikes (or null = no block, everyone digs).
// The blocker guards its row, so the CPU protects the row with its shakiest digger.
AI.chooseBlocker = (def, atk, spikerPos, smart) => {
  if (def.buffs.fortress) return null;
  if (Math.random() > smart) return Math.random() < 0.3 ? null : Rules.FRONT[Math.floor(Math.random() * 3)];
  const power = atk.at[spikerPos].str * 0.9;
  let best = null, bestScore = 0.22; // if every row digs this well, stay back instead
  Rules.FRONT.forEach((bp) => {
    const lane = Rules.lane(def.side, bp);
    const rowRisk = Math.max(...Rules.POSITIONS.filter((p) => Rules.lane(def.side, p) === lane)
      .map((p) => Rules.shankChance(def, p, power, "spike")));
    const b = def.at[bp];
    let sc = rowRisk * (0.7 + (b.def * 0.5 + b.per * 0.35 + b.str * 0.15) / 150);
    if (b.passive.id === "ironShell" || (b.active.id === "hornWall" && b.buffOn)) sc *= 1.2;
    if (b.active.id === "leapBlock" && b.buffOn) sc *= 1.5;
    if (b.active.id === "greatWall" && b.buffOn) sc *= 3;
    if (b.passive.id === "enGarde") sc *= CONFIG.enGarde;
    if (b.passive.id === "fortified") sc *= 1.3;
    if (sc > bestScore) { bestScore = sc; best = bp; }
  });
  return best;
};

// Ultimate meter
// team.ult can be null (no ultimate unlocked yet): then the meter never charges
Rules.ultReady = (team) => !!team.ult && team.ultCharge >= Rules.ultMax(team);
Rules.chargeUlt = (team, n) => { if (n > 0 && team.ult) team.ultCharge = Math.min(Rules.ultMax(team), team.ultCharge + n); };
Rules.ultInfo = (id) => CONFIG.ultimates[id] || CONFIG.rogueUltimates[id] || { name: id, text: "" };
Rules.useUlt = (team) => {
  team.ultCharge = Math.floor(Rules.ultMax(team) * Math.min(0.9, Rules.rgAdd(team, null, "ultKeep"))); // Roguelike: keeps some charge
  if (team.ult === "comboStar") team.buffs.comboStar = true;
  if (team.ult === "fortress") { team.buffs.fortress = true; team.blockerPos = null; }
  // Roguelike ultimates (team.opp is the other team, set when the match starts)
  const opp = team.opp;
  if (team.ult === "blizzard" && opp) Rules.POSITIONS.forEach((p) => Rules.afflict(opp.at[p], "chill", 3));
  if (team.ult === "toxicCloud" && opp) Rules.POSITIONS.forEach((p) => Rules.afflict(opp.at[p], "poison", 3));
  if (team.ult === "secondWind") Rules.POSITIONS.forEach((p) => { const c = team.at[p]; c.winded = 0; c.cooldown = 0; c.poison = 0; c.burn = 0; c.chill = 0; c.shock = 0; });
  if (team.ult === "safetyNet") team.buffs.safetyNet = (team.buffs.safetyNet || 0) + 1;
};
// Ultimates you fire whenever it's your turn (everything except Nuclear Spike, which goes with a spike)
Rules.ANYTIME_ULTS = ["comboStar", "fortress", "blizzard", "toxicCloud", "secondWind", "safetyNet", "fullThrottle"];

// Use team-wide abilities at the start of a rally
AI.preRally = (team, receivingServe, smart) => {
  const used = [];
  Rules.POSITIONS.forEach((p) => {
    const c = team.at[p];
    if (!Rules.abilityReady(team, p, {})) return;
    const id = c.active.id;
    if (id === "hornWall" && Math.random() < smart * 0.7) used.push(p);
    if (id === "stampede" && receivingServe && Math.random() < smart * 0.6) used.push(p);
    if (id === "thornWall" && !receivingServe && Math.random() < smart * 0.6) used.push(p);
    if (id === "cactusCover" && !receivingServe && Math.random() < smart * 0.6) used.push(p);
    if (id === "leapBlock" && Math.random() < smart * 0.6) used.push(p);
    if (id === "greatWall" && !receivingServe && Math.random() < smart * 0.7) used.push(p);
    if (id === "bubblePass" && receivingServe && Math.random() < smart * 0.7) used.push(p);
    if (id === "slipstream" && Math.random() < smart * 0.6) used.push(p);
    if (id === "splashGuard" && !receivingServe && Math.random() < smart * 0.6) used.push(p);
    if (id === "highTide" && Math.random() < smart * 0.6) used.push(p);
    if (["coldSnap", "snowdrift", "glacier"].includes(id) && !receivingServe && Math.random() < smart * 0.6) used.push(p);
    if (id === "hypnoticWings" && Math.random() < smart * 0.6) used.push(p);
    if (id === "iceFloe" && Math.random() < smart * 0.6) used.push(p);
    if (id === "risingVoltage" && Math.random() < smart * 0.6) used.push(p);
    if (id === "blazeHowl" && Math.random() < smart * 0.55) used.push(p);
    if (id === "airHose" && Math.random() < smart * 0.8) used.push(p);
    if (id === "nightfall" && Math.random() < smart * 0.5) used.push(p);
    if (id === "blackout" && Math.random() < smart * 0.55) used.push(p);
    if (id === "twilight" && Math.random() < smart * 0.5) used.push(p);
    if (id === "sageAdvice" && team.opp && Math.random() < smart * 0.5) { // Baboom: mess up their formation
      const pair = AI.sageSwap(team.opp);
      if (pair) { Rules.useAbility(team, p); Rules.sageSwap(team.opp, pair[0], pair[1]); used.push(p); }
    }
    if (id === "bigSqueal" && Math.random() < smart * 0.5) used.push(p);
  });
  used.forEach((p) => Rules.useAbility(team, p));
  return used;
};

// Should the CPU start charging Turtillery's Bombard now? Returns his position or null.
AI.bombardCharge = (team, smart) => {
  const p = Rules.POSITIONS.find((q) => team.at[q].active.id === "bombard" && !team.at[q].bombard && Rules.abilityReady(team, q, { holderPos: null }));
  if (p == null || Math.random() > smart * 0.6) return null;
  return p;
};
// What does the CPU creature holding the ball do?
// Returns { type: "bump" | "set" | "spike" | "sneaky" | "free", target, special, timing }
AI.decide = (team, opp, holder, touch, inIsSet, inQ, combo, smart) => {
  const c = team.at[holder];
  const mates = Rules.POSITIONS.filter((p) => p !== holder && !team.at[p].recovering);
  const ctx = { holderPos: holder, touch, canSpike: inIsSet }; // any Star can spike a set ball

  // An Iron Fortress is up: a smart attacker free balls instead of spiking into it
  if (ctx.canSpike && opp.buffs.fortress && Math.random() < smart * 0.85) {
    return { type: "free", target: AI.easyTarget(opp, smart, 40) };
  }
  if (touch === 3 || ctx.canSpike) {
    if (ctx.canSpike) {
      let special = null;
      if (Rules.abilityReady(team, holder, ctx) && (c.bombard === "ready" || (c.active.id !== "bombard" && Math.random() < smart * 0.8))) special = c.active.id;
      return { type: "spike", target: AI.spikeTarget(team, holder, inQ, opp, smart, combo, special), special, timing: AI.timing(smart) };
    }
    return { type: "free", target: AI.easyTarget(opp, smart, 40) };
  }

  // Strategic early send-over: if every spiker is winded, don't waste a set on a tired
  // hitter. Send a free ball now and give them a rally to rest. (Smarter CPUs do this.)
  const spikersAll = mates.filter((p) => Rules.has(team.at[p], "spiker"));
  const strongOthers = mates.filter((p) => !Rules.has(team.at[p], "spiker") && team.at[p].str >= 70 && team.at[p].winded === 0);
  if (spikersAll.length && spikersAll.every((p) => team.at[p].winded > 0) && !strongOthers.length && Math.random() < smart) {
    return { type: "free", target: AI.easyTarget(opp, smart, 40) };
  }
  if (touch === 1) {
    if (!mates.length) return { type: "free", target: AI.easyTarget(opp, smart, 40) };
    if (Math.random() > smart) return { type: "bump", target: mates[Math.floor(Math.random() * mates.length)] };
    let best = mates[0], bestScore = -Infinity;
    mates.forEach((p) => {
      const m = team.at[p];
      const sc = m.ctrl + (Rules.has(m, "setter") ? 35 : 0) - Rules.dist(team.side, holder, p) * 6;
      if (sc > bestScore) { bestScore = sc; best = p; }
    });
    return { type: "bump", target: best };
  }

  // touch 2
  if (c.active.id === "setterDump" && Rules.abilityReady(team, holder, ctx) && Math.random() < 0.3 * smart) {
    return { type: "spike", target: AI.spikeTarget(team, holder, inQ, opp, smart, combo, "setterDump"), special: "setterDump", timing: AI.timing(smart) };
  }
  if (touch === 2 && c.passive.id === "backdraft" && inQ >= 55 && Math.random() < 0.25 * smart) { // Cindroar attacks his own set
    return { type: "spike", target: AI.spikeTarget(team, holder, inQ, opp, smart, combo, "dump"), dump: true, timing: AI.timing(smart) };
  }
  if (c.active.id === "headbutt" && Rules.abilityReady(team, holder, ctx) && Math.random() < 0.35 * smart) {
    return { type: "spike", target: AI.spikeTarget(team, holder, inQ, opp, smart, combo, "headbutt"), special: "headbutt", timing: AI.timing(smart) };
  }
  if (c.active.id === "sneakySeed" && Rules.abilityReady(team, holder, ctx) && Math.random() < 0.3 * smart) {
    return { type: "sneaky", target: AI.easyTarget(opp, smart, 60), special: "sneakySeed" };
  }
  // Who to set: mostly the Spikers, but any Star can spike a set ball (off-class hitters are weaker).
  // A strong Receiver or Setter is a real option now and then, and more so when the Spikers are tired.
  const spikers = mates.filter((p) => Rules.has(team.at[p], "spiker"));
  const hitters = mates.filter((p) => !team.at[p].winded || Rules.has(team.at[p], "spiker"));
  if (!hitters.length) return { type: "free", target: AI.easyTarget(opp, smart, 40) };
  let best = (spikers.length ? spikers : hitters)[Math.floor(Math.random() * (spikers.length || hitters.length))];
  // now and then (more when the Spikers are tired) the CPU surprises you with its best non-Spiker
  const others = hitters.filter((p) => !Rules.has(team.at[p], "spiker") && team.at[p].str >= 60);
  const tired = spikers.length && spikers.some((p) => team.at[p].winded > 0);
  const surprise = others.length && Math.random() < (spikers.length ? 0.08 + (tired ? 0.25 : 0) : 1);
  const pool = surprise ? others : (spikers.length ? spikers : hitters);
  if (Math.random() < smart || surprise) {
    let bestScore = -Infinity;
    pool.forEach((p) => {
      const m = team.at[p];
      // a block already waiting in that row (it went up while we were passing) makes that hitter a bad set
      const blk = Rules.blockersOf(opp).reduce((a, b) => a + (Rules.lane(opp.side, b) === Rules.lane(team.side, p) ? 30 : Math.abs(Rules.lane(opp.side, b) - Rules.lane(team.side, p)) === 1 ? 6 : 0), 0);
      const sc = m.str + m.ctrl * 0.5 + (Rules.isFront(p) ? 12 : 0) - (m.winded > 0 ? 25 : 0) + (m.bombard === "ready" ? 60 : 0)
        - Rules.dist(team.side, holder, p) * 5 - blk + AI.rand(-4, 4);
      if (sc > bestScore) { bestScore = sc; best = p; }
    });
  } else best = pool[Math.floor(Math.random() * pool.length)];
  const setAbility = ["tidalSet", "lanternSet", "joltSet", "thunderSet", "frostfireSet", "undertowSet", "updraftSet", "tripleLantern", "blazeSet"].includes(c.active.id) && Rules.abilityReady(team, holder, ctx) && Math.random() < smart;
  return { type: "set", target: best, special: setAbility ? c.active.id : null };
};

// ----- aimed play brain -----
// A fixed spread of sample spots inside a circle, for estimates (no dice)
const RING = [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55], [0.9, 0.35], [-0.9, -0.35], [0.35, -0.9], [-0.35, 0.9], [0.65, -0.65], [-0.65, 0.65]];
AI.ringPts = (aim, r) => RING.map(([a, b]) => ({ x: aim.x + (a * r) / 2, y: aim.y + b * r }));
// Expected result of aiming at `aim` (from the attacker's view: it sees the blockers, not the shift)
AI.evalAim = (atk, fromPos, inQ, def, aim, kind, combo, special) => {
  const r = Rules.aimRadius(atk, fromPos, inQ, "ok", kind);
  const pts = AI.ringPts(aim, r);
  const exclude = Rules.blockersOf(def);
  const power = kind === "tip" ? 22 : Rules.spikeBasePower(atk, fromPos, inQ, combo, special) * 1.05;
  let out = 0, blk = 0, win = 0;
  pts.forEach((pt) => {
    if (!Rules.landsIn(def.side, pt)) { out++; return; }
    let pb = 0;
    if (kind !== "tip" && special !== "shadowStrike" && special !== "shardStorm" && special !== "bombard") {
      const g = Rules.geoSpike(atk.side, fromPos, def.side, pt);
      pb = 1 - Rules.blockChances(atk, fromPos, def, g.cross, power, g).reduce((m, b) => m * (1 - b.chance), 1);
    }
    blk += pb;
    win += (1 - pb) * Rules.geoMissChance(def, pt, kind === "tip" ? "tip" : "spike", power, 1, { exclude, home: true });
  });
  const n = pts.length;
  return { out: out / n, block: blk / n, kill: win / n, score: (win - out - blk * 0.9) / n };
};
AI.gridPts = (side, kind) => {
  const z = Rules.aimZone(side, kind), pts = [];
  const nx = kind === "tip" ? 3 : 6, ny = 5;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    pts.push(Rules.clampZone(side, kind, { x: z.x0 + ((i + 0.5) * (z.x1 - z.x0)) / nx, y: z.y0 + ((j + 0.5) * (z.y1 - z.y0)) / ny }));
  }
  return pts;
};
// Where to spike (or tip). Returns { aim, tip }
AI.aimAttack = (atk, fromPos, inQ, def, smart, combo, special) => {
  const best = (kind) => {
    let b = null;
    AI.gridPts(def.side, kind).forEach((pt) => {
      const e = AI.evalAim(atk, fromPos, inQ, def, pt, kind, combo, special);
      const sc = e.score + AI.rand(0, 0.06);
      if (!b || sc > b.sc) b = { aim: pt, sc };
    });
    return b;
  };
  if (Math.random() > smart) { // a sloppier CPU just picks somewhere
    const z = Rules.aimZone(def.side, "spike");
    return { aim: Rules.clampZone(def.side, "spike", { x: AI.rand(z.x0 + 6, z.x1 - 6), y: AI.rand(z.y0 + 12, z.y1 - 12) }), tip: false }; // somewhere safe-ish
  }
  const s = best("spike");
  const canTip = !special; // abilities are spikes
  const t = canTip && Rules.blockersOf(def).length >= 1 ? best("tip") : null;
  // tips are a surprise: worth it against a big block, rarely otherwise
  const nb = Rules.blockersOf(def).length;
  if (t && t.sc > s.sc + (nb >= 2 ? 0 : 0.12) + AI.rand(-0.04, 0.12) && Math.random() < (nb >= 2 ? 0.8 : 0.45)) return { aim: t.aim, tip: true };
  return { aim: s.aim, tip: false };
};
// Where to serve
AI.aimServe = (atk, def, type, smart) => {
  const kind = type === "hard" ? "hard" : "float";
  if (Math.random() > smart) {
    const z = Rules.aimZone(def.side, kind);
    return Rules.clampZone(def.side, kind, { x: AI.rand(z.x0, z.x1), y: AI.rand(z.y0, z.y1) });
  }
  const power = Rules.servePowerEstimate(atk, type);
  const r = Rules.aimRadius(atk, 1, 70, "ok", kind);
  let b = null;
  AI.gridPts(def.side, kind).forEach((pt) => {
    const pts = AI.ringPts(pt, r);
    let sc = 0;
    pts.forEach((q) => {
      if (kind === "hard" && !Rules.landsIn(def.side, q)) sc -= 1;
      else sc += Rules.geoMissChance(def, kind === "hard" ? q : Rules.clampIn(def.side, q), "serve", power, 1, { home: true });
    });
    sc = sc / pts.length + AI.rand(0, 0.05);
    if (!b || sc > b.sc) b = { aim: pt, sc };
  });
  return b.aim;
};
// Blockers (any of the front three). Tips punish big blocks, so a CPU that's been tipped blocks less.
AI.blockersGeo = (def, atk, spikerPos, smart, tipRate = 0) => {
  if (def.buffs.fortress) return [...Rules.FRONT];
  const lane = Rules.lane(atk.side, spikerPos); // rows line up across the net
  const front = Rules.FRONT.slice().sort((a, b) => Math.abs(Rules.lane(def.side, a) - lane) - Math.abs(Rules.lane(def.side, b) - lane));
  if (Math.random() > smart) return front.slice(0, Math.floor(Math.random() * 3));
  const s = atk.at[spikerPos];
  const power = Rules.eff(atk, s, "str") * (Rules.isFront(spikerPos) ? 1 : CONFIG.backRowSpikeMult);
  let n = power >= 62 ? 1 : Math.random() < 0.5 ? 1 : 0;
  if (power >= 78 && Math.random() < 0.55) n = 2;
  if (power >= 95 && Math.random() < 0.3) n = 3;
  if (tipRate > 0.25 && n > 1 && Math.random() < smart) n--; // it's been tipped on: keep someone home
  const pick = front.slice(0, n);
  // a Star with a blocking ability always wants in
  Rules.FRONT.forEach((bp) => { const b = def.at[bp]; if (!pick.includes(bp) && ((b.active.id === "greatWall" && b.buffOn) || (b.active.id === "leapBlock" && b.buffOn)) && pick.length < 3) pick.push(bp); });
  return pick;
};
// Grid play: the block goes up while the other setter has the ball. Guess the hitter:
// the strong front-row Spikers, and whoever you've been setting lately.
AI.blockersGrid = (def, atk, setterPos, smart, hist = []) => {
  if (def.buffs.fortress) return [...Rules.FRONT];
  if (Math.random() > smart) return Rules.FRONT.filter(() => Math.random() < 0.3);
  const cands = Rules.POSITIONS.filter((p) => p !== setterPos).map((p) => {
    const c = atk.at[p];
    const recent = hist.slice(-4).filter((l) => l === Rules.lane(atk.side, p)).length;
    return { p, lane: Rules.lane(atk.side, p), sc: Rules.eff(atk, c, "str") + (Rules.has(c, "spiker") ? 25 : 0) + (Rules.isFront(p) ? 15 : -20) - (c.winded > 0 ? 25 : 0) + recent * 10 + AI.rand(-8, 8) };
  }).sort((a, b) => b.sc - a.sc);
  const lanes = [cands[0].lane];
  if (cands[1] && cands[1].lane !== cands[0].lane && cands[0].sc - cands[1].sc < 12 && Math.random() < 0.55) lanes.push(cands[1].lane); // two good hitters: cover both
  else if (cands[0].sc > 120 && Math.random() < 0.35) lanes.push(cands[0].lane === 1 ? (Math.random() < 0.5 ? 0 : 2) : 1); // a monster: double-block it
  const pick = Rules.FRONT.filter((bp) => lanes.includes(Rules.lane(def.side, bp)));
  Rules.FRONT.forEach((bp) => { const b = def.at[bp]; if (!pick.includes(bp) && ((b.active.id === "greatWall" && b.buffOn) || (b.active.id === "leapBlock" && b.buffOn))) pick.push(bp); });
  return pick;
};
// where a tip into a front-row tile lands: just over the net in that row
Rules.tipSpot = (side, pos) => { const h = Rules.homeFeet(side, pos); return { x: side === "cpu" ? 55 : 45, y: h.y }; };
// Divot's Anchored: a tip into his lane is always dug (if he isn't up blocking). Returns his position or null.
// Batrix's Nightfall / Nibbat's Twilight: how much a darkened team's timing shrinks
Rules.darkMult = (team) => (team.buffs.nightfall ? CONFIG.nightfall : team.buffs.twilight ? CONFIG.twilight : 1);
Rules.anchorFor = (def, tipPos, exclude = []) => Rules.POSITIONS.find((p) => def.at[p].passive.id === "anchored" && !exclude.includes(p) && Rules.lane(def.side, p) === Rules.lane(def.side, tipPos)) ?? null;
// Grid play: tip instead of spiking? Only into a spot nobody can reach (or nearly), mostly against big blocks.
AI.tipGrid = (atk, def, smart) => {
  const blk = Rules.blockersOf(def);
  if (!blk.length || Math.random() > smart) return null;
  let best = null;
  Rules.FRONT.forEach((t) => {
    const ds = Rules.diggers(def, Rules.tipSpot(def.side, t), "tip", { exclude: blk, home: true });
    const open = Rules.anchorFor(def, t, blk) !== null ? 0 : !ds.length ? 1 : ds[0].far ? 0.35 : 0;
    if (open && (!best || open > best.open)) best = { t, open };
  });
  if (!best) return null;
  return Math.random() < best.open * (blk.length >= 2 ? 0.85 : 0.4) ? best.t : null;
};

// Guess where the attack is going: smarter CPUs read your habits
AI.leanGuess = (def, hist, smart) => {
  const h = Rules.half(def.side);
  if (hist && hist.length && Math.random() < smart * 0.75) {
    const last = hist.slice(-3);
    const avg = { x: last.reduce((a, p) => a + p.x, 0) / last.length, y: last.reduce((a, p) => a + p.y, 0) / last.length };
    return Rules.clampIn(def.side, { x: avg.x + AI.rand(-4, 4), y: avg.y + AI.rand(-10, 10) });
  }
  if (Math.random() < 0.35) return null; // stay home
  return { x: AI.rand(h.x0 + 6, h.x1 - 6), y: AI.rand(h.y0 + 10, h.y1 - 10) };
};

// Baboom's Sage Advice: two of the other team's Stars swap spots until the rally ends (never the server spot)
Rules.sageSwap = (team, a, b) => {
  const t = team.at[a]; team.at[a] = team.at[b]; team.at[b] = t;
  (team.swaps = team.swaps || []).push([a, b]);
};
// CPU's pick: drag their best digger to the front row and push a weak digger into the back
AI.sageSwap = (team) => {
  const back = Rules.POSITIONS.filter((p) => !Rules.isFront(p) && p !== 1), front = Rules.FRONT;
  const dig = (p) => receiveSkill(team, p, "spike").skill;
  const b = back.slice().sort((x, y) => dig(y) - dig(x))[0];
  const f = front.slice().sort((x, y) => dig(x) - dig(y))[0];
  return b && f && dig(b) > dig(f) ? [b, f] : null;
};

// Build a CPU team of 6: spikers up front, passers in back
AI.buildTeam = (roster, weights = null) => {
  // pick 6 different creatures; with weights, better (or worse) ranks are more likely
  const pool = [...roster], pick = [];
  while (pick.length < CONFIG.teamSize && pool.length) {
    const w = pool.map((c) => (weights ? weights[c.rank] ?? 1 : 1) + 0.0001);
    let roll = Math.random() * w.reduce((a, b) => a + b, 0), k = 0;
    while (roll > w[k]) { roll -= w[k]; k++; }
    pick.push(pool.splice(k, 1)[0]);
  }
  pick.sort((a, b) => (Rules.has(b, "spiker") ? 1 : 0) - (Rules.has(a, "spiker") ? 1 : 0));
  const order = [4, 3, 2, 1, 6, 5];
  const at = {};
  pick.forEach((c, i) => { at[order[i]] = Rules.makeInstance(c, Math.floor(Math.random() * c.looks.length)); });
  return at;
};

// Let Node.js load this file for testing
Rules.receiveSkill = receiveSkill;
if (typeof module !== "undefined") module.exports = { CONFIG, Rules, AI };

// =====================================================================
//  Story cast: everyone who talks in scenes and during matches.
//
//  Portraits go in assets/portraits/<id>/<expression>.png
//    e.g. assets/portraits/gus/grumpy.png  (64x64, facing right, transparent)
//  Until a picture exists, a coloured placeholder is shown, so art can be
//  dropped in one file at a time with no code changes.
//
//  The player's portraits: assets/portraits/player_boy/<expression>.png and
//  player_girl/...  The blue shirt is repainted in the team colour from the
//  Locker Room (the exact blues are listed in js/dialogue.js, SHIRT).
//
//  voice: pitch of the talking blips (higher = squeakier).  side: where they stand.
//  exprs: the expressions that have art (the first is the default).
//  alias: extra words scenes can use, pointing at one of those pictures.
//  art: use another folder's pictures (e.g. one of the general coaches "coach01".."coach10").
//  shirt: repaint the blue shirt in this colour (their team colour).
// =====================================================================

const CAST = {
  // ----- main cast -----
  player:   { name: "{coach}",            title: "Coach",                   color: "#3d7be0", voice: 520, side: "left",  exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"] },
  gus:      { name: "Gus",                title: "Retired Coach",           color: "#8a6a44", voice: 150, side: "left",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { grumpy: "neutral", laughing: "happy", proud: "determined", shocked: "surprised", worried: "sad" } },
  sterling: { name: "Sterling",           title: "Sterling Goldcrest III",  color: "#e0b020", voice: 380, side: "right", exprs: ["smug", "shocked", "angry", "sad"] },
  penny:    { name: "Penny",              title: "Star League Reporter",    color: "#e05a8a", voice: 640, side: "right", exprs: ["neutral", "excited", "surprised"] },
  stranger: { name: "???",                title: "",                        color: "#4a2a6a", voice: 110, side: "right", exprs: ["neutral"] },

  // ----- Sunny Shores -----
  kai:      { name: "Kai",                title: "Sunny Shores Champion",   color: "#ff9a3a", voice: 300, side: "right", exprs: ["chill", "grin", "serious", "impressed"] },
  coral:    { name: "Coral",              title: "Kai's Little Sister",     color: "#ff7a5a", voice: 560, side: "right", art: "coach02", shirt: "#ff7a5a", exprs: ["determined"] },
  // (route coaches use the general coach pictures for now, shirts in their team colours)
  pip:      { name: "Pip",                title: "Rookie Coach",            color: "#3fb3e0", voice: 700, side: "right", art: "coach06", shirt: "#3fb3e0", exprs: ["determined"] },
  dale:     { name: "Dale",               title: "Strategy Enthusiast",     color: "#9a9a3a", voice: 260, side: "right", art: "coach09", shirt: "#9a9a3a", exprs: ["determined"] },
  sandy:    { name: "Sandy",              title: "Sandcastle Architect",    color: "#c9973f", voice: 480, side: "right", art: "coach08", shirt: "#c9973f", exprs: ["determined"] },
  mullet:   { name: "Cap'n Mullet",       title: "Old Fisherman",           color: "#2b6f96", voice: 170, side: "right", art: "coach05", shirt: "#2b6f96", exprs: ["determined"] },
  lou:      { name: "Lou",                title: "Lifeguard",               color: "#d93a3a", voice: 340, side: "right", art: "coach01", shirt: "#d93a3a", exprs: ["determined"] },
  brick:    { name: "Brick",              title: "Muscle Beach Regular",    color: "#c8612c", voice: 200, side: "right", art: "coach03", shirt: "#c8612c", exprs: ["determined"] },
};

const castOf = (id) => CAST[id] || { name: id, title: "", color: "#888", voice: 300, side: "right", exprs: ["neutral"] };

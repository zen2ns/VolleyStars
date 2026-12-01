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
  coral:    { name: "Coral",              title: "Kai's Little Sister",     color: "#ff6a78", voice: 560, side: "right", exprs: ["neutral", "smirk", "angry"] },
  pip:      { name: "Pip",                title: "Rookie Coach",            color: "#7ac8e8", voice: 700, side: "right", exprs: ["nervous", "happy", "crying"] },
  dale:     { name: "Dale",               title: "Strategy Enthusiast",     color: "#9a9a5a", voice: 260, side: "right", exprs: ["confident", "shocked", "thinking"] },
  sandy:    { name: "Sandy",              title: "Sandcastle Architect",    color: "#d8b060", voice: 480, side: "right", exprs: ["neutral", "proud", "upset"] },
  mullet:   { name: "Cap'n Mullet",       title: "Old Fisherman",           color: "#4a7a9a", voice: 170, side: "right", exprs: ["neutral", "laughing", "stern"] },
  lou:      { name: "Lou",                title: "Lifeguard",               color: "#e04040", voice: 340, side: "right", exprs: ["neutral", "whistle", "worried"] },
  brick:    { name: "Brick",              title: "Muscle Beach Regular",    color: "#c87a4a", voice: 200, side: "right", exprs: ["flex", "shocked", "crying"] },
};

const castOf = (id) => CAST[id] || { name: id, title: "", color: "#888", voice: 300, side: "right", exprs: ["neutral"] };

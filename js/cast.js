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
//  art: use another folder's pictures (e.g. one of the general coaches "coach01".."coach20").
//  shirt: repaint the blue shirt in this colour (their team colour).
//  silhouette: show the picture as a dark outline (mystery characters).
// =====================================================================

const CAST = {
  // ----- main cast -----
  player:   { name: "{coach}",            title: "Coach",                   color: "#3d7be0", voice: 520, side: "left",  exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { worried: "sad", excited: "happy", shocked: "surprised" } },
  gus:      { name: "Gus",                title: "Retired Coach",           color: "#8a6a44", voice: 150, side: "left",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { grumpy: "neutral", laughing: "happy", proud: "determined", shocked: "surprised", worried: "sad" } },
  sterling: { name: "Sterling",           title: "Sterling Goldcrest III",  color: "#e0b020", voice: 380, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { smug: "neutral", shocked: "surprised", worried: "sad", proud: "determined" } },
  penny:    { name: "Penny",              title: "Star League Reporter",    color: "#e05a8a", voice: 640, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { excited: "happy", shocked: "surprised", worried: "sad" } },
  stranger: { name: "???",                title: "",                        color: "#4a2a6a", voice: 110, side: "right", art: "coach13", silhouette: true, exprs: ["determined"] },

  // ----- Sunny Shores -----
  kai:      { name: "Kai",                title: "Sunny Shores Champion",   color: "#ff9a3a", voice: 300, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { chill: "neutral", grin: "happy", serious: "determined", impressed: "surprised", shocked: "surprised" } },
  coral:    { name: "Coral",              title: "Kai's Little Sister",     color: "#ff7a5a", voice: 560, side: "right", art: "coach02", shirt: "#ff7a5a", exprs: ["determined"] },
  // (route coaches use the general coach pictures for now, shirts in their team colours)
  pip:      { name: "Pip",                title: "Rookie Coach",            color: "#3fb3e0", voice: 700, side: "right", art: "coach06", shirt: "#3fb3e0", exprs: ["determined"] },
  dale:     { name: "Dale",               title: "Strategy Enthusiast",     color: "#9a9a3a", voice: 260, side: "right", art: "coach09", shirt: "#9a9a3a", exprs: ["determined"] },
  sandy:    { name: "Sandy",              title: "Sandcastle Architect",    color: "#c9973f", voice: 480, side: "right", art: "coach08", shirt: "#c9973f", exprs: ["determined"] },
  mullet:   { name: "Cap'n Mullet",       title: "Old Fisherman",           color: "#2b6f96", voice: 170, side: "right", art: "coach05", shirt: "#2b6f96", exprs: ["determined"] },
  lou:      { name: "Lou",                title: "Lifeguard",               color: "#d93a3a", voice: 340, side: "right", art: "coach01", shirt: "#d93a3a", exprs: ["determined"] },
  brick:    { name: "Brick",              title: "Muscle Beach Regular",    color: "#c8612c", voice: 200, side: "right", art: "coach03", shirt: "#c8612c", exprs: ["determined"] },

  // ----- Thornwood -----
  fern:     { name: "Fern",               title: "Thornwood Champion",      color: "#2a9a56", voice: 600, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { cheerful: "happy", stern: "angry", shocked: "surprised", proud: "determined", worried: "sad" } },
  hush:     { name: "Hush",               title: "Team Eclipse Agent",      color: "#5a2a8a", voice: 110, side: "right", art: "coach13", shirt: "#2a1846", exprs: ["determined"] },
  juniper:  { name: "Juniper",            title: "Junior Ranger",           color: "#5aa04a", voice: 660, side: "right", art: "coach14", shirt: "#5aa04a", exprs: ["determined"] },
  moss:     { name: "Moss",               title: "Hermit of Hollow Oak",    color: "#6a8a3a", voice: 130, side: "right", art: "coach17", shirt: "#6a8a3a", exprs: ["determined"] },
  hazel:    { name: "Hazel",              title: "Beetle Scientist",        color: "#7a4fd0", voice: 560, side: "right", art: "coach18", shirt: "#7a4fd0", exprs: ["determined"] },
  milo:     { name: "Milo",               title: "Moofle Fan Club President", color: "#e86aa0", voice: 720, side: "right", art: "coach12", shirt: "#e86aa0", exprs: ["determined"] },
  bruno:    { name: "Bruno",              title: "Lumberjack",              color: "#b03a2e", voice: 160, side: "right", art: "coach15", shirt: "#b03a2e", exprs: ["determined"] },
  willow:   { name: "Willow",             title: "Assistant Ranger",        color: "#3a7a5a", voice: 470, side: "right", art: "coach16", shirt: "#3a7a5a", exprs: ["determined"] },

  // ----- Gloom Marsh -----
  vesper:   { name: "Vesper",             title: "Gloom Marsh Champion",    color: "#b14dff", voice: 520, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { dramatic: "surprised", worried: "sad", proud: "determined" } },
  vex:      { name: "Vex",                title: "Coach of Team Eclipse",   color: "#7a3ad8", voice: 90,  side: "right", art: "coach19", silhouette: true, exprs: ["determined"] },
  murk:     { name: "Murk",               title: "Team Eclipse Agent",      color: "#5a2a8a", voice: 150, side: "right", art: "coach11", shirt: "#2a1846", exprs: ["determined"] },
  ferris:   { name: "Ferris",             title: "Marsh Ferryman",          color: "#4a6a7a", voice: 120, side: "right", art: "coach19", shirt: "#4a6a7a", exprs: ["determined"] },
  mirelle:  { name: "Madame Mirelle",     title: "Fortune Teller",          color: "#7a4ab0", voice: 430, side: "right", art: "coach04", shirt: "#7a4ab0", exprs: ["determined"] },
  gourd:    { name: "Granny Gourd",       title: "Pumpkin Patch Host",      color: "#e87a14", voice: 520, side: "right", art: "coach10", shirt: "#e87a14", exprs: ["determined"] },
  rowan:    { name: "Rowan",              title: "Campfire Storyteller",    color: "#d4692a", voice: 480, side: "right", art: "coach07", shirt: "#d4692a", exprs: ["determined"] },
  bartholomew: { name: "Bartholomew",     title: "Stage Manager & Butler",  color: "#6a5a7a", voice: 140, side: "right", art: "coach20", shirt: "#4a3a5a", exprs: ["determined"] },

  // ----- Frostwater Bay -----
  wren:     { name: "Captain Wren",       title: "Frostwater Bay Champion", color: "#2a8ad0", voice: 230, side: "right",
              exprs: ["neutral", "happy", "sad", "angry", "surprised", "determined"],
              alias: { grumpy: "neutral", proud: "determined", worried: "sad", shocked: "surprised" } },
  sleet:    { name: "Sleet",              title: "Team Eclipse Agent",      color: "#5a2a8a", voice: 170, side: "right", art: "coach12", shirt: "#2a1846", exprs: ["determined"] },
  marlo:    { name: "Marlo",              title: "Ice Fisher",              color: "#5a8aa8", voice: 140, side: "right", art: "coach05", shirt: "#5a8aa8", exprs: ["determined"] },
  rime:     { name: "Dr. Rime",           title: "Aquarium Scientist",      color: "#2a7ab0", voice: 470, side: "right", art: "coach16", shirt: "#2a7ab0", exprs: ["determined"] },
  twins:    { name: "Liv & Lars",         title: "The Glide Twins",         color: "#7ad0f0", voice: 640, side: "right", art: "coach01", shirt: "#7ad0f0", exprs: ["determined"] },
  olga:     { name: "Bosun Olga",         title: "First Mate of the Northstar", color: "#3a5a8a", voice: 200, side: "right", art: "coach15", shirt: "#3a5a8a", exprs: ["determined"] },
};

const castOf = (id) => CAST[id] || { name: id, title: "", color: "#888", voice: 300, side: "right", exprs: ["neutral"] };

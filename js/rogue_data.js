// =====================================================================
//  VolleyStars Roguelike: regions, powerup cards, items.
//
//  Card kinds:
//    skill    : a boost for ONE Star (each Star holds up to 3)
//    training : a team-wide perk, often for one kind of Star (Fire, Snake, Setters...)
//    curse    : a big team boost with a drawback (risk / reward)
//    item     : goes in your bag (5 max) and is used during a match on your turn.
//               "instant" items happen the moment you pick them.
//
//  fx: what the card does, read by js/rules.js (Rules.rgAdd). Each effect is
//    { h: hook, v: value, when: { conditions } }
//  Hooks (values add up across cards):
//    spike, receive, block, serve        x(1 + v) power / skill / chance
//    set, bump                           + v quality
//    serveOut, spikeOut                  x(1 + v) chance to go out (negative = safer)
//    pierce                              x(1 + v) how well the other team digs your spikes (negative = harder)
//    blockVs                             x(1 + v) the other team's block chance against this Star
//    backSpike / offClass                + v to the back-row / off-class spike multiplier (max 1 = no penalty)
//    cooldown, wind                      + v rallies (negative = shorter)
//    combo                               + v to how much momentum powers spikes
//    save                                chance a dropped ball is saved
//    chillHit                            chance a spike Chills whoever digs it
//    chem                                a set of 80+ makes the next spike (1 + v) stronger
//    momStart / momPass / momSet / momPerfect   momentum gained
//    pointUlt / aceUlt / blockUlt        ultimate charge gained
//    ultMax / ultKeep                    ultimate size (x(1+v)) / share kept after using it
//    neighborBlock                       how much the blocker covers the row next door
//    secondServe                         a missed hard serve becomes a float
//  Set up when the match starts (js/rogue.js):
//    stat (stat: "str"... + v), statAll (x(1 + v) every stat), addClass, immune
//  Conditions: tag: [...], cls, notCls, back, front, kind: [...], behind, clutch, dug, first
//  Team-count extras: perTag (v for each OTHER Star with that tag), perElement (v per element,
//    up to cap), mono (Stars sharing an element with at least this many teammates)
// =====================================================================

const ROGUE = {
  lives: 3, maxLives: 5, rerolls: 5, bagSize: 5, maxSkills: 3,
  // how often each rank shows up on a card (S is very rare)
  rankWeights: { D: 50, C: 28, B: 14.5, A: 6, S: 1.5 },
  // after a Mini-Boss or Boss: better odds
  bossRankWeights: { D: 22, C: 33, B: 27, A: 13, S: 5 },
  typeWeights: { skill: 42, training: 32, item: 20, curse: 5 }, // curses are rare (about 1 card in 20)
  rankOrder: ["D", "C", "B", "A", "S"],
  // points to win (always win by 2)
  points: { normal: 3, mini: 5, boss: 7 },
  // Star Tokens for each win
  tokens: (wave, kind) => (kind === "boss" ? 100 + wave * 5 : kind === "mini" ? 40 + wave * 3 : 10 + wave * 2),
  // Coins: run money for special stages (start with some, earn more every win)
  startCoins: 30,
  coins: (wave, kind) => (kind === "boss" ? 100 + wave * 3 : kind === "mini" ? 50 + wave * 2 : 20 + wave),
  cardPrice: { D: 30, C: 50, B: 80, A: 130, S: 220 },
  rankUpPrice: { C: 60, B: 100, A: 160, S: 260 },   // Training Hall: the price of the rank it rises TO
  rankUpStats: { C: 7, B: 6, A: 10, S: 14 },        // ...and how much every stat goes up
  starPrice: { D: 40, C: 70, B: 110, A: 170, S: 280 }, // Scout Camp
  shopReroll: 15, springPrice: 250,
};

// Special stages: two per region (one somewhere in stages 1-4, one in 6-9), picked at random
ROGUE.specials = {
  shop:     { name: "Traveling Shop",  icon: "cart", text: "Spend Coins on powerup cards." },
  training: { name: "Training Hall",   icon: "dumbbell", text: "Pay Coins to raise a Star's rank by one (up to S): every stat goes up." },
  forge:    { name: "The Forge",       icon: "hammer", text: "Pay Coins to upgrade a skill to its next rank." },
  refresh:  { name: "Refresh Station", icon: "shower", text: "Remove any skills you don't want, for free (frees up slots)." },
  purifier: { name: "Purifier",        icon: "sparkle", text: "Wash the drawback off one Curse: keep the good part." },
  gamble:   { name: "Gambling Den",    icon: "dice", text: "Trade a Star for a completely random one. It gets random skills of the same ranks as the ones you lose." },
  chaos:    { name: "Chaos Shrine",    icon: "chaos", text: "Reroll every Skill and Training card your team has into random ones of the same rank." },
  dojo:     { name: "Skill Dojo",      icon: "gi", text: "Move skills from one Star to another, for free." },
  chest:    { name: "Treasure Chest",  icon: "gift", text: "A free random card... but there's a 25% chance it's a Curse." },
  scout:    { name: "Scout Camp",      icon: "telescope", text: "Buy one of three Stars a rank above your team, trading one of yours." },
  spring:   { name: "Healing Spring",  icon: "fountain", text: "Pay a lot of Coins for +1 life." },
};

// ---------------- regions ----------------
// links: the regions you can travel to after beating this region's Boss
ROGUE.regions = [
  { id: "shores", name: "Sunny Shores", court: "beach", bossCourt: "sunset", bg: "beach", color: "#ffb347", tags: ["water", "beach"],
    mini: "lou", boss: "kai", links: ["thornwood", "marsh", "dunes", "candy"],
    teams: ["Tide Pool Tigers", "Sandcastle Crew", "Boardwalk Bandits", "Seashell Spikers", "Coral Kings", "Wave Chasers"], logos: ["wave", "sun", "fish"] },
  { id: "thornwood", name: "Thornwood", court: "grass", bossCourt: "forest", bg: "forest", color: "#4fbf6a", tags: ["forest", "plant", "bug", "beast"],
    mini: "bruno", boss: "fern", links: ["shores", "marsh", "candy", "caverns"],
    teams: ["Mossy Maulers", "Acorn Army", "Treetop Troop", "Bramble Bunch", "Fern Gully FC", "Root Rascals"], logos: ["leaf", "fox", "mushroom"] },
  { id: "marsh", name: "Gloom Marsh", court: "swamp", bossCourt: "swamp", bg: "marsh", color: "#b14dff", tags: ["spooky", "poison", "shadow", "plant"],
    mini: "rowan", boss: "vesper", links: ["thornwood", "frost", "caverns"],
    teams: ["Bog Boomers", "Will-o'-Wisps", "Lantern Lurkers", "Murk Monsters", "Toad Stool Troupe", "Midnight Croakers"], logos: ["moon", "skull", "pumpkin"] },
  { id: "frost", name: "Frostwater Bay", court: "ice", bossCourt: "ice", bg: "harbor", color: "#7ad8ff", tags: ["ice", "water"],
    mini: "olga", boss: "wren", links: ["shores", "summit", "marsh"],
    teams: ["Icebreakers", "Polar Pucks", "Harbor Seals", "Frostbite FC", "Snowdrift Squad", "Blizzard Bunch"], logos: ["snowflake", "fish", "wave"] },
  { id: "caverns", name: "Crystal Caverns", court: "cavern", bossCourt: "cavern", bg: "forest_night", color: "#c78dff", tags: ["rock", "dino", "dragon", "shadow"],
    mini: "hazel", boss: "murk", eclipse: true, links: ["volcano", "summit", "thornwood"],
    teams: ["Geode Gang", "Stalactite Stars", "Crystal Crushers", "Tunnel Rats", "Echo Squad", "Gem Hunters"], logos: ["mountain", "eye", "spiral"] },
  { id: "dunes", name: "Dusty Dunes", court: "desert", bossCourt: "desert", bg: "village", color: "#e0a050", tags: ["desert", "fire", "rock", "beast"],
    mini: "sandy", boss: "brick", links: ["shores", "volcano", "caverns"],
    teams: ["Dune Buggies", "Cactus Club", "Mirage Makers", "Sunbaked Squad", "Tumbleweeds", "Sandstorm FC"], logos: ["sun", "paw", "flame"] },
  { id: "summit", name: "Snowy Summit", court: "mountain", bossCourt: "mountain", bg: "lighthouse", color: "#dfefff", tags: ["ice", "rock", "bird"],
    mini: "marlo", boss: "sleet", eclipse: true, links: ["frost", "caverns", "cosmic"],
    teams: ["Peak Performers", "Avalanche", "Yeti Yetis", "Pine Cone Posse", "Summit Seekers", "Frost Giants"], logos: ["mountain", "snowflake", "shield"] },
  { id: "volcano", name: "Lava Pit", court: "lava", bossCourt: "lava", bg: "camp", color: "#ff6a00", tags: ["fire", "rock", "dragon", "snake"],
    mini: "dale", boss: "hush", eclipse: true, links: ["dunes", "caverns", "cosmic"],
    teams: ["Magma Mob", "Cinder Squad", "Hot Shots", "Ember Eagles", "Obsidian Order", "Fire Ants"], logos: ["flame", "skull", "bolt"] },
  { id: "candy", name: "Sugar Fields", court: "candy", bossCourt: "candy", bg: "farm", color: "#ff8ad0", tags: ["farm", "beast", "bird", "bug", "plant"],
    mini: "milo", boss: "gourd", links: ["thornwood", "cosmic", "shores"],
    teams: ["Gumdrop Gang", "Sweet Spikers", "Barnyard Buddies", "Lollipop League", "Jellybean Jets", "Taffy Tuggers"], logos: ["heart", "star", "paw"] },
  { id: "cosmic", name: "Cosmic Rift", court: "space", bossCourt: "space", bg: "harbor_night", color: "#6a7bff", tags: ["electric", "shadow", "spooky", "dragon"],
    mini: "mirelle", boss: "vex", eclipse: true, links: ["candy", "volcano", "summit"],
    teams: ["Star Gazers", "Comet Crew", "Orbit Squad", "Nebula Nine", "Moon Walkers", "Black Hole FC"], logos: ["moon", "star", "bolt"] },
];
const rogueRegion = (id) => ROGUE.regions.find((r) => r.id === id) || ROGUE.regions[0];

// What the bosses say before the match, and their in-match lines
ROGUE.bossLines = {
  lou:     { team: "Lifeguard Squad",    color: "#d93a3a", logo: "heart",  intro: "lou(determined): Whoa there! Nobody gets past this stretch of beach without a safety check. And by safety check I mean a volleyball match!" },
  kai:     { team: "Kai's Wave Riders",  color: "#ff9a3a", logo: "wave",   intro: "kai(happy): Heard about your run! You're riding a big wave. Let's see if you can stay on the board." },
  bruno:   { team: "Timber Team",        color: "#b03a2e", logo: "leaf",   intro: "bruno(determined): TIMBERRR! Let's see how your team stands up to some real lumberjack spikes!" },
  fern:    { team: "Thornwood Guardians",color: "#2a9a56", logo: "leaf",   intro: "fern(determined): The forest has been watching you. Show it you belong here." },
  rowan:   { team: "Campfire Tales",     color: "#d4692a", logo: "flame",  intro: "rowan(determined): Gather 'round. This is the story of a team that wandered into the marsh... and never served again!" },
  vesper:  { team: "Vesper's Velvet Night", color: "#b14dff", logo: "moon", intro: "vesper(happy): Darling, you're LATE! The audience has been waiting all night. Let's give them a finale." },
  olga:    { team: "Northstar Deckhands",color: "#3a5a8a", logo: "fish",   intro: "olga(determined): All hands on deck! Captain says nobody crosses this harbor without a fight." },
  wren:    { team: "Wren's Icebreakers", color: "#2a8ad0", logo: "snowflake", intro: "wren(determined): You've come a long way through the cold. Let's see if your team has the backbone for the open sea." },
  hazel:   { team: "Beetle Lab",         color: "#7a4fd0", logo: "beetle", intro: "hazel(determined): Fascinating! A traveling team. I simply MUST collect some data on you." },
  murk:    { team: "Team Eclipse",       color: "#2a1846", logo: "eye",    intro: "murk(determined): Team Eclipse doesn't like wanderers in our caves. Turn back... or get buried." },
  sandy:   { team: "Sandcastle Architects", color: "#c9973f", logo: "castle", intro: "sandy(determined): I built a fortress out here! Sand walls, sand moat, sand everything. Try to knock it down!" },
  brick:   { team: "Muscle Beach Crew",  color: "#c8612c", logo: "shield", intro: "brick(determined): The desert sun made us STRONGER. Time for your toughest workout yet!" },
  marlo:   { team: "Ice Fishers",        color: "#5a8aa8", logo: "fish",   intro: "marlo(determined): Quiet up here on the mountain. Too quiet. Let's make some noise." },
  sleet:   { team: "Team Eclipse",       color: "#2a1846", logo: "eye",    intro: "sleet(determined): Vex said you'd come this way. The summit is ours. You'll freeze up here." },
  dale:    { team: "Dale's Masterplan",  color: "#9a9a3a", logo: "star",   intro: "dale(determined): I've studied lava flow patterns for WEEKS. Every spike is calculated. Every one!" },
  hush:    { team: "Team Eclipse",       color: "#2a1846", logo: "eye",    intro: "hush(determined): ...You again. The fire doesn't care about your feelings. Neither do I." },
  milo:    { team: "Moofle Fan Club",    color: "#e86aa0", logo: "heart",  intro: "milo(happy): OMG a real traveling team! Can I have your autograph? ...After we beat you, I mean!" },
  gourd:   { team: "Granny's Gourds",    color: "#e87a14", logo: "pumpkin",intro: "gourd(happy): Oh, you look famished, dearie! Have a cookie. Then have a loss." },
  mirelle: { team: "The Fortune Tellers",color: "#7a4ab0", logo: "spiral", intro: "mirelle(determined): The stars told me you would come. They also told me how it ends..." },
  vex:     { team: "Team Eclipse",       color: "#2a1846", logo: "eye",    intro: "vex(determined): So. The wanderer finally reaches the edge of everything. Your team is only borrowed, you know. Let me show you." },
};
// generic in-match lines for every boss
ROGUE.bossBarks = {
  start: ["(determined) Let's go!", "Show me what you've got!"],
  scoreThem: ["Ha! Too slow!", "That's how it's done!", "(happy) Point for us!"],
  scoreYou: ["(surprised) Lucky shot...", "Hmph. Not bad.", "(angry) Focus, team!"],
  leadThem: ["(happy) Running away with it!"],
  leadYou: ["(surprised) How are you this good?!"],
  mpThem: ["!(determined) One more point and this one is ours!"],
  mpYou: ["!(surprised) No no no... hold the line!"],
  ultYou: ["(surprised) What was THAT?!"],
  ultThem: ["(happy) Feel that power!"],
  comeback: ["(angry) Don't let them back in!"],
};

// ---------------- powerup cards ----------------
// rgTiers(): one card that comes in several ranks, numbers growing with the rank
function rgTiers(kind, id, name, ranks, text, fx, extra = {}) {
  return Object.keys(ranks).map((r) => ({ kind, id: `${id}_${r}`, family: id, rank: r, name, text: text(ranks[r]), fx: fx(ranks[r]), ...extra }));
}
const rgPct = (v) => Math.round(Math.abs(v) * 100) + "%";
const ROGUE_ELEMENTS = ["fire", "water", "ice", "plant", "forest", "rock", "beast", "electric", "spooky", "shadow", "bird", "bug", "dragon", "dino", "beach", "poison", "desert", "farm", "snake"];

ROGUE.skills = [
  ...rgTiers("skill", "powerArm", "Power Arm", { D: 0.05, C: 0.08, B: 0.12, A: 0.17, S: 0.25 }, (v) => `Spikes ${rgPct(v)} harder.`, (v) => [{ h: "spike", v }]),
  ...rgTiers("skill", "softHands", "Soft Hands", { D: 0.05, C: 0.08, B: 0.12, A: 0.17, S: 0.25 }, (v) => `Digs and receives ${rgPct(v)} better.`, (v) => [{ h: "receive", v }]),
  ...rgTiers("skill", "goldenTouch", "Golden Touch", { D: 4, C: 7, B: 10, A: 14, S: 20 }, (v) => `Sets +${v} quality.`, (v) => [{ h: "set", v }]),
  ...rgTiers("skill", "ironWall", "Iron Wall", { D: 0.06, C: 0.1, B: 0.15, A: 0.21, S: 0.3 }, (v) => `Blocks ${rgPct(v)} more often.`, (v) => [{ h: "block", v }]),
  ...rgTiers("skill", "cannon", "Cannon Serve", { D: 0.08, C: 0.13, B: 0.19, A: 0.26, S: 0.36 }, (v) => `Serves ${rgPct(v)} harder.`, (v) => [{ h: "serve", v }]),
  ...rgTiers("skill", "precision", "Precision", { D: -0.2, C: -0.35, B: -0.5, A: -0.65, S: -0.85 }, (v) => `Spikes go out ${rgPct(v)} less.`, (v) => [{ h: "spikeOut", v }]),
  ...rgTiers("skill", "steadyServe", "Steady Serve", { D: -0.25, C: -0.4, B: -0.55, A: -0.7, S: -0.9 }, (v) => `Hard serves go out ${rgPct(v)} less.`, (v) => [{ h: "serveOut", v }]),
  ...rgTiers("skill", "pinpoint", "Pinpoint", { D: -0.03, C: -0.05, B: -0.07, A: -0.1, S: -0.14 }, (v) => `Spikes are ${rgPct(v)} harder to dig.`, (v) => [{ h: "pierce", v }]),
  ...rgTiers("skill", "weights", "Weight Room", { D: 4, C: 6, B: 9, A: 13, S: 18 }, (v) => `+${v} Strength.`, (v) => [{ h: "stat", stat: "str", v }]),
  ...rgTiers("skill", "focus", "Focus Drills", { D: 4, C: 6, B: 9, A: 13, S: 18 }, (v) => `+${v} Control.`, (v) => [{ h: "stat", stat: "ctrl", v }]),
  ...rgTiers("skill", "footwork", "Footwork", { D: 4, C: 6, B: 9, A: 13, S: 18 }, (v) => `+${v} Defense.`, (v) => [{ h: "stat", stat: "def", v }]),
  ...rgTiers("skill", "vision", "Eagle Eye", { D: 4, C: 6, B: 9, A: 13, S: 18 }, (v) => `+${v} Perception.`, (v) => [{ h: "stat", stat: "per", v }]),
  ...rgTiers("skill", "quickRecovery", "Quick Recovery", { C: -1, S: -2 }, (v) => `Its ability recharges ${-v} rall${v === -1 ? "y" : "ies"} faster.`, (v) => [{ h: "cooldown", v }]),
  ...rgTiers("skill", "stamina", "Stamina", { C: -1, A: -2 }, (v) => (v === -1 ? "Gets winded 1 rally shorter." : "Never gets winded."), (v) => [{ h: "wind", v }]),
  { kind: "skill", id: "bumpMaster", rank: "D", name: "Bump Master", text: "Passes +8 quality.", fx: [{ h: "bump", v: 8 }] },
  { kind: "skill", id: "warmUp", rank: "D", name: "Warm-Up", text: "Its first spike of every match is 40% harder.", fx: [{ h: "spike", v: 0.4, when: { first: true } }] },
  { kind: "skill", id: "underdog", rank: "C", name: "Underdog", text: "While your team is behind: spikes and digs 15% better.", fx: [{ h: "spike", v: 0.15, when: { behind: true } }, { h: "receive", v: 0.15, when: { behind: true } }] },
  { kind: "skill", id: "luckyCharm", rank: "C", name: "Lucky Charm", text: "15% chance to save a ball it would drop.", fx: [{ h: "save", v: 0.15 }] },
  { kind: "skill", id: "backflip", rank: "B", name: "Backflip", text: "No power lost spiking from the back row.", fx: [{ h: "backSpike", v: 0.25 }] },
  { kind: "skill", id: "hypeMan", rank: "B", name: "Hype Man", text: "Its perfect passes and sets build +1 extra momentum.", fx: [{ h: "momPerfect", v: 1 }] },
  { kind: "skill", id: "sneakyHands", rank: "B", name: "Sneaky Hands", text: "Blockers are 25% less likely to block it.", fx: [{ h: "blockVs", v: -0.25 }] },
  { kind: "skill", id: "clutch", rank: "A", name: "Clutch", text: "At game point (either team): spikes 25% harder, digs 20% better.", fx: [{ h: "spike", v: 0.25, when: { clutch: true } }, { h: "receive", v: 0.2, when: { clutch: true } }] },
  { kind: "skill", id: "hotStreak", rank: "A", name: "Hot Streak", text: "Spikes 5% harder for every point your team wins in a row (up to 30%).", fx: [{ h: "spike", v: 0.05, per: "streak", cap: 6 }] },
  { kind: "skill", id: "ironWill", rank: "A", name: "Iron Will", text: "Can't be Poisoned, Burned or Chilled.", fx: [{ h: "immune" }] },
  { kind: "skill", id: "xSpiker", rank: "A", name: "Cross-Training: Spiker", text: "Also counts as a Spiker (no off-class spike penalty).", fx: [{ h: "addClass", cls: "spiker" }], needNot: "spiker" },
  { kind: "skill", id: "xSetter", rank: "A", name: "Cross-Training: Setter", text: "Also counts as a Setter (sets much better).", fx: [{ h: "addClass", cls: "setter" }], needNot: "setter" },
  { kind: "skill", id: "xReceiver", rank: "A", name: "Cross-Training: Receiver", text: "Also counts as a Receiver (receives much better).", fx: [{ h: "addClass", cls: "receiver" }], needNot: "receiver" },
  { kind: "skill", id: "superstar", rank: "S", name: "Superstar", text: "+12% to every stat.", fx: [{ h: "statAll", v: 0.12 }] },
  { kind: "skill", id: "aceMachine", rank: "S", name: "Ace Machine", text: "Serves 30% harder and hard serves almost never go out.", fx: [{ h: "serve", v: 0.3 }, { h: "serveOut", v: -0.8 }] },
  { kind: "skill", id: "hairTrigger", rank: "S", name: "Hair Trigger", text: "Its ability recharges in 1 rally.", fx: [{ h: "cooldown", v: -9 }] },
  // ---- elemental skills: statuses on hit ----
  ...rgTiers("skill", "emberTouch", "Ember Touch", { D: 0.15, C: 0.22, B: 0.3, A: 0.4, S: 0.55 }, (v) => `${rgPct(v)} chance its spikes Burn the digger.`, (v) => [{ h: "proc", on: "spike", v, do: { st: "burn" } }]),
  ...rgTiers("skill", "venomStrike", "Venom Strike", { D: 0.15, C: 0.22, B: 0.3, A: 0.4, S: 0.55 }, (v) => `${rgPct(v)} chance its spikes Poison the digger.`, (v) => [{ h: "proc", on: "spike", v, do: { st: "poison" } }]),
  ...rgTiers("skill", "frostbite", "Frostbite", { D: 0.15, C: 0.22, B: 0.3, A: 0.4, S: 0.55 }, (v) => `${rgPct(v)} chance its spikes Chill the digger.`, (v) => [{ h: "proc", on: "spike", v, do: { st: "chill" } }]),
  ...rgTiers("skill", "staticSpike", "Static Spike", { D: 0.15, C: 0.22, B: 0.3, A: 0.4, S: 0.55 }, (v) => `${rgPct(v)} chance its spikes Shock the digger.`, (v) => [{ h: "proc", on: "spike", v, do: { st: "shock" } }]),
  { kind: "skill", id: "fireproof", rank: "D", name: "Fireproof", text: "Can't be Burned.", fx: [{ h: "immuneTo", st: "burn" }] },
  { kind: "skill", id: "antivenom", rank: "D", name: "Antivenom", text: "Can't be Poisoned.", fx: [{ h: "immuneTo", st: "poison" }] },
  { kind: "skill", id: "thermalCoat", rank: "D", name: "Thermal Coat", text: "Can't be Chilled.", fx: [{ h: "immuneTo", st: "chill" }] },
  { kind: "skill", id: "insulated", rank: "D", name: "Insulated", text: "Can't be Shocked.", fx: [{ h: "immuneTo", st: "shock" }] },
  { kind: "skill", id: "cinderPalms", rank: "C", name: "Cinder Palms", text: "When it digs a spike: 30% chance to Burn the spiker.", fx: [{ h: "proc", on: "dig", v: 0.3, do: { st: "burn" } }] },
  { kind: "skill", id: "thornSkin", rank: "C", name: "Thorn Skin", text: "When it digs a spike: 30% chance to Poison the spiker.", fx: [{ h: "proc", on: "dig", v: 0.3, do: { st: "poison" } }] },
  { kind: "skill", id: "frostArmor", rank: "C", name: "Frost Armor", text: "When it digs a spike: 35% chance to Chill the spiker.", fx: [{ h: "proc", on: "dig", v: 0.35, do: { st: "chill" } }] },
  { kind: "skill", id: "sparkGloves", rank: "C", name: "Spark Gloves", text: "When it digs a spike: 30% chance to Shock the spiker.", fx: [{ h: "proc", on: "dig", v: 0.3, do: { st: "shock" } }] },
  { kind: "skill", id: "iceWall", rank: "C", name: "Ice Wall", text: "Its blocks Chill the spiker.", fx: [{ h: "proc", on: "block", v: 1, do: { st: "chill" } }] },
  { kind: "skill", id: "shockServe", rank: "C", name: "Shocking Serve", text: "Its aces Shock the Star who missed.", fx: [{ h: "proc", on: "ace", v: 1, do: { st: "shock", n: 3 } }] },
  { kind: "skill", id: "opportunist", rank: "C", name: "Opportunist", text: "Digs 15% better against spikers that have a status.", fx: [{ h: "receive", v: 0.15, when: { foeSt: "any" } }] },
  { kind: "skill", id: "flameWall", rank: "B", name: "Flame Wall", text: "Its blocks Burn the spiker.", fx: [{ h: "proc", on: "block", v: 1, do: { st: "burn" } }] },
  { kind: "skill", id: "staticWall", rank: "B", name: "Static Wall", text: "Its blocks Shock the spiker.", fx: [{ h: "proc", on: "block", v: 1, do: { st: "shock" } }] },
  { kind: "skill", id: "predator", rank: "B", name: "Predator", text: "Spikes 20% harder at Stars that have a status.", fx: [{ h: "spikeVs", v: 0.2, when: { foeSt: "any" } }] },
  { kind: "skill", id: "hotBlooded", rank: "B", name: "Hot Blooded", text: "While Burned, it spikes 30% harder.", fx: [{ h: "spike", v: 0.3, when: { selfSt: "burn" } }] },
  { kind: "skill", id: "coldBlooded", rank: "B", name: "Cold Blooded", text: "Can't be Chilled, and spikes 25% harder at Chilled Stars.", fx: [{ h: "immuneTo", st: "chill" }, { h: "spikeVs", v: 0.25, when: { foeSt: "chill" } }] },
  { kind: "skill", id: "pickpocket", rank: "B", name: "Pickpocket", text: "Its blocks make the spiker's ability take 2 rallies longer to recharge.", fx: [{ h: "proc", on: "block", v: 1, do: { cdFoe: 2 } }] },
  { kind: "skill", id: "rattle", rank: "B", name: "Rattle", text: "25% chance its spikes leave the digger Winded (weaker spikes).", fx: [{ h: "proc", on: "spike", v: 0.25, do: { windFoe: 2 } }] },
  { kind: "skill", id: "leech", rank: "A", name: "Leech", text: "Whenever it gives a Star a status: its ability recharges 1 rally and it catches its breath.", fx: [{ h: "proc", on: "inflict", v: 1, do: { cd: 1, rest: true } }] },
  { kind: "skill", id: "spite", rank: "A", name: "Spite", text: "When it gets a status: 50% chance the Star who caused it gets the same one.", fx: [{ h: "proc", on: "afflicted", v: 0.5, do: { st: "same" } }] },
  { kind: "skill", id: "finisher", rank: "A", name: "Finisher", text: "When its spike scores: +1 momentum and its ability recharges 1 rally.", fx: [{ h: "proc", on: "kill", v: 1, do: { mom: 1, cd: 1 } }] },
  { kind: "skill", id: "plagueBearer", rank: "A", name: "Plague Bearer", text: "Statuses it causes last 2 rallies longer.", fx: [{ h: "statusLen", v: 2 }] },
  { kind: "skill", id: "avatar", rank: "S", name: "Elemental Avatar", text: "Its spikes always give the digger a random status (Burn, Poison, Chill or Shock).", fx: [{ h: "proc", on: "spike", v: 1, do: { st: "random" } }] },
];

const rgT = (rank, id, name, text, fx, extra = {}) => ({ kind: "training", rank, id, name, text, fx, ...extra });
ROGUE.training = [
  // D
  rgT("D", "beachParty", "Beach Party", "Water & Beach Stars dig and receive 10% better.", [{ h: "receive", v: 0.1, when: { tag: ["water", "beach"] } }]),
  rgT("D", "campfire", "Campfire Stories", "Fire Stars spike 8% harder.", [{ h: "spike", v: 0.08, when: { tag: ["fire"] } }]),
  rgT("D", "deepRoots", "Deep Roots", "Plant & Forest Stars dig 12% better from the back row.", [{ h: "receive", v: 0.12, when: { tag: ["plant", "forest"], back: true } }]),
  rgT("D", "rockBand", "Rock Band", "Rock Stars block 12% more often.", [{ h: "block", v: 0.12, when: { tag: ["rock"] } }]),
  rgT("D", "pepTalk", "Pep Talk", "Start every rally you serve with +1 momentum.", [{ h: "momStart", v: 1 }]),
  rgT("D", "floaters", "Floaty Serves", "Float serves are 20% harder to pass.", [{ h: "serve", v: 0.2, when: { type: "float" } }]),
  rgT("D", "icePack", "Ice Pack", "Ice Stars dig 10% better.", [{ h: "receive", v: 0.1, when: { tag: ["ice"], kind: ["spike"] } }]),
  rgT("D", "nightShift", "Night Shift", "Spooky & Shadow Stars spike 8% harder.", [{ h: "spike", v: 0.08, when: { tag: ["spooky", "shadow"] } }]),
  rgT("D", "bugSpray", "Busy Bees", "Bug & Electric Stars pass +6 quality.", [{ h: "bump", v: 6, when: { tag: ["bug", "electric"] } }]),
  // C
  rgT("C", "backRowAttack", "Back Row Attack", "Back-row spikes lose half as much power.", [{ h: "backSpike", v: 0.12 }]),
  rgT("C", "setterDump", "Setter Dump", "Setters spike with no off-class penalty.", [{ h: "offClass", v: 0.18, when: { cls: "setter" } }]),
  rgT("C", "snakePit", "Snake Pit", "Snake Stars block 20% more often and their spikes are 8% harder to dig.", [{ h: "block", v: 0.2, when: { tag: ["snake"] } }, { h: "pierce", v: -0.08, when: { tag: ["snake"] } }]),
  rgT("C", "packHunters", "Pack Hunters", "Beast Stars spike 5% harder for every other Beast on your team.", [{ h: "spike", v: 0.05, when: { tag: ["beast"] }, perTag: "beast" }]),
  rgT("C", "coldFront", "Cold Front", "Ice Stars' spikes have a 25% chance to Chill whoever digs them.", [{ h: "chillHit", v: 0.25, when: { tag: ["ice"] } }]),
  rgT("C", "staticCharge", "Static Charge", "Electric Stars build 1 momentum with every pass.", [{ h: "momPass", v: 1, when: { tag: ["electric"] } }]),
  rgT("C", "spookySeason", "Spooky Season", "Blockers are 20% less likely to block your Spooky & Shadow Stars.", [{ h: "blockVs", v: -0.2, when: { tag: ["spooky", "shadow"] } }]),
  rgT("C", "birdsEye", "Bird's Eye View", "Bird & Bug Stars read serves and free balls 25% better.", [{ h: "receive", v: 0.25, when: { tag: ["bird", "bug"], kind: ["serve", "free"] } }]),
  rgT("C", "comebackKids", "Comeback Kids", "While you're behind, everyone spikes and digs 10% better.", [{ h: "spike", v: 0.1, when: { behind: true } }, { h: "receive", v: 0.1, when: { behind: true } }]),
  rgT("C", "iceBath", "Ice Bath", "Spikers get winded 1 rally shorter.", [{ h: "wind", v: -1 }]),
  rgT("C", "ultNuclear", "Playbook: Nuclear Spike", "Your team's ultimate becomes Nuclear Spike.", [], { ult: "nuclear" }),
  rgT("C", "ultCombo", "Playbook: Combo Star", "Your team's ultimate becomes Combo Star.", [], { ult: "comboStar" }),
  rgT("C", "ultFortress", "Playbook: Iron Fortress", "Your team's ultimate becomes Iron Fortress.", [], { ult: "fortress" }),
  // B
  rgT("B", "backSetting", "Back Row Setting", "Sets from the back row are +12 better.", [{ h: "set", v: 12, when: { back: true } }]),
  rgT("B", "hotHands", "Hot Hands", "Every point you win charges your ultimate by 1.", [{ h: "pointUlt", v: 1 }]),
  rgT("B", "fastBreak", "Fast Break", "After you dig a spike, your set is +12 better.", [{ h: "set", v: 12, when: { dug: true } }]),
  rgT("B", "doubleTeam", "Double Team", "Your blocker covers the next row over much better.", [{ h: "neighborBlock", v: 0.25 }]),
  rgT("B", "serveVolley", "Serve & Volley", "Every ace charges your ultimate by 3.", [{ h: "aceUlt", v: 3 }]),
  rgT("B", "rainbow", "Rainbow Team", "+3% to every stat for each different element on your team (up to +18%).", [{ h: "statAll", v: 0.03, perElement: true, cap: 0.18 }]),
  rgT("B", "flock", "Birds of a Feather", "Stars that share an element with 3+ teammates get +10% to every stat.", [{ h: "statAll", v: 0.1, mono: 4 }]),
  rgT("B", "luckySocks", "Lucky Socks", "10% chance any ball your team drops gets saved.", [{ h: "save", v: 0.1 }]),
  rgT("B", "fortressMind", "Fortress Mentality", "Blocks 12% more often, and every block charges your ultimate by 2.", [{ h: "block", v: 0.12 }, { h: "blockUlt", v: 2 }]),
  rgT("B", "dragonHoard", "Dragon's Hoard", "Dragon, Dino & Snake Stars get +12% to every stat.", [{ h: "statAll", v: 0.12, when: { tag: ["dragon", "dino", "snake"] } }]),
  rgT("B", "ultBlizzard", "Playbook: Blizzard", "Your team's ultimate becomes Blizzard: Chill their whole team.", [], { ult: "blizzard" }),
  rgT("B", "ultToxic", "Playbook: Toxic Cloud", "Your team's ultimate becomes Toxic Cloud: Poison their whole team.", [], { ult: "toxicCloud" }),
  rgT("B", "ultWind", "Playbook: Second Wind", "Your team's ultimate becomes Second Wind: everyone rested and abilities ready.", [], { ult: "secondWind" }),
  rgT("B", "ultNet", "Playbook: Safety Net", "Your team's ultimate becomes Safety Net: saves the next ball you'd drop.", [], { ult: "safetyNet" }),
  rgT("B", "ultThrottle", "Playbook: Full Throttle", "Your team's ultimate becomes Full Throttle: max momentum instantly.", [], { ult: "fullThrottle" }),
  // A
  rgT("A", "momentumMasters", "Momentum Masters", "Momentum powers your spikes 60% more.", [{ h: "combo", v: 0.6 }]),
  rgT("A", "ultTraining", "Ultimate Training", "Your ultimate needs 30% less charge.", [{ h: "ultMax", v: -0.3 }]),
  rgT("A", "secondServe", "Second Serve", "A missed hard serve gets a free float retry.", [{ h: "secondServe", v: 1 }]),
  rgT("A", "overflow", "Overflow", "Your ultimate keeps 40% of its charge after you use it.", [{ h: "ultKeep", v: 0.4 }]),
  rgT("A", "quickFeet", "Quick Feet", "Every ability recharges 1 rally faster.", [{ h: "cooldown", v: -1 }]),
  rgT("A", "chemistry", "Perfect Chemistry", "A set of 80+ quality makes the spike 15% harder.", [{ h: "chem", v: 0.15 }]),
  rgT("A", "setterSquad", "Setter Squad", "Setters get +8 Control and +8 Perception.", [{ h: "stat", stat: "ctrl", v: 8, when: { cls: "setter" } }, { h: "stat", stat: "per", v: 8, when: { cls: "setter" } }]),
  // S
  rgT("S", "dreamTeam", "Dream Team", "Everyone gets +10% to every stat.", [{ h: "statAll", v: 0.1 }]),
  rgT("S", "unstoppable", "Unstoppable", "Spikes are 12% harder to dig and 20% less likely to be blocked.", [{ h: "pierce", v: -0.12 }, { h: "blockVs", v: -0.2 }]),
  // ---- elemental training (one element each, or a chance: never "every spike burns") ----
  rgT("C", "kindling", "Kindling", "Fire Stars' spikes: 15% chance to Burn the digger.", [{ h: "proc", on: "spike", v: 0.15, when: { tag: ["fire"] }, do: { st: "burn" } }]),
  rgT("C", "toxicSpores", "Toxic Spores", "Plant, Bug & Poison Stars' digs: 20% chance to Poison the spiker.", [{ h: "proc", on: "dig", v: 0.2, when: { tag: ["plant", "bug", "poison"] }, do: { st: "poison" } }]),
  rgT("C", "permafrost", "Permafrost", "Ice Stars' blocks Chill the spiker.", [{ h: "proc", on: "block", v: 1, when: { tag: ["ice"] }, do: { st: "chill" } }]),
  rgT("C", "thunderhead", "Thunderhead", "Electric Stars' spikes: 20% chance to Shock the digger.", [{ h: "proc", on: "spike", v: 0.2, when: { tag: ["electric"] }, do: { st: "shock" } }]),
  rgT("C", "wards", "Elemental Wards", "Stars can't get their own element's status: Fire can't Burn, Ice can't Chill, Electric can't be Shocked, Plant & Poison can't be Poisoned.",
    [{ h: "immuneTo", st: "burn", when: { tag: ["fire"] } }, { h: "immuneTo", st: "chill", when: { tag: ["ice"] } }, { h: "immuneTo", st: "shock", when: { tag: ["electric"] } }, { h: "immuneTo", st: "poison", when: { tag: ["plant", "poison"] } }]),
  rgT("C", "hazardPay", "Hazard Pay", "Whenever you give a Star a status: 50% chance of +1 momentum.", [{ h: "proc", on: "inflict", v: 0.5, do: { mom: 1 } }]),
  rgT("C", "rallyCry", "Rally Cry", "When one of your Stars gets a status: +1 momentum.", [{ h: "proc", on: "afflicted", v: 1, do: { mom: 1 } }]),
  rgT("B", "slowBurn", "Slow Burn", "Burns you cause last 1 rally longer.", [{ h: "statusLen", v: 1, when: { st: "burn" } }]),
  rgT("B", "lingeringToxins", "Lingering Toxins", "Poisons you cause last 1 rally longer.", [{ h: "statusLen", v: 1, when: { st: "poison" } }]),
  rgT("B", "deepChill", "Deep Chill", "Chills you cause last 1 rally longer, and you block Chilled spikers 15% more often.", [{ h: "statusLen", v: 1, when: { st: "chill" } }, { h: "block", v: 0.15, when: { foeSt: "chill" } }]),
  rgT("B", "supercharged", "Supercharged", "Shocks you cause last 1 rally longer, and each one charges your ultimate by 1.", [{ h: "statusLen", v: 1, when: { st: "shock" } }, { h: "proc", on: "inflict", v: 1, when: { st: "shock" }, do: { ult: 1 } }]),
  rgT("B", "elemMastery", "Elemental Mastery", "Spikes are 10% harder against Stars that have a status.", [{ h: "spikeVs", v: 0.1, when: { foeSt: "any" } }]),
  rgT("B", "cleansingRain", "Cleansing Rain", "Your Stars shake off statuses 1 rally sooner.", [{ h: "resist", v: 1 }]),
  rgT("B", "counterpunch", "Counterpunch", "After one of your Stars blocks, your next spike is 20% harder.", [{ h: "proc", on: "block", v: 1, do: { next: 0.2 } }]),
  rgT("B", "recharge", "Recharge", "Every point you win: one of your recharging abilities gets 1 rally closer.", [{ h: "proc", on: "point", v: 1, do: { cdTeam: 1 } }]),
  rgT("B", "aceHole", "Ace in the Hole", "Every ace you serve: +2 momentum.", [{ h: "proc", on: "ace", v: 1, do: { mom: 2 } }]),
  rgT("A", "wildfire", "Wildfire", "When you Burn a Star: 50% chance a Star next to it catches fire too.", [{ h: "proc", on: "inflict", v: 0.5, when: { st: "burn" }, do: { spread: true } }]),
  rgT("A", "contagion", "Contagion", "When you Poison a Star: 50% chance a Star next to it gets Poisoned too.", [{ h: "proc", on: "inflict", v: 0.5, when: { st: "poison" }, do: { spread: true } }]),
  rgT("A", "chainLightning", "Chain Lightning", "When you Shock a Star: 50% chance another of their Stars gets Shocked too.", [{ h: "proc", on: "inflict", v: 0.5, when: { st: "shock" }, do: { chain: true } }]),
  rgT("A", "shatter", "Shatter", "Spikes are 20% harder against Chilled Stars.", [{ h: "spikeVs", v: 0.2, when: { foeSt: "chill" } }]),
  rgT("A", "pressurePoint", "Pressure Point", "Your Stars dig 15% better against spikers that have a status.", [{ h: "receive", v: 0.15, when: { foeSt: "any" } }]),
  rgT("A", "scavengers", "Scavengers", "Whenever you give a Star a status: your ultimate charges by 1.", [{ h: "proc", on: "inflict", v: 1, do: { ult: 1 } }]),
  rgT("S", "elemStorm", "Elemental Storm", "Whenever you give a Star a status: 50% chance it gets a second, different one.", [{ h: "proc", on: "inflict", v: 0.5, do: { randomSt: true } }]),
  rgT("S", "domino", "Domino Effect", "Whenever you give a Star a status: 50% chance it spreads to a Star next to it.", [{ h: "proc", on: "inflict", v: 0.5, do: { spread: true } }]),
  rgT("S", "goldenGen", "Golden Generation", "+1 momentum at the start of every rally you serve, and every point charges your ultimate by 2.", [{ h: "momStart", v: 1 }, { h: "pointUlt", v: 2 }]),
];
// these stack if you find them again; everything else is one per run
ROGUE.stackable = ["pepTalk", "beachParty", "campfire", "deepRoots", "rockBand", "icePack", "nightShift", "bugSpray", "comebackKids", "luckySocks", "hotHands", "dreamTeam"];

const rgC = (rank, id, name, text, fx, extra = {}) => ({ kind: "curse", rank, id, name, text, fx, ...extra });
ROGUE.curses = [
  rgC("D", "heavyShoes", "Heavy Shoes", "Blocks 15% more often · but serves are 10% harder for you to receive.", [{ h: "block", v: 0.15 }, { h: "receive", v: -0.1, when: { kind: ["serve"] }, bad: true }]),
  rgC("C", "glassCannon", "Glass Cannon", "Spikes 15% harder · but you dig 10% worse.", [{ h: "spike", v: 0.15 }, { h: "receive", v: -0.1, when: { kind: ["spike"] }, bad: true }]),
  rgC("C", "riskyServes", "Risky Serves", "Hard serves 30% stronger · but they go out 50% more.", [{ h: "serve", v: 0.3, when: { type: "hard" } }, { h: "serveOut", v: 0.5, bad: true }]),
  rgC("B", "noBrakes", "No Brakes", "Momentum powers spikes 50% more · but spikes go out 40% more.", [{ h: "combo", v: 0.5 }, { h: "spikeOut", v: 0.4, bad: true }]),
  rgC("B", "shakyHands", "Shortcut", "Your ultimate needs 35% less charge · but sets are 6 worse.", [{ h: "ultMax", v: -0.35 }, { h: "set", v: -6, bad: true }]),
  rgC("B", "allOffense", "All Offense", "Spikes 20% harder · but you block 40% less.", [{ h: "spike", v: 0.2 }, { h: "block", v: -0.4, bad: true }]),
  rgC("A", "burnout", "Burnout", "Abilities recharge 2 rallies faster · but spikers stay winded 1 rally longer.", [{ h: "cooldown", v: -2 }, { h: "wind", v: 1, bad: true }]),
  rgC("A", "hotPotato", "Hot Potato", "Spikes 25% harder · but passes are 8 worse.", [{ h: "spike", v: 0.25 }, { h: "bump", v: -8, bad: true }]),
  rgC("S", "vexDeal", "Deal with Vex", "Everyone gets +18% to every stat · but you lose a life right now.", [{ h: "statAll", v: 0.18 }], { costLife: true }),
];

const rgI = (rank, id, name, text, extra = {}) => ({ kind: "item", rank, id, name, text, ...extra });
ROGUE.items = [
  rgI("D", "energyDrink", "Energy Drink", "Use in a match: your winded Stars recover."),
  rgI("D", "salts", "Smelling Salts", "Use in a match: cures Poison, Burn and Chill on your team."),
  rgI("C", "airHorn", "Air Horn", "Use in a match: +3 momentum."),
  rgI("C", "cola", "Cooldown Cola", "Use in a match: every ability on your team is ready."),
  rgI("C", "rerollPack", "Reroll Pack", "Instantly: +2 rerolls.", { instant: true }),
  rgI("B", "battery", "Battery Pack", "Use in a match: charges half your ultimate."),
  rgI("B", "safetyPad", "Safety Pad", "Use in a match: the next ball your team would drop this rally is saved."),
  rgI("A", "stickyTape", "Sticky Tape", "Use in a match: the other team's abilities can't be used for 3 rallies."),
  rgI("A", "extraLife", "Extra Life", "Instantly: +1 life.", { instant: true }),
  rgI("A", "goldenTicket", "Golden Ticket", "Instantly: your next recruit offers three A or S rank Stars.", { instant: true }),
  rgI("S", "whistle", "Golden Whistle", "Use in a match: you win a point (not the winning point)."),
];

ROGUE.all = [...ROGUE.skills, ...ROGUE.training, ...ROGUE.curses, ...ROGUE.items];
const rogueCard = (id) => ROGUE.all.find((p) => p.id === id);

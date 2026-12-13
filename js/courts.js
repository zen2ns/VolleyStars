// =====================================================================
//  VolleyStars courts: floor designs under the net.
//  Classic is the original wood floor (no picture). The others are pixel
//  art floors: bought in the Shop for Free Play and Online, and used by
//  the Story regions (Champions play on the Royal court unless their battle names its own).
// =====================================================================

const COURTS = [
  { id: "classic",  name: "Classic Gym",     img: null,                          price: 0,    text: "The good old wooden floor." },
  { id: "beach",    name: "Sunny Beach",     img: "assets/courts/beach.png",     price: 400,  text: "Warm sand, shells and the odd crab." },
  { id: "grass",    name: "Thornwood Field", img: "assets/courts/grass.png",     price: 400,  text: "Freshly mowed stripes, a little muddy." },
  { id: "forest",   name: "Deepwood Floor",  img: "assets/courts/forest.png",    price: 400,  text: "Moss, mushrooms and fallen logs." },
  { id: "swamp",    name: "Bog Court",       img: "assets/courts/swamp.png",     price: 400,  text: "Mud islands in murky water. Mind the lily pads." },
  { id: "cavern",   name: "Crystal Cavern",  img: "assets/courts/cavern.png",    price: 400,  text: "Glowing crystals deep underground." },
  { id: "desert",   name: "Dusty Dunes",     img: "assets/courts/desert.png",    price: 400,  text: "Cracked sand, cacti and a scorching sun." },
  { id: "candy",    name: "Candy Court",     img: "assets/courts/candy.png",     price: 400,  text: "Checkered frosting and peppermints." },
  { id: "space",    name: "Cosmic Court",    img: "assets/courts/space.png",     price: 400,  text: "Volleyball among the stars." },
  { id: "ice",      name: "Frozen Rink",     img: "assets/courts/ice.png",       price: 400,  text: "Slick ice with skate marks." },
  { id: "mountain", name: "Snowy Summit",    img: "assets/courts/mountain.png",  price: 400,  text: "Snow, pines and a mountain view." },
  { id: "lava",     name: "Lava Pit",        img: "assets/courts/lava.png",      price: 400,  text: "Cracked rock over glowing magma." },
  { id: "sunset",   name: "Sunset Beach",    img: "assets/courts/sunset.png",    price: 600,  text: "Golden sand at dusk. Kai's home court." },
  { id: "festival", name: "Flower Festival", img: "assets/courts/festival.png",  price: 600,  text: "A meadow in full bloom. Fern's home court." },
  { id: "royal",    name: "Royal Arena",     img: "assets/courts/royal.png",     price: 1000, text: "Where Champions play. Gold trim and all." },
];
const courtById = (id) => COURTS.find((c) => c.id === id) || COURTS[0];

// Story: which court each battle is played on. Champions use the Royal court unless the battle sets one.
const STORY_COURTS = [
  ["classic", "beach", "beach", "beach"],         // Sunny Shores (battle 1 stays on the classic floor)
  ["grass", "grass", "grass", "grass"],            // Thornwood
  ["swamp", "candy", "swamp", "swamp"],            // Gloom Marsh (Pumpkin Patch plays on candy)
  ["ice", "ice", "ice", "ice"],                    // Frostwater Bay
  ["mountain", "lava", "mountain", "lava"],        // Magma Summit
];
function storyCourt(region, battle) {
  const reg = REGIONS[region], b = reg && reg.battles[battle];
  if (b && b.court) return b.court;
  if (b && b.champion) return "royal";
  if (reg && reg.chapter && reg.chapter.court) return reg.chapter.court;
  return (STORY_COURTS[region] || [])[battle] || "classic";
}

// Put a court on the match floor
function applyCourt(id) {
  const c = courtById(id);
  const floor = document.querySelector("#court .floor");
  if (!floor) return;
  floor.classList.toggle("custom", !!c.img);
  floor.style.backgroundImage = c.img ? `url(${c.img})` : "";
  floor.dataset.court = c.id;
}

// A small picture of a court for menus (classic is drawn with CSS)
const courtThumb = (id, cls = "") => {
  const c = courtById(id);
  return `<span class="court-thumb ${cls} ${c.img ? "" : "classic"}" ${c.img ? `style="background-image:url(${c.img})"` : ""}></span>`;
};

// ---------- Music: battle tracks for Free Play, sold by Meowzart in the Shop ----------
const TRACKS = [
  // the one everyone starts with
  { id: "battle",    name: "Battle Theme",       file: "battle",    price: 0,   text: "The classic. Gets the blood pumping." },
  // the newest themes (only from Meowzart) and Champion Clash up top
  { id: "surf",      name: "Surf's Up Spike",    file: "assets/music/battle_surf.ogg",    price: 250, text: "Twangy surf rock. Hang ten, then hit hard." },
  { id: "neon",      name: "Neon Rally",         file: "assets/music/battle_neon.ogg",    price: 300, text: "Synthwave with a pumping beat. Very 1985." },
  { id: "thunder",   name: "Thunder Court",      file: "assets/music/battle_thunder.ogg", price: 350, text: "War drums and huge brass. Every point is a battle." },
  { id: "arcade",    name: "Arcade Smash",       file: "assets/music/battle_arcade.ogg",  price: 250, text: "Pure 8-bit bleeps. Insert coin to spike." },
  { id: "lava",      name: "Lava Riff",          file: "assets/music/battle_lava.ogg",    price: 300, text: "Crunchy guitars and double kicks. Turn it up." },
  { id: "tiki",      name: "Tiki Bump",          file: "assets/music/battle_tiki.ogg",    price: 300, text: "Steel drums and a beachy bounce. Very chill, very deadly." },
  { id: "clash",     name: "Champion Clash",     file: "clash",     price: 350, text: "The big-match anthem from Story." },
  { id: "cheerful",  name: "Sunny Side Up",      file: "cheerful",  price: 150, text: "Bouncy and bright, like a perfect bump." },
  { id: "menu",      name: "Main Theme",         file: "menu",      price: 150, text: "The tune from the title screen, now for the court." },
  { id: "heartfelt", name: "Orange Town",        file: "heartfelt", price: 200, text: "Warm and a little sappy. For close matches." },
  { id: "mystery",   name: "Something's Off",    file: "mystery",   price: 200, text: "Sneaky. Great for setter dumps." },
  { id: "spooky",    name: "Gloom Marsh Waltz",  file: "spooky",    price: 250, text: "A silly Halloween waltz. Spike to the beat." },
  { id: "eclipse",   name: "Team Eclipse",       file: "eclipse",   price: 350, text: "Dark, loud and very dramatic." },
];
const trackById = (id) => TRACKS.find((t) => t.id === id) || TRACKS.find((t) => t.id === "battle");

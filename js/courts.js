// =====================================================================
//  VolleyStars courts: floor designs under the net.
//  Classic is the original wood floor (no picture). The others are pixel
//  art floors: bought in the Shop for Free Play and Online, and used by
//  the Story regions (Champions always play on the Royal court).
// =====================================================================

const COURTS = [
  { id: "classic",  name: "Classic Gym",     img: null,                          price: 0,    text: "The good old wooden floor." },
  { id: "beach",    name: "Sunny Beach",     img: "assets/courts/beach.png",     price: 400,  text: "Warm sand, shells and the odd crab." },
  { id: "grass",    name: "Thornwood Field", img: "assets/courts/grass.png",     price: 400,  text: "Freshly mowed stripes, a little muddy." },
  { id: "candy",    name: "Candy Court",     img: "assets/courts/candy.png",     price: 400,  text: "Checkered frosting and peppermints." },
  { id: "space",    name: "Cosmic Court",    img: "assets/courts/space.png",     price: 400,  text: "Volleyball among the stars." },
  { id: "ice",      name: "Frozen Rink",     img: "assets/courts/ice.png",       price: 400,  text: "Slick ice with skate marks." },
  { id: "mountain", name: "Snowy Summit",    img: "assets/courts/mountain.png",  price: 400,  text: "Snow, pines and a mountain view." },
  { id: "lava",     name: "Lava Pit",        img: "assets/courts/lava.png",      price: 400,  text: "Cracked rock over glowing magma." },
  { id: "royal",    name: "Royal Arena",     img: "assets/courts/royal.png",     price: 1000, text: "Where Champions play. Gold trim and all." },
];
const courtById = (id) => COURTS.find((c) => c.id === id) || COURTS[0];

// Story: which court each battle is played on. Champions always use the Royal court.
const STORY_COURTS = [
  ["classic", "beach", "beach", "beach"],         // Sunny Shores (battle 1 stays on the classic floor)
  ["grass", "grass", "grass", "grass"],            // Thornwood
  ["space", "candy", "space", "space"],            // Gloom Marsh (Pumpkin Patch plays on candy)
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

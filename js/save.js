// Pixel-art icons (assets/ui/icons, made by tools/make_icons.py) used in place of emojis
function ico(name, cls = "") { return `<img class="px-ico${cls ? " " + cls : ""}" src="assets/ui/icons/${name}.png" alt="">`; }

// =====================================================================
//  VolleyStars story save: autosaved in this browser after every change.
//  collection = how many copies of each creature you own (you can field that many).
// =====================================================================

const Story = (() => {
  const KEY = "volleystars-story";
  const fresh = () => ({
    v: 1,
    collection: { ...STARTER_COLLECTION },
    progress: REGIONS.map(() => 0),       // battles beaten in each region (0-5)
    ults: [],                             // unlocked ultimates
    team: {
      slots: { 1: "moofle", 2: "embake", 3: "snumpkin", 4: "frillet", 5: "frillet", 6: "moofle" },
      looks: {},
      ult: null,
    },
    recruits: 0,
    coachName: "",                        // your name in the story
    coachLook: "boy",                     // "boy" | "girl" (portraits)
    seen: {},                             // story scenes already played
    tokens: 0,                            // Star Tokens, earned by winning story fights
    skinsOwned: [],                       // bought recolors, as "creatureId:recolorId"
    skins: {},                            // equipped recolor per creature id (missing = default look)
    teamName: "My Team",
    teamLogo: "star",
    teamColor: "#2f6fdd",
    codes: [],                            // gift codes already redeemed
    courtsOwned: [],                      // bought courts (Classic is always yours)
    court: "classic",                     // court picked for Free Play
  });
  let s = fresh();
  let isNew = false; // no save at all yet: a brand-new player (the tutorial runs)
  try { isNew = localStorage.getItem(KEY) === null; } catch (e) {}
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && saved.v === 1) s = { ...fresh(), ...saved };
    // the first region grew from 5 battles to a full chapter: a cleared region stays cleared
    // regions that became full chapters: a cleared region stays cleared, a half-done placeholder starts fresh
    if (s.storyLayout !== REGION_LAYOUT) {
      if (s.storyLayout === undefined) {
        const OLD = 5;
        s.progress = REGIONS.map((reg, r) => ((s.progress[r] || 0) >= OLD ? reg.battles.length : Math.min(s.progress[r] || 0, reg.battles.length - 1)));
      }
      if (s.storyLayout === undefined || s.storyLayout === "ch1") { // Thornwood: 5 placeholder battles -> chapter 2
        const p = s.progress[1] || 0;
        s.progress[1] = p >= 5 ? REGIONS[1].battles.length : 0;
      }
      if (["ch1", "ch2"].includes(s.storyLayout) || s.storyLayout === undefined) { // Gloom Marsh -> chapter 3
        const p = s.progress[2] || 0;
        s.progress[2] = p >= 5 ? REGIONS[2].battles.length : 0;
      }
      if (["ch1", "ch2", "ch3"].includes(s.storyLayout) || s.storyLayout === undefined) { // Frostwater Bay -> chapter 4
        const p = s.progress[3] || 0;
        s.progress[3] = p >= 5 ? REGIONS[3].battles.length : 0;
      }
      s.storyLayout = REGION_LAYOUT;
    }
    // skins that no longer exist (the old auto-made recolors were redrawn): refund what they cost
    const real = (c, rid) => (c.recolors || []).some((r) => r.id === rid);
    (s.skinsOwned || []).slice().forEach((key) => {
      const [cid, rid] = key.split(":"), c = CREATURES.find((x) => x.id === cid);
      if (c && real(c, rid)) return;
      s.skinsOwned = s.skinsOwned.filter((k) => k !== key);
      if (c) s.tokens = (s.tokens || 0) + (STAR_TOKENS.price[c.rank] || 0);
      s.skinRefund = (s.skinRefund || 0) + 1;
    });
    Object.keys(s.skins || {}).forEach((cid) => {
      const c = CREATURES.find((x) => x.id === cid);
      if (!c || !real(c, s.skins[cid])) delete s.skins[cid];
    });
  } catch (e) { /* no save yet */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  save();

  return {
    isNew: () => isNew,
    owned: (id) => s.collection[id] || 0,
    collection: () => ({ ...s.collection }),
    // DEV gift code: own at least `n` of every Star
    fillCollection(n) { CREATURES.forEach((c) => { s.collection[c.id] = Math.max(s.collection[c.id] || 0, n); }); save(); },
    add(id) { s.collection[id] = (s.collection[id] || 0) + 1; s.recruits++; save(); },
    progress: (r) => s.progress[r] || 0,
    regionOpen: (r) => r === 0 || (s.progress[r - 1] || 0) >= REGIONS[r - 1].battles.length,
    regionDone: (r) => (s.progress[r] || 0) >= REGIONS[r].battles.length,
    battleOpen: (r, b) => Story.regionOpen(r) && b <= (s.progress[r] || 0),
    beat(r, b) { if (b + 1 > (s.progress[r] || 0)) { s.progress[r] = b + 1; save(); } },
    ults: () => [...s.ults],
    unlockUlt(id) { if (!s.ults.includes(id)) { s.ults.push(id); if (!s.team.ult) s.team.ult = id; save(); } },
    team: () => JSON.parse(JSON.stringify(s.team)),
    saveTeam(slots, looks, ult) { s.team = { slots: { ...slots }, looks: { ...looks }, ult }; save(); },
    reset() { s = fresh(); save(); },
    // ----- Star Tokens & the Shop -----
    tokens: () => s.tokens || 0,
    addTokens(n) { s.tokens = (s.tokens || 0) + n; save(); },
    ownsSkin: (cid, rid) => (s.skinsOwned || []).includes(cid + ":" + rid),
    buySkin(cid, rid, price) {
      if ((s.tokens || 0) < price || Story.ownsSkin(cid, rid)) return false;
      s.tokens -= price; s.skinsOwned.push(cid + ":" + rid); s.skins[cid] = rid; save(); return true;
    },
    ownsCourt: (id) => id === "classic" || (s.courtsOwned || []).includes(id),
    buyCourt(id, price) {
      if ((s.tokens || 0) < price || Story.ownsCourt(id)) return false;
      s.tokens -= price; s.courtsOwned = [...(s.courtsOwned || []), id]; s.court = id; save(); return true;
    },
    court: () => (Story.ownsCourt(s.court) ? s.court : "classic"),
    setCourt(id) { if (Story.ownsCourt(id)) { s.court = id; save(); } },
    ownsTrack: (id) => id === "battle" || (s.tracksOwned || []).includes(id),
    buyTrack(id, price) {
      if ((s.tokens || 0) < price || Story.ownsTrack(id)) return false;
      s.tokens -= price; s.tracksOwned = [...(s.tracksOwned || []), id]; s.track = id; save(); return true;
    },
    track: () => (Story.ownsTrack(s.track) ? s.track : "battle"),
    setTrack(id) { if (Story.ownsTrack(id)) { s.track = id; save(); } },
    redeemed: (code) => (s.codes || []).includes(code),
    redeem(code, tokens) { s.codes = [...(s.codes || []), code]; s.tokens = (s.tokens || 0) + tokens; save(); },
    // ----- Locker Room -----
    skin: (cid) => (s.skins || {})[cid] || null,
    equipSkin(cid, rid) { if (rid) s.skins[cid] = rid; else delete s.skins[cid]; save(); },
    teamInfo: () => ({ name: s.teamName, logo: s.teamLogo, color: s.teamColor }),
    coach: () => ({ name: (s.coachName || "").trim() || "Coach", look: s.coachLook === "girl" ? "girl" : "boy" }),
    setCoach(k, v) { if (k === "name") s.coachName = String(v).slice(0, 16); if (k === "look") s.coachLook = v === "girl" ? "girl" : "boy"; save(); },
    seen: (id) => !!(s.seen || {})[id],
    markSeen(id) { s.seen = { ...(s.seen || {}), [id]: true }; save(); },
    setTeamInfo(k, v) { s["team" + k[0].toUpperCase() + k.slice(1)] = v; save(); },
  };
})();

// ---------- shared helpers for skins and team logos (used by the game, story and Customize screens) ----------
const logoSrc = (id) => `assets/logos/${id}.png`;
// A team logo: the white pixel icon on a rounded square of the team color
function logoCard(logo, color, cls = "") {
  return `<div class="logo-card ${cls}" style="--lc:${color}"><img src="${logoSrc(logo)}" alt=""></div>`;
}
// The picture to show for a Star: its equipped recolor if you own one, else the default look
function skinImg(c) {
  const rid = Story.skin(c.id);
  const r = rid && (c.recolors || []).find((x) => x.id === rid);
  return r && Story.ownsSkin(c.id, rid) ? r.img : c.looks[0];
}
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

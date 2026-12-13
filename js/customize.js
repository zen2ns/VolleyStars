// =====================================================================
//  VolleyStars Customize: the Shop (spend Star Tokens on recolors) and
//  the Locker Room (pick skins, and your Story team's name, logo and color).
// =====================================================================

const TEAM_LOGOS = ["star", "flame", "wave", "bolt", "leaf", "crown", "skull", "sun", "moon", "heart", "shield", "snowflake",
  "mushroom", "paw", "fox", "fish", "castle", "pumpkin", "beetle", "mountain", "drop", "spiral", "eye", "trophy", "ball",
  "anchor", "wing", "rocket", "clover", "gem"];
const TEAM_COLORS = ["#2f6fdd", "#22a6e0", "#17a99a", "#3aa845", "#8cbf26", "#e0a800", "#f07a1a", "#d93a3a",
  "#e04f9a", "#8a4fd8", "#8a5a3a", "#4a5a78"];

const tokenBadge = () => `<span class="token-badge"><span class="token-icon">★</span> ${Story.tokens()}</span>`;
function refreshTokenBadges() { document.querySelectorAll(".tokens-here").forEach((el) => { el.innerHTML = tokenBadge(); }); }

// ---------- Customize hub ----------
function renderCustomize() {
  previewing = null; // left the shop: any preview has stopped (the menu music is back)
  refreshTokenBadges();
  const t = Story.teamInfo();
  $("custTeamPreview").innerHTML = logoCard(t.logo, t.color, "big") + `<b>${escapeHtml(t.name)}</b>`;
}

// ---------- Shop ----------
let shopTab = "skins";
function renderShop() {
  refreshTokenBadges();
  $("shopTabSkins").classList.toggle("on", shopTab === "skins");
  $("shopTabCourts").classList.toggle("on", shopTab === "courts");
  $("shopTabMusic").classList.toggle("on", shopTab === "music");
  document.querySelector(".shop-tools").classList.toggle("hidden", shopTab !== "skins");
  $("shopGrid").classList.toggle("hidden", shopTab !== "skins");
  $("courtGrid").classList.toggle("hidden", shopTab !== "courts");
  $("musicShop").classList.toggle("hidden", shopTab !== "music");
  if (shopTab !== "music") stopPreview();
  if (shopTab === "courts") { renderCourtShop(); return; }
  if (shopTab === "music") { renderMusicShop(); return; }
  const grid = $("shopGrid");
  grid.innerHTML = "";
  const owned = Story.collection();
  const withSkins = CREATURES.filter((c) => (c.recolors || []).length);
  const available = withSkins.filter((c) => owned[c.id] > 0);
  const lockedCount = withSkins.length - available.length;
  // search, filters and sorting
  const q = $("shopSearch").value.trim().toLowerCase();
  const sort = $("shopSort").value;
  const RANK = "SABCD";
  let items = available.flatMap((c) => c.recolors.map((r) => ({ c, r, price: STAR_TOKENS.price[c.rank], have: Story.ownsSkin(c.id, r.id) })));
  if (q) items = items.filter(({ c, r }) => c.name.toLowerCase().includes(q) || r.name.toLowerCase().includes(q));
  if ($("shopHideOwned").checked) items = items.filter((it) => !it.have);
  if ($("shopAfford").checked) items = items.filter((it) => !it.have && Story.tokens() >= it.price);
  const byName = (a, b) => a.c.name.localeCompare(b.c.name) || a.r.name.localeCompare(b.r.name);
  const cmp = {
    name: byName,
    rankHigh: (a, b) => RANK.indexOf(a.c.rank) - RANK.indexOf(b.c.rank) || byName(a, b),
    rankLow: (a, b) => RANK.indexOf(b.c.rank) - RANK.indexOf(a.c.rank) || byName(a, b),
    priceLow: (a, b) => a.price - b.price || byName(a, b),
    priceHigh: (a, b) => b.price - a.price || byName(a, b),
    skin: (a, b) => a.r.name.localeCompare(b.r.name) || byName(a, b),
  }[sort] || byName;
  items.sort(cmp);
  if (available.length && !items.length) grid.innerHTML = '<p class="muted center shop-empty">No recolors match. Try a different search or filter.</p>';
  items.forEach(({ c, r, price, have }) => {
    const afford = Story.tokens() >= price;
    const card = document.createElement("div");
    card.className = "shop-card" + (have ? " owned" : "");
    card.innerHTML = `
      <div class="shop-pics">
        <img src="${spriteSrc(c.looks[0])}" alt="" class="shop-old">
        <span class="shop-arrow">▸</span>
        <img src="${spriteSrc(r.img)}" alt="">
      </div>
      <div class="shop-name">${c.name} <span class="rank-chip" style="--rk:${RANKS[c.rank].color}">${c.rank}</span></div>
      <div class="shop-skin">${r.name}</div>
      <button class="btn small ${have ? "secondary" : ""}" ${have || !afford ? "disabled" : ""}>
        ${have ? "Owned ✓" : `<span class="token-icon">★</span> ${price}`}</button>`;
    if (!have && afford) {
      card.querySelector("button").addEventListener("click", () => {
        if (Story.buySkin(c.id, r.id, price)) {
          Sound.play("ult");
          toast(`Bought ${c.name}'s ${r.name} recolor! It's now equipped.`);
          renderShop();
        }
      });
    }
    grid.appendChild(card);
  });
  $("shopNote").textContent = !available.length
    ? "Recruit Stars in Story mode to unlock their recolors here."
    : lockedCount > 0 ? `${lockedCount} more Star${lockedCount === 1 ? "" : "s"} with recolors to discover in Story mode.` : "Every recolor is unlocked!";
}

// Courts: floor designs for Free Play and Online
function renderCourtShop() {
  const grid = $("courtGrid");
  grid.innerHTML = "";
  COURTS.forEach((c) => {
    const have = Story.ownsCourt(c.id), afford = Story.tokens() >= c.price;
    const card = document.createElement("div");
    card.className = "shop-card court-card" + (have ? " owned" : "");
    card.innerHTML = `${courtThumb(c.id, "big")}
      <div class="shop-name">${c.name}</div>
      <div class="muted small center">${c.text}</div>
      <button class="btn small ${have ? "secondary" : ""}" ${have || !afford ? "disabled" : ""}>
        ${have ? "Owned ✓" : `<span class="token-icon">★</span> ${c.price}`}</button>`;
    if (!have && afford) {
      card.querySelector("button").addEventListener("click", () => {
        if (Story.buyCourt(c.id, c.price)) {
          Sound.play("ult");
          toast(`Bought the ${c.name}! Pick it in Free Play or when hosting online.`);
          renderShop();
        }
      });
    }
    grid.appendChild(card);
  });
  $("shopNote").textContent = "Courts are used in Free Play and when you host an Online game. Story battles have their own courts.";
}
// ---------- Music: Meowzart's shop (battle tracks for Free Play) ----------
let previewing = null;
function stopPreview() {
  if (!previewing) return;
  previewing = null;
  Sound.music("menu");
}
function renderMusicShop() {
  const list = $("trackList");
  list.innerHTML = "";
  const sort = $("trackSort").value;
  const tracks = [...TRACKS];
  if (sort === "name") tracks.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === "priceLow") tracks.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  if (sort === "priceHigh") tracks.sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
  tracks.forEach((t) => {
    const have = Story.ownsTrack(t.id), afford = Story.tokens() >= t.price, picked = Story.track() === t.id;
    const row = document.createElement("div");
    row.className = "track-row" + (have ? " owned" : "") + (previewing === t.id ? " playing" : "");
    row.innerHTML = `<button class="btn small secondary track-play" title="Preview"><i class="${previewing === t.id ? "ico-stop" : "ico-play"}"></i></button>
      <div class="track-info"><b>${t.name}</b><span class="muted small">${t.text}</span></div>
      <button class="btn small ${have ? "secondary" : ""} track-buy" ${(have && picked) || (!have && !afford) ? "disabled" : ""}>
        ${have ? (picked ? "Playing in Free Play ✓" : "Use in Free Play") : `<span class="token-icon">★</span> ${t.price}`}</button>`;
    row.querySelector(".track-play").addEventListener("click", () => {
      if (previewing === t.id) stopPreview();
      else { previewing = t.id; Sound.music(t.file, { restart: true }); }
      renderMusicShop();
    });
    row.querySelector(".track-buy").addEventListener("click", () => {
      if (have) { Story.setTrack(t.id); Sound.play("click"); catSay(`"${t.name}"? Excellent taste. I'll play it next time you're in Free Play.`); }
      else if (Story.buyTrack(t.id, t.price)) {
        Sound.play("ult");
        catSay(`Ka-ching! "${t.name}" is yours. It'll play during your Free Play matches.`);
        refreshTokenBadges();
      }
      renderMusicShop();
    });
    list.appendChild(row);
  });
  $("shopNote").textContent = "Tracks play during your Free Play matches. Pick one here or in Free Play's team setup.";
}
// click Meowzart and he'll tell you something
const CAT_LINES = [
  "I only know one song. It's all of them.",
  "People ask if I can read music. I can't even read.",
  "Spike to the beat. Bump on the off-beat. Set... whenever, honestly.",
  "Fun fact: a keyboard has 88 keys. I have learned 6.",
  "Don't touch the keyboard. Don't touch the cat. Mostly don't touch the cat.",
  "Rokanock asked for a drum solo. I told him I'm a keyboard cat.",
  "This next one's called 'I Knocked It Off The Table'. It's a ballad.",
  "Prices are firm. Like my paws. Which are soft. Forget I said that.",
  "I tried playing at a match once. Vampyrix drained my battery.",
  "Every sale goes to my nap fund.",
  "Requests? Sure. I'll ignore them, but sure.",
  "My agent says I'm 'the cat's meow'. My agent is also a cat.",
  "Purr-chase something. Get it? ...I'll see myself out.",
  "Turtillery wanted a cannon remix. I said boom-tss.",
];
let catLast = -1, catTimer = null;
function catSay(text) {
  const b = $("catBubble");
  b.textContent = text;
  b.classList.remove("talk"); void b.offsetWidth; b.classList.add("talk");
}
$("musicCat").addEventListener("click", () => {
  let i;
  do i = Math.floor(Math.random() * CAT_LINES.length); while (i === catLast && CAT_LINES.length > 1);
  catLast = i;
  Sound.blip(1.4 + Math.random() * 0.8);
  const img = $("musicCat");
  img.classList.remove("bop"); void img.offsetWidth; img.classList.add("bop");
  catSay(CAT_LINES[i]);
});
$("trackSort").addEventListener("change", renderMusicShop);
$("shopTabMusic").addEventListener("click", () => { shopTab = "music"; Sound.play("click"); renderShop(); });
$("shopTabSkins").addEventListener("click", () => { shopTab = "skins"; Sound.play("click"); renderShop(); });
$("shopTabCourts").addEventListener("click", () => { shopTab = "courts"; Sound.play("click"); renderShop(); });

["shopSearch", "shopSort", "shopAfford", "shopHideOwned"].forEach((id) =>
  $(id).addEventListener(id === "shopSearch" ? "input" : "change", renderShop));

// ---------- Locker Room ----------
function renderLocker() {
  const t = Story.teamInfo();
  $("teamNameInput").value = t.name;
  // you, the coach
  const me = Story.coach();
  if (document.activeElement !== $("coachNameInput")) $("coachNameInput").value = me.name === "Coach" ? "" : me.name;
  $("lookBoy").classList.toggle("on", me.look === "boy");
  $("lookGirl").classList.toggle("on", me.look === "girl");
  Dialogue.portrait($("coachPortrait"), "player", "happy");
  $("lockerPreview").innerHTML = logoCard(t.logo, t.color, "big") + `<b>${escapeHtml(t.name)}</b>`;
  // colors
  const cols = $("colorSwatches");
  cols.innerHTML = "";
  TEAM_COLORS.forEach((col) => {
    const b = document.createElement("button");
    b.className = "swatch" + (col === t.color ? " on" : "");
    b.style.background = col;
    b.title = col;
    b.addEventListener("click", () => { Story.setTeamInfo("color", col); Sound.play("click"); renderLocker(); });
    cols.appendChild(b);
  });
  // logos
  const logos = $("logoGrid");
  logos.innerHTML = "";
  TEAM_LOGOS.forEach((lg) => {
    const b = document.createElement("button");
    b.className = "logo-pick" + (lg === t.logo ? " on" : "");
    b.innerHTML = logoCard(lg, t.color);
    b.title = lg;
    b.addEventListener("click", () => { Story.setTeamInfo("logo", lg); Sound.play("click"); renderLocker(); });
    logos.appendChild(b);
  });
  // skins: every Star you've collected that has recolors
  const box = $("skinList");
  box.innerHTML = "";
  const owned = Story.collection();
  const list = CREATURES.filter((c) => (c.recolors || []).length && owned[c.id] > 0);
  if (!list.length) box.innerHTML = '<p class="muted">Recruit Stars in Story mode, then buy their recolors in the Shop.</p>';
  list.forEach((c) => {
    const row = document.createElement("div");
    row.className = "skin-row";
    row.innerHTML = `<div class="skin-name">${c.name}</div><div class="skin-opts"></div>`;
    const opts = row.querySelector(".skin-opts");
    const cur = Story.skin(c.id);
    [{ id: null, name: "Default", img: c.looks[0] }, ...c.recolors].forEach((r) => {
      const have = !r.id || Story.ownsSkin(c.id, r.id);
      const on = have && (r.id ? cur === r.id && Story.ownsSkin(c.id, r.id) : !cur || !Story.ownsSkin(c.id, cur));
      const b = document.createElement("button");
      b.className = "skin-opt" + (on ? " on" : "") + (have ? "" : " locked");
      b.disabled = !have;
      b.title = have ? r.name : `${r.name} (buy it in the Shop)`;
      b.innerHTML = `<img src="${spriteSrc(r.img)}" alt=""><span>${have ? r.name : ico("lock") + " " + r.name}</span>`;
      if (have) b.addEventListener("click", () => { Story.equipSkin(c.id, r.id); Sound.play("click"); renderLocker(); });
      opts.appendChild(b);
    });
    box.appendChild(row);
  });
}
$("teamNameInput").addEventListener("input", (e) => {
  const v = e.target.value.replace(/\s+/g, " ").slice(0, 18);
  Story.setTeamInfo("name", v.trim() || "My Team");
  $("lockerPreview").querySelector("b").textContent = v.trim() || "My Team";
});

$("coachNameInput").addEventListener("input", () => { Story.setCoach("name", $("coachNameInput").value); });
$("lookBoy").addEventListener("click", () => { Story.setCoach("look", "boy"); Sound.play("click"); renderLocker(); });
$("lookGirl").addEventListener("click", () => { Story.setCoach("look", "girl"); Sound.play("click"); renderLocker(); });

// =====================================================================
//  VolleyStars game screens: team builder + match flow + animations.
// =====================================================================

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const other = Rules.otherSide;
const byId = (id) => CREATURES.find((c) => c.id === id);

const STATS = [
  ["str", "STR", "#ff8a8a", "Strength"],
  ["ctrl", "CTL", "#7ad8ff", "Control"],
  ["def", "DEF", "#45d483", "Defense"],
  ["per", "PER", "#ffd65c", "Perception"],
];
const CLASS_SHORT = { receiver: "REC", setter: "SET", spiker: "SPK" };

function badgesHTML(c) {
  return `<div class="badges">${c.classes.map((k) => `<span class="badge ${k}">${CLASS_SHORT[k]}</span>`).join("")}</div>`;
}

// ---------------- tooltip ----------------
const tip = $("tooltip");
function rankHTML(c) {
  const r = RANKS[c.rank] || RANKS.D;
  return `<span class="rk rk-${c.rank}" style="--rk:${r.color}">${c.rank}</span>`;
}
function tooltipHTML(c) {
  const live = c.cooldown !== undefined
    ? `<div class="tip-ab">${c.cooldown > 0 ? `Ability recharging: ${c.cooldown} rall${c.cooldown === 1 ? "y" : "ies"}` : `Ability ready ${ico("sparkle")}`}${c.winded > 0 ? `<br>${ico("wind")} Winded: spikes weaker` : ""}` +
      (c.burn > 0 ? `<br>${ico("fire")} Burned (${c.burn}): digs and passes worse` : "") + (c.poison > 0 ? `<br>${ico("poison")} Poisoned (${c.poison}): digs and passes worse` : "") +
      (c.chill > 0 ? `<br>${ico("ice")} Chilled (${c.chill}): spikes 20% weaker` : "") + (c.shock > 0 ? `<br>${ico("bolt")} Shocked (${c.shock}): blocks worse, ability can't recharge` : "") + `</div>` : "";
  // rank only shows on the team select screen (in a match, creatures carry a cooldown field)
  return `${c.cooldown === undefined ? rankHTML(c) + " " : ""}<b>${c.name}</b> <span class="muted">${c.classes.join(", ")}</span>` +
    STATS.map(([k, , , full]) => `<div>${full}: ${c[k]}</div>`).join("") +
    `<div class="tip-ab"><i>Passive · ${c.passive.name}:</i> ${c.passive.text}</div>` +
    `<div class="tip-ab"><i>Active · ${c.active.name}:</i> ${c.active.text}</div>` +
    (c.rgNames && c.rgNames.length ? `<div class="tip-ab"><i>Skills:</i> ${c.rgNames.map(escapeHtml).join(", ")}</div>` : "") + live;
}
function attachTooltip(el, getCreature) {
  // The box stays right beside the cursor: just right of it (left of it near the right edge),
  // starting at the cursor's height and sliding up only as far as it needs to fit on screen.
  const move = (e) => {
    const W = window.innerWidth, H = window.innerHeight, gap = 16, pad = 8;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = e.clientX + gap;
    if (x + w > W - pad) x = e.clientX - gap - w;          // no room on the right: sit on the left
    const y = Math.min(e.clientY + gap, H - h - pad);        // slide up just enough to fit
    tip.style.left = Math.max(pad, x) + "px";
    tip.style.top = Math.max(pad, y) + "px";
  };
  el.addEventListener("mouseenter", (e) => {
    const c = getCreature();
    if (!c) return;
    if (typeof M !== "undefined" && M && M.aimMode) return; // aiming / shifting: the court stays clear
    tip.innerHTML = tooltipHTML(c);
    tip.classList.remove("hidden");
    move(e); // after it's visible, so its real size can be measured
  });
  el.addEventListener("mousemove", move);
  el.addEventListener("mouseleave", () => tip.classList.add("hidden"));
}

// =====================================================================
//  TEAM BUILDER
// =====================================================================
// slots[pos] = creature id; looks[id] = which picture to use
const builder = { slots: {}, looks: {}, selected: null, ult: "nuclear" };
Rules.POSITIONS.forEach((p) => { builder.slots[p] = null; });

try {
  const saved = JSON.parse(localStorage.getItem("volleystars-team-v2") || "null");
  if (saved) {
    Rules.POSITIONS.forEach((p) => { builder.slots[p] = saved.slots[p] && byId(saved.slots[p]) ? saved.slots[p] : null; });
    builder.looks = saved.looks || {};
    if (saved.ult && (CONFIG.ultimates[saved.ult] || CONFIG.rogueUltimates[saved.ult])) builder.ult = saved.ult;
    if (saved.difficulty) $("difficulty").value = saved.difficulty;
  }
} catch (e) { /* no saved team */ }

function saveTeam() {
  if (builder.mode === "online") return; // online teams are picked fresh each match
  if (builder.mode === "story") { Story.saveTeam(builder.slots, builder.looks, builder.ult); return; }
  try {
    localStorage.setItem("volleystars-team-v2", JSON.stringify({
      slots: builder.slots, looks: builder.looks, difficulty: $("difficulty").value, ult: builder.ult,
    }));
  } catch (e) { /* storage not available */ }
}

// ---------- sprites: trim the empty space around each drawing so all creatures look even ----------
const SPRITE = {};
const SPRITE_DIM = {}; // trimmed drawing size in pixels, used to size creatures on court
const spriteSrc = (src) => SPRITE[src] || src;
// Inline style that shrinks small-drawing Stars (their "size") in menus, same as on court.
const sizeStyle = (c, flip = false) => {
  // never grow past the tile in menus (big on-court sizes like Zigazolt's would overflow).
  // A Star can set its own menu size (menuSize) when its court size looks wrong on a card.
  const s = c.menuSize ?? Math.min(c.size ?? 1, 1);
  const t = (flip ? "scaleX(-1) " : "") + (s !== 1 ? `scale(${s})` : "");
  return t ? ` style="transform:${t.trim()};transform-origin:50% 100%"` : "";
};
// A Star scaled up for menus (menuSize > 1) must still fit inside its box: on a big card it can be
// large, in a small slot (like the starting positions) it shrinks just enough to stay inside the edges.
function clampSprite(img) {
  const m = /scale\(([\d.]+)\)/.exec(img.style.transform || "");
  if (!m || +m[1] <= 1) return;
  const box = img.parentElement && img.parentElement.getBoundingClientRect();
  if (!box || !box.width || !img.naturalWidth) return;
  // width actually drawn inside the (object-fit: contain) image box, before scaling
  const drawn = Math.min(img.offsetWidth, img.offsetHeight * img.naturalWidth / img.naturalHeight);
  const fit = (box.width - 10) / drawn;
  if (+m[1] > fit) img.style.transform = img.style.transform.replace(m[0], `scale(${Math.max(1, fit).toFixed(3)})`);
}
new MutationObserver((muts) => muts.forEach((mu) => mu.addedNodes.forEach((n) => {
  if (n.nodeType !== 1) return;
  const imgs = n.tagName === "IMG" ? [n] : n.querySelectorAll("img[style*='scale']");
  imgs.forEach((i) => (i.complete ? requestAnimationFrame(() => clampSprite(i)) : i.addEventListener("load", () => clampSprite(i), { once: true })));
}))).observe(document.documentElement, { childList: true, subtree: true });

function trimSprite(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement("canvas");
        cv.width = img.width; cv.height = img.height;
        const ctx = cv.getContext("2d");
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
        let x0 = cv.width, y0 = cv.height, x1 = -1, y1 = -1;
        for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
          if (d[(y * cv.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        }
        if (x1 >= x0) {
          const out = document.createElement("canvas");
          out.width = x1 - x0 + 3; out.height = y1 - y0 + 3;
          out.getContext("2d").drawImage(cv, x0, y0, out.width - 2, out.height - 2, 1, 1, out.width - 2, out.height - 2);
          SPRITE[src] = out.toDataURL();
          SPRITE_DIM[src] = { w: x1 - x0 + 1, h: y1 - y0 + 1 };
        }
      } catch (e) { /* e.g. opened as a local file: keep the original picture */ }
      resolve();
    };
    img.onerror = () => resolve();
    img.src = src;
  });
}
Promise.all(CREATURES.flatMap((c) => [...c.looks, ...(c.recolors || []).map((r) => r.img)]).map(trimSprite)).then(() => { if (!M) renderBuilder(); });

const lookOf = (c) => spriteSrc(skinImg(c)); // the Locker Room skin (or default look)
const placedPos = (id) => Rules.POSITIONS.find((p) => builder.slots[p] === id);
const usedCount = (id) => Rules.POSITIONS.filter((p) => builder.slots[p] === id).length;
// How many copies of a Star you may place: Story = copies owned; online drafts/collection = your limits
const storyLimit = (id) => (builder.mode === "story" ? Story.owned(id)
  : builder.mode === "online" && builder.online.limits ? builder.online.limits[id] || 0 : Infinity);

// Open the team builder for "free" play or a "story" battle ({ region, battle }).
// Free play and story each remember their own last team.
function enterBuilder(mode, opts = {}) {
  if (builder.mode !== "story" && builder.mode !== "online") builder._free = { slots: { ...builder.slots }, looks: { ...builder.looks }, ult: builder.ult };
  builder.mode = mode;
  builder.selected = null;
  if (mode === "story") {
    builder.region = opts.region;
    builder.battle = opts.battle;
    const t = Story.team();
    builder.slots = t.slots; builder.looks = t.looks; builder.ult = t.ult;
    // drop anything you no longer have enough copies of
    Rules.POSITIONS.forEach((p) => { const id = builder.slots[p]; if (id && usedCount(id) > Story.owned(id)) builder.slots[p] = null; });
  } else if (mode === "online") {
    // opts: { limits: {id: copies} | null, ults: [...], title, start: slots to begin from }
    builder.online = { ...opts, ready: false };
    builder.slots = {};
    Rules.POSITIONS.forEach((p) => { builder.slots[p] = null; });
    const start = opts.start || {};
    Rules.POSITIONS.forEach((p) => { const id = start[p]; if (id && byId(id) && usedCount(id) < storyLimit(id)) builder.slots[p] = id; });
    if (!opts.ults.includes(builder.ult)) builder.ult = opts.ults[0] || null;
  } else if (builder._free) {
    builder.slots = builder._free.slots; builder.looks = builder._free.looks; builder.ult = builder._free.ult || "nuclear";
  }
  setupOpponent();
  renderBuilder();
  showScreen("builder");
}

function renderRoster() {
  const roster = $("roster");
  roster.innerHTML = "";
  const order = "SABCD";
  const limited = builder.mode === "story" || (builder.mode === "online" && builder.online.limits);
  const list = limited ? CREATURES.filter((c) => storyLimit(c.id) > 0) : CREATURES;
  [...list].sort((a, b) => order.indexOf(a.rank) - order.indexOf(b.rank)).forEach((c) => {
    const card = document.createElement("div");
    const count = usedCount(c.id);
    card.className = "card" + (builder.selected === c.id ? " selected" : "");
    card.innerHTML = `
      ${limited ? `<span class="on-team${count >= storyLimit(c.id) ? " full" : ""}">${count} / ${storyLimit(c.id)}</span>`
        : count ? `<span class="on-team">×${count}</span>` : ""}
      <img src="${lookOf(c)}" alt="${c.name}"${sizeStyle(c)}>
      <div class="name">${rankHTML(c)} ${c.name}</div>
      ${badgesHTML(c)}
      ${STATS.map(([k, short, color]) => `
        <div class="stat-row"><span>${short}</span>
          <div class="stat-bar"><div style="width:${c[k]}%;background:${color}"></div></div>
          <span>${c[k]}</span></div>`).join("")}
      <div class="abil"><b>${c.passive.name}</b> (passive)<br><b>${c.active.name}</b> (active)</div>`;
    card.addEventListener("click", () => {
      builder.selected = builder.selected === c.id ? null : c.id;
      Sound.play("click");
      renderBuilder();
    });
    attachTooltip(card, () => c);
    roster.appendChild(card);
  });
}

const POS_NOTE = { 1: "Serves first", 2: "Front right", 3: "Front middle", 4: "Front left", 5: "Back left", 6: "Back middle" };

function renderBuilderGrid() {
  const grid = $("builderGrid");
  grid.innerHTML = "";
  Rules.POSITIONS.forEach((p) => {
    const cell = document.createElement("div");
    cell.style.gridRow = Rules.lane("player", p) + 1;
    cell.style.gridColumn = Rules.isFront(p) ? 2 : 1;
    const id = builder.slots[p];
    cell.className = "bcell" + (id ? " filled" : "");
    cell.innerHTML = `<span class="pos-num">${p}</span>` +
      (id ? `<img src="${lookOf(byId(id))}" alt=""${sizeStyle(byId(id))}><div class="cname">${byId(id).name}</div>` : "") +
      `<span class="pos-note">${POS_NOTE[p]}</span>`;
    if (id) attachTooltip(cell, () => byId(builder.slots[p]));
    cell.addEventListener("click", () => {
      tip.classList.add("hidden");
      if (builder.mode === "online" && builder.online.ready) return; // locked in
      if (builder.selected) {
        if (builder.slots[p] !== builder.selected && usedCount(builder.selected) >= storyLimit(builder.selected)) {
          $("builderMsg").textContent = builder.mode === "online"
            ? `You only have ${storyLimit(builder.selected)} ${byId(builder.selected).name} for this match.`
            : `You only have ${Story.owned(builder.selected)} ${byId(builder.selected).name}. Recruit more in Story battles!`;
          Sound.play("miss");
          return;
        }
        builder.slots[p] = builder.selected; // stays selected so you can place copies
        Sound.play("click");
      } else if (id) {
        builder.slots[p] = null;
      } else {
        $("builderMsg").textContent = "Pick a Star from the list first.";
        return;
      }
      renderBuilder();
    });
    grid.appendChild(cell);
  });
}

function renderUltPick() {
  const box = $("ultPick");
  box.innerHTML = "";
  let ids = builder.mode === "online" ? builder.online.ults : Object.keys(CONFIG.ultimates);
  if (builder.mode === "story") {
    ids = Story.ults();
    if (!ids.includes(builder.ult)) builder.ult = ids[0] || null;
    if (!ids.length) {
      box.innerHTML = '<p class="muted small ult-none">No ultimates yet. Win a Regional Championship to unlock one!</p>';
      return;
    }
  }
  if (builder.mode !== "story" && builder.mode !== "online") {
    // free play: every ultimate in one dropdown, with the chosen one's description underneath
    ids = [...Object.keys(CONFIG.ultimates), ...Object.keys(CONFIG.rogueUltimates)]; // the roguelike ones too
    if (!ids.includes(builder.ult)) builder.ult = ids[0];
    const sel = document.createElement("select");
    sel.className = "shop-select ult-select";
    ids.forEach((id) => { const o = document.createElement("option"); o.value = id; o.textContent = Rules.ultInfo(id).name; o.selected = id === builder.ult; sel.appendChild(o); });
    sel.addEventListener("change", () => { builder.ult = sel.value; Sound.play("click"); renderBuilder(); });
    const desc = document.createElement("p");
    desc.className = "muted small ult-desc";
    desc.textContent = Rules.ultInfo(builder.ult).text;
    box.classList.add("ult-drop");
    box.append(sel, desc);
    return;
  }
  box.classList.remove("ult-drop");
  ids.map((id) => [id, CONFIG.ultimates[id]]).forEach(([id, u]) => {
    const b = document.createElement("button");
    b.className = "ult-card" + (builder.ult === id ? " on" : "");
    b.innerHTML = `<b>${u.name}</b><span>${u.text}</span>`;
    b.addEventListener("click", () => {
      if (builder.mode === "online" && builder.online.ready) return;
      builder.ult = id; Sound.play("click"); renderBuilder();
    });
    box.appendChild(b);
  });
}

// ---------- opponent (path checkpoint or random CPU team) ----------
const DIFF_NAME = { easy: "Easy", normal: "Medium", hard: "Hard" };
function setupOpponent() {
  if (builder.mode === "online") return; // the opponent is a real player
  if (builder.mode === "story") {
    const reg = REGIONS[builder.region], bt = reg.battles[builder.battle];
    const sk = storySkill(builder.region, builder.battle);
    builder.opp = {
      team: { ...bt.team }, looks: {}, ult: bt.ult, smart: sk.smart, timing: sk.timing, clumsy: bt.clumsy || 0,
      name: bt.name, coach: bt.coach || null, shadow: bt.shadow || null,
      tagline: `${bt.coach ? `Coach ${castOf(bt.coach).name} · ` : ""}${reg.name} · ${bt.champion ? "Regional Championship" : `Battle ${builder.battle + 1} of ${reg.battles.length}`}`,
    };
    return;
  }
  const diff = $("difficulty").value, d = CONFIG.difficulty[diff];
  const at = AI.buildTeam(CREATURES, d.team);
  const team = {}, looks = {};
  Rules.POSITIONS.forEach((p) => { team[p] = at[p].id; looks[p] = at[p].looks.indexOf(at[p].img); });
  builder.opp = {
    team, looks, ult: Object.keys(CONFIG.ultimates)[Math.floor(Math.random() * 3)],
    smart: d.smart, timing: d.timing, name: "Random CPU team", tagline: `${DIFF_NAME[diff]} difficulty`,
  };
}
function renderOpponent() {
  $("oppReroll").classList.toggle("hidden", builder.mode !== "free");
  document.querySelector(".opp-panel .court-preview").classList.toggle("hidden", builder.mode === "online");
  if (builder.mode === "online") {
    // a real opponent: show who they are and whether they're ready (their team stays secret until the VS)
    const o = Online.opponent() || { name: "Opponent", logo: "ball", color: "#c92a3a" };
    $("oppName").innerHTML = `<div class="opp-id">${logoCard(o.logo, o.color, "big")}<span>${escapeHtml(o.name)}</span></div>`;
    $("oppTag").textContent = Online.oppReady() ? "Ready! ✓" : "Building their team…";
    $("oppGrid").innerHTML = "";
    $("oppInfo").innerHTML = Online.draftSummary();
    return;
  }
  if (!builder.opp) setupOpponent();
  const o = builder.opp;
  $("oppName").textContent = o.name;
  $("oppTag").textContent = o.tagline;
  const grid = $("oppGrid");
  grid.innerHTML = "";
  Rules.POSITIONS.forEach((p) => {
    const c = byId(o.team[p]);
    const cell = document.createElement("div");
    cell.style.gridRow = Rules.lane("cpu", p) + 1;
    cell.style.gridColumn = Rules.isFront(p) ? 1 : 2;
    cell.className = "bcell filled opp-cell";
    const src = spriteSrc(c.looks[o.looks[p] || 0] || c.looks[0]);
    const flip = sizeStyle(c, (c.faces || "left") === "right");
    const sh = isShadowAt(o.shadow, p);
    cell.innerHTML = `<span class="pos-num">${p}</span><img src="${src}" alt=""${flip}${sh ? ' class="shadowed"' : ""}><div class="cname">${rankHTML(c)} ${sh ? "Shadow " : ""}${c.name}</div>`;
    attachTooltip(cell, () => c);
    grid.appendChild(cell);
  });
  const skill = o.smart >= 0.6 ? "Hard" : o.smart >= 0.2 ? "Medium" : "Easy";
  const courtId = builder.mode === "story" ? storyCourt(builder.region, builder.battle) : Story.court();
  $("oppInfo").innerHTML = `Ultimate: <b>${o.ult ? CONFIG.ultimates[o.ult].name : "None"}</b> · CPU skill: <b>${skill}</b>` +
    `<div class="opp-court">${courtThumb(courtId)} Court: <b>${courtById(courtId).name}</b></div>`;
}

// Free Play: pick any court you own (more in the Shop)
function renderCourtPick() {
  const sel = $("courtPick");
  sel.innerHTML = COURTS.filter((c) => Story.ownsCourt(c.id)).map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
  sel.value = Story.court();
}
$("courtPick").addEventListener("change", () => { Story.setCourt($("courtPick").value); renderOpponent(); });
// Free Play: pick any battle track you own (more from Meowzart in the Shop)
function renderTrackPick() {
  const sel = $("trackPick");
  sel.innerHTML = TRACKS.filter((t) => Story.ownsTrack(t.id)).map((t) => `<option value="${t.id}">${t.name}</option>`).join("");
  sel.value = Story.track();
}
$("trackPick").addEventListener("change", () => Story.setTrack($("trackPick").value));

function renderBuilder() {
  renderUltPick();
  renderOpponent();
  const path = builder.mode === "story", online = builder.mode === "online";
  $("builderTitle").innerHTML = path
    ? `${REGIONS[builder.region].name}: ${REGIONS[builder.region].battles[builder.battle].champion ? `${ico("trophy")} Championship` : `Battle ${builder.battle + 1}`}`
    : online ? escapeHtml(builder.online.title) : "Free Play";
  $("diffLabel").classList.toggle("hidden", path || online);
  $("courtLabel").classList.toggle("hidden", path || online);
  $("trackLabel").classList.toggle("hidden", builder.mode !== "free");
  renderTrackPick();
  if (!path && !online) renderCourtPick();
  $("startMatch").textContent = path ? "Challenge!" : online ? (builder.online.ready ? "Waiting for opponent…" : "Ready!") : "Start match";
  $("randomTeam").classList.toggle("hidden", path || (online && (!!builder.online.limits || builder.online.ready)));
  $("builder").classList.toggle("locked", online && builder.online.ready);
  const count = Rules.POSITIONS.filter((p) => builder.slots[p]).length;
  renderRoster();
  renderBuilderGrid();
  const ok = count === CONFIG.teamSize && (!online || (!builder.online.ready && (!!builder.ult || !builder.online.ults.length)));
  $("startMatch").disabled = !ok;
  $("builderMsg").textContent = online && builder.online.ready ? "Locked in! Waiting for your opponent to ready up."
    : count === CONFIG.teamSize
    ? `Team ready! ${byId(builder.slots[1]).name} serves first.`
    : `${count} / ${CONFIG.teamSize} placed.`;
  saveTeam();
}

$("randomTeam").addEventListener("click", () => {
  const at = AI.buildTeam(CREATURES);
  Rules.POSITIONS.forEach((p) => { builder.slots[p] = at[p].id; });
  builder.selected = null;
  renderBuilder();
});
$("difficulty").addEventListener("change", () => { saveTeam(); setupOpponent(); renderBuilder(); });
$("oppReroll").addEventListener("click", () => { setupOpponent(); Sound.play("click"); renderBuilder(); });
$("startMatch").addEventListener("click", () => {
  if (builder.mode === "online") {
    builder.online.ready = true;
    Sound.play("ult");
    Online.ready({ slots: { ...builder.slots }, ult: builder.ult });
    renderBuilder();
    return;
  }
  startMatch();
});
renderBuilder();

// =====================================================================
//  MATCH
// =====================================================================
let M = null;
let matchToken = 0;
class Abort extends Error {}
function checkAlive(token) { if (token !== matchToken) throw new Abort(); }
// Online, a screen that has fallen behind the other plays its animations faster to catch up
const pace = () => (M && M.online && typeof Online !== "undefined" && Online.behind() ? 0.55 : 1);
async function wait(ms) { const t = matchToken; await sleep(ms * pace()); checkAlive(t); }

const teamOf = (side) => M[side];
const posOf = (team, c) => Rules.POSITIONS.find((p) => team.at[p] === c);
// What to call the other team: "CPU", or your online opponent's team name
const oppName = () => (M && M.online && M.teams ? M.teams.cpu.name : "CPU");
const who = (side, c) => `<span class="${side === "player" ? "you" : "cpu"}">${side === "player" ? "Your" : `${escapeHtml(oppName())}'s`} ${c.name}</span>`;
const sideWord = (side) => (side === "player" ? "Your" : `${oppName()}'s`);

function log(html) {
  const line = document.createElement("div");
  line.innerHTML = html;
  $("log").prepend(line);
}

// ---------- court geometry (percent of the court box) ----------
const XS = { player: { back: 17.75, front: 39.25, serve: 5 }, cpu: { front: 60.75, back: 82.25, serve: 95 } };
const LANE_Y = [31, 59, 87];
const HEAD = 16; // how far above the feet the ball sits

function homeFeet(side, pos) {
  return { x: XS[side][Rules.isFront(pos) ? "front" : "back"], y: LANE_Y[Rules.lane(side, pos)] };
}
// where the Star stands now: its home spot, plus any shift (aimed play moves Stars around)
function feet(side, pos) {
  const h = homeFeet(side, pos);
  const c = M && teamOf(side).at[pos];
  return c && c._off ? { x: h.x + c._off.x, y: h.y + c._off.y } : h;
}
// How tall the creature's drawing is on court (in % of court height); bigger creatures hold the ball higher
function headH(side, pos) { const c = M && teamOf(side).at[pos]; return c && c._headH ? c._headH : HEAD - 2.5; }
function headPt(side, pos) {
  const f = feet(side, pos), c = M && teamOf(side).at[pos];
  // holdX: the ball sits off-center (Turtillery: in the cannon's mouth), on the side the Star faces
  const dx = c && c._holdDx ? c._holdDx * (side === "player" ? 1 : -1) : 0;
  return { x: f.x + dx, y: f.y - headH(side, pos) - 2.5, gy: f.y };
}
// Creatures show bigger when their drawing is bigger; S and A ranks get a minimum boost.
function sizeOf(c) {
  const dim = SPRITE_DIM[c.img];
  const byArt = dim ? Rules.clamp(Math.max(dim.w, dim.h) / 140, 1, 1.9) : 1;
  const r = RANKS[c.rank] || RANKS.D;
  return Math.max(r.minSize, byArt) * (r.sizeBoost || 1) * (c.size || 1);
}

const elOf = new Map(); // creature instance -> its element on court
const hitOf = new Map(); // creature instance -> its click area (trimmed to its tile)
// Shadow Stars (Team Eclipse): a battle's  shadow: true  (whole team) or  shadow: [2, 4]  (those spots)
function isShadowAt(shadow, p) { return shadow === true || (Array.isArray(shadow) && shadow.includes(+p)); }

function startMatch() {
  const o = builder.opp;
  const cpuAt = {};
  Rules.POSITIONS.forEach((p) => { cpuAt[p] = Rules.makeInstance(byId(o.team[p]), o.looks[p] || 0); cpuAt[p].shadow = isShadowAt(o.shadow, p); });
  const at = {};
  Rules.POSITIONS.forEach((p) => {
    const base = byId(builder.slots[p]);
    at[p] = Rules.makeInstance(base, 0);
    at[p].img = skinImg(base);
  });
  Rules.unseed();
  beginMatch({
    diff: $("difficulty").value, smart: o.smart, timingSkill: o.timing, clumsy: o.clumsy || 0, mode: builder.mode, region: builder.region, battle: builder.battle,
    at, cpuAt, ult: builder.ult, cpuUlt: o.ult, serving: Math.random() < 0.5 ? "player" : "cpu",
    court: builder.mode === "story" ? storyCourt(builder.region, builder.battle) : Story.court(),
  });
}

// Online: both players' browsers start the same match from the same seed. Each sees itself as "player".
// cfg: { mine: {slots, imgs, ult}, theirs: {slots, imgs, ult}, seed, iServe, points, home }
function startOnlineMatch(cfg) {
  const inst = (side, t) => {
    const at = {};
    Rules.POSITIONS.forEach((p) => {
      const base = byId(t.slots[p]);
      at[p] = Rules.makeInstance(base, 0);
      // only accept pictures that really belong to this Star (its look or one of its recolors)
      const ok = [...base.looks, ...(base.recolors || []).map((r) => r.img)];
      at[p].img = ok.includes(t.imgs && t.imgs[p]) ? t.imgs[p] : base.looks[0];
      at[p].uid = ((side === "player") === cfg.home ? "h" : "a") + p; // same id on both screens
    });
    return at;
  };
  Rules.seed(cfg.seed);
  beginMatch({
    mode: "online", smart: 0.6, timingSkill: 0.6, at: inst("player", cfg.mine), cpuAt: inst("cpu", cfg.theirs),
    ult: cfg.mine.ult, cpuUlt: cfg.theirs.ult, serving: cfg.iServe ? "player" : "cpu", points: cfg.points, home: cfg.home,
    court: cfg.court,
  });
}

function beginMatch(cfg) {
  matchToken++;
  M = {
    diff: cfg.diff, smart: cfg.smart, timingSkill: cfg.timingSkill, clumsy: cfg.clumsy || 0, mode: cfg.mode, region: cfg.region, battle: cfg.battle,
    player: Rules.makeTeam("player", cfg.at, 1, cfg.ult),
    cpu: Rules.makeTeam("cpu", cfg.cpuAt, 1, cfg.cpuUlt),
    score: { player: 0, cpu: 0 },
    serving: cfg.serving,
    pending: null, armed: null, freeOn: false, ultArmed: false,
    mom: 0, poss: null, fx: new Set(),
    ball: { x: 50, y: 50, gy: 60 },
    online: cfg.mode === "online", home: cfg.home, acts: [], rally: 0, rogue: cfg.rogue || null,
  };
  // Aimed play (prototype): spikes / tips / serves aim at a spot; the defense blocks and shifts. Online keeps the classic rules for now.
  // Grid play (offline): the block goes up during the other team's set, any number of blockers, tips, and Stars move for feel.
  // (Aimed play, M.aim, was a prototype: spikes at free spots. It's switched off but kept.)
  M.aim = false;
  M.grid = !M.online && !(typeof Tutorial !== "undefined" && Tutorial.active());
  Rules.gridMode = M.grid;
  M.setHist = { player: [], cpu: [] }; // which row each side has been setting (the CPU reads yours)
  M.hist = { player: [], cpu: [] }; // where each side has been attacking (smart CPUs read it)
  M.tips = { player: 0, cpu: 0, n: { player: 0, cpu: 0 } };
  M.read = null;
  M.player.opp = M.cpu; M.cpu.opp = M.player; // some ultimates hit the other team
  if (M.mode === "rogue") Rogue.applyMods(M); // powerups: skills, training, curses (both teams)
  [M.player, M.cpu].forEach((T) => Rules.POSITIONS.forEach((p) => { T.at[p]._team = T; })); // a Star knows its team (status powerups)
  setupTeams();
  $("log").innerHTML = "";
  $("builder").classList.add("hidden");
  $("match").classList.remove("hidden");
  sizeMatch();
  Sound.music(battleMusic(), { restart: true }); // each match starts its track from the top
  buildCourt();
  applyCourt(cfg.court || "classic");
  updateScore();
  buildFlames();
  setMomentum(0);
  updateUltHUD();
  refreshControls();
  $("bagBtn").classList.toggle("hidden", M.mode !== "rogue"); $("bagPop").classList.add("hidden"); // Roguelike item bag
  if (M.mode === "story") {
    const sbt = REGIONS[M.region].battles[M.battle];
    M.pointsToWin = sbt.points || (sbt.champion ? 7 : 3);
    M.winBy = M.pointsToWin >= 7 ? 2 : 1;
  } else if (M.online) {
    M.pointsToWin = cfg.points;
    M.winBy = cfg.points >= 7 ? 2 : 1;
  } else if (M.mode === "rogue") {
    M.pointsToWin = cfg.points;
    M.winBy = 2;
  } else {
    M.pointsToWin = CONFIG.pointsToWin;
    M.winBy = CONFIG.winBy;
  }
  log(`Match start! ${M.serving === "player" ? "You serve" : `${oppName()} serves`} first. First to ${M.pointsToWin}.`);
  matchLoop(matchToken);
}

// ---------- team identity: names, logos and colors (Story mode) ----------
function mixHex(hex, to, t) { // blend a "#rrggbb" color toward another by t (0-1)
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
function setupTeams() {
  const story = M.mode === "story" || M.online || M.mode === "rogue"; // online and roguelike matches show both teams' identities too
  const bt = M.mode === "story" ? REGIONS[M.region].battles[M.battle] : null;
  const me = Story.teamInfo();
  const them = M.online ? Online.opponent() : M.mode === "rogue" ? M.rogue.team : bt && { name: bt.name, logo: bt.logo || "ball", color: bt.color || "#d93a3a" };
  M.teams = story
    ? { player: { name: me.name, logo: me.logo, color: me.color }, cpu: { name: them.name, logo: them.logo, color: them.color } }
    : { player: { name: "YOU", color: "#1f63c9" }, cpu: { name: "CPU", color: "#c92a3a" } };
  const root = document.documentElement.style;
  ["player", "cpu"].forEach((side) => {
    const col = M.teams[side].color, k = side === "player" ? "you" : "cpu";
    root.setProperty(`--${k}-c`, col);
    root.setProperty(`--${k}-l`, mixHex(col, "#ffffff", 0.35)); // lighter, for text and the momentum bar
    root.setProperty(`--${k}-xl`, mixHex(col, "#ffffff", 0.75));
  });
  if (!story) { // Free Play keeps the classic blue vs red
    root.setProperty("--you-l", "#4fa3ff"); root.setProperty("--cpu-l", "#ff5c6c");
    root.setProperty("--you-xl", "#bfe6ff"); root.setProperty("--cpu-xl", "#ffd0d4");
  }
  document.querySelector(".score-box.you .label").textContent = story ? me.name : "YOU";
  document.querySelector(".score-box.cpu .label").textContent = story ? them.name : "CPU";
  $("quitMatch").textContent = M.online ? "Leave match (forfeit)" : M.mode === "rogue" ? "Forfeit (lose a life)" : "Quit to team select";
  document.querySelector(".m-label.cpu").textContent = M.online ? "THEM" : "CPU";
}

function buildCourt() {
  const holder = $("creatures");
  holder.innerHTML = "";
  $("fxLayer").innerHTML = "";
  $("buffLayer").innerHTML = ""; buffEls.clear();
  elOf.clear();
  hitOf.clear();
  ["player", "cpu"].forEach((side) => {
    Rules.POSITIONS.forEach((p) => {
      const c = teamOf(side).at[p];
      const el = document.createElement("div");
      // face the net: player team looks right, CPU team looks left
      const facesLeft = (c.faces || "left") === "left";
      el.className = `crt ${side}` + ((side === "player") === facesLeft ? " flip" : "") + (c.shadow ? " shadowed" : "");
      el.innerHTML = `<div class="badge-fx"></div><div class="shadow"></div><div class="jumper"><div class="bob"><img src="${spriteSrc(c.img)}" alt="${c.name}"></div></div><div class="tag">${c.name}</div>`;
      const size = sizeOf(c);
      el.style.width = 7.5 * size + "%";
      const dim = SPRITE_DIM[c.img] || { w: 1, h: 1 };
      c._headH = 2 * 7.5 * size * Math.min(0.9, dim.h / dim.w); // drawing height as % of court height
      if (c.holdAt) c._headH *= c.holdAt; // the ball rests this far up the drawing instead of on top
      c._holdDx = (c.holdX || 0) * 7.5 * size; // (court-width %) sideways from the middle of the drawing
      const bob = el.querySelector(".bob");
      // sink: drawings whose lowest point is a dangling tail sit this much lower, so the body touches the floor
      if (c.sink) { bob.style.translate = `0 ${c.sink * 100}%`; c._headH *= 1 - c.sink; }
      if (c.shadowUp) el.querySelector(".shadow").style.translate = `0 ${-c.shadowUp * 100}%`; // tuck the shadow under the body
      // status flames sit just above the drawing's real top-right corner, not the corner of its (taller) box
      {
        const fx = el.querySelector(".badge-fx");
        const ar = dim.h / dim.w;                              // drawing height / width
        const hFrac = Math.min(0.9, ar) / 0.9;                 // share of the box height the drawing fills
        const wFrac = ar > 0.9 ? 0.9 / ar : 1;                 // share of the box width
        el.querySelector(".jumper").appendChild(fx);           // move with the Star (jumps, sinks)
        fx.style.top = ((1 - hFrac) + (c.sink || 0)) * 100 - 8 + "%";
        fx.style.right = ((1 - wFrac) / 2) * 100 - 4 + "%";
      }
      bob.style.animationDuration = (2 + Math.random() * 1.2).toFixed(2) + "s";
      bob.style.animationDelay = (-Math.random() * 3).toFixed(2) + "s";
      addIdleAnim(el, c);
      // Clicks go to a hitbox trimmed to the Star's own grid tile, so a big Star (Bramblehorn...) whose
      // drawing reaches into the tile above doesn't steal clicks meant for the Star standing there.
      const hit = document.createElement("div");
      hit.className = "crt-hit";
      hit.addEventListener("click", () => onCreatureClick(side, c));
      hit.addEventListener("mouseenter", () => { hit.style.cursor = el.classList.contains("pick-mate") || el.classList.contains("pick-opp") ? "pointer" : ""; showBlockers(side, c); });
      hit.addEventListener("mouseleave", clearBlockers);
      attachTooltip(hit, () => c);
      holder.appendChild(el);
      holder.appendChild(hit);
      elOf.set(c, el);
      hitOf.set(c, hit);
    });
  });
  placeAll();
  updateStatus();
  setBall(headPt(M.serving, 1));
  $("court").style.setProperty("--px", fxScale() + "px");
}

// Idle animation: a sprite sheet (made by tools/make_idle.py) laid exactly over the still picture.
// The still stays as the fallback until the sheet has loaded. Each Star starts on a random frame.
function addIdleAnim(el, c) {
  const A = typeof IDLE_ANIM !== "undefined" && IDLE_ANIM[c.img];
  if (!A || Settings.get().anim === false) return;
  // the still picture is drawn "contain"-fit into a box 1 wide by 0.9 tall, bottom-aligned
  const tw = A.w, th = A.h, s = Math.min(1 / tw, 0.9 / th);
  const dw = tw * s, dh = th * s, p = A.pad * s;
  const box = document.createElement("div");
  box.className = "anim";
  box.style.left = ((1 - dw) / 2 - p) * 100 + "%";
  box.style.top = ((0.9 - dh - p) / 0.9) * 100 + "%";
  box.style.width = (dw + 2 * p) * 100 + "%";
  box.style.height = ((dh + 2 * p) / 0.9) * 100 + "%";
  // the sheet is a grid of frames (cols across). One shared clock (IdleClock) picks the frame and
  // moves the grid so row and column always change together.
  const cols = A.cols || A.n, rows = Math.ceil(A.n / cols);
  const grid = document.createElement("div");
  grid.className = "anim-grid";
  grid.style.width = cols * 100 + "%";
  grid.style.height = rows * 100 + "%";
  const img = new Image();
  img.alt = "";
  img.onload = () => {
    // only play if the picture really has this grid (guards against a mismatched cached file)
    const ratio = (A.w + 2 * A.pad) / (A.h + 2 * A.pad);
    const fit = (img.naturalWidth / cols) / (img.naturalHeight / rows);
    if (Math.abs(fit - ratio) / ratio < 0.05) el.classList.add("animated");
  };
  img.src = A.sheet;
  grid.appendChild(img);
  box.appendChild(grid);
  el.querySelector(".bob").appendChild(box);
  IdleClock.add(grid, el.querySelector(".jumper"), A.n, cols, rows, A.ms);
}

// One requestAnimationFrame loop drives every idle animation. Each Star keeps its own play time,
// which stops while its jumper is frozen by the time-stop windup.
const IdleClock = (() => {
  const items = new Set();
  let last = 0, running = false;
  function tick(now) {
    const dt = last ? Math.min(now - last, 100) : 0;
    last = now;
    for (const it of items) {
      if (!it.grid.isConnected) { items.delete(it); continue; }
      if (!(it.jumper && it.jumper.classList.contains("ghosting"))) it.t += dt;
      const f = Math.floor(it.t / it.ms) % it.n;
      if (f === it.f) continue;
      it.f = f;
      const c = f % it.cols, r = Math.floor(f / it.cols);
      it.grid.style.transform = `translate3d(${(-c * 100) / it.cols}%, ${(-r * 100) / it.rows}%, 0)`;
    }
    if (items.size) requestAnimationFrame(tick);
    else { running = false; last = 0; }
  }
  return {
    add(grid, jumper, n, cols, rows, ms) {
      items.add({ grid, jumper, n, cols, rows, ms, t: Math.floor(Math.random() * n) * ms, f: -1 });
      if (!running) { running = true; requestAnimationFrame(tick); }
    },
  };
})();

// A Star's grid tile on the court (in % of the court): columns are 21.5 wide, rows 28 tall, feet 7 above the bottom
const TILE = { halfW: 10.75, up: 21, down: 7 };
function placeAll() {
  ["player", "cpu"].forEach((side) => {
    Rules.POSITIONS.forEach((p) => placeStar(side, p));
  });
}
// ms: how long the move takes (a dive is quick, drifting home is slow)
function placeStar(side, p, ms = null) {
  {
    {
      const c = teamOf(side).at[p];
      const el = elOf.get(c);
      const f = feet(side, p);
      const dur = ms != null ? ms + "ms" : ""; // "" = the normal 0.7s walk
      el.style.transitionDuration = dur; const h0 = hitOf.get(c); if (h0) h0.style.transitionDuration = dur;
      el.style.left = f.x + "%";
      el.style.top = f.y + "%";
      el.style.zIndex = 5 + Rules.lane(side, p);
      // hitbox = the Star's box (drawing + name tag) cut down to its own tile
      const hit = hitOf.get(c);
      if (hit) {
        const w = 7.5 * sizeOf(c), h = 1.8 * w + 5; // box height in % of court height (court is 2:1)
        const x0 = Math.max(f.x - w / 2, f.x - TILE.halfW), x1 = Math.min(f.x + w / 2, f.x + TILE.halfW);
        const y0 = Math.max(f.y - h, f.y - TILE.up), y1 = f.y + 1;
        hit.style.left = x0 + "%"; hit.style.top = y0 + "%";
        hit.style.width = x1 - x0 + "%"; hit.style.height = y1 - y0 + "%";
      }
    }
  }
}

// Winded = faded sprite; ability ready = glowing name; buff auras
function updateStatus() {
  ["player", "cpu"].forEach((side) => {
    const T = teamOf(side);
    Rules.POSITIONS.forEach((p) => {
      const c = T.at[p];
      const el = elOf.get(c);
      el.classList.toggle("winded", c.winded > 0);
      el.querySelector(".tag").classList.toggle("ready", c.cooldown === 0);
      // whose buff is this? personal ones belong to the Star; team ones to whoever used it
      const mine = Rules.PERSONAL_BUFFS.includes(c.active.id) ? !!c.buffOn : !!T.buffs[c.active.id] && !!T.buffBy && T.buffBy[c.active.id] === p;
      el.classList.toggle("hornwall", c.active.id === "hornWall" && mine);
      el.classList.toggle("roots", c.active.id === "thornWall" && mine);
      el.classList.toggle("stampede", !!T.buffs.stampede);
      el.classList.toggle("benighted", !!T.buffs.nightfall); // Batrix's Nightfall
      el.classList.toggle("dusky", !!T.buffs.twilight && !T.buffs.nightfall); // Nibbat's Twilight
      el.classList.toggle("blackedout", !!T.buffs.blackout); // Vampyrix's Blackout: even darker
      $(side === "player" ? "nightL" : "nightR").classList.toggle("on", !!T.buffs.nightfall);
      $(side === "player" ? "nightL" : "nightR").classList.toggle("dusk", !!T.buffs.twilight && !T.buffs.nightfall);
      $(side === "player" ? "nightL" : "nightR").classList.toggle("black", !!T.buffs.blackout);
      el.classList.toggle("bombard-charge", c.bombard === "charging"); // Turtillery charging
      el.classList.toggle("bombard-ready", c.bombard === "ready");
      el.classList.toggle("poisoned", c.poison > 0);
      // statuses show on the Star itself: a tint plus their own particles (see statusFxTick)
      el.classList.toggle("st-burn", c.burn > 0);
      el.classList.toggle("st-poison", c.poison > 0 && !(c.burn > 0));
      el.classList.toggle("st-chill", c.chill > 0 && !(c.burn > 0) && !(c.poison > 0));
      el.classList.toggle("st-shock", c.shock > 0);
      const badge = null; // buffs and statuses both show as effects on the court / the Star now (see updateBuffFx)
      setBadge(el, badge);
      el.classList.toggle("recovering", !!c.recovering);
      el.classList.toggle("fortress", !!T.buffs.fortress && Rules.isFront(p));
      el.classList.toggle("roots", (c.active.id === "thornWall" || c.active.id === "cactusCover") && mine);
    });
  });
  updateBuffFx();
}

// ---------- Roguelike triggered powerups ("when X happens, do Y") ----------
// effect: { h: "proc", on: event, v: chance, when: {...}, do: {...}, n: card name }
// events: spike (your spike reaches a digger), dig (you dug their spike), block, kill (your spike scored), ace,
//         point (you won a point), inflict (you gave a foe a status), afflicted (one of yours got a status)
const ST_FX = { burn: ["Burned!", "puff_fire"], poison: ["Poisoned!", "puff_toxic"], chill: ["Chilled!", "puff_ice"], shock: ["Shocked!", "puff_volt"] };
const neighborsOf = (p) => Rules.POSITIONS.filter((q) => q !== p &&
  ((Rules.isFront(q) === Rules.isFront(p) && Math.abs(Rules.lane("player", q) - Rules.lane("player", p)) === 1) ||
   (Rules.isFront(q) !== Rules.isFront(p) && Rules.lane("player", q) === Rules.lane("player", p))));
function inflictFx(victim, kind, rallies, src, srcC) {
  if (!victim || !victim._team) return false;
  const vs = victim._team.side, vp = posOf(victim._team, victim);
  if (!Rules.afflict(victim, kind, rallies, src, srcC)) return false;
  const h = headPt(vs, vp);
  pop(vs, vp, ST_FX[kind][0], "ability");
  playSprite(ST_FX[kind][1], h.x, h.y + 8);
  updateStatus();
  return true;
}
function rgProc(side, c, on, foe, ctx = {}) {
  if (!M || M.mode !== "rogue" || M.ended) return;
  const T = teamOf(side);
  const list = [...(T.rg || []), ...((c && c.rg) || [])];
  for (const e of list) {
    if (e.h !== "proc" || e.on !== on) continue;
    if (!Rules.rgMatch(T, c, e.when, { ...ctx, foe, pos: c ? posOf(T, c) : null })) continue;
    if (Math.random() >= e.v) continue;
    doProc(side, c, foe, e, ctx);
  }
}
function doProc(side, c, foe, e, ctx) {
  const d = e.do || {}, T = teamOf(side), F = teamOf(other(side));
  const cp = c ? posOf(T, c) : 1, fp = foe ? posOf(F, foe) : null;
  let fired = false, landed = false; // landed: a status actually stuck (only then the card name pops up)
  if (d.st) {
    const target = d.who === "self" ? c : foe;
    const kind = d.st === "same" ? ctx.kind : d.st === "random" ? Rules.STATUSES[Math.floor(Math.random() * 4)] : d.st; // "same": hand back the status you just got
    if (target && kind && inflictFx(target, kind, d.n || 2, T, c)) fired = landed = true;
  }
  if (d.spread && fp && ctx.kind) { // the status jumps to a Star next to it
    const next = neighborsOf(fp).map((q) => F.at[q]).filter((x) => !(x[ctx.kind] > 0));
    if (next.length && inflictFx(next[Math.floor(Math.random() * next.length)], ctx.kind, 2, T, null)) fired = landed = true;
  }
  if (d.chain && ctx.kind) { // ...or to any other Star on their team
    const next = Rules.POSITIONS.map((q) => F.at[q]).filter((x) => x !== foe && !(x[ctx.kind] > 0));
    if (next.length && inflictFx(next[Math.floor(Math.random() * next.length)], ctx.kind, 2, T, null)) fired = landed = true;
  }
  if (d.randomSt && foe) { // a second, different status
    const opts = Rules.STATUSES.filter((k) => k !== ctx.kind && !(foe[k] > 0));
    if (opts.length && inflictFx(foe, opts[Math.floor(Math.random() * opts.length)], 2, T, null)) fired = landed = true;
  }
  if (d.mom) { swing(side, d.mom, cp || 1); fired = true; }
  if (d.ult && T.ult) { Rules.chargeUlt(T, d.ult); updateUltHUD(); fired = true; }
  if (d.cd && c && c.cooldown > 0) { c.cooldown = Math.max(0, c.cooldown - d.cd); fired = true; }
  if (d.cdTeam) {
    const waiting = Rules.POSITIONS.map((q) => T.at[q]).filter((x) => x.cooldown > 0);
    if (waiting.length) { const x = waiting[Math.floor(Math.random() * waiting.length)]; x.cooldown = Math.max(0, x.cooldown - d.cdTeam); fired = true; }
  }
  if (d.cdFoe && foe) { foe.cooldown = Math.max(foe.cooldown, 0) + d.cdFoe; fired = true; }
  if (d.windFoe && foe) { foe.winded = Math.max(foe.winded, d.windFoe); fired = true; }
  if (d.next) { T.buffs.rgNext = Math.max(T.buffs.rgNext || 0, d.next); fired = true; }
  if (d.rest && c) { c.winded = 0; fired = true; }
  if (landed && e.n && cp) pop(side, cp, e.n, "passive");
  if (fired) { updateStatus(); refreshControls(); }
}
// a status landed: let the team that caused it (and the team that got it) react
Rules.onAfflict = (c, kind, src, srcC, fresh) => {
  if (!M || M.mode !== "rogue" || !fresh || (M.procDepth || 0) >= 2) return;
  M.procDepth = (M.procDepth || 0) + 1;
  try {
    if (src) rgProc(src.side, srcC, "inflict", c, { kind });
    if (c._team) rgProc(c._team.side, c, "afflicted", srcC, { kind });
  } finally { M.procDepth--; }
};

// ---------- ability buffs drawn on the court: thorns on the net, water in a row, an ice floe... ----------
const TEAM_BUFF_FX = ["thornWall", "glacier", "coldSnap", "highTide", "slipstream", "iceFloe", "hypnoticWings", "risingVoltage"];
const STAR_BUFF_FX = ["hornWall", "snowdrift", "splashGuard", "bubblePass", "cactusCover", "leapBlock"];
const buffEls = new Map(); // key -> element
// a tile of the court in % (columns 21.5 wide from x=7, rows 28 tall from y=10)
function tileRect(side, pos) {
  const front = Rules.isFront(pos), lane = Rules.lane(side, pos);
  const x0 = side === "player" ? (front ? 28.5 : 7) : (front ? 50 : 71.5);
  return { x: x0, y: 10 + 28 * lane, w: 21.5, h: 28 };
}
const halfRect = (side) => ({ x: side === "player" ? 7 : 50, y: 10, w: 43, h: 84 });
function buffEl(key, make, layer = "buffLayer") {
  let el = buffEls.get(key);
  if (!el) {
    el = document.createElement("div");
    make(el);
    $(layer).appendChild(el);
    buffEls.set(key, el);
    el.classList.add("bf-in");
  }
  el._keep = true;
  return el;
}
// an animated pixel strip: frames side by side in assets/fx/<name>.png
function bfSprite(el, name, w, h, frames, { tileY = false, ms = 140 } = {}) {
  const S = fxScale();
  el.classList.add("bf-sprite");
  el.style.backgroundImage = `url(assets/fx/${name}.png)`;
  el.style.backgroundSize = `${w * frames * S}px ${h * S}px`;
  el.style.backgroundRepeat = tileY ? "repeat-y" : "no-repeat";
  el.style.width = w * S + "px";
  if (!tileY) el.style.height = h * S + "px";
  el.style.setProperty("--endx", -w * frames * S + "px");
  el.style.setProperty("--dur", frames * ms + "ms");
  el.style.setProperty("--n", frames);
}
function place(el, x, y, w, h) {
  el.style.left = x + "%"; el.style.top = y + "%";
  if (w != null) el.style.width = w + "%";
  if (h != null) el.style.height = h + "%";
}
function updateBuffFx() {
  if (!M || !$("buffLayer")) return;
  buffEls.forEach((el) => { el._keep = false; });
  const S = fxScale();
  ["player", "cpu"].forEach((side) => {
    const T = teamOf(side), foe = other(side), toNet = side === "player" ? -1 : 1; // which way the net side sits
    const netX = (px) => (side === "player" ? `calc(50% - ${px}px)` : "50%");
    // team buffs
    if (T.buffs.thornWall) {
      const e = buffEl(`${side}:thorns`, (el) => { el.className = "bf bf-net"; bfSprite(el, "buff_thorns", 16, 96, 4, { tileY: true, ms: 220 }); });
      e.style.left = netX(16 * S); e.style.top = "6%"; e.style.height = "88%";
    }
    if (T.buffs.glacier) {
      const e = buffEl(`${side}:glacier`, (el) => { el.className = "bf bf-net"; bfSprite(el, "buff_glacier", 20, 96, 4, { tileY: true, ms: 180 }); });
      e.style.left = netX(20 * S); e.style.top = "6%"; e.style.height = "88%";
    }
    if (T.buffs.coldSnap) {
      const e = buffEl(`${side}:frost`, (el) => { el.className = "bf bf-net"; bfSprite(el, "buff_frost", 14, 96, 4, { tileY: true, ms: 200 }); });
      e.style.left = netX(14 * S); e.style.top = "6%"; e.style.height = "88%";
    }
    if (T.buffs.highTide) { const h = halfRect(side); place(buffEl(`${side}:tide`, (el) => { el.className = "bf bf-tide"; }), h.x, h.y, h.w, h.h); }
    // Rising Voltage: sparks crackle across your floor
    if (T.buffs.risingVoltage) { const h = halfRect(side); place(buffEl(`${side}:volt`, (el) => { el.className = "bf bf-volt"; }), h.x, h.y, h.w, h.h); }
    if (T.buffs.slipstream) { const h = halfRect(side); place(buffEl(`${side}:current`, (el) => { el.className = "bf bf-current " + side; }), h.x, h.y, h.w, h.h); }
    if (T.buffs.iceFloe) {
      const h = halfRect(side);
      const e = buffEl(`${side}:floe`, (el) => { el.className = "bf bf-center"; bfSprite(el, "buff_floe", 44, 16, 4, { ms: 260 }); });
      place(e, h.x + h.w / 2, 52);
    }
    // buffs that belong to one Star
    Rules.POSITIONS.forEach((p) => {
      const c = T.at[p], id = c.active.id;
      if (!STAR_BUFF_FX.includes(id)) return;
      const on = Rules.PERSONAL_BUFFS.includes(id) ? !!c.buffOn : !!T.buffs[id] && !!T.buffBy && T.buffBy[id] === p;
      if (!on) return;
      const r = tileRect(side, p), lane = Rules.lane(side, p);
      if (id === "hornWall") {
        const e = buffEl(`${side}:horn${p}`, (el) => { el.className = "bf bf-center"; bfSprite(el, "shield", 14, 44, 4, { ms: 110 }); });
        e.style.left = (side === "player" ? 47 : 53) + "%"; e.style.top = LANE_Y[lane] - 9 + "%";
      }
      if (id === "snowdrift") {
        const h = halfRect(side);
        const e = buffEl(`${side}:snow${lane}`, (el) => { el.className = "bf bf-snow"; el.style.backgroundSize = `${64 * S}px ${18 * S}px`; el.style.height = 18 * S + "px"; });
        e.style.left = h.x + "%"; e.style.width = h.w + "%"; e.style.top = `calc(${r.y + r.h - 3}% - ${12 * S}px)`;
      }
      if (id === "splashGuard") { const h = halfRect(side); place(buffEl(`${side}:splash${lane}`, (el) => { el.className = "bf bf-water"; }), h.x, r.y + 3, h.w, r.h - 6); }
      if (id === "cactusCover") {
        [p, ...neighborsOf(p)].forEach((q) => { const t = tileRect(side, q); place(buffEl(`${side}:cactus${q}`, (el) => { el.className = "bf bf-cactus"; }), t.x + 1, t.y + 1.5, t.w - 2, t.h - 3); });
      }
      if (id === "leapBlock") {
        const t = tileRect(side, p);
        place(buffEl(`${side}:leap`, (el) => { el.className = "bf bf-leap"; }), t.x + t.w * (side === "player" ? 0.78 : 0.12), 12, t.w * 0.1, 80);
      }
      if (id === "bubblePass") {
        const se = elOf.get(c), w = 7.5 * sizeOf(c) * 1.15, hh = headH(side, p);
        const e = buffEl(`${side}:bubble${p}`, (el) => { el.className = "bf bf-bubble"; }, "fxLayer"); // in front of the Star
        const fx = parseFloat(se && se.style.left) || feet(side, p).x, fy = parseFloat(se && se.style.top) || feet(side, p).y;
        place(e, fx - w / 2, fy - hh - 3, w, hh + 5);
      }
    });
  });
  buffEls.forEach((el, key) => { if (!el._keep) { el.remove(); buffEls.delete(key); } });
}

// ---------- status effects on the Stars: embers, bubbles, frost, jolts ----------
function statusParticle(side, pos, kind) {
  const c = teamOf(side).at[pos], h = headH(side, pos);
  const se = elOf.get(c), home = feet(side, pos);
  const f = { x: parseFloat(se && se.style.left) || home.x, y: parseFloat(se && se.style.top) || home.y }; // where it's standing now (servers walk back)
  const w = 7.5 * sizeOf(c) * 0.55;
  const x = f.x + (Math.random() - 0.5) * w;
  const y = f.y - (kind === "snow" || kind === "spiral" ? h * (0.55 + Math.random() * 0.5) : h * (0.1 + Math.random() * 0.75));
  StFx.add(x, y, kind);
}
// All status particles are drawn on one canvas in one loop: far cheaper than a new DOM element per ember.
const StFx = (() => {
  const K = {
    ember: { life: 900, steps: 9, w: 3, h: 3, col: "#ffe066", edge: "#ff6a00", vx: 3, vy: -16 },
    bubble: { life: 1200, steps: 10, w: 4, h: 4, col: "rgba(58,192,42,0.55)", edge: "#9aff5a", vx: 0, vy: -14, grow: 0.3, hold: 0.8 },
    snow: { life: 1400, steps: 12, w: 3, h: 3, col: "#ffffff", edge: "#9ad8ff", vx: -4, vy: 12 },
    spark: { life: 300, steps: 3, w: 2, h: 8, col: "#fff7a0", edge: "#ffd000", vx: 0, vy: -8 },
    spiral: { life: 1200, steps: 10, w: 9, h: 9, vx: 0, vy: -14, fadeIn: 0.15, hold: 0.7 },
  };
  const img = new Image(); img.src = "assets/fx/buff_spiral.png";
  let cv = null, ctx = null, parts = [], running = false, last = 0, W = 0, H = 0, dpr = 1;
  function ensure() {
    const court = $("court");
    if (!cv || !cv.isConnected) {
      cv = document.createElement("canvas"); cv.id = "stfxCanvas"; cv.className = "stfx-canvas";
      const fx = $("fxLayer"); fx.parentNode.insertBefore(cv, fx.nextSibling);
      ctx = cv.getContext("2d");
    }
    const C = courtPx();
    dpr = window.devicePixelRatio || 1;
    if (C.w !== W || C.h !== H || cv.width !== Math.round(C.w * dpr)) {
      W = C.w; H = C.h; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
    }
  }
  function add(x, y, kind) {
    if (!K[kind]) return;
    ensure();
    const rot = kind === "spark" ? Math.round(Math.random() * 3) : 0; // 0 | 1 / 2 / 3 → upright, diagonal, flat, diagonal
    parts.push({ x, y, k: kind, t: 0, rot, dx: kind === "spiral" ? (Math.random() - 0.5) * 16 : 0 });
    if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  }
  function frame(now) {
    const dt = last ? Math.min(now - last, 100) : 16; last = now;
    if (!M || !cv || !cv.isConnected) { parts = []; running = false; if (ctx) ctx.clearRect(0, 0, cv.width, cv.height); return; }
    ensure();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    const px = fxScale();
    parts = parts.filter((p) => (p.t += dt) < K[p.k].life);
    for (const p of parts) {
      const k = K[p.k], q = Math.floor((p.t / k.life) * k.steps) / k.steps; // stepped, like the old pixel animations
      const a = k.fadeIn && q < k.fadeIn ? q / k.fadeIn : k.hold ? (q < k.hold ? 1 : 1 - (q - k.hold) / (1 - k.hold)) : 1 - q;
      const cx = (p.x * W) / 100 + (k.vx + p.dx) * px * q, cy = (p.y * H) / 100 + k.vy * px * q;
      const sc = 1 + (k.grow || 0) * q;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      if (p.k === "spiral") {
        if (img.complete) { const f = Math.floor(p.t / 90) % 4, s = 9 * px; ctx.drawImage(img, f * 9, 0, 9, 9, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s); }
        continue;
      }
      let w = k.w * px * sc, h = k.h * px * sc;
      if (p.rot === 2) [w, h] = [h, w];
      const e = Math.max(1, px * 0.5);
      if (p.rot === 1 || p.rot === 3) { // diagonal spark: a short staircase of squares
        const s = k.w * px, n = 4, dir = p.rot === 1 ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const sx = Math.round(cx + (i - n / 2) * s * dir), sy = Math.round(cy + (i - n / 2) * s);
          ctx.fillStyle = k.edge; ctx.fillRect(sx - e, sy - e, s + 2 * e, s + 2 * e);
          ctx.fillStyle = k.col; ctx.fillRect(sx, sy, s, s);
        }
        continue;
      }
      const x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
      ctx.fillStyle = k.edge;
      if (p.k === "bubble") { // hollow ring: four edges, see-through middle
        ctx.fillRect(x0 - e, y0 - e, w + 2 * e, e); ctx.fillRect(x0 - e, y0 + h, w + 2 * e, e);
        ctx.fillRect(x0 - e, y0, e, h); ctx.fillRect(x0 + w, y0, e, h);
      } else ctx.fillRect(x0 - e, y0 - e, w + 2 * e, h + 2 * e);
      ctx.fillStyle = k.col; ctx.fillRect(x0, y0, w, h);
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(frame);
    else running = false;
  }
  return { add };
})();
function statusJolt(side, pos) {
  const el = elOf.get(teamOf(side).at[pos]);
  if (!el) return;
  el.classList.add("jolting");
  setTimeout(() => el.classList.remove("jolting"), 220);
  for (let i = 0; i < 3; i++) statusParticle(side, pos, "spark");
}
function statusFxTick() {
  if (!M || M.ended || document.hidden || !$("fxLayer")) return;
  ["player", "cpu"].forEach((side) => Rules.POSITIONS.forEach((p) => {
    const c = teamOf(side).at[p];
    if (c.burn > 0 && Math.random() < 0.45) statusParticle(side, p, "ember");
    if (c.poison > 0 && Math.random() < 0.3) statusParticle(side, p, "bubble");
    if (c.chill > 0 && Math.random() < 0.32) statusParticle(side, p, "snow");
    if (c.shock > 0 && Math.random() < 0.14) statusJolt(side, p);
    // Hypnotic Wings: little spirals drift off the other team's dazzled blockers
    if (teamOf(other(side)).buffs.hypnoticWings && Rules.isFront(p) && Math.random() < 0.3) statusParticle(side, p, "spiral");
  }));
}
setInterval(statusFxTick, 200);

// tiny looping pixel flames used as status badges
const badgeEls = new Set();
function setBadge(el, name) {
  const b = el.querySelector(".badge-fx");
  if (!name) { b.style.display = "none"; badgeEls.delete(b); return; }
  const S = fxScale(), w = 14 * S, h = 20 * S;
  b.style.display = "block";
  b.style.width = w + "px"; b.style.height = h + "px";
  b.style.backgroundImage = `url(assets/fx/${name}.png)`;
  b.style.backgroundSize = `${6 * w}px ${h}px`;
  b._w = w;
  badgeEls.add(b);
}
let badgeFrame = 0;
setInterval(() => {
  badgeFrame = (badgeFrame + 1) % 6;
  badgeEls.forEach((b) => { b.style.backgroundPosition = `${-badgeFrame * b._w}px 0`; });
}, 100);

function updateScore() {
  $("scorePlayer").textContent = M.score.player;
  $("scoreCpu").textContent = M.score.cpu;
  $("servePlayer").classList.toggle("on", M.serving === "player");
  $("serveCpu").classList.toggle("on", M.serving === "cpu");
}

// ---------- HUD ----------
const WORDS = {
  bump: ["BUMP", "w-bump"], set: ["SET", "w-set"], spike: ["SPIKE", "w-spike"],
  free: ["FREE BALL", "w-free"], serve: ["SERVE", "w-serve"], sneaky: ["SNEAKY ATTACK", "w-sneaky"], sage: ["PICK TWO TO SWAP", "w-sneaky"], airHose: ["PICK WHO GETS AIR", "w-sneaky"],
  block: ["BLOCK?", "w-bump"], read: ["DEFENSE", "w-bump"], tip: ["TIP", "w-sneaky"],
};
function setStep(side, touch, word) {
  const [w, cls] = WORDS[word];
  const whoTxt = side === "cpu" ? `<span class="who">${escapeHtml(oppName().toUpperCase())} · </span>` : side === "player" && word === "serve" ? "YOUR " : "";
  const touchTxt = touch ? `<span class="t">TOUCH ${touch}/3 · </span>` : "";
  $("step").innerHTML = `${whoTxt}${touchTxt}<span class="${cls}">${w}</span>`;
  $("step").classList.toggle("cpu-turn", side === "cpu");
}

// ---------- pixel effect sprites (assets/fx, made by tools/make_fx.py) ----------
// Every sheet is a row of frames. Effects are drawn on the same 2-pixel grid as the
// creature art; fxScale() turns one effect pixel into whole screen pixels so they stay crisp.
function sheetInfo(name) {
  if (name.startsWith("ring_")) { const t = +name.slice(-1); const w = [0, 48, 60, 72][t]; return { w, h: w, frames: 8 }; }
  if (name.startsWith("boom_")) return { w: 64, h: 64, frames: 10 };
  if (name.startsWith("puff_")) return { w: 32, h: 32, frames: 10 };
  if (name.startsWith("wave_")) return { w: 64, h: 24, frames: 6 };
  if (name.startsWith("flame_")) return { w: 14, h: 20, frames: 6 };
  if (name === "shield") return { w: 14, h: 44, frames: 4 };
  if (name === "sparkle") return { w: 24, h: 24, frames: 6 };
  return { w: 32, h: 32, frames: 1 };
}
const FX_NAMES = [
  ...["fire", "hot", "shadow", "tidal", "toxic", "seed", "lantern", "ice", "volt"].flatMap((k) => [1, 2, 3].map((t) => `ring_${k}_${t}`)),
  ...["fire", "shadow", "toxic", "seed", "lantern", "tidal", "ice", "volt"].map((k) => "boom_" + k),
  ...["fire", "shadow", "toxic", "seed", "lantern", "ghost", "dust", "gold", "tidal", "ice", "volt"].map((k) => "puff_" + k),
  ...["white", "gold", "orange", "purple", "blue", "green", "toxic"].map((k) => "wave_" + k),
  ...["fire", "shadow", "tidal", "toxic", "seed", "lantern", "gold", "ice", "volt"].map((k) => "flame_" + k),
  "shield", "sparkle",
];
FX_NAMES.forEach((n) => { const i = new Image(); i.src = `assets/fx/${n}.png`; }); // preload

// pixel scale for effects; cached (reading the court's size every call forced a layout on each effect)
let fxScaleCache = 0, fxScaleRO = null;
function fxScale() {
  if (!fxScaleRO && window.ResizeObserver) { fxScaleRO = new ResizeObserver(() => { fxScaleCache = 0; }); fxScaleRO.observe($("court")); }
  if (fxScaleCache) return fxScaleCache;
  const w = $("court").getBoundingClientRect().width;
  const v = Math.max(1, Math.round((w || 1000) / 650));
  if (w) fxScaleCache = v;
  return v;
}
// Play a sprite sheet at (x%, y%) of the court. anchor "center" or "bottom" (bottom sits on the point).
function playSprite(name, x, y, { scale = fxScale(), frameMs = 70, loop = false, anchor = "center", layer = "fxLayer" } = {}) {
  const info = sheetInfo(name);
  const el = document.createElement("div");
  el.className = "fx-sprite";
  const w = info.w * scale, h = info.h * scale;
  el.style.width = w + "px";
  el.style.height = h + "px";
  el.style.left = x + "%";
  el.style.top = y + "%";
  el.style.marginLeft = -w / 2 + "px";
  // anchor: "center", "bottom", or a number: how far down the frame (0..1) the point (x, y) sits
  const ay = typeof anchor === "number" ? anchor : anchor === "bottom" ? 1 : 0.5;
  el.style.marginTop = -h * ay + "px";
  el.style.backgroundImage = `url(assets/fx/${name}.png)`;
  el.style.backgroundSize = `${info.frames * w}px ${h}px`;
  // frames step by a CSS animation (no timer + style change per frame)
  el.style.setProperty("--endx", -info.frames * w + "px");
  el.style.setProperty("--n", info.frames);
  el.style.animationDuration = info.frames * frameMs + "ms";
  el.style.animationIterationCount = loop ? "infinite" : "1";
  $(layer).appendChild(el);
  if (!loop) el.addEventListener("animationend", (e) => { if (e.target === el) el.remove(); });
  return el;
}

// ---------- momentum (shared tug-of-war) + flames around the ball ----------
// M.mom goes from -6 (all CPU) to +6 (all you). Resets every rally.
const levelFor = (side) => Math.max(0, side === "player" ? M.mom : -M.mom);
function setMomentum(v) {
  M.mom = Rules.clamp(v, -CONFIG.momentumMax, CONFIG.momentumMax);
  const fill = $("mFill");
  const pct = (Math.abs(M.mom) / CONFIG.momentumMax) * 50;
  fill.style.width = pct + "%";
  fill.style.left = (M.mom >= 0 ? 50 - pct : 50) + "%";
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const col = M.mom >= 0 ? css(M.mom >= 5 ? "--you-xl" : "--you-l") : css(M.mom <= -5 ? "--cpu-xl" : "--cpu-l");
  fill.style.background = col;
  fill.style.boxShadow = Math.abs(M.mom) >= 3 ? `0 0 12px ${col}` : "none";
  updateFlames();
}
function swing(side, n, pos, text) {
  if (n <= 0) return;
  const T = teamOf(side);
  if (T.buffs.comboStar) n *= 2; // Combo Star ultimate
  const wasReady = Rules.ultReady(T);
  Rules.chargeUlt(T, n);
  if (!wasReady && Rules.ultReady(T)) { Sound.play("perfect"); log(`<span class="abil">${side === "player" ? "Your" : "CPU's"} ultimate is ready!</span>`); }
  updateUltHUD();
  Sound.play("swing");
  setMomentum(M.mom + (side === "player" ? n : -n));
  if (text) pop(side, pos, text, "passive");
}
function setPossession(side) { M.poss = side; updateFlames(); }

// Which pixel flame ring the ball wears: the ability's color, or plain fire for momentum
const RING_OF = { none: "fire", fire: "hot", shadow: "shadow", tidal: "tidal", toxic: "toxic", seed: "seed", lantern: "lantern", volt: "volt" };
function buildFlames() { /* the ring is a sprite now; nothing to build */ }
// a ball can carry several effects; only the newest one shows (aura and explosion)
function primaryFx() {
  const list = [...M.fx].filter((k) => RING_OF[k] && k !== "none");
  return list.length ? list[list.length - 1] : "none";
}
let ringFrame = 0, ringInfo = null;
setInterval(() => {
  if (!ringInfo) return;
  ringFrame = (ringFrame + 1) % ringInfo.frames;
  $("ballFlames").style.backgroundPosition = `${-ringFrame * ringInfo.w * ringInfo.s}px 0`;
}, 90);
function updateFlames() {
  if (!M) return;
  const lvl = M.poss ? levelFor(M.poss) : 0;
  const kind = primaryFx();
  const f = $("ballFlames");
  const show = lvl > 0 || kind !== "none";
  f.classList.toggle("on", show);
  if (!show) { ringInfo = null; return; }
  const tier = lvl >= 5 ? 3 : lvl >= 3 ? 2 : 1;
  const pal = kind === "none" && lvl >= 5 ? "hot" : RING_OF[kind];
  const name = `ring_${pal}_${tier}`;
  const info = sheetInfo(name), sc = fxScale();
  ringInfo = { ...info, s: sc };
  const w = info.w * sc;
  f.style.width = f.style.height = w + "px";
  f.style.marginLeft = f.style.marginTop = -w / 2 + "px";
  f.style.backgroundImage = `url(assets/fx/${name}.png)`;
  f.style.backgroundSize = `${info.frames * w}px ${w}px`;
  f.style.backgroundPosition = `${-ringFrame * w}px 0`;
}

// ---------- animation helpers ----------
function anim(c, name) {
  const j = elOf.get(c).querySelector(".jumper");
  j.classList.remove("jump", "dig", "shake");
  void j.offsetWidth;
  j.classList.add(name);
}

// The ball moves with transforms (no layout, no repaint of the court) instead of left/top.
// Positions are still given in % of the court, converted with the court's cached pixel size.
const courtSize = { w: 0, h: 0, ro: null };
function courtPx() {
  if (!courtSize.ro) {
    const host = $("ball").parentElement;
    const read = () => { courtSize.w = host.clientWidth; courtSize.h = host.clientHeight; if (M && M.ball) setBall(M.ball); };
    courtSize.ro = new ResizeObserver(read);
    courtSize.ro.observe(host);
    courtSize.w = host.clientWidth; courtSize.h = host.clientHeight;
    ["ball", "ballShadow", "ballFlames", "ballFx"].forEach((id) => { const e = $(id); e.style.left = "0"; e.style.top = "0"; });
  }
  return courtSize;
}
function setBall(p) {
  M.ball = { ...p };
  const C = courtPx(), x = (p.x * C.w) / 100, y = (p.y * C.h) / 100, gy = (p.gy * C.h) / 100;
  $("ball").style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  $("ballFlames").style.transform = $("ballFx").style.transform = `translate3d(${x}px, ${y}px, 0)`;
  $("ballShadow").style.transform = `translate3d(${x}px, ${gy}px, 0) translate(-50%, -50%)`;
}

function setBallFx(list) {
  // keep the order effects were added, with a re-added effect counting as the newest
  const seen = [];
  list.filter(Boolean).forEach((k) => { const i = seen.indexOf(k); if (i >= 0) seen.splice(i, 1); seen.push(k); });
  M.fx = new Set(seen);
  $("ball").className = "ball " + [...M.fx].join(" ");
  updateFlames();
}

function particle(x, y, kind, drift = null, color = null) {
  const el = document.createElement("div");
  el.className = "particle " + kind + (drift ? " drift" : "");
  if (color) el.style.setProperty("--pc", color);
  el.style.left = x + "%";
  el.style.top = y + "%";
  if (drift) { el.style.setProperty("--dx", drift[0] + "px"); el.style.setProperty("--dy", drift[1] + "px"); }
  $("fxLayer").appendChild(el);
  setTimeout(() => el.remove(), 950);
}
function spray(x, y, kind, n = 12, spread = 60) {
  const rises = /fire|ember|smoke/.test(kind); // flames, sparks and smoke drift upward
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = spread * (0.4 + Math.random() * 0.6);
    particle(x, y, kind, [Math.cos(a) * r, Math.sin(a) * r * (rises ? 0.5 : 1) - (rises ? r * 0.9 : 10)]);
  }
}
// flat pixel shockwave on the floor
const WAVE_OF = { "#ffffff": "white", "#ffd65c": "gold", "#ffcc33": "gold", "#ffb347": "gold", "#ff6a00": "orange", "#ffb020": "orange",
  "#ff8c1a": "orange", "#b14dff": "purple", "#4fc3ff": "blue", "#bfeaff": "blue", "#5fd35f": "green", "#7dff5a": "toxic" };
function ripple(x, gy, color, size = 12) {
  const k = Math.max(1, Math.round(size / 12));
  playSprite("wave_" + (WAVE_OF[color] || "gold"), x, gy, { scale: fxScale() * k, frameMs: 60 });
}
// little pixel sparks shooting outward
function streaks(x, y, color, n = 8, len = 6) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.3, r = len * (9 + Math.random() * 6);
    particle(x, y, "spark", [Math.cos(a) * r, Math.sin(a) * r], color);
  }
}
function drops(x, y, n = 12, spread = 70) {
  for (let i = 0; i < n; i++) {
    const dx = (Math.random() - 0.5) * spread * 2;
    particle(x, y, "drop", [dx, -spread * (0.5 + Math.random() * 0.8)]);
  }
}
function flash(color) {
  const el = document.createElement("div");
  el.className = "flash";
  el.style.setProperty("--c", color);
  $("fxLayer").appendChild(el);
  setTimeout(() => el.remove(), 400);
}
function courtShake(size) {
  const c = $("court");
  c.classList.remove("shake-s", "shake-m", "shake-l");
  void c.offsetWidth;
  c.classList.add("shake-" + size);
}

// Fly the ball from where it is to `to` in an arc. arc = peak height in % of court height.
function flyBall(to, ms, arc, { wobble = 0, trail = null } = {}) {
  const token = matchToken;
  const from = { ...M.ball };
  const ballEl = $("ball");
  ballEl.dataset.flying = "1"; // the ball only spins while it's in the air
  $("ballShadow").classList.add("fly"); // ...and only casts a shadow while it's in the air
  ms *= pace();
  return new Promise((resolve, reject) => {
    const start = performance.now();
    let frame = 0;
    function step(now) {
      if (token !== matchToken) { delete ballEl.dataset.flying; $("ballShadow").classList.remove("fly"); return reject(new Abort()); }
      const t = Math.min(1, (now - start) / ms);
      const x = from.x + (to.x - from.x) * t + Math.sin(t * Math.PI * 5) * wobble * (1 - t);
      const y = from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * arc + Math.cos(t * Math.PI * 4) * wobble * 0.6 * Math.sin(Math.PI * t);
      const gy = from.gy + (to.gy - from.gy) * t;
      setBall({ x, y, gy });
      const kinds = [...M.fx];
      if (trail) kinds.push(trail);
      if (M.poss && levelFor(M.poss) >= 2) kinds.push("ember");
      if (kinds.length && frame % 2 === 0) particle(x, y, kinds[(frame / 2) % kinds.length]);
      frame++;
      if (t < 1) requestAnimationFrame(step);
      else { setBall(to); delete ballEl.dataset.flying; $("ballShadow").classList.remove("fly"); resolve(); }
    }
    requestAnimationFrame(step);
  });
}

// Floating text above a creature. Several at once stack instead of overlapping.
const popStack = new Map();
function pop(side, pos, text, kind = "") {
  const f = feet(side, pos);
  const key = side + pos + (kind === "passive" ? "p" : "");
  const n = popStack.get(key) || 0;
  popStack.set(key, n + 1);
  const el = document.createElement("div");
  el.className = "pop " + kind;
  el.textContent = text;
  el.style.left = f.x + "%";
  // passive text sits just under the name tag; everything else above the head
  el.style.top = (kind === "passive" ? f.y + 7 + n * 3.5 : f.y - headH(side, pos) - 1.5 - n * 4) + "%";
  $("stage").appendChild(el);
  setTimeout(() => { el.remove(); popStack.set(key, Math.max(0, (popStack.get(key) || 1) - 1)); }, 1300);
}
function popAt(x, y, text, kind = "") {
  const el = document.createElement("div");
  el.className = "pop " + kind;
  el.textContent = text;
  el.style.left = x + "%";
  el.style.top = y + "%";
  $("stage").appendChild(el);
  setTimeout(() => el.remove(), 1300);
}
// Passive labels show once per possession: a Star that receives and then passes doesn't say
// "Steady Hooves" twice, and the shaky level shows on the dig, not again on the set.
function popPassives(side, pos, list) {
  (list || []).forEach((t) => {
    const key = CONFIG.shake.words.includes(t) ? "shake" : side + pos + t;
    if (M && M.popSeen) { if (M.popSeen.has(key)) return; M.popSeen.add(key); }
    pop(side, pos, t, "passive");
  });
}

async function showBanner(title, sub, lose) {
  const b = $("banner");
  $("bannerTitle").textContent = title;
  $("bannerSub").textContent = sub;
  b.classList.toggle("lose", lose);
  b.classList.remove("hidden");
  b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  try { await wait(1500); } finally { b.classList.add("hidden"); }
}

function setHolder(side, pos) {
  elOf.forEach((el) => el.classList.remove("holder"));
  if (side) elOf.get(teamOf(side).at[pos]).classList.add("holder");
}

// ---------- ability visuals ----------
function abilityFx(side, team, pos) {
  const c = team.at[pos];
  const f = feet(side, pos);
  const h = headPt(side, pos);
  pop(side, pos, c.active.name + "!", "ability");
  log(`<span class="abil">${who(side, c)} used ${c.active.name}!</span>`);
  switch (c.active.id) {
    case "fireball": playSprite("puff_fire", h.x, h.y + 4); streaks(h.x, h.y + 6, "#ffc83a", 8, 5); break;
    case "lanceCharge": playSprite("puff_dust", h.x, h.y + 4); streaks(h.x, h.y + 6, "#e0e4ea", 12, 6); streaks(h.x, h.y + 2, "#ff3a3a", 6, 4); break;
    case "tubeBounce": playSprite("puff_dust", h.x, h.y + 4); ripple(h.x, h.y + 4, "#ff4a3a", 12); streaks(h.x, h.y + 6, "#ffb300", 8, 5); break;
    case "shardStorm": playSprite("puff_shadow", h.x, h.y + 4, { scale: fxScale() + 1 }); streaks(h.x, h.y + 6, "#a050ff", 12, 7); streaks(h.x, h.y + 2, "#ff70c0", 7, 5); courtShake("s"); break;
    case "shadowStrike": playSprite("puff_shadow", h.x, h.y + 4); streaks(h.x, h.y + 6, "#c58bff", 8, 5); break;
    case "venomSpike": playSprite("puff_toxic", h.x, h.y + 4); streaks(h.x, h.y + 6, "#9dff5a", 8, 5); break;
    case "tidalSet": playSprite("puff_tidal", f.x, f.y, { anchor: "bottom" }); ripple(f.x, f.y, "#4fc3ff", 14); break;
    case "sneakySeed": playSprite("puff_seed", h.x, h.y + 4); break;
    case "tripleLantern":
    case "lanternSet": {
      playSprite("puff_lantern", h.x, h.y + 4);
      if (c.active.id === "tripleLantern") { playSprite("puff_lantern", h.x - 3, h.y + 2); playSprite("puff_lantern", h.x + 3, h.y + 2); }
      // the other team's front row gets spooked: little purple ghost flames over each blocker
      const oSide = other(side), O = teamOf(oSide);
      Rules.FRONT.forEach((bp) => {
        anim(O.at[bp], "shake");
        pop(oSide, bp, "Spooked!", "bad");
        const g = headPt(oSide, bp);
        const a = playSprite("flame_shadow", g.x - 1.2, g.y + 4, { anchor: "bottom", loop: true, frameMs: 80 });
        const b = playSprite("flame_shadow", g.x + 1.4, g.y + 6, { anchor: "bottom", loop: true, frameMs: 95 });
        setTimeout(() => { a.remove(); b.remove(); }, 1400);
      });
      break;
    }
    case "hornWall": playSprite("puff_gold", f.x, f.y - 8); addShield(side, pos); break;
    case "thornWall":
      playSprite("puff_seed", f.x, f.y - 4); ripple(f.x, f.y, "#5fd35f", 12);
      Rules.FRONT.forEach((bp) => { const ff = feet(side, bp); ripple(ff.x, ff.y, "#3fae4f", 9); }); // vines reach the front row
      break;
    case "coldSnap": case "snowdrift":
      playSprite("puff_ice", h.x, h.y + 4); ripple(f.x, f.y, "#4fc3ff", 12); break;
    case "glacier":
      Rules.POSITIONS.forEach((p) => { const ff = feet(side, p); playSprite("puff_ice", ff.x, ff.y - 6); });
      flash("#bfe9ff"); break;
    case "highTide":
      Rules.POSITIONS.forEach((p) => { const ff = feet(side, p); playSprite("puff_tidal", ff.x, ff.y, { anchor: "bottom" }); });
      Sound.play("water"); break;
    case "joltSet": playSprite("puff_volt", h.x, h.y + 4); streaks(h.x, h.y + 6, "#fff27a", 8, 5); break;
    case "setterDump": playSprite("puff_gold", h.x, h.y + 6); break;
    case "blazeSet": playSprite("puff_fire", h.x, h.y + 4); streaks(h.x, h.y - 2, "#ff5a1a", 10, 6); break;
    case "blazeHowl": { // a wave of fire rolls over their front row
      playSprite("puff_fire", h.x, h.y + 4, { scale: fxScale() + 1 }); streaks(h.x, h.y - 2, "#ff5a1a", 14, 7); Sound.play("fire"); courtShake("s");
      const foe = other(side);
      Rules.FRONT.forEach((q, i) => setTimeout(() => { if (!M) return; const g = feet(foe, q); playSprite("puff_fire", g.x, g.y - 8); pop(foe, q, "Burned!", "ability"); updateStatus(); }, 150 + i * 110));
      break;
    }
    case "blackout": { // Vampyrix: the lights go out on the other half
      const o = other(side);
      Rules.POSITIONS.forEach((q, i) => setTimeout(() => { if (!M) return; const g = headPt(o, q); ripple(g.x, g.y, "#ff0089", 11); ripple(g.x, g.y, "#2a0418", 7); }, i * 50));
      streaks(h.x, h.y, "#ff0089", 14, 8); courtShake("s"); Sound.play("shadow");
      updateStatus();
      break;
    }
    case "twilight": { // Nibbat: a little dusk over the other half
      const o = other(side);
      Rules.POSITIONS.forEach((q, i) => setTimeout(() => { if (!M) return; const g = headPt(o, q); ripple(g.x, g.y, "#8a4aa0", 6); }, i * 60));
      Sound.play("shadow");
      updateStatus();
      break;
    }
    case "nightfall": { // Batrix: dusk rolls over the other team's half
      const o = other(side);
      Rules.POSITIONS.forEach((q, i) => setTimeout(() => { if (!M) return; const g = headPt(o, q); ripple(g.x, g.y, "#6a1a8a", 9); }, i * 60));
      streaks(h.x, h.y, "#8a2a9a", 10, 6); Sound.play("shadow");
      updateStatus();
      break;
    }
    case "bombard": { // Turtillery: charging up, or letting it rip
      if (c.bombard === "charging") { ripple(h.x, h.y, "#ff5030", 12); streaks(h.x, h.y, "#ff8040", 6, 4); pop(side, pos, "Charging...", "ability"); Sound.play("ability"); }
      else { playSprite("boom_fire", h.x, h.y, { scale: fxScale() + 1 }); streaks(h.x, h.y, "#ff3020", 14, 8); courtShake("s"); }
      updateStatus();
      break;
    }
    case "airHose": { // a stream of bubbles from Divot to the teammate who needed air
      const T = teamOf(side), t = T.airHoseTo;
      ripple(h.x, h.y, "#8fe3ff", 10); Sound.play("water");
      if (t != null) {
        const g = headPt(side, t);
        for (let i = 0; i < 5; i++) setTimeout(() => { if (!M) return; const k = (i + 1) / 6; ripple(h.x + (g.x - h.x) * k, h.y + (g.y - h.y) * k - Math.sin(k * Math.PI) * 6, "#bff3ff", 4); }, i * 70);
        setTimeout(() => { if (!M) return; playSprite("puff_tidal", g.x, g.y + 4); pop(side, t, "Fresh air!", "ability"); updateStatus(); }, 380);
      }
      break;
    }
    case "sageAdvice": playSprite("puff_seed", h.x, h.y + 4); streaks(h.x, h.y, "#ffd24a", 8, 5); if (side === "cpu") sageFx("player", (M.player.swaps || []).flat()); break;
    case "risingVoltage": { playSprite("puff_volt", h.x, h.y + 4, { scale: fxScale() + 1 }); streaks(h.x, h.y + 6, "#fff27a", 12, 6); const r = halfRect(side); [0.25, 0.5, 0.75].forEach((k, i) => setTimeout(() => M && playSprite("puff_volt", r.x + r.w * k, r.y + r.h * (0.3 + 0.2 * i)), 90 * i)); Sound.play("spark"); break; }
    case "thunderSet":
      playSprite("puff_volt", h.x, h.y + 4, { scale: fxScale() + 1 }); streaks(h.x, h.y + 6, "#fff27a", 14, 8);
      flash("#fff27a"); courtShake("s"); break;
    case "headbutt": playSprite("puff_gold", h.x, h.y + 6); courtShake("s"); break;
    case "frostfireSet": playSprite("puff_fire", h.x - 2, h.y + 4); playSprite("puff_ice", h.x + 2, h.y + 4); break;
    case "bigSqueal": {
      // the squeal itself is the effect: momentum swings right away, and the other team flinches
      playSprite("puff_dust", h.x, h.y + 2); ripple(h.x, h.y, "#ff8ab0", 18); ripple(h.x, h.y, "#ffffff", 10);
      courtShake("s");
      const oSide = other(side), O = teamOf(oSide);
      Rules.POSITIONS.forEach((op) => anim(O.at[op], "shake"));
      swing(side, CONFIG.bigSqueal, pos, "Big Squeal!");
      break;
    }
    case "deepFreeze": {
      // the ball freezes on its tusks, and the Star who spiked it gets Chilled
      playSprite("puff_ice", h.x, h.y + 4); ripple(f.x, f.y, "#bfe9ff", 14);
      const ls = M.lastSpiker;
      if (ls && ls.side !== side) {
        const sc = teamOf(ls.side).at[ls.pos];
        if (sc && Rules.afflict(sc, "chill", 3, teamOf(side))) pop(ls.side, ls.pos, "Chilled!", "ability");
      }
      break;
    }
    case "iceFloe":
      // a sheet of ice spreads under the whole team
      Rules.POSITIONS.forEach((p) => { const ff = feet(side, p); playSprite("puff_ice", ff.x, ff.y - 4); });
      ripple(f.x, f.y, "#bfe9ff", 16); break;
    case "hypnoticWings": {
      playSprite("puff_ghost", h.x, h.y + 2); ripple(f.x, f.y, "#ff7a3a", 14);
      // swirly dazzle over each of the other team's front-row blockers
      const oSide = other(side), O = teamOf(oSide);
      Rules.FRONT.forEach((bp) => { anim(O.at[bp], "shake"); pop(oSide, bp, "Mesmerized!", "bad"); const g = headPt(oSide, bp); playSprite("puff_dust", g.x, g.y + 4); });
      break;
    }
    case "undertowSet": playSprite("puff_tidal", h.x, h.y + 4); streaks(h.x, h.y + 6, "#4fc3ff", 8, 5); break;
    case "groundPound": playSprite("puff_dust", f.x, f.y, { anchor: "bottom" }); ripple(f.x, f.y, "#c9a56a", 14); courtShake("s"); break;
    case "updraftSet": playSprite("puff_fire", h.x, h.y + 4); streaks(h.x, h.y - 2, "#ff8a3a", 10, 6); streaks(h.x, h.y - 6, "#ffd24a", 6, 4); break;
    case "haymaker": playSprite("puff_dust", h.x, h.y + 4); streaks(h.x, h.y + 6, "#9fb4c4", 9, 6); courtShake("s"); break;
    case "crystalLash": playSprite("puff_dust", h.x, h.y + 4); streaks(h.x, h.y + 6, "#c070ff", 11, 7); streaks(h.x, h.y + 2, "#f0c8ff", 6, 4); break;
    case "blitzKick": playSprite("puff_dust", f.x, f.y, { anchor: "bottom" }); streaks(h.x, f.y - 2, "#b8f27a", 10, 6); streaks(h.x, f.y - 4, "#ffe24a", 6, 4); break;
    case "jumpstart": case "overcharge": playSprite("puff_volt", h.x, h.y + 4); streaks(h.x, h.y + 6, "#fff27a", 8, 5); break;
    case "eruption":
      playSprite("puff_fire", h.x, h.y + 4, { scale: fxScale() + 1 }); streaks(h.x, h.y + 6, "#ff7a1a", 12, 7); courtShake("s"); break;
    case "magmaSpit": playSprite("puff_fire", h.x, h.y + 4); streaks(h.x, h.y + 6, "#ff7a1a", 8, 5); break;
    case "bubblePass": case "slipstream": case "splashGuard":
      playSprite("puff_tidal", f.x, f.y, { anchor: "bottom" }); ripple(f.x, f.y, "#4fc3ff", 12); Sound.play("water"); break;
    case "greatWall":
      playSprite("puff_gold", f.x, f.y - 8);
      [0, 1, 2].forEach((ln) => {
        const el = playSprite("shield", side === "player" ? 47 : 53, LANE_Y[ln] - 9, { loop: true, frameMs: 110 });
        el.classList.add("shield-fx");
      });
      Sound.play("shield");
      break;
    case "cactusCover":
      playSprite("puff_seed", f.x, f.y - 6);
      Rules.POSITIONS.filter((p) => p !== pos && Rules.dist(side, p, pos) === 1).forEach((p) => {
        const ff = feet(side, p);
        ripple(ff.x, ff.y, "#5fd35f", 10);
      });
      break;
    case "stampede":
      Rules.POSITIONS.forEach((p) => {
        const ff = feet(side, p);
        playSprite("puff_dust", ff.x, ff.y, { anchor: "bottom" });
        anim(team.at[p], "dig");
      });
      courtShake("s");
      break;
  }
  updateStatus();
}
function addShield(side, pos) {
  const el = playSprite("shield", side === "player" ? 47 : 53, feet(side, pos).y - 9, { loop: true, frameMs: 110 });
  el.classList.add("shield-fx");
}
function clearRallyFx() {
  document.querySelectorAll(".shield-fx").forEach((el) => el.remove());
}

// Big, satisfying hit landing: a pixel explosion that matches the ball's ability,
// drawn bigger (chunkier) and with more shake the more power and momentum there is.
const BOOM_OF = { fire: "fire", flame: "fire", shadow: "shadow", toxic: "toxic", tidal: "tidal", seed: "seed", lantern: "lantern", volt: "volt" };
const WAVE_COLOR = { fire: "#ff6a00", flame: "#ffb020", shadow: "#b14dff", toxic: "#7dff5a", tidal: "#4fc3ff", seed: "#5fd35f", lantern: "#ff8c1a", spark: "#ffd65c", volt: "#ffd65c" };
// ground: the spike hit the floor, so the explosion bursts up out of the court at that spot
function spikeImpact(pt, power, level, nuke = false, ground = false) {
  // Big explosions only for genuinely huge spikes (about one every three rallies)
  const tier = nuke || power >= CONFIG.bigBoomPower ? 3 : power >= CONFIG.boomPower ? 2 : power >= 80 ? 1 : 0;
  Sound.play(nuke ? "nuke" : tier >= 3 ? "bigboom" : tier === 2 ? "boom" : tier === 1 ? "dig" : "spark");
  const lay = "fxLayer"; // explosions draw in front of the Stars
  if (nuke) {
    const S0 = fxScale();
    const ny = ground ? pt.gy : pt.y + 2, na = ground ? 0.62 : "center";
    playSprite("boom_fire", pt.x, ny, { scale: S0 + 3, frameMs: 75, anchor: na, layer: lay });
    setTimeout(() => M && playSprite("boom_fire", pt.x - 4, ground ? pt.gy : pt.y + 10, { scale: S0 + 1, frameMs: 70, anchor: na, layer: lay }), 120);
    setTimeout(() => M && playSprite("boom_fire", pt.x + 4, ground ? pt.gy : pt.y + 8, { scale: S0 + 1, frameMs: 70, anchor: na, layer: lay }), 200);
    setTimeout(() => M && flash("#ffffff"), 150);
  }
  const newest = primaryFx();
  const kinds = newest !== "none" ? [newest] : [...M.fx].slice(-1); // only the newest effect explodes
  if (!kinds.length) kinds.push(tier >= 2 ? "flame" : "spark");
  const x = pt.x, gy = pt.gy, y = ground ? gy : pt.y + 8;
  // on the floor: line up where each picture actually touches the ground (they're drawn centred in their frames)
  const FLOOR = { tidal: 0.74, volt: 0.72 };
  const at = (k) => (ground ? FLOOR[k] || 0.86 : "center");
  const S = fxScale();
  if (tier >= 1) courtShake(["s", "s", "m", "l"][tier]);
  kinds.forEach((k, i) => {
    setTimeout(() => {
      if (!M) return;
      if (k === "spark") {
        playSprite(tier >= 1 ? "puff_gold" : "sparkle", x, y, { scale: S + (tier >= 1 ? 1 : 0), anchor: at(k), layer: lay });
      } else if (tier === 0) {
        playSprite("puff_" + BOOM_OF[k], x, y, { scale: S + 1, anchor: at(BOOM_OF[k]), layer: lay });
      } else {
        const name = "boom_" + BOOM_OF[k];
        // round blasts (fire, shadow...) centre just above the feet so they spread around the receiver, not up over them
        const blastAt = FLOOR[BOOM_OF[k]] || 0.62;
        playSprite(name, x, k === "tidal" ? gy : y, { scale: S + (tier >= 2 ? 1 : 0) + (tier >= 3 ? 1 : 0), anchor: ground ? blastAt : k === "tidal" ? 0.74 : "center", frameMs: 60, layer: lay });
      }
    }, i * 70);
  });
  ripple(x, gy, WAVE_COLOR[kinds[0]], 8 + tier * 6);
  if (tier >= 2) streaks(x, ground ? gy - 4 : y, WAVE_COLOR[kinds[0]], 6 + tier * 3, 5 + tier);
  if (tier >= 2) flash(WAVE_COLOR[kinds[0]]);
  if (tier >= 3) flash("#ffffff");
}

// ---------- huge spikes: a slow-motion windup, then a blur of a smash ----------
function slowmo(on, x, y) {
  const el = $("slowmo");
  if (on) { el.style.setProperty("--sx", x + "%"); el.style.setProperty("--sy", y + "%"); }
  el.classList.toggle("on", on);
}
function jumperOf(side, pos) {
  const j = elOf.get(teamOf(side).at[pos]).querySelector(".jumper");
  j.classList.remove("jump", "dig", "shake", "smash", "hang", "hang-high", "crouch-deep", "crouch", "lean", "ghosting");
  void j.offsetWidth;
  return j;
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Crazy spikes get one of several windups at random (never the same one twice in a row)
const EPIC_STYLES = ["charge", "skyhigh", "quake", "timestop"];
async function spikeWindup(side, pos, kind) {
  const style = pick(EPIC_STYLES.filter((s) => s !== M.lastEpic));
  M.lastEpic = style;
  const j = jumperOf(side, pos);
  const h = headPt(side, pos);
  const color = WAVE_COLOR[kind] || "#ffd65c";
  const r = $("stage").getBoundingClientRect();
  const toPx = (dx, dy) => [(dx * r.width) / 100, (dy * r.height) / 100];
  Sound.play("ult");

  if (style === "charge") {
    // hangs in the air while energy gathers into the ball
    j.classList.add("hang");
    slowmo(true, h.x, h.y);
    const lift = flyBall({ x: M.ball.x, y: M.ball.y - 6, gy: M.ball.gy }, 820, 0);
    const charge = setInterval(() => {
      if (!M) return;
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 5;
        const ox = Math.cos(a) * d, oy = Math.sin(a) * d * 2;
        particle(M.ball.x + ox, M.ball.y + oy, "spark", toPx(-ox, -oy), color);
      }
    }, 90);
    try { await lift; } finally { clearInterval(charge); }
    await wait(120);
  } else if (style === "skyhigh") {
    // tosses the ball sky-high, leaps after it and hammers it down like a meteor
    slowmo(true, h.x, Math.max(h.y - 25, 5));
    const top = { x: M.ball.x, y: -6, gy: M.ball.gy };
    await flyBall(top, 420, 0);
    j.classList.add("hang-high");
    await wait(380);
    const hit = { x: h.x + (side === "player" ? 2 : -2), y: h.y - 14, gy: M.ball.gy };
    streaks(hit.x, hit.y - 8, color, 8, 6);
    await flyBall(hit, 300, 0);
    playSprite("sparkle", hit.x, hit.y);
  } else if (style === "quake") {
    // crouches deep while the court rumbles harder and harder, then rockets up
    j.classList.add("crouch-deep");
    slowmo(true, h.x, h.y);
    const f = feet(side, pos);
    flyBall({ x: M.ball.x, y: M.ball.y + 2, gy: M.ball.gy }, 300, 0);
    for (let k = 0; k < 4; k++) {
      courtShake(k < 2 ? "s" : "m");
      ripple(f.x, f.y, color, 8 + k * 6);
      playSprite("puff_dust", f.x + (k % 2 ? 3 : -3), f.y, { anchor: "bottom" });
      if (k === 3) playSprite("puff_dust", f.x, f.y, { anchor: "bottom", scale: fxScale() + 1 });
      Sound.play("bump");
      await wait(200 - k * 30);
    }
    const jj = jumperOf(side, pos);
    jj.classList.add("hang-high");
    streaks(f.x, f.y - 4, color, 10, 6);
    await flyBall({ x: h.x + (side === "player" ? 1.5 : -1.5), y: h.y - 16, gy: M.ball.gy }, 300, 0);
    await wait(120);
  } else {
    // time stops: the colour drains out, the spiker flickers with afterimages, then BANG
    const sm = $("slowmo");
    sm.classList.add("timestop");
    slowmo(true, h.x, h.y);
    j.classList.add("hang", "ghosting");
    await flyBall({ x: M.ball.x, y: M.ball.y - 4, gy: M.ball.gy }, 250, 0);
    for (let k = 0; k < 3; k++) {
      await wait(180);
      Sound.play("tick");
      ripple(M.ball.x, M.ball.y, "#ffffff", 4 + k * 3);
    }
    await wait(120);
    sm.classList.remove("timestop");
  }
  const jj = jumperOf(side, pos);
  jj.classList.add("smash");
  slowmo(false);
  flash("#ffffff");
}

// Normal spikes: a quick, slightly different little windup each time so the hit reads
async function quickWindup(side, pos) {
  const j = jumperOf(side, pos);
  const h = headPt(side, pos);
  const style = pick(["hop", "lean", "toss"]);
  j.style.setProperty("--lean", side === "player" ? "-14deg" : "14deg");
  if (style === "hop") {
    j.classList.add("crouch");
    await wait(90 + Math.random() * 50);
    flyBall({ x: h.x, y: h.y - 4, gy: M.ball.gy }, 140, 0);
    await wait(80);
  } else if (style === "lean") {
    j.classList.add("lean");
    await flyBall({ x: h.x - (side === "player" ? 1 : -1), y: h.y - 3, gy: M.ball.gy }, 150 + Math.random() * 60, 0);
  } else {
    await flyBall({ x: h.x, y: h.y - 6 - Math.random() * 2, gy: M.ball.gy }, 180, 0);
    j.classList.add("crouch");
    await wait(60);
  }
  jumperOf(side, pos);
  anim(teamOf(side).at[pos], "jump");
}
// Where a spike that beats the receiver hits the floor: just in front of them
function groundPt(side, pos) {
  const f = feet(side, pos);
  const toNet = side === "player" ? 1 : -1;
  return { x: f.x + toNet * 1, y: f.y, gy: f.y }; // the ball lands at the feet of the Star who missed it
}
// The spike's flight, decided once we know whether it gets dug
async function landSpike(side, pos, fl, missed) {
  raiseBlock();
  const dest = fl.landAt ? { x: fl.landAt.x, y: fl.landAt.y, gy: fl.landAt.y } : missed ? groundPt(side, pos) : headPt(side, pos);
  if (fl.epic) {
    const from = { ...M.ball };
    streaks((from.x + dest.x) / 2, (from.y + dest.y) / 2, WAVE_COLOR[[...M.fx].pop()] || "#ffffff", 10, 9);
  }
  await flyBall(dest, missed ? fl.ms * 0.85 : fl.ms, missed ? fl.groundArc || 0 : fl.arc);
  // the explosion always goes off on the floor at the receiver's feet, dug or not (never up around their head)
  spikeImpact(dest, fl.power, fl.lvl, fl.nuke, true);
  if (missed) { playSprite("puff_dust", dest.x, dest.y, { anchor: "bottom" }); courtShake(fl.power >= CONFIG.bounceSpikePower ? "m" : "s"); }
  if (fl.after) fl.after();
  releaseBlock();
  if (!missed && fl.epic) await wait(160); // a beat of hit-stop on a big dig
}
// After smashing into the floor the ball keeps going: front row pops up high,
// back row skims low and fast off the back of the court. Harder spikes go farther.
// Blockers jump as the ball is hit and stay up until it's well past them
function raiseBlock() { (M.blockEls || []).forEach((el) => el && el.classList.add("blockup")); }
function releaseBlock() {
  const els = M.blockEls || [];
  const leap = M.blockLeap;
  M.blockEls = []; M.blockLeap = false;
  setTimeout(() => {
    els.forEach((el) => el && el.classList.remove("blockup", "blocking"));
    if (leap && M) placeAll();
  }, CONFIG.blockHoldMs);
}
async function ballBounce(side, pos, power, far = false) {
  const f = feet(side, pos);
  const dir = side === "player" ? -1 : 1; // away from the net
  const k = Rules.clamp((power - 40) / 80, 0.35, 1.4); // bounce strength
  let x = M.ball.x, y = f.y;
  const hop = async (dx, dy, ms, arc, mark) => {
    x += dir * dx; y += dy;
    await flyBall({ x, y, gy: y }, ms, arc);
    if (mark && x > 0 && x < 100) ripple(x, y, "#ffffff", mark);
  };
  if (Rules.isFront(pos) && !far) {
    await hop(9 * k, 2, 420, 18 * k, 8);
    Sound.play("bump");
    await hop(6 * k, 1, 300, 7 * k, 5);
    await hop(3 * k, 0, 200, 2, 0);
  } else if (k < 0.75 && !far) {
    // a soft spike just skips back and rolls to a stop
    await hop(10 * k, 1, 260, 5 * k, 6);
    await hop(5 * k, 1, 220, 1.5, 0);
  } else {
    // skims out the back, off the court and out of sight
    await hop(18 * k, 2, 200 / Math.min(k, 1.2), 4 * k, 9);
    Sound.play("bump");
    const target = side === "player" ? -8 : 108;
    await flyBall({ x: target, y: y + 2, gy: y + 2 }, 260 / Math.min(k, 1.2), 2.5 * k);
  }
}

// ---------- ultimates ----------
function updateUltHUD() {
  if (!M) return;
  [["player", "Player"], ["cpu", "Cpu"]].forEach(([side, k]) => {
    const T = teamOf(side);
    $("ultFill" + k).parentElement.parentElement.style.visibility = T.ult ? "visible" : "hidden";
    if (!T.ult) return;
    $("ultName" + k).textContent = Rules.ultInfo(T.ult).name.toUpperCase() + (T.buffs.comboStar && T.ult === "comboStar" || T.buffs.fortress && T.ult === "fortress" || T.buffs.safetyNet > 0 && T.ult === "safetyNet" ? " · ACTIVE" : "");
    $("ultFill" + k).style.width = (T.ultCharge / Rules.ultMax(T)) * 100 + "%";
    $("ultFill" + k).parentElement.parentElement.classList.toggle("full", Rules.ultReady(T));
  });
}
// When can the player fire their ultimate right now?
function ultUsable() {
  const p = M && M.pending;
  if (!p || !Rules.ultReady(M.player)) return false;
  const u = M.player.ult;
  if (u === "nuclear") return !!(p.canSpike && !M.freeOn && !p.serve && !p.blockChoice);
  if (u === "comboStar") return !M.player.buffs.comboStar;
  if (u === "fortress") return !M.player.buffs.fortress;
  if (u === "safetyNet") return !(M.player.buffs.safetyNet > 0);
  return Rules.ANYTIME_ULTS.includes(u); // Roguelike ultimates: any time it's your turn
}
function renderUltButton() {
  const b = $("ultBtn");
  const show = ultUsable() || M.ultArmed;
  b.classList.toggle("hidden", !show);
  if (!show) return;
  b.textContent = Rules.ultInfo(M.player.ult).name.toUpperCase() + (M.ultArmed ? " ARMED" : "!");
  b.classList.toggle("armed", M.ultArmed);
}
$("ultBtn").addEventListener("click", () => {
  if (!M || !M.pending) return;
  const u = M.player.ult;
  if (u === "nuclear") { M.ultArmed = !M.ultArmed; Sound.play("click"); refreshControls(); return; }
  if (!ultUsable()) return;
  Rules.useUlt(M.player);
  recordAct({ k: "ult" });
  ultFx("player", u);
  const p = M.pending;
  if (u === "fortress" && p.blockChoice) { // the whole front row blocks: no need to pick
    M.pending = null; refreshControls(); p.resolve({ type: "block", target: null }); return;
  }
  refreshControls();
});
function ultFx(side, u) {
  const T = teamOf(side);
  updateUltHUD();
  updateStatus();
  Sound.play("ult");
  popAt(side === "player" ? 27 : 73, 18, Rules.ultInfo(u).name + "!", "ult");
  StoryBarks.say(side === "player" ? "ultYou" : "ultThem");
  log(`<span class="abil">${side === "player" ? "You" : escapeHtml(oppName())} unleashed ${Rules.ultInfo(u).name}!</span>`);
  flash({ fortress: "#7ab8ff", comboStar: "#ffe066", blizzard: "#bfeaff", toxicCloud: "#7dff5a", secondWind: "#8dffb9", safetyNet: "#ffd65c", fullThrottle: "#ff9a3a" }[u] || "#ffffff");
  // Roguelike ultimates
  const foe = other(side);
  if (u === "blizzard" || u === "toxicCloud") {
    Rules.POSITIONS.forEach((p) => { const h = headPt(foe, p); playSprite(u === "blizzard" ? "puff_ice" : "puff_toxic", h.x, h.y + 8); });
    updateStatus();
  }
  if (u === "secondWind") { Rules.POSITIONS.forEach((p) => { const h = headPt(side, p); playSprite("sparkle", h.x, h.y + 6); }); updateStatus(); }
  if (u === "safetyNet") Rules.POSITIONS.forEach((p) => { const f = feet(side, p); playSprite("puff_gold", f.x, f.y - 6); });
  if (u === "fullThrottle") setMomentum(side === "player" ? CONFIG.momentumMax : -CONFIG.momentumMax);
  if (u === "fortress") {
    Sound.play("shield");
    Rules.FRONT.forEach((bp) => {
      const f = feet(side, bp);
      const el = playSprite("shield", side === "player" ? 47 : 53, f.y - 9, { loop: true, frameMs: 110 });
      el.classList.add("shield-fx");
      playSprite("puff_gold", f.x, f.y - 8);
    });
  }
  if (u === "comboStar") {
    Rules.POSITIONS.forEach((p) => { const h = headPt(side, p); playSprite("sparkle", h.x, h.y + 6); });
  }
  if (u === "nuclear") courtShake("m");
}

// ---------- abilities (player) ----------
const ARMABLE = ["setterDump", "blazeSet", "sageAdvice", "airHose", "fireball", "shadowStrike", "venomSpike", "eruption", "magmaSpit", "tidalSet", "lanternSet", "sneakySeed", "joltSet", "thunderSet", "headbutt",
  "frostfireSet", "undertowSet", "groundPound", "blitzKick", "haymaker", "updraftSet", "crystalLash", "shardStorm", "tubeBounce", "tripleLantern", "lanceCharge"];
const SPIKE_ABILITIES = ["fireball", "shadowStrike", "venomSpike", "eruption", "magmaSpit", "groundPound", "blitzKick", "haymaker", "crystalLash", "shardStorm", "tubeBounce", "lanceCharge", "bombard"];
const SET_ABILITIES = ["tidalSet", "lanternSet", "joltSet", "thunderSet", "frostfireSet", "undertowSet", "updraftSet", "tripleLantern", "blazeSet"];

function abilityCtx() {
  const p = M && M.pending;
  if (!p) return null;
  return { holderPos: p.holderPos, touch: p.touch, canSpike: p.canSpike, serve: p.serve, justDug: p.justDug };
}

function renderAbilityButtons() {
  document.querySelectorAll(".abil-btn").forEach((b) => b.remove());
  const ctx = abilityCtx();
  if (!ctx) return;
  Rules.POSITIONS.forEach((pos) => {
    const c = M.player.at[pos];
    const armed = M.armed && M.armed.c === c;
    const boost = Rules.digBoostReady(M.player, pos, ctx);
    if (!armed && !boost && !Rules.abilityReady(M.player, pos, ctx)) return;
    const btn = document.createElement("button");
    btn.className = "abil-btn" + (armed ? " armed" : "") + (boost ? " boost" : "");
    btn.textContent = c.bombard === "ready" ? "FIRE!" : c.active.name; // armed: the box just turns yellow
    btn.title = c.active.text;
    btn.addEventListener("click", (e) => { e.stopPropagation(); onAbilityClick(c); });
    // sits beside the creature (on the side away from the net), on a layer above every creature
    const f = feet("player", pos);
    if (ctx.serve && pos === 1) {
      // the server is standing behind the line: put its button on the court side instead
      btn.classList.add("right-side");
      btn.style.left = XS.player.serve + (7.5 * sizeOf(c)) * 0.38 + "%";
    } else btn.style.left = f.x - (7.5 * sizeOf(c)) * 0.38 + "%";
    btn.style.top = f.y - headH("player", pos) * 0.6 + "%";
    $("abilLayer").appendChild(btn);
  });
}

function onAbilityClick(c) {
  const ctx = abilityCtx();
  if (!ctx) return;
  const pos = posOf(M.player, c);
  if (M.online && c.active.id === "sageAdvice") return; // can't be synced online yet
  M.sagePick = null;
  if (M.armed && M.armed.c === c) { M.armed = null; refreshControls(); return; } // un-arm
  if (Rules.digBoostReady(M.player, pos, ctx)) {
    // used right after a dig: upgrades the pass this Star's team is holding right now
    const q = Rules.digBoost(M.player, pos, M.pending.quality);
    recordAct({ k: "boost", pos });
    M.pending.quality = q;
    M.pending.justDug = false;
    M.digBoosted = q;
    digBoostFx("player", pos, ctx.holderPos);
    refreshControls();
    return;
  }
  if (!Rules.abilityReady(M.player, pos, ctx)) return;
  if (ARMABLE.includes(c.active.id) || c.bombard === "ready") {
    M.armed = { c, id: c.active.id };
  } else {
    Rules.useAbility(M.player, pos);
    recordAct({ k: "abil", pos });
    abilityFx("player", M.player, pos);
  }
  refreshControls();
}

// ---------- online: abilities/ultimates used during a decision travel with that decision ----------
function recordAct(a) { if (M && M.online) M.acts.push(a); }
function takeActs() { const a = M.acts; M.acts = []; return a; }
// Replays the other player's abilities in the same order they used them. Returns the (maybe boosted) pass quality.
function applyActs(side, acts, q = 0, holder = null) {
  const T = teamOf(side);
  (acts || []).forEach((a) => {
    if (a.k === "abil" && T.at[a.pos]) { Rules.useAbility(T, a.pos, a.t ?? null); abilityFx(side, T, a.pos); }
    if (a.k === "boost" && T.at[a.pos]) { q = Rules.digBoost(T, a.pos, q); digBoostFx(side, a.pos, holder); }
    if (a.k === "ult" && Rules.ultReady(T)) { Rules.useUlt(T); ultFx(side, T.ult); }
  });
  return q;
}

function digBoostFx(side, pos, holderPos) {
  const T = teamOf(side);
  abilityFx(side, T, pos);
  pop(side, holderPos, "Pass upgraded!", "big");
  const h = headPt(side, holderPos);
  playSprite("puff_tidal", h.x, h.y + 4);
  ripple(feet(side, holderPos).x, feet(side, holderPos).y, "#8fd0ff", 14);
  Sound.play("ability");
  updateStatus();
}

// ---------- player input ----------
// Online matches give you 30 seconds per decision; when time runs out a sensible choice is made for you.
function turnTimer(onTimeout) {
  return M && M.online ? Online.startTimer(onTimeout) : () => {};
}
function defaultAction(o) {
  if (o.serve) return { type: "serve", target: AI.easyTarget(M.cpu, 0.5, Rules.servePowerEstimate(M.player, o.serveType), Rules.serveTargets(o.serveType)) };
  if (o.blockChoice) return { type: "block", target: AI.chooseBlocker(M.player, M.cpu, o.attacker, 0.5) };
  if (o.defRead) return { type: "read", blockers: M.read ? [...M.read.blockers] : [], lean: M.read ? M.read.lean : null };
  const a = AI.decide(M.player, M.cpu, o.holderPos, o.touch, o.isSet, o.quality, levelFor("player"), 0.5);
  delete a.ult;
  return a;
}
function askPlayer(opts) {
  return new Promise((resolve) => {
    const stop = turnTimer(() => {
      const p = M && M.pending;
      if (!p) return;
      M.pending = null; M.armed = null; M.freeOn = false; M.ultArmed = false;
      refreshControls();
      log('<span class="muted">Time\'s up! A move was picked for you.</span>');
      p.resolve(defaultAction(opts));
    });
    M.pending = { ...opts, resolve: (a) => { stop(); resolve(a); } };
    M.armed = null;
    M.freeOn = false;
    M.tipOn = false;
    M.sagePick = null;
    refreshControls();
  });
}

function askServeType() {
  return new Promise((resolve) => {
    const box = $("servePick");
    box.classList.remove("hidden");
    const stop = turnTimer(() => done("float"));
    const done = (t) => {
      stop();
      box.classList.add("hidden");
      $("serveFloat").onclick = $("serveHard").onclick = null;
      resolve(t);
    };
    tutTick();
    $("serveFloat").onclick = () => done("float");
    $("serveHard").onclick = () => done("hard");
    M.cancelServe = () => done("float");
  });
}

function clearAuras() {
  elOf.forEach((el) => {
    el.classList.remove("pick-mate", "pick-opp", "suggest", "maybe", "front", "armed", "blocker-warn", "pick-block");
    el.style.setProperty("--k", 0);
  });
}

const tutTick = () => { if (typeof Tutorial !== "undefined") Tutorial.tick(); };
function refreshControls() {
  if (!M) return;
  tutTick();
  setTimeout(tutTick, 0); // after the glow classes below are set
  const p = M.pending;
  clearAuras();
  renderAbilityButtons();
  renderUltButton();
  $("freeToggle").classList.add("hidden");
  $("tipToggle").classList.add("hidden");
  $("blockAlert").classList.add("hidden");
  $("step").classList.remove("hidden");
  hideAim();
  if (!p) return;
  if (M.armed) elOf.get(M.armed.c).classList.add("armed");

  if (M.armed && M.armed.id === "sageAdvice") {
    // Baboom: click two of their Stars to swap them (their server can't be moved while serving)
    setStep("player", p.touch || 0, "sage");
    $("blockAlert").classList.add("hidden");
    $("step").classList.remove("hidden");
    sageTargets(p).forEach((q) => {
      const el = elOf.get(M.cpu.at[q]);
      el.classList.add("pick-opp");
      el.classList.toggle("sage-pick", M.sagePick === q);
      el.style.setProperty("--k", M.sagePick === q ? 1 : 0.45);
    });
    return;
  }
  if (M.armed && M.armed.id === "airHose") {
    // Divot: click a teammate who needs air (Winded or a status)
    setStep("player", p.touch || 0, "airHose");
    Rules.POSITIONS.forEach((q) => {
      if (!(Rules.airNeed(M.player.at[q]) > 0)) return;
      elOf.get(M.player.at[q]).classList.add("pick-mate", "suggest");
    });
    return;
  }
  if (M.grid && p.defRead) {
    // grid play: put your block up while their setter has the ball
    setStep("player", 0, "read");
    const fort = M.player.buffs.fortress;
    $("baTitle").textContent = p.setRead ? "SETTING!" : "BLOCK!";
    $("baText").innerHTML = fort ? "Fortress: front row blocks" : "Click front Stars to block";
    $("noBlock").textContent = "Ready";
    $("noBlock").title = "Space";
    if (!fort) Rules.FRONT.forEach((bp) => elOf.get(M.player.at[bp]).classList.add("pick-block"));
    $("blockAlert").classList.remove("hidden");
    $("step").classList.add("hidden");
    return;
  }
  if (M.aim && p.defRead) {
    // "Read the attack": any front-row Stars can block; click your court to shift toward where you think it's going
    setStep("player", 0, "read");
    const fort = M.player.buffs.fortress;
    $("baTitle").textContent = p.serveRead ? "SERVE COMING" : "DEFENSE!";
    $("baText").innerHTML = p.serveRead ? "Click your court to shift toward the serve" : fort ? "Fortress blocks · click your court to shift" : "Click front Stars to block · click your court to shift";
    $("noBlock").textContent = "Ready";
    $("noBlock").title = "Space";
    if (!p.serveRead && !fort) Rules.FRONT.forEach((bp) => elOf.get(M.player.at[bp]).classList.add("pick-block"));
    $("blockAlert").classList.remove("hidden");
    $("step").classList.add("hidden");
    showAim({ kind: "lean", side: "player" });
    return;
  }

  if (p.blockChoice) {
    // "Read the spike": pick one front-row blocker, or no block
    setStep("player", 0, "block");
    Rules.FRONT.forEach((bp) => elOf.get(M.player.at[bp]).classList.add("pick-block"));
    $("blockAlert").classList.remove("hidden");
    $("step").classList.add("hidden");
    return;
  }

  const markOpp = (fn, list = Rules.POSITIONS) => list.forEach((q) => {
    const el = elOf.get(M.cpu.at[q]);
    el.classList.add("pick-opp");
    el.style.setProperty("--k", Rules.clamp(fn(q), 0, 1).toFixed(2));
  });

  if (p.serve && M.aim) {
    setStep("player", 0, "serve");
    showAim({ kind: p.serveType === "hard" ? "hard" : "float", side: "cpu" });
    return;
  }
  if (p.serve) {
    setStep("player", 0, "serve");
    const power = Rules.servePowerEstimate(M.player, p.serveType);
    markOpp((q) => Rules.shankChance(M.cpu, q, power, "serve") * 2.2, Rules.serveTargets(p.serveType));
    return;
  }
  const holder = M.player.at[p.holderPos];
  const sneaky = M.armed && (M.armed.id === "sneakySeed" || M.armed.id === "headbutt" || M.armed.id === "setterDump");
  const attackTouch = p.canSpike || p.touch >= 3;
  // Cindroar's Backdraft: on the 2nd touch he can attack it himself (click an opponent) or set as usual
  const backdraft = !sneaky && !p.canSpike && p.touch === 2 && holder.passive.id === "backdraft" && !M.freeOn;

  if (sneaky && M.armed.id === "setterDump") {
    // Finnip's Setter Dump is a real spike at full strength
    setStep("player", p.touch, "sneaky");
    markOpp((q) => Rules.killChance(M.player, p.holderPos, p.quality, M.cpu, q, levelFor("player"), "setterDump").kill * 1.8);
  } else if (sneaky) {
    setStep("player", p.touch, "sneaky");
    const power = 40 + holder.str * 0.35 + 5;
    markOpp((q) => Rules.shankChance(M.cpu, q, power * (1 + CONFIG.comboPowerPerLevel * levelFor("player")), "spike", 0.75) * 2);
  } else if (p.canSpike && !M.freeOn && M.aim) {
    // aimed play: click a spot on their court (the circle shows where it could land)
    const tipOk = !(M.armed && SPIKE_ABILITIES.includes(M.armed.id)) && !M.ultArmed;
    if (!tipOk) M.tipOn = false;
    setStep("player", p.touch, M.tipOn ? "tip" : "spike");
    $("freeToggle").textContent = "Free ball instead";
    $("freeToggle").classList.remove("hidden");
    $("freeToggle").classList.remove("on");
    if (tipOk) { $("tipToggle").classList.remove("hidden"); $("tipToggle").classList.toggle("on", !!M.tipOn); }
    showAim({ kind: M.tipOn ? "tip" : "spike", side: "cpu" });
  } else if (p.canSpike && !M.freeOn) {
    const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
    const tipOk = M.grid && !special && !M.ultArmed;
    if (!tipOk) M.tipOn = false;
    setStep("player", p.touch, M.tipOn ? "tip" : "spike");
    $("freeToggle").textContent = "Free ball instead";
    if (tipOk) { $("tipToggle").classList.remove("hidden"); $("tipToggle").classList.toggle("on", !!M.tipOn); }
    if (M.tipOn) {
      // tips go just over the net: only the front row. Brighter = nobody there to dig it
      const blk = Rules.blockersOf(M.cpu);
      markOpp((q) => {
        const ds = Rules.diggers(M.cpu, Rules.tipSpot("cpu", q), "tip", { exclude: blk, home: true });
        if (Rules.anchorFor(M.cpu, q, blk) !== null) return 0.02; // Divot is anchored in that lane
        return !ds.length ? 1 : ds[0].far ? 0.45 : 0.08;
      }, Rules.FRONT);
    } else markOpp((q) => Rules.killChance(M.player, p.holderPos, p.quality, M.cpu, q, levelFor("player"), special).kill * 1.8);
    $("freeToggle").classList.remove("hidden");
    $("freeToggle").classList.toggle("on", M.freeOn);
  } else if (attackTouch) {
    setStep("player", p.touch, "free");
    markOpp((q) => Rules.shankChance(M.cpu, q, 40, "free") * 3);
    if (p.canSpike) { $("freeToggle").classList.remove("hidden"); $("freeToggle").classList.add("on"); }
  } else {
    setStep("player", p.touch, p.touch === 1 ? "bump" : "set");
    // you don't have to use all three touches: clicking an opponent sends a free ball over now
    // (its faint red glow shows it's rarely the best option). Backdraft: it's a real spike instead.
    if (backdraft) markOpp((q) => Rules.killChance(M.player, p.holderPos, p.quality, M.cpu, q, levelFor("player"), "dump").kill * 1.8); // full strength, like the real hit
    else markOpp((q) => Rules.shankChance(M.cpu, q, 40, "free") * 3);
    Rules.POSITIONS.forEach((q) => {
      if (q === p.holderPos) return;
      const m = M.player.at[q];
      if (m.recovering) return; // still getting back into position after blocking
      const el = elOf.get(m);
      el.classList.add("pick-mate");
      const blockedRow = M.grid && p.touch === 2 && Rules.blockersOf(M.cpu).some((b) => Rules.lane("cpu", b) === Rules.lane("player", q));
      const good = p.touch === 1 ? Rules.has(m, "setter") : Rules.has(m, "spiker") && m.winded === 0 && !blockedRow;
      if (good) el.classList.add("suggest");
      else if (p.touch === 2 && m.winded === 0) el.classList.add("maybe"); // can spike too, just weaker
      if (good && p.touch === 2 && Rules.isFront(q)) el.classList.add("front"); // front row hits harder: a touch brighter
    });
  }
}

// While aiming a spike, hovering a target shows the blockers in the ball's path
function showBlockers(side, c) {
  const p = M && M.pending;
  if (!p || side !== "cpu" || p.serve || !p.canSpike || M.freeOn) return;
  if (M.armed && (M.armed.id === "shadowStrike" || M.armed.id === "shardStorm")) return;
  const target = posOf(M.cpu, c);
  const hitter = M.player.at[p.holderPos];
  Rules.blockChances(M.player, p.holderPos, M.cpu, target, hitter.str * 0.9).forEach((b) => {
    if (b.chance < 0.04) return;
    const el = elOf.get(M.cpu.at[b.pos]);
    el.classList.add("blocker-warn");
    el.style.setProperty("--b", Math.min(1, b.chance * 3).toFixed(2));
  });
}
function clearBlockers() { elOf.forEach((el) => el.classList.remove("blocker-warn")); }

// ---------- aimed play: the aim circle, the defense read, where the ball lands ----------
// Click spots instead of Stars: spikes / tips / serves land somewhere in a circle around the spot.
const courtHost = () => $("ball").parentElement;
function courtPt(e) {
  const host = courtHost(), r = host.getBoundingClientRect();
  return { x: ((e.clientX - r.left - host.clientLeft) / host.clientWidth) * 100, y: ((e.clientY - r.top - host.clientTop) / host.clientHeight) * 100 };
}
// a circle of radius r (units) at pt: r units across = r/2 % of the width, r % of the height
function ringBox(el, pt, r) {
  el.style.left = pt.x + "%"; el.style.top = pt.y + "%";
  el.style.width = r + "%"; el.style.height = 2 * r + "%";
}
// mode: { kind: "spike" | "tip" | "float" | "hard" | "lean", side: the half being clicked }
function showAim(mode) {
  const L = $("aimLayer");
  M.aimMode = mode;
  L.classList.remove("hidden");
  L.classList.toggle("lean", mode.kind === "lean");
  // the layer covers that whole half, a little past the lines so edge spots are easy to click
  const left = mode.side === "player";
  L.style.left = left ? "0%" : "50%"; L.style.width = "50%";
  const z = mode.kind === "lean" ? null : Rules.aimZone(mode.side, mode.kind === "spike" ? "spike" : mode.kind);
  const zoneEl = $("aimZone");
  if (z && (mode.kind === "tip" || mode.kind === "hard")) {
    zoneEl.style.display = "";
    const off = left ? 0 : 50;
    zoneEl.style.left = ((z.x0 - off) / 50) * 100 + "%"; zoneEl.style.width = ((z.x1 - z.x0) / 50) * 100 + "%";
    zoneEl.style.top = z.y0 + "%"; zoneEl.style.height = z.y1 - z.y0 + "%";
  } else zoneEl.style.display = "none";
  $("aimRing").classList.add("hidden");
  $("aimRead").classList.add("hidden");
  if (mode.kind !== "lean") oppAuras(mode);
}
// Red auras on every Star you could aim at, like before: brighter = a better spot to hit
// (judged from where they normally stand: their shift is hidden)
function oppAuras(mode) {
  const p = M.pending;
  if (!p) return;
  const T = M.player, O = M.cpu, holder = p.serve ? 1 : p.holderPos;
  const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
  const kind = mode.kind === "spike" ? "spike" : mode.kind;
  // Each Star glows by how likely it is to botch a ball hit near it (like before: the weak diggers light up).
  // Blockers glow blue instead: they're up at the net, not digging.
  const blk = mode.kind === "spike" || mode.kind === "tip" ? Rules.blockersOf(O) : [];
  const dk = mode.kind === "spike" ? "spike" : mode.kind === "tip" ? "tip" : "serve";
  const power = dk === "tip" ? 22 : dk === "serve" ? Rules.servePowerEstimate(T, p.serveType) : Rules.spikeBasePower(T, holder, p.quality, levelFor("player"), special);
  Rules.POSITIONS.forEach((q) => {
    if (blk.includes(q)) return;
    if ((mode.kind === "tip" && !Rules.isFront(q)) || (mode.kind === "hard" && Rules.isFront(q))) return; // can't put it there
    const c = O.at[q], r = Rules.receiveSkill(O, q, dk === "tip" ? "free" : dk);
    const f = (dk === "spike" ? Rules.GEO.spikeDig : 1) * 0.9; // a ball a step away from them
    const mean = CONFIG.receiveBase + (dk === "spike" ? CONFIG.spikeDigBonus : 0) + r.skill * f - power;
    const miss = Rules.clamp((CONFIG.errorBelow - mean + r.spread) / (2 * r.spread), 0, 1);
    const el = elOf.get(c);
    el.classList.add("pick-opp");
    el.style.setProperty("--k", Rules.clamp(0.1 + miss * 2.2, 0, 1).toFixed(2));
  });
  // the hover circle's heat is measured against the best spot on their court
  M.auraBest = Math.max(0.03, ...AI.gridPts("cpu", mode.kind === "spike" ? "spike" : mode.kind).map((pt) => spotValue(mode, pt)));
}
// how good a spot is to hit (rough chance the point is won there, minus the risk of going out)
function spotValue(mode, pt) {
  const p = M.pending, T = M.player, O = M.cpu, holder = p.serve ? 1 : p.holderPos;
  if (mode.kind === "spike" || mode.kind === "tip") {
    const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
    const e = AI.evalAim(T, holder, p.quality, O, pt, mode.kind, levelFor("player"), special);
    return Math.max(0, e.kill - e.out * 0.4);
  }
  const r = Rules.aimRadius(T, 1, 70, "ok", mode.kind);
  const power = Rules.servePowerEstimate(T, p.serveType);
  const pts = AI.ringPts(pt, r);
  return Math.max(0, pts.reduce((a, q) => a + (mode.kind === "float" || Rules.landsIn("cpu", q) ? Rules.geoMissChance(O, Rules.clampIn("cpu", q), "serve", power, 1, { home: true }) : -0.4), 0) / pts.length);
}
function clearOppGlow() {
  if (!M) return;
  Rules.POSITIONS.forEach((q) => { const el = elOf.get(M.cpu.at[q]); if (el) { el.classList.remove("pick-opp"); el.style.setProperty("--k", 0); } });
}
function hideAim() {
  if (!M) return;
  M.aimMode = null;
  $("aimLayer").classList.add("hidden");
  clearBlockers();
}
// what the circle would look like for the spot under the mouse
function aimPreview(pt) {
  const p = M.pending, mode = M.aimMode;
  if (!p || !mode) return null;
  const ring = $("aimRing"), read = $("aimRead");
  const off = mode.side === "player" ? 0 : 50; // the ring lives inside the layer (one half wide)
  const local = (q) => ({ x: ((q.x - off) / 50) * 100, y: q.y });
  const box = (r) => { const lp = local(pt); ring.style.left = lp.x + "%"; ring.style.top = lp.y + "%"; ring.style.width = r * 2 + "%"; ring.style.height = 2 * r + "%"; };
  ring.className = "aim-ring " + (mode.kind === "lean" ? "lean" : mode.kind === "tip" ? "tip" : mode.kind === "spike" ? "" : "serve");
  if (mode.kind === "lean") {
    ring.style.removeProperty("--rc"); ring.style.removeProperty("--rf");
    box(6); read.classList.add("hidden");
    return pt;
  }
  pt = Rules.clampZone(mode.side, mode.kind === "spike" ? "spike" : mode.kind, pt);
  const T = M.player, O = M.cpu;
  const holder = p.serve ? 1 : p.holderPos;
  const r = Rules.aimRadius(T, holder, p.quality ?? 70, "ok", mode.kind);
  box(r);
  ring.classList.remove("hidden");
  // how good is this spot? The circle heats up from pale to deep red, and the Star who'd have to play it
  // glows red (brighter = more likely to miss). Their shift is hidden, so this reads their home spots.
  const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
  let heat = 0;
  clearBlockers();
  heat = Rules.clamp(spotValue(mode, pt) / (M.auraBest || 0.05), 0, 1);
  if (mode.kind === "spike") {
    const g = Rules.geoSpike("player", holder, "cpu", pt);
    Rules.blockChances(T, holder, O, g.cross, Rules.spikeBasePower(T, holder, p.quality, levelFor("player"), special), g).forEach((b) => {
      if (b.chance < 0.04) return;
      const el = elOf.get(O.at[b.pos]);
      el.classList.add("blocker-warn");
      el.style.setProperty("--b", Math.min(1, b.chance * 2).toFixed(2));
    });
  }
  // pale -> hot red (tips: pale -> bright green, serves: pale -> gold, hot spots still go red)
  const hue = mode.kind === "tip" ? [140, 255, 120] : [255, 40, 40];
  const pale = [255, 255, 255];
  const mix = pale.map((v, i) => Math.round(v + (hue[i] - v) * heat));
  ring.style.setProperty("--rc", `rgb(${mix.join(",")})`); // heat: 1 = as good as the best Star to aim at
  ring.style.setProperty("--rf", `rgba(${hue.join(",")},${(0.05 + heat * heat * 0.4).toFixed(2)})`);
  read.classList.add("hidden");
  return pt;
}
$("aimLayer").addEventListener("pointermove", (e) => { if (M && M.aimMode) aimPreview(courtPt(e)); });
$("aimLayer").addEventListener("pointerleave", () => { $("aimRing").classList.add("hidden"); $("aimRead").classList.add("hidden"); clearBlockers(); });
$("aimLayer").addEventListener("pointerdown", (e) => {
  const p = M && M.pending, mode = M && M.aimMode;
  if (!p || !mode) return;
  e.preventDefault();
  const pt = aimPreview(courtPt(e));
  if (!pt) return;
  if (mode.kind === "lean") { setLean(pt); return; }
  Sound.play("click");
  let action;
  if (p.serve) action = { type: "serve", aim: pt, target: Rules.nearestPos("cpu", pt) };
  else if (mode.kind === "tip") action = { type: "tip", aim: pt, target: Rules.nearestPos("cpu", pt) };
  else {
    const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
    action = { type: "spike", aim: pt, target: Rules.nearestPos("cpu", pt), special, ult: M.ultArmed };
  }
  M.pending = null; M.armed = null; M.freeOn = false; M.tipOn = false; M.ultArmed = false;
  hideAim();
  tip.classList.add("hidden");
  refreshControls();
  p.resolve(action);
});
// ----- the defense read: pick blockers, shift the court -----
function setLean(pt) {
  const R = M.read;
  if (!R) return;
  R.lean = pt;
  Rules.applyLean(M.player, pt, [...R.blockers], R.kind);
  placeShifts("player", 380);
  drawReach();
  const mk = $("leanMark");
  mk.style.left = pt.x + "%"; mk.style.top = pt.y + "%";
  mk.classList.remove("hidden");
  Sound.play("click");
}
// blockers step up to the net; everyone else stands where the shift put them
function placeShifts(side, ms) {
  const T = teamOf(side);
  const blk = side === "player" && M.read ? [...M.read.blockers] : Rules.blockersOf(T);
  // blockers step up toward the net, but stop so the drawing only just reaches it (big Stars stay further back)
  blk.forEach((bp) => {
    const h = homeFeet(side, bp), half = (7.5 * sizeOf(T.at[bp])) / 2;
    const x = side === "player" ? Math.max(h.x, 50 - 0.6 - half * 0.85) : Math.min(h.x, 50 + 0.6 + half * 0.85);
    // two or more blockers group up toward the hitter (same slide as the rules use)
    const g = Rules.GEO.groupShift * 0.6; // (drawn a little less than the rules use, so big Stars don't pile on top of each other)
    const dy = blk.length >= 2 && T.blockHitY != null ? Rules.clamp(T.blockHitY - h.y, -g, g) : 0;
    T.at[bp]._off = { x: x - h.x, y: dy };
  });
  Rules.POSITIONS.forEach((p) => placeStar(side, p, ms));
}
function toggleBlocker(pos) {
  const R = M.read;
  if (!R || M.player.buffs.fortress) return;
  if (R.blockers.has(pos)) { R.blockers.delete(pos); M.player.at[pos]._off = null; } else R.blockers.add(pos);
  elOf.get(M.player.at[pos]).classList.toggle("blocking", R.blockers.has(pos));
  if (!R.grid) Rules.applyLean(M.player, R.lean, [...R.blockers], R.kind);
  placeShifts("player", 300);
  drawReach();
  Sound.play("click");
}
// While you read the attack: faint circles show how far each of your diggers can get
// (inner = plays it cleanly, outer dashed = can just dive to it). Holes between them are where you're open.
function drawReach() {
  const R = M && M.read;
  const box = $("reachLayer");
  if (!R) { box.innerHTML = ""; return; }
  const T = M.player, svg = $("aimRing").querySelector("svg").outerHTML;
  Rules.POSITIONS.forEach((p) => {
    let outer = box.querySelector(`[data-p="${p}"]`);
    if (R.blockers.has(p)) { if (outer) outer.remove(); return; }
    if (!outer) {
      outer = document.createElement("div");
      outer.dataset.p = p;
      outer.className = "reach";
      outer.innerHTML = `<div class="reach-out">${svg}</div><div class="reach-in">${svg}</div>`;
      box.appendChild(outer);
    }
    const c = T.at[p], rr = Rules.reachOf(T, c, R.kind === "serve" ? "serve" : "spike"), f = feet("player", p);
    ringBox(outer.querySelector(".reach-out"), f, rr.rmax);
    ringBox(outer.querySelector(".reach-in"), f, rr.r0);
    outer.classList.toggle("rcv", Rules.has(c, "receiver"));
  });
}
function resetShifts(side, ms = 700, keep = null) {
  const T = teamOf(side);
  if (keep != null) Rules.settle(T, keep); // make room around whoever has the ball
  Rules.POSITIONS.forEach((p) => { if (p === keep) return; if (keep == null) T.at[p]._off = null; placeStar(side, p, ms); });
}
// the ball hits the floor / a hand here: flash the real circle and the spot
function showLanding(aim, r, land) {
  const ring = document.createElement("div");
  ring.className = "land-ring";
  ring.innerHTML = $("aimRing").querySelector("svg").outerHTML;
  ringBox(ring, aim, r);
  const dot = document.createElement("div");
  dot.className = "land-dot";
  dot.style.left = land.x + "%"; dot.style.top = land.y + "%";
  $("fxLayer").append(ring, dot);
  setTimeout(() => { ring.remove(); dot.remove(); }, 1300);
}
// Who goes for a ball landing at `land`? Moves them there (a dive if it's far).
// Returns { pos, f (dig skill kept), dive, noReach, cactus }
function resolveLanding(side, land, kind, opts = {}) {
  const T = teamOf(side);
  const exclude = opts.exclude || [];
  // Cactus Cover: Desacti dives in front of the teammate the ball is going at
  const near = Rules.nearestPos(side, land);
  const cov = kind === "spike" ? Rules.coverPos(T, near, kind) : near;
  if (cov !== near && !exclude.includes(cov)) {
    const st = Rules.clampStand(side, land);
    T.at[cov]._off = { x: st.x - homeFeet(side, cov).x, y: st.y - homeFeet(side, cov).y };
    placeStar(side, cov, 220);
    return { pos: cov, f: 1, cactus: true };
  }
  const ds = Rules.diggers(T, land, kind, { exclude, noCover: opts.noCover });
  if (!ds.length) {
    // nobody gets there: the closest Star lunges and comes up short
    let best = null;
    Rules.POSITIONS.forEach((p) => { if (exclude.includes(p)) return; const d = Rules.gdist(feet(side, p), land); if (!best || d < best.d) best = { pos: p, d }; });
    if (!best) best = { pos: near };
    const f0 = feet(side, best.pos), k = 0.45;
    const st = Rules.clampStand(side, { x: f0.x + (land.x - f0.x) * k, y: f0.y + (land.y - f0.y) * k });
    T.at[best.pos]._off = { x: st.x - homeFeet(side, best.pos).x, y: st.y - homeFeet(side, best.pos).y };
    placeStar(side, best.pos, 230);
    return { pos: best.pos, f: 0.05, noReach: true };
  }
  const b = ds[0];
  // stand so the ball meets them: feet a touch closer to the net than the spot
  const toNet = side === "player" ? -1 : 1;
  const st = Rules.clampStand(side, { x: land.x + toNet * 0.6, y: land.y });
  T.at[b.pos]._off = { x: st.x - homeFeet(side, b.pos).x, y: st.y - homeFeet(side, b.pos).y };
  placeStar(side, b.pos, b.far ? 230 : 320);
  return { pos: b.pos, f: b.f, dive: b.far };
}

function onCreatureClick(side, c) {
  const p = M && M.pending;
  if (!p) return;
  const el = elOf.get(c);
  const team = teamOf(side);
  const pos = posOf(team, c);
  let action = null;
  if (M.armed && M.armed.id === "sageAdvice") { if (side === "cpu") sageClick(pos); return; }
  if (M.armed && M.armed.id === "airHose") { if (side === "player") airHoseClick(pos); return; }
  if (M.grid && p.defRead) {
    if (side === "player" && el.classList.contains("pick-block")) toggleBlocker(pos);
    return;
  }
  if (M.aim && p.defRead) {
    if (side === "player" && el.classList.contains("pick-block")) toggleBlocker(pos);
    else if (side === "player") setLean(feet("player", pos));
    return;
  }
  if (M.aim && side === "cpu" && (p.serve || (p.canSpike && !M.freeOn && !(M.armed && (M.armed.id === "sneakySeed" || M.armed.id === "headbutt"))))) return; // aimed play: the aim layer takes these clicks
  if (p.blockChoice) {
    if (side === "player" && el.classList.contains("pick-block")) action = { type: "block", target: pos };
  } else if (p.serve && side === "cpu") {
    // only the highlighted Stars can be served at (each serve type has its own allowed targets)
    if (Rules.serveTargets(p.serveType).includes(pos)) action = { type: "serve", target: pos };
  }
  else if (side === "player" && el.classList.contains("pick-mate")) {
    const special = M.armed && SET_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
    action = { type: p.touch === 1 ? "bump" : "set", target: pos, special };
  } else if (side === "cpu" && el.classList.contains("pick-opp")) {
    if (M.armed && M.armed.id === "setterDump") action = { type: "spike", target: pos, special: "setterDump" };
    else if (!p.canSpike && p.touch === 2 && M.player.at[p.holderPos].passive.id === "backdraft" && !M.freeOn && !M.armed) action = { type: "spike", target: pos, dump: true };
    else if (M.armed && M.armed.id === "sneakySeed") action = { type: "sneaky", target: pos, special: "sneakySeed" };
    else if (M.armed && M.armed.id === "headbutt") action = { type: "spike", target: pos, special: "headbutt" };
    else if (p.canSpike && !M.freeOn && M.tipOn) action = { type: "tip", target: pos };
    else if (p.canSpike && !M.freeOn) {
      const special = M.armed && SPIKE_ABILITIES.includes(M.armed.id) ? M.armed.id : null;
      action = { type: "spike", target: pos, special, ult: M.ultArmed };
    } else action = { type: "free", target: pos };
  }
  if (!action) return;
  Sound.play("click");
  M.pending = null;
  M.armed = null;
  M.freeOn = false;
  M.ultArmed = false;
  tip.classList.add("hidden");
  refreshControls();
  p.resolve(action);
}

$("freeToggle").addEventListener("click", () => { if (M && M.pending) { M.freeOn = !M.freeOn; if (M.freeOn) M.ultArmed = false; refreshControls(); } });
// Baboom's Sage Advice (you): first click picks one of their Stars, the second swaps the two
function sageTargets(p) {
  // the server stays put while a serve is coming
  const serving = p && (p.serveRead || p.serve);
  return Rules.POSITIONS.filter((q) => !(serving && q === 1));
}
function sageClick(pos) {
  if (!sageTargets(M.pending).includes(pos)) return;
  if (M.sagePick == null || M.sagePick === pos) { M.sagePick = M.sagePick === pos ? null : pos; Sound.play("click"); refreshControls(); return; }
  const a = M.sagePick, bpos = Rules.POSITIONS.find((q) => M.player.at[q] === M.armed.c);
  M.sagePick = null;
  Rules.useAbility(M.player, bpos);
  // blockers already up stay with the Star (one swapped into the back row drops out of the block)
  const blkStars = (M.cpu.blockers || []).map((q) => M.cpu.at[q]);
  const holderStar = [a, pos].map((q) => M.cpu.at[q]).find((c) => elOf.get(c).classList.contains("holder")); // holding the ball?
  Rules.sageSwap(M.cpu, a, pos);
  if (blkStars.length) {
    M.cpu.blockers = blkStars.map((c) => Rules.POSITIONS.find((q) => M.cpu.at[q] === c)).filter((q) => Rules.isFront(q));
    blkStars.forEach((c) => { if (!M.cpu.blockers.includes(Rules.POSITIONS.find((q) => M.cpu.at[q] === c))) { elOf.get(c).classList.remove("blocking"); c._off = null; } });
    M.cpu.buffs.allBack = !M.cpu.blockers.length && !M.cpu.buffs.fortress;
  }
  [a, pos].forEach((q) => { if (!(M.cpu.blockers || []).includes(q)) M.cpu.at[q]._off = null; });
  M.armed = null;
  abilityFx("player", M.player, bpos);
  sageFx("cpu", [a, pos]);
  if (holderStar) {
    // the ball goes with the Star holding it (instead of hanging at the old spot, then jumping)
    const np = Rules.POSITIONS.find((q) => M.cpu.at[q] === holderStar);
    if (M.pending) M.pending.attacker = np;
    setHolder("cpu", np);
    flyBall(headPt("cpu", np), 350, 3);
  }
  elOf.forEach((el) => el.classList.remove("sage-pick"));
  refreshControls();
  renderAbilityButtons();
}
// Divot's Air Hose: click the teammate who gets the fresh air
function airHoseClick(t) {
  if (!(Rules.airNeed(M.player.at[t]) > 0)) return;
  const dpos = posOf(M.player, M.armed.c);
  M.armed = null;
  Rules.useAbility(M.player, dpos, t);
  recordAct({ k: "abil", pos: dpos, t });
  abilityFx("player", M.player, dpos);
  refreshControls();
  renderAbilityButtons();
}
function sageFx(side, ps) {
  if (M.grid) placeShifts(side, 350); else placeAll();
  ps.forEach((q) => { const f = feet(side, q); playSprite("puff_seed", f.x, f.y - 6); pop(side, q, "Huh?", "passive"); });
  Sound.play("whoosh");
}
function readyRead() {
  const p = M && M.pending;
  if (!p || !p.defRead || !M.read) return;
  Sound.play("click");
  M.pending = null;
  const R = M.read;
  M.read = null; drawReach(); M.read = R;
  refreshControls();
  p.resolve({ type: "read", blockers: p.serveRead ? [] : [...R.blockers], lean: R.lean });
}
document.addEventListener("keydown", (e) => {
  if (!M || !M.pending || !M.pending.defRead) return;
  if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); readyRead(); }
});
$("tipToggle").addEventListener("click", () => { if (M && M.pending) { M.tipOn = !M.tipOn; refreshControls(); } });
$("noBlock").addEventListener("click", () => {
  if (M && M.pending && M.pending.defRead) { readyRead(); return; }
  const p = M && M.pending;
  if (!p || !p.blockChoice) return;
  Sound.play("click");
  M.pending = null;
  refreshControls();
  p.resolve({ type: "block", target: null });
});
// sound toggles
function refreshSoundBtns() {
  $("sfxBtn").classList.toggle("on", Sound.sfxOn);
  $("musicBtn").classList.toggle("on", Sound.musicOn);
}
$("sfxBtn").addEventListener("click", () => { Sound.setSfx(!Sound.sfxOn); refreshSoundBtns(); });
$("musicBtn").addEventListener("click", () => { Sound.setMusic(!Sound.musicOn); refreshSoundBtns(); });
refreshSoundBtns();

// ---------- timing bar (spikes and hard serves) ----------
function runTiming(ctrl, slow = 1) {
  const token = matchToken;
  const dark = M ? Rules.darkMult(M.player) : 1; // Nightfall / Twilight on your half: a smaller zone to hit
  return new Promise((resolve) => {
    const good = (10 + ctrl * 0.12) * dark; // % width of the green zone
    const perfect = good / 3;               // % width of the gold zone
    const center = 25 + Math.random() * 50;
    const box = $("timing");
    $("timingGood").style.left = center - good / 2 + "%";
    $("timingGood").style.width = good + "%";
    $("timingPerfect").style.left = center - perfect / 2 + "%";
    $("timingPerfect").style.width = perfect + "%";
    box.classList.remove("hidden");
    tutTick();
    const start = performance.now();
    const period = 850 * slow; // ms for one sweep (Jolt Set doubles it)
    let pos = 0, done = false;

    function finish(grade) {
      if (done) return;
      done = true;
      box.classList.add("hidden");
      $("court").removeEventListener("pointerdown", onHit);
      document.removeEventListener("keydown", onKey);
      resolve(grade);
    }
    function onHit(e) {
      if (e) e.preventDefault();
      const d = Math.abs(pos - center);
      const g = d <= perfect / 2 ? "perfect" : d <= good / 2 ? "good" : d <= good ? "ok" : d <= good * 2 ? "poor" : "miss";
      Sound.play(g === "perfect" ? "perfect" : g === "good" ? "good" : g === "ok" ? "click" : "miss");
      finish(g);
    }
    function onKey(e) { if (e.code === "Space") onHit(e); }
    function step(now) {
      if (done) return;
      if (token !== matchToken) return finish("miss");
      const el = now - start;
      if (el > period * 4) return finish("miss");
      const phase = (el % (period * 2)) / period;
      pos = phase <= 1 ? phase * 100 : (2 - phase) * 100;
      $("timingMarker").style.left = pos + "%";
      requestAnimationFrame(step);
    }
    setTimeout(() => {
      $("court").addEventListener("pointerdown", onHit);
      document.addEventListener("keydown", onKey);
    }, 120);
    setTimeout(() => finish("miss"), period * 4 + 400); // animation frames pause in background tabs
    requestAnimationFrame(step);
  });
}

// ---------- match flow ----------
// Story mode: the two teams' logos slide in with a big VS
async function versusIntro() {
  const v = $("vsIntro");
  const side = (t) => `${logoCard(t.logo, t.color, "huge")}<div class="vs-name" style="--lc:${t.color}">${escapeHtml(t.name)}</div>`;
  $("vsLeft").innerHTML = side(M.teams.player);
  $("vsRight").innerHTML = side(M.teams.cpu);
  v.classList.remove("hidden", "out");
  void v.offsetWidth;
  v.classList.add("in");
  Sound.play("whoosh");
  await wait(550);
  Sound.play("block");
  courtShake("s");
  await wait(1600);
  v.classList.add("out");
  await wait(350);
  v.classList.add("hidden");
  v.classList.remove("in", "out");
}

async function intro() {
  if (M.mode === "story" || M.online || M.mode === "rogue") await versusIntro();
  const el = $("intro");
  el.classList.remove("hidden");
  el.className = "intro";
  el.textContent = "READY…";
  Sound.play("click");
  await wait(1000);
  el.textContent = "BEGIN!";
  el.className = "intro go";
  Sound.play("whistle");
  ["player", "cpu"].forEach((side) => Rules.POSITIONS.forEach((p) => anim(teamOf(side).at[p], "jump")));
  await wait(900);
  el.classList.add("hidden");
}

async function matchLoop(token) {
  try {
    await intro();
    StoryBarks.start();
    while (true) {
      const { winner, reason } = await playRally();
      checkAlive(token);
      setHolder(null);
      M.poss = null;
      setBallFx([]);
      setMomentum(0);
      clearAuras();
      M.score[winner]++;
      // streaks, who's behind, game point (Roguelike powerups read these)
      teamOf(winner).streak = (teamOf(winner).streak || 0) + 1;
      teamOf(other(winner)).streak = 0;
      ["player", "cpu"].forEach((sd) => {
        const T = teamOf(sd), mine = M.score[sd], theirs = M.score[other(sd)];
        T.behind = mine < theirs;
        T.gamePoint = [mine, theirs].some((a, i) => a + 1 >= M.pointsToWin && a + 1 - (i ? mine : theirs) >= M.winBy);
      });
      const pu = Rules.rgAdd(teamOf(winner), null, "pointUlt");
      if (pu > 0) Rules.chargeUlt(teamOf(winner), pu);
      rgProc(winner, null, "point", null);
      const sideOut = winner !== M.serving;
      M.serving = winner;
      Rules.endRally(M.player);
      Rules.endRally(M.cpu);
      clearRallyFx();
      updateScore();
      updateStatus();
      StoryBarks.point(winner);
      log(`<span class="point">Point ${winner === "player" ? "YOU" : escapeHtml(oppName())}: ${reason} (${M.score.player}–${M.score.cpu})</span>`);
      Sound.play("whistle");
      setTimeout(() => Sound.play(winner === "player" ? "cheer" : "lose"), 250);
      updateUltHUD();
      const { player: a, cpu: b } = M.score;
      const over = (a >= M.pointsToWin || b >= M.pointsToWin) && Math.abs(a - b) >= M.winBy;
      await showBanner(winner === "player" ? "POINT!" : M.online ? "THEIR POINT" : "CPU POINT", reason + (sideOut && !over ? " · Side out, rotate!" : ""), winner !== "player");
      if (over) {
        M.ended = true;
        if (a > b) Sound.play("win");
        if (M.mode === "story") { showStoryEnd(a > b); return; }
        if (M.mode === "rogue") { Rogue.matchEnd(a > b); return; }
        if (M.online) { Online.matchOver(a > b, a, b); return; }
        $("playAgain").textContent = "Back to team select";
        $("endSecond").textContent = "Main menu";
        endAction = { first: backToBuilder, second: () => { backToBuilder(); showScreen("menu"); } };
        $("endTitle").innerHTML = a > b ? `You win! ${ico("ball")}` : "CPU wins!";
        $("endScore").textContent = `Final score: ${a} – ${b}`;
        $("endOverlay").classList.remove("hidden");
        return;
      }
      if (sideOut) {
        Rules.rotate(teamOf(winner));
        placeAll();
        await wait(800);
      }
      // online: the host's copy of the match is the reference; the guest checks it still matches
      if (M.online) { M.rally++; await Online.rallySync(token); checkAlive(token); }
      await StoryBarks.between(); // a Champion's big line pauses here
      checkAlive(token);
    }
  } catch (e) {
    if (!(e instanceof Abort)) throw e;
  }
}

const FX_OF = { blazeSet: "fire", tripleLantern: "lantern", updraftSet: "fire", shardStorm: "shadow", bombard: "fire", fireball: "fire", shadowStrike: "shadow", tidalSet: "tidal", sneakySeed: "seed", venomSpike: "toxic", lanternSet: "lantern", eruption: "fire", magmaSpit: "fire", joltSet: "volt", thunderSet: "volt", frostfireSet: "fire", undertowSet: "tidal" };

// Plays one rally. Returns { winner, reason }.
async function playRally() {
  const token = matchToken;
  const offSide = M.serving, defSide = other(offSide);
  const off = teamOf(offSide);
  const server = off.at[1];
  setMomentum(0);
  setPossession(offSide);
  setBallFx([]);
  if (M.aim || M.grid) {
    ["player", "cpu"].forEach((sd) => { const T0 = teamOf(sd); T0.blockers = []; T0.lean = null; T0.readDone = false; Rules.POSITIONS.forEach((p) => { T0.at[p]._off = null; }); });
    placeAll();
    $("leanMark").classList.add("hidden");
  } else placeAll(); // (Sage Advice swaps are undone between rallies)

  // Roguelike: some powerups start the rally with momentum
  ["player", "cpu"].forEach((sd) => { const n = Rules.rgAdd(teamOf(sd), null, "momStart", { serving: sd === offSide }); if (n > 0 && sd === offSide) swing(sd, n, 1); });
  // CPU may switch on defensive abilities at the start of a rally (not online: that's a person)
  if (!M.online) AI.preRally(M.cpu, defSide === "cpu", M.smart).forEach((p) => abilityFx("cpu", M.cpu, p));

  // ----- server walks behind the back line -----
  const sEl = elOf.get(server);
  const lane = Rules.lane(offSide, 1);
  sEl.style.left = XS[offSide].serve + "%";
  const sHit = hitOf.get(server), hitShift = XS[offSide].serve - feet(offSide, 1).x; // its click area walks with it
  if (sHit) sHit.style.left = parseFloat(sHit.style.left) + hitShift + "%";
  setHolder(offSide, 1);
  setStep(offSide, 0, "serve");
  // Stars with a set hold spot (Turtillery: the cannon's mouth) keep the ball there to serve; the rest hold it overhead
  const holdSpot = server.holdX ? { x: XS[offSide].serve + server._holdDx * (offSide === "player" ? 1 : -1), y: LANE_Y[lane] - server._headH - 2.5, gy: LANE_Y[lane] } : null;
  await flyBall(holdSpot || { x: XS[offSide].serve, y: LANE_Y[lane] - HEAD, gy: LANE_Y[lane] }, 650, 8);

  let target, serveType, timing = "ok", aimPt = null, serveLean = null;
  if (M.aim && defSide === "player") {
    // read the serve: shift your court toward where you think it's going
    M.read = { blockers: new Set(), lean: null, kind: "serve" }; // fresh every time: everyone starts on their spot
    if (M.read.lean) setLean(M.read.lean);
    drawReach();
    const rd = await askPlayer({ defRead: true, serveRead: true });
    checkAlive(token);
    M.lastServeLean = rd.lean;
    M.read = null;
  }
  if (offSide === "player") {
    serveType = await askServeType();
    checkAlive(token);
    const sa = await askPlayer({ serve: true, serveType });
    target = sa.target; aimPt = sa.aim || null;
    checkAlive(token);
    if (serveType === "hard") { timing = await runTiming(server.ctrl); checkAlive(token); }
    if (M.online) Online.sendDecision({ k: "serve", serveType, target, timing, acts: takeActs() });
  } else if (M.online) {
    const d = await Online.nextDecision("serve", token);
    applyActs(offSide, d.acts);
    ({ serveType, target, timing } = d);
  } else {
    await wait(700);
    serveType = AI.serveType(M.smart);
    timing = AI.timing(M.timingSkill * Rules.darkMult(M.cpu)); // Nightfall / Twilight
    if (M.clumsy && Math.random() < M.clumsy * 0.6) { serveType = "hard"; timing = "miss"; } // a clumsy coach shanks the serve
    target = AI.easyTarget(M.player, M.smart, Rules.servePowerEstimate(off, serveType), Rules.serveTargets(serveType));
    if (M.aim) { aimPt = AI.aimServe(off, M.player, serveType, M.smart); target = Rules.nearestPos("player", aimPt); }
  }
  if (M.aim && defSide === "cpu") serveLean = AI.leanGuess(M.cpu, M.hist.serve, M.smart); // hidden until the serve is struck
  if (M.aim && offSide === "player" && aimPt) { M.hist.serve = M.hist.serve || []; M.hist.serve.push(aimPt); }
  // safety net: whatever picked the target, a hard serve only ever goes to the back row
  const allowed = Rules.serveTargets(serveType);
  if (!M.aim && !allowed.includes(target)) target = allowed.reduce((b, p) => (Rules.dist(defSide, p, target) < Rules.dist(defSide, b, target) ? p : b), allowed[0]);
  // toss and hit
  if (holdSpot) await wait(200); // fired straight out of the cannon, no toss
  else await flyBall({ x: XS[offSide].serve, y: LANE_Y[lane] - HEAD - 14, gy: LANE_Y[lane] }, 350, 0);
  anim(server, "jump");
  if (serveType === "hard") pop(offSide, 1, CONFIG.timing[timing].label, timing === "perfect" ? "big" : timing === "poor" || timing === "miss" ? "bad" : "good");
  else pop(offSide, 1, "Float serve", "passive");
  await wait(150);
  let sv = Rules.serve(off, serveType, timing, M.aim);
  // aimed play: where in the circle does it land?
  let land = null, sr = 0;
  if (M.aim) {
    if (!aimPt) aimPt = homeFeet(defSide, target);
    const k = serveType === "hard" ? "hard" : "float";
    aimPt = Rules.clampZone(defSide, k, aimPt);
    sr = Rules.aimRadius(off, 1, 70, timing, k);
    land = Rules.landPoint(aimPt, sr);
    if (k === "float" || timing === "perfect") land = Rules.clampIn(defSide, land); // floats always go in; a PERFECT never goes out
    if (!Rules.landsIn(defSide, land)) sv = { fault: true };
  }
  if (sv.fault && Rules.rgAdd(off, server, "secondServe") > 0) { // Roguelike: a missed hard serve gets a float retry
    pop(offSide, 1, "Second serve!", "passive");
    serveType = "float";
    sv = Rules.serve(off, "float");
    if (M.aim) { aimPt = Rules.clampZone(defSide, "float", aimPt); sr = Rules.aimRadius(off, 1, 70, "ok", "float"); land = Rules.clampIn(defSide, Rules.landPoint(aimPt, sr)); }
  }
  M.lastSpiker = null; // a dug serve has no spiker to chill
  Sound.play("serve");
  setHolder(null);
  sEl.style.left = feet(offSide, 1).x + "%"; // walk back in
  if (sHit) sHit.style.left = parseFloat(sHit.style.left) - hitShift + "%";
  if (sv.fault && land) {
    showLanding(aimPt, sr, land);
    await flyBall({ x: land.x, y: land.y, gy: land.y }, 700, 25);
    ripple(land.x, land.y, "#ffffff", 8);
    popAt(land.x, land.y - 6, "OUT!", "bad");
    log(`${who(offSide, server)}'s hard serve went out.`);
    await wait(400);
    return { winner: defSide, reason: `${sideWord(offSide)} ${server.name}'s serve went out` };
  }
  if (sv.fault) {
    const tg = headPt(defSide, target);
    await flyBall({ x: offSide === "player" ? 99 : 1, y: tg.y, gy: tg.gy }, 700, 25);
    popAt(offSide === "player" ? 92 : 8, tg.y, "OUT!", "bad");
    log(`${who(offSide, server)}'s hard serve went out.`);
    await wait(400);
    return { winner: defSide, reason: `${sideWord(offSide)} ${server.name}'s serve went out` };
  }
  log(`${who(offSide, server)} ${serveType === "hard" ? "rips a hard serve" : "floats a serve"}.`);
  // a strong hitter with good timing: the serve may blast into the floor (decided when it lands)
  const bigServe = serveType === "hard" && (timing === "good" || timing === "perfect") && sv.power >= CONFIG.serveBouncePower;
  let incoming = { fromOpp: true, side: defSide, pos: target, power: sv.power, kind: "serve", aim: 1 };
  if (land) {
    // the CPU's shift shows as the serve is struck; then someone goes for it
    if (serveLean) { Rules.applyLean(M.cpu, serveLean); placeShifts("cpu", 350); }
    showLanding(aimPt, sr, land);
    const pick = resolveLanding(defSide, land, "serve");
    incoming.pos = target = pick.pos; incoming.aim = pick.f; incoming.picked = pick; incoming.land = land;
  }
  if (bigServe) {
    Sound.play("whoosh");
    incoming.flight = { ms: 560, arc: 22, groundArc: 14, power: sv.power, lvl: 0, nuke: false, epic: false, after: null };
    if (incoming.picked && incoming.picked.noReach) incoming.flight.landAt = land;
  } else {
    const dest = incoming.picked && incoming.picked.noReach ? { x: land.x, y: land.y, gy: land.y } : headPt(defSide, target);
    await flyBall(dest, serveType === "hard" ? 700 : 1000, serveType === "hard" ? 22 : 32);
    if (serveType === "hard" && sv.power > 75) courtShake("s");
  }

  // ----- rally loop -----
  while (true) {
    const side = incoming.side;
    const T = teamOf(side), O = teamOf(other(side));
    let holder, q, touch, isSet, justDug = false;

    if (incoming.fromOpp) {
      M.poss = side;
      M.popSeen = new Set(); // a new possession: its labels can show again
      const pk = incoming.picked;
      O.readDone = false; O.blockers = []; // the other team defends this possession: it reads it fresh
      const aimedAt = incoming.pos;
      if (pk) {
        if (pk.cactus) { pop(side, pk.pos, "Cactus Cover!", "ability"); const cf = feet(side, pk.pos); playSprite("puff_seed", cf.x, cf.y - 6); }
        else if (pk.dive) { pop(side, pk.pos, "Dive!", "ability"); anim(T.at[pk.pos], "dig"); const cf = feet(side, pk.pos); playSprite("puff_dust", cf.x, cf.y - 2); }
      }
      const coverer = pk || incoming.noCover ? incoming.pos : Rules.coverPos(T, incoming.pos, incoming.kind);
      if (pk) { /* aimed play: decided by who could reach it */ }
      else if (coverer !== incoming.pos) {
        // Cactus Cover: Desacti dives in front of a teammate
        pop(side, coverer, "Cactus Cover!", "ability");
        if (!incoming.flight) await flyBall(headPt(side, coverer), 220, 4);
        playSprite("puff_seed", feet(side, coverer).x, feet(side, coverer).y - 6);
        incoming.pos = coverer;
      }
      else {
        // any good receiver next to the target may dive across and take it
        const ac = incoming.noCover ? null : Rules.autoCover(T, incoming.pos, incoming.kind); // Lance Charge: nobody covers
        if (ac) {
          pop(side, ac, "Dive!", "ability");
          anim(T.at[ac], "dig");
          if (!incoming.flight) await flyBall(headPt(side, ac), 200, 3);
          const cf = feet(side, ac);
          playSprite("puff_dust", cf.x, cf.y - 2);
          incoming.pos = ac;
          incoming.aim *= CONFIG.coverDiveMult;
        }
      }
      // grid play, for feel: a Star diving across slides over toward where the ball was going;
      // anyone else steps in to meet it
      if (M.grid && !pk) {
        const rp = incoming.pos, h = homeFeet(side, rp);
        if (rp !== aimedAt) {
          const to = homeFeet(side, aimedAt);
          T.at[rp]._off = { x: (to.x - h.x) * 0.55, y: (to.y - h.y) * 0.55 };
          placeStar(side, rp, 200);
        } else if (incoming.kind === "spike" || incoming.kind === "serve") {
          T.at[rp]._off = { x: (side === "player" ? 1 : -1) * 1.8, y: 0 };
          placeStar(side, rp, 160);
        }
      }
      if (!pk && T.at[incoming.pos].recovering) {
        // the blocker is still landing: a teammate has to dive for it
        const np = Rules.availablePos(T, incoming.pos);
        pop(side, incoming.pos, "Recovering!", "passive");
        if (!incoming.flight) await flyBall(headPt(side, np), 200, 4);
        incoming.pos = np;
        incoming.aim *= CONFIG.recoverCoverMult;
      }
      if (incoming.kind === "spike") {
        const weaker = Rules.splashGuard(T, incoming.pos, incoming.power);
        if (weaker !== null) {
          incoming.power = weaker;
          const sp = feet(side, incoming.pos);
          pop(side, incoming.pos, "Splash Guard!", "ability");
          playSprite("puff_tidal", sp.x, sp.y, { anchor: "bottom" });
          Sound.play("water");
          updateStatus();
        }
      }
      // CPU fires Combo Star at the start of a possession
      if (side === "cpu" && !M.online && Rules.ultReady(T) && Rules.ANYTIME_ULTS.includes(T.ult) && T.ult !== "fortress" && Math.random() < 0.7) { Rules.useUlt(T); ultFx("cpu", T.ult); }
      const rc = T.at[incoming.pos];
      const charging = Rules.POSITIONS.filter((q) => T.at[q].bombard === "charging");
      const r = Rules.receive(T, incoming.pos, incoming.power, incoming.kind, incoming.aim, incoming.attacker || null, !!(pk && pk.noReach));
      if (charging.length && !r.error) { // each Turtillery that was charging is good to go
        charging.forEach((tp) => pop(side, tp, "Fully charged!", "big"));
        Sound.play("ability"); updateStatus();
      }
      T.buffs.allBack = false;
      // a spike is still in the air: it either meets the receiver or smashes into the floor
      if (incoming.flight) await landSpike(side, incoming.pos, incoming.flight, r.error);
      setBallFx([]);
      Sound.play(r.error ? "shank" : "dig");
      if (r.error) {
        anim(rc, "shake");
        const f = feet(side, incoming.pos);
        if (pk && pk.noReach && !incoming.flight) {
          // nobody got there: it drops in
          ripple(incoming.land.x, incoming.land.y, "#ffffff", 10);
          playSprite("puff_dust", incoming.land.x, incoming.land.y, { anchor: "bottom" });
          popAt(incoming.land.x, incoming.land.y - 8, incoming.kind === "serve" ? "ACE!" : "Nobody there!", "bad");
        } else if (incoming.flight) {
          const label = incoming.kind === "serve" ? "ACE!" : pk && pk.noReach ? "Nobody there!" : incoming.power >= CONFIG.bounceSpikePower ? "Too fast!" : "Missed it!";
          pop(side, incoming.pos, label, "bad");
          // a big serve skims away low and fast
          await ballBounce(side, incoming.pos, incoming.kind === "serve" ? incoming.power + 20 : incoming.power, incoming.kind === "serve");
        } else {
          await flyBall({ x: f.x + (side === "player" ? -4 : 4), y: f.y, gy: f.y }, 250, 0);
          pop(side, incoming.pos, incoming.kind === "serve" ? "ACE!" : "Shanked!", "bad");
          ripple(f.x, f.y, "#ffffff", 10);
        }
        log(pk && pk.noReach ? `Nobody on ${sideWord(side).toLowerCase()} side got to it${incoming.kind === "serve" ? ". Ace!" : "!"}` : `${who(side, rc)} couldn't dig it${incoming.kind === "serve" ? ". Ace!" : "."}`);
        if (incoming.kind === "serve") { const au = Rules.rgAdd(O, null, "aceUlt"); if (au > 0) { Rules.chargeUlt(O, au); updateUltHUD(); } }
        if (incoming.kind === "spike" && incoming.attacker) rgProc(other(side), incoming.attacker, "kill", rc);
        if (incoming.kind === "serve") rgProc(other(side), O.at[1], "ace", rc);
        await wait(500);
        return {
          winner: other(side),
          reason: pk && pk.noReach ? (incoming.kind === "serve" ? "Ace! It dropped into a gap" : incoming.kind === "tip" ? "The tip dropped in" : "It found a gap")
            : incoming.kind === "serve" ? `Ace! ${sideWord(side)} ${rc.name} couldn't return the serve`
            : `${sideWord(side)} ${rc.name} couldn't dig it`,
        };
      }
      if (r.savedBy) {
        // Nine Lives: Felimelon dives in and takes the ball
        anim(rc, "shake");
        pop(side, r.savedBy, "Nine Lives!", "ability");
        const fp = headPt(side, r.savedBy);
        playSprite("puff_seed", fp.x, fp.y + 8);
        await flyBall(fp, 350, 8);
        anim(T.at[r.savedBy], "dig");
        holder = r.savedBy;
      } else {
        anim(rc, "dig");
        holder = incoming.pos;
        if (r.ability) {
          pop(side, holder, r.ability, "ability");
          const f = feet(side, holder);
          playSprite("puff_seed", f.x, f.y - 6);
          ripple(f.x, f.y, "#5fd35f", 12);
        } else {
          const [w, k] = r.quality >= 80 ? ["Perfect pass!", "good"] : r.quality >= 55 ? ["Nice dig!", "good"] : r.quality >= 30 ? ["Okay", ""] : ["Rough dig", "bad"];
          pop(side, holder, w, k);
        }
        if (incoming.kind === "spike") rgProc(side, T.at[holder], "dig", incoming.attacker, { q: r.quality });
        // Zappelope's Rising Voltage: the spike comes in charged
        if (incoming.kind === "spike" && incoming.attackerSide && teamOf(incoming.attackerSide).buffs.risingVoltage && Math.random() < CONFIG.risingVoltage
          && Rules.afflict(T.at[holder], "shock", 2, O, incoming.attacker)) {
          pop(side, holder, "Shocked!", "ability");
          const g = headPt(side, holder); playSprite("puff_volt", g.x, g.y + 8); Sound.play("spark");
          updateStatus();
        }
        popPassives(side, holder, r.passives);
        if (["chillyTouch", "frozenWall"].includes(rc.passive.id) && incoming.kind === "spike" && incoming.attacker && Rules.afflict(incoming.attacker, "chill", 3, T, rc)) {
          const ap = posOf(teamOf(incoming.attackerSide), incoming.attacker);
          pop(side, holder, rc.passive.name, "passive");
          pop(incoming.attackerSide, ap, "Chilled!", "ability");
          const g = headPt(incoming.attackerSide, ap);
          playSprite("puff_ice", g.x, g.y + 8);
        }
        if (incoming.kind === "spike" && incoming.setBy && incoming.setBy.passive.id === "thermalShock" && Rules.afflict(T.at[holder], "chill")) {
          pop(side, holder, "Thermal Shock: Chilled!", "ability");
          const g = headPt(side, holder);
          playSprite("puff_ice", g.x, g.y + 8);
        }
        if (r.shaken) {
          // the spike still rattled them: their set and counter-spike are weaker this possession
          pop(side, holder, CONFIG.shake.words[r.shaken], r.shaken >= 2 ? "bad" : "");
          M.popSeen.add("shake");
          if (r.shaken >= 3) courtShake("s");
          if (incoming.attacker && incoming.attacker.passive.id === "tremor") pop(incoming.attackerSide, posOf(teamOf(incoming.attackerSide), incoming.attacker), "Tremor", "passive");
        }
        if (rc.passive.id === "prickly" && incoming.kind === "spike" && incoming.attacker) {
          const stuck = Rules.afflict(incoming.attacker, "poison", 3, T, rc);
          const ap = posOf(teamOf(incoming.attackerSide), incoming.attacker);
          pop(side, holder, "Prickly", "passive");
          pop(incoming.attackerSide, ap, stuck ? "Poisoned!" : "Thick Hide", stuck ? "ability" : "passive");
          const g = headPt(incoming.attackerSide, ap);
          playSprite("puff_toxic", g.x, g.y + 8);
        }
      }
      q = r.quality; touch = 1; isSet = false;
      justDug = incoming.kind === "spike";
      if (M.aim || M.grid) {
        resetShifts(side, 700, holder); // the digger stays where it played the ball; everyone else gets back
        teamOf(other(side)).blockers = [];
        if (side === "player") $("leanMark").classList.add("hidden");
      }
      T.buffs.rattled = false;
      if (justDug) T.buffs.dug = true; // Lochlo's Tide Pool
      if (justDug && q >= 55 && T.at[holder].passive.id === "sparkDig") swing(side, 1, holder, "Spark Dig");
      const [dm1, dm2] = CONFIG.digMomentum;
      const digBonus = incoming.kind === "spike" && q >= 55 ? (incoming.power >= dm2 ? 2 : incoming.power >= dm1 ? 1 : 0) : 0;
      const bigDig = digBonus >= 2;
      swing(side, Rules.comboGain("pass", q) + digBonus, holder, digBonus ? (bigDig ? "Big dig! Momentum swing" : "Good dig!") : null);
      if (bigDig && T.at[holder].passive.id === "desertCalm") swing(side, 1, holder, "Desert Calm");
      if (T.buffs.highTide && q >= 75) swing(side, 1, holder, "High Tide");
      updateStatus();
    } else {
      holder = incoming.pos; q = incoming.quality; touch = incoming.touch; isSet = incoming.isSet;
    }

    setHolder(side, holder);
    const hc = T.at[holder];
    const canSpike = isSet; // any Star can spike a set ball (non-Spikers hit weaker: see Rules.spikeBasePower)

    // ----- aimed play: the defense reads the attack (blockers + a shift) -----
    if (canSpike && M.aim) {
      O.blockerPos = null; O.blockers = []; O.lean = null;
      if (other(side) === "player") {
        setStep("cpu", touch, "spike");
        await wait(300);
        Sound.play("alert");
        // fresh every time: no blockers, everyone on their spot (unless you change it)
        const last = { blockers: [], lean: null };
        M.read = { blockers: new Set(O.buffs.fortress ? Rules.FRONT : last.blockers), lean: last.lean, kind: "spike" };
        M.read.blockers.forEach((bp) => elOf.get(O.at[bp]).classList.add("blocking"));
        Rules.applyLean(O, M.read.lean, [...M.read.blockers]);
        placeShifts("player", 300);
        drawReach();
        if (M.read.lean) { const mk = $("leanMark"); mk.style.left = M.read.lean.x + "%"; mk.style.top = M.read.lean.y + "%"; mk.classList.remove("hidden"); }
        const rd = await askPlayer({ defRead: true, attacker: holder });
        checkAlive(token);
        O.blockers = O.buffs.fortress ? [...Rules.FRONT] : rd.blockers;
        O.lean = rd.lean;
        M.lastRead = { blockers: O.buffs.fortress ? last.blockers : rd.blockers, lean: rd.lean };
        M.read = null;
      } else {
        if (!O.buffs.fortress && Rules.ultReady(O) && O.ult === "fortress" && (levelFor(side) >= 2 || Math.random() < 0.4)) {
          Rules.useUlt(O); ultFx("cpu", "fortress");
        }
        const n = M.tips.n.player;
        O.blockers = AI.blockersGeo(O, T, holder, M.smart, n ? M.tips.player / n : 0);
        O.lean = AI.leanGuess(O, M.hist.player, M.smart); // hidden until the ball is hit
        placeShifts("cpu", 300); // the blockers step up to the net (you can see them)
      }
      O.buffs.allBack = !O.blockers.length && !O.buffs.fortress;
      O.blockers.forEach((bp) => elOf.get(O.at[bp]).classList.add("blocking"));
      if (O.blockers.length) popAt(other(side) === "player" ? 27 : 73, 8, ["", "Blocking", "Double block!", "Triple block!"][O.blockers.length], "passive");
      else if (O.buffs.allBack) {
        Rules.POSITIONS.forEach((p) => anim(O.at[p], "dig"));
        popAt(other(side) === "player" ? 27 : 73, 8, "Everyone back!", "passive");
      }
      setHolder(side, holder);
    }
    // ----- grid play: the defense puts its block up once it sees who's about to hit (any number of blockers) -----
    if (M.grid && !O.readDone && canSpike) {
      O.readDone = true;
      O.blockHitY = homeFeet(side, holder).y; // the hitter's row: a group block slides toward it
      O.blockerPos = null; O.blockers = [];
      if (other(side) === "player") {
        setStep("cpu", touch, canSpike ? "spike" : "set");
        await wait(300);
        Sound.play("alert");
        M.read = { blockers: new Set(O.buffs.fortress ? Rules.FRONT : []), lean: null, kind: "spike", grid: true };
        M.read.blockers.forEach((bp) => elOf.get(O.at[bp]).classList.add("blocking"));
        placeShifts("player", 250);
        const rd = await askPlayer({ defRead: true, grid: true, setRead: !canSpike, attacker: holder });
        checkAlive(token);
        if (T.at[holder] !== hc) { holder = Rules.POSITIONS.find((q) => T.at[q] === hc); setHolder(side, holder); } // Sage Advice moved the hitter
        O.blockers = O.buffs.fortress ? [...Rules.FRONT] : rd.blockers;
        M.read = null;
      } else {
        if (!O.buffs.fortress && Rules.ultReady(O) && O.ult === "fortress" && (levelFor(side) >= 2 || Math.random() < 0.4)) {
          Rules.useUlt(O); ultFx("cpu", "fortress");
        }
        O.blockers = AI.blockersGeo(O, T, holder, M.smart, 0); // it sees the hitter
      }
      placeShifts(other(side), 300); // the blockers step up to the net
      O.buffs.allBack = !O.blockers.length && !O.buffs.fortress;
      O.blockers.forEach((bp) => elOf.get(O.at[bp]).classList.add("blocking"));
      if (O.blockers.length) popAt(other(side) === "player" ? 27 : 73, 8, ["", "Blocking", "Double block!", "Triple block!"][O.blockers.length], "passive");
      else if (O.buffs.allBack) popAt(other(side) === "player" ? 27 : 73, 8, "Everyone back!", "passive");
      setHolder(side, holder);
    }
    // ----- the defending team picks a blocker before the spike -----
    if (canSpike && !M.aim && !M.grid) {
      O.blockerPos = null;
      if (other(side) === "player") {
        if (!O.buffs.fortress) {
          setStep("cpu", touch, "spike");
          await wait(350);
          Sound.play("alert");
          const choice = await askPlayer({ blockChoice: true, holderPos: null, attacker: holder });
          checkAlive(token);
          if (!O.buffs.fortress) O.blockerPos = choice.target;
          if (M.online) Online.sendDecision({ k: "block", target: O.blockerPos, acts: takeActs() });
        }
      } else if (M.online) {
        if (!O.buffs.fortress) {
          setStep("cpu", 0, "block");
          const d = await Online.nextDecision("block", token);
          applyActs(other(side), d.acts);
          if (!O.buffs.fortress) O.blockerPos = d.target;
        }
      } else {
        if (!O.buffs.fortress && Rules.ultReady(O) && O.ult === "fortress" && (levelFor(side) >= 2 || Math.random() < 0.4)) {
          Rules.useUlt(O); ultFx("cpu", "fortress");
        }
        O.blockerPos = AI.chooseBlocker(O, T, holder, M.smart);
      }
      O.buffs.allBack = !O.blockerPos && !O.buffs.fortress;
      if (O.blockerPos) {
        elOf.get(O.at[O.blockerPos]).classList.add("blocking");
        pop(other(side), O.blockerPos, "Blocking", "passive");
      } else if (O.buffs.allBack) {
        Rules.POSITIONS.forEach((p) => anim(O.at[p], "dig"));
        popAt(other(side) === "player" ? 27 : 73, 8, "Everyone back!", "passive");
      }
      setHolder(side, holder);
    }

    let action;
    if (side === "player") {
      M.digBoosted = null;
      action = await askPlayer({ holderPos: holder, touch, canSpike, quality: q, justDug, isSet });
      checkAlive(token);
      if (M.digBoosted != null) { q = M.digBoosted; M.digBoosted = null; }
      if (action.type === "spike") {
        // the timing bar comes right after picking the target (slower after Jolt Set / Thunder Set / Overcharge)
        const jolt = !!(T.buffs.jolt || T.buffs.thunder || T.buffs.overcharge);
        action.timing = await runTiming(hc.ctrl, jolt ? 2 : 1);
        checkAlive(token);
      }
      if (M.online) Online.sendDecision({ k: "act", action, acts: takeActs() });
    } else if (M.online) {
      setStep("cpu", touch, canSpike ? "spike" : touch === 3 ? "free" : touch === 1 ? "bump" : "set");
      const d = await Online.nextDecision("act", token);
      q = applyActs(side, d.acts, q, holder);
      action = d.action;
    } else {
      setStep("cpu", touch, canSpike ? "spike" : touch === 3 ? "free" : touch === 1 ? "bump" : "set");
      await wait(600);
      if (justDug && q < 70) {
        const bctx = { justDug, touch, holderPos: holder };
        const bp = Rules.POSITIONS.find((p) => Rules.digBoostReady(T, p, bctx));
        if (bp && Math.random() < M.smart * 0.8) {
          q = Rules.digBoost(T, bp, q);
          digBoostFx(side, bp, holder);
          await wait(450);
        }
      }
      const bmb = AI.bombardCharge(T, M.smart); // Turtillery starts charging his Bombard
      if (bmb != null) { Rules.useAbility(T, bmb); abilityFx(side, T, bmb); await wait(450); }
      action = AI.decide(T, O, holder, touch, isSet, q, levelFor(side), M.smart);
      if (action.type === "spike") action.timing = AI.timing(M.timingSkill * Rules.darkMult(M.cpu)); // Nightfall / Twilight
      // a clumsy coach (story battle option: clumsy) fumbles: the pass or set flops straight over, or the spike is mistimed
      if (M.clumsy && Math.random() < M.clumsy) {
        if (action.type === "bump" || action.type === "set") { action = { type: "free", target: AI.randomPos() }; pop(side, holder, "Oops!", "bad"); }
        else if (action.type === "spike") { action.timing = Math.random() < 0.5 ? "miss" : "poor"; action.ult = false; }
      }
      if (action.type === "sneaky") setStep("cpu", touch, "sneaky");
      if (action.type === "free" && canSpike && O.buffs.fortress) popAt(73, 8, "Too scared to spike!", "passive");
      if (action.type === "spike" && Rules.ultReady(T) && T.ult === "nuclear") action.ult = true;
      if (M.aim && action.type === "spike" && canSpike) {
        const a = AI.aimAttack(T, holder, q, O, M.smart, levelFor(side), action.special);
        action.aim = a.aim;
        if (a.tip && !action.ult && !action.special) action = { type: "tip", aim: a.aim, target: Rules.nearestPos(other(side), a.aim) };
      }
    }
    if (M.grid && action.type === "set" && action.target) { M.setHist[side].push(Rules.lane(side, action.target)); if (M.setHist[side].length > 6) M.setHist[side].shift(); }
    // CPU tips on the grid: drop it into a spot the block left open
    if (M.grid && side === "cpu" && canSpike && action.type === "spike" && !action.special && !action.ult) {
      const tt = AI.tipGrid(T, O, M.smart);
      if (tt) action = { type: "tip", target: tt };
    }
    // smart CPUs remember where you attack (and how often you tip)
    if (M.aim && (action.type === "spike" || action.type === "tip") && action.aim) {
      M.hist[side].push(action.aim); if (M.hist[side].length > 6) M.hist[side].shift();
      M.tips.n[side]++; if (action.type === "tip") M.tips[side]++;
    }
    if (action.special) {
      Rules.useAbility(T, holder);
      Sound.play({ fireball: "fire", eruption: "fire", magmaSpit: "fire", tidalSet: "water", venomSpike: "poison", lanternSet: "spook", tripleLantern: "spook", hornWall: "shield", blitzKick: "whoosh", haymaker: "block", updraftSet: "fire", crystalLash: "whoosh", shardStorm: "whoosh", tubeBounce: "whoosh", lanceCharge: "whoosh", bombard: "block" }[action.special] || "ability");
      abilityFx(side, T, holder);
      setBallFx([...M.fx, FX_OF[action.special]]);
      if (action.special !== "sneakySeed") swing(side, 1, holder);
    }

    // ----- bump / set to a teammate -----
    if (action.type === "bump" || action.type === "set") {
      const asSet = action.type === "set";
      const mate = T.at[action.target];
      const p = asSet ? Rules.set(T, holder, action.target, q, action.special === "tidalSet", action.special === "lanternSet", action.special) : Rules.bump(T, holder, action.target, q);
      anim(hc, asSet ? "jump" : "dig");
      Sound.play(asSet ? "set" : "bump");
      setHolder(null);
      // once the ball moves on, everyone heads back to their own spot (the digger, and anyone who made room for it)
      if ((M.aim || M.grid) && Rules.POSITIONS.some((q) => T.at[q]._off)) resetShifts(side, 700);
      if (p.error) {
        const mid = feet(side, action.target);
        await flyBall({ x: (mid.x + feet(side, holder).x) / 2, y: mid.y, gy: mid.y }, 500, 15);
        pop(side, holder, asSet ? "Bad set!" : "Mishit!", "bad");
        log(`${who(side, hc)} ${asSet ? "botched the set" : "mishit the pass"}.`);
        await wait(500);
        return { winner: other(side), reason: `${sideWord(side)} ${hc.name} ${asSet ? "botched the set" : "mishit the pass"}` };
      }
      popPassives(side, holder, p.passives);
      if (action.special === "lanternSet") swing(side, 2, holder);
      if (action.special === "tripleLantern") swing(side, 3, holder);
      swing(side, Rules.comboGain(asSet ? "set" : "pass", p.quality), holder, p.quality >= 80 && !action.special ? (asSet ? "Perfect set!" : "Perfect pass!") : null);
      if (!asSet && hc.passive.id === "tailwind") swing(side, 1, holder, "Tailwind");
      if (asSet && hc.passive.id === "bloodsucker") {
        setBallFx([...M.fx, "shadow"]); // Vampyrix: every set goes up wrapped in darkness
        if (p.quality >= 80) { // perfect set: drain their ultimate and swing the momentum
          if (O.ult && O.ultCharge > 0) { O.ultCharge = Math.max(0, O.ultCharge - CONFIG.bloodsucker); updateUltHUD(); log(`${who(side, hc)} drained ${side === "player" ? "the CPU's" : "your"} ultimate.`); }
          swing(side, CONFIG.bloodsuckerMom, holder);
          pop(side, holder, "Bloodsucker!", "passive");
        }
      }
      // Roguelike powerups that build momentum
      const rgMom = Rules.rgAdd(T, hc, asSet ? "momSet" : "momPass", { pos: holder }) + (p.quality >= 80 ? Rules.rgAdd(T, hc, "momPerfect", { pos: holder }) : 0);
      if (rgMom >= 1) swing(side, Math.floor(rgMom), holder);
      if (asSet && hc.passive.id === "static") swing(side, 1, holder, "Static");
      if (asSet && hc.passive.id === "conductor") pop(side, holder, "Conductor", "passive");
      if (T.buffs.highTide && p.quality >= 75) swing(side, 1, holder, "High Tide");
      if (!asSet && T.buffs.slipstream) { // Aquivern's Slipstream: every pass this rally rides the current
        pop(side, holder, "Slipstream!", "ability");
        if (![...M.fx].includes("tidal")) setBallFx([...M.fx, "tidal"]);
      }
      log(`${who(side, hc)} ${asSet ? "sets" : "bumps"} to ${mate.name}.`);
      if (asSet && Rules.has(hc, "setter")) {
        // a real setter: clean, high, golden arc
        await flyBall(headPt(side, action.target), 720, 32, { trail: "spark" });
      } else if (asSet) {
        // anyone else setting: a plain low set
        await flyBall(headPt(side, action.target), 620, 12);
      } else {
        await flyBall(headPt(side, action.target), 600, 18);
      }
      incoming = { fromOpp: false, side, pos: action.target, quality: p.quality, touch: touch + 1, isSet: asSet };
      continue;
    }

    // ----- spike -----
    if (action.type === "spike") {
      const jolt = !!(T.buffs.jolt || T.buffs.thunder || T.buffs.overcharge); // Jolt Set / Thunder Set / Overcharge slow the timing bar
      let timing = action.timing;
      if (side === "cpu" && !M.online && jolt) timing = { miss: "poor", poor: "ok", ok: "good", good: "perfect", perfect: "perfect" }[timing];
      checkAlive(token);
      const t = CONFIG.timing[timing];
      pop(side, holder, t.label, timing === "perfect" ? "big" : timing === "poor" || timing === "miss" ? "bad" : "good");
      const comboAtHit = levelFor(side);
      swing(side, t.combo, holder);
      if (action.ult) {
        Rules.useUlt(T);
        T.nuke = true;
        ultFx(side, "nuclear");
        setBallFx([...M.fx, "fire"]);
      }
      // aimed play: where in the circle does it land, and where does it cross the net?
      let geo = null, landR = 0;
      if (M.aim) {
        if (!action.aim) action.aim = homeFeet(other(side), action.target); // Headbutt and friends aim at a Star
        action.aim = Rules.clampZone(other(side), "spike", action.aim);
        landR = Rules.aimRadius(T, holder, q, timing, "spike");
        let land = Rules.landPoint(action.aim, landR);
        if (timing === "perfect") land = Rules.clampIn(other(side), land); // a PERFECT never goes out
        geo = Rules.geoSpike(side, holder, other(side), land);
        geo.pt = land;
        action.target = geo.cross; // blocks happen in the row it crosses the net
        // Leaping Block: any blocker with it springs toward that row
        O.blockers.forEach((bp) => {
          const bc = O.at[bp];
          if (bc.active.id === "leapBlock" && bc.buffOn && Rules.lane(other(side), bp) !== Rules.laneOfY(geo.crossY)) {
            elOf.get(bc).style.top = LANE_Y[Rules.laneOfY(geo.crossY)] + "%";
            pop(other(side), bp, "Leap!", "passive");
            M.blockLeap = true;
          }
        });
      }
      // grid play: Leaping Block springs toward the row the ball crosses
      let gridCross = null;
      if (M.grid) {
        gridCross = Rules.crossY(homeFeet(side, holder), homeFeet(other(side), action.target));
        O.blockers.forEach((bp) => {
          const bc = O.at[bp];
          if (bc.active.id === "leapBlock" && bc.buffOn && Rules.lane(other(side), bp) !== Rules.laneOfY(gridCross)) {
            elOf.get(bc).style.top = LANE_Y[Rules.laneOfY(gridCross)] + "%";
            pop(other(side), bp, "Leap!", "passive");
            M.blockLeap = true;
          }
        });
      }
      if (!M.aim && !M.grid && O.blockerPos) {
        const bc = O.at[O.blockerPos];
        const tLane = Rules.lane(other(side), action.target);
        // Leaping Block: Drylion springs sideways toward the row the ball is going to
        if (bc.active.id === "leapBlock" && bc.buffOn && Rules.lane(other(side), O.blockerPos) !== tLane) {
          const bel = elOf.get(bc);
          bel.style.top = LANE_Y[tLane] + "%";
          pop(other(side), O.blockerPos, "Leap!", "passive");
          M.blockLeap = true; // slides back when the block comes down
        }
      }
      // who goes up to block: the chosen blocker, or the whole front row under Iron Fortress
      M.blockEls = Rules.blockersOf(O).map((bp) => elOf.get(O.at[bp]));
      // the outcome is decided now, then played out
      if (action.dump) { T.buffs.dumping = true; pop(side, holder, "Backdraft!", "ability"); } // Cindroar attacks his own touch
      const res = Rules.spike(T, holder, q, O, action.target, timing, action.special, comboAtHit, geo);
      M.lastSpiker = { side, pos: holder }; // for Glacirus's Deep Freeze
      const wasNuke = !!T.nuke;
      T.nuke = false;
      Rules.clearRecovering(T); // the attackers' own blocker is back in position
      O.blockerPos = null;
      const tgt = geo ? { x: geo.pt.x, y: geo.pt.y - HEAD, gy: geo.pt.y } : headPt(other(side), action.target);
      const lvl = levelFor(side);
      const epic = !res.out && (wasNuke || lvl >= CONFIG.epicLevel || res.power >= CONFIG.epicPower);
      if (geo || M.grid) { // the approach: a quick step in toward the net
        T.at[holder]._off = { x: side === "player" ? 2.5 : -2.5, y: 0 };
        placeStar(side, holder, 140);
        await wait(140);
      }
      if (epic) await spikeWindup(side, holder, [...M.fx].pop() || (wasNuke ? "fire" : "spark"));
      else await quickWindup(side, holder);
      checkAlive(token);
      if (geo) {
        // contact: the CPU's hidden shift shows now, and so does the real circle
        if (other(side) === "cpu" && O.lean) { Rules.applyLean(O, O.lean, O.blockers); placeShifts("cpu", 260); }
        showLanding(action.aim, landR, geo.pt);
      }
      Sound.play("spike");
      setHolder(null);
      popPassives(side, holder, res.passives);
      updateStatus();
      if (res.power >= CONFIG.boomPower || epic) Sound.play("whoosh");
      if (res.out && geo) {
        raiseBlock();
        releaseBlock();
        const net = Math.abs(geo.pt.x - 50) < Rules.GEO.netGap + 0.5;
        await flyBall(net ? { x: 50, y: geo.pt.y - 10, gy: geo.pt.y } : { x: geo.pt.x, y: geo.pt.y, gy: geo.pt.y }, 450, 6);
        if (!net) ripple(geo.pt.x, geo.pt.y, "#ffffff", 8);
        popAt(net ? 50 : geo.pt.x, geo.pt.y - 8, net ? "NET!" : "OUT!", "bad");
        Sound.play("out");
        log(`${who(side, hc)} spikes… ${net ? "into the net" : "out"}!`);
        resetShifts(side);
        await wait(400);
        return { winner: other(side), reason: `${sideWord(side)} ${hc.name}'s spike went ${net ? "into the net" : "out"}` };
      }
      if (res.out) {
        raiseBlock();
        releaseBlock();
        await flyBall({ x: side === "player" ? 99 : 1, y: tgt.y + 4, gy: tgt.gy + 4 }, 450, 6);
        popAt(side === "player" ? 92 : 8, tgt.y, "OUT!", "bad");
        Sound.play("out");
        log(`${who(side, hc)} spikes… out!`);
        await wait(400);
        return { winner: other(side), reason: `${sideWord(side)} ${hc.name}'s spike went out` };
      }
      if (res.blocked) {
        StoryBarks.say(side === "player" ? "blockThem" : "blockYou");
        const blocker = O.at[res.blockerPos];
        const bp = headPt(other(side), res.blockerPos);
        const leapt = Rules.lane(other(side), res.blockerPos) !== Rules.lane(other(side), action.target) && blocker.active.id === "leapBlock";
        if (leapt) { bp.y = LANE_Y[Rules.lane(other(side), action.target)] - headH(other(side), res.blockerPos) - 2.5; }
        raiseBlock();
        const wall = { x: side === "player" ? 48 : 52, y: bp.y - 4, gy: bp.gy };
        if (epic) streaks((M.ball.x + wall.x) / 2, (M.ball.y + wall.y) / 2, WAVE_COLOR[[...M.fx].pop()] || "#ffffff", 10, 9);
        await flyBall(wall, epic ? 110 : 220, epic ? 0 : 2);
        pop(other(side), res.blockerPos, "BLOCKED!", "big");
        Sound.play("block");
        popPassives(other(side), res.blockerPos, res.blockerPassives);
        if (blocker.passive.id === "fortified") swing(other(side), 2, res.blockerPos);
        const bu = Rules.rgAdd(O, blocker, "blockUlt", { pos: res.blockerPos }); // Roguelike
        if (bu > 0) { Rules.chargeUlt(O, bu); updateUltHUD(); }
        rgProc(other(side), blocker, "block", hc);
        if (res.chillAttacker && Rules.afflict(hc, "chill", 3, O, blocker)) { pop(side, holder, "Chilled!", "ability"); updateStatus(); }
        if (res.chillBlocker && Rules.afflict(blocker, "chill")) { pop(other(side), res.blockerPos, "Chilled!", "ability"); updateStatus(); }
        if (res.burnBlocker && Rules.afflict(blocker, "burn", 2, T, hc)) { pop(other(side), res.blockerPos, "Burned!", "ability"); updateStatus(); } // Blaze Set
        if (O.buffs.risingVoltage && Rules.afflict(hc, "shock", 2, O, blocker)) { // Rising Voltage: stopped dead by a charged block
          pop(side, holder, "Shocked!", "ability");
          const g = headPt(side, holder); playSprite("puff_volt", g.x, g.y + 8); Sound.play("spark");
          updateStatus();
        }
        // the spike smashes into the block...
        if (epic) {
          spikeImpact({ x: wall.x, y: wall.y - 6, gy: wall.gy }, Math.max(res.power, CONFIG.boomPower), lvl, wasNuke);
          playSprite("shield", wall.x, wall.y, { scale: fxScale() + 1 });
          await wait(150); // hit-stop on the collision
        } else {
          playSprite("puff_gold", wall.x, wall.y + 2);
          streaks(wall.x, wall.y + 2, "#bfeaff", 10, 6);
          courtShake("s");
        }
        // ...and gets rejected straight back down into the attackers' court
        const fall = feet(side, holder);
        const back = side === "player" ? -1 : 1;
        const land = { x: wall.x + back * (epic ? 12 : 7), y: fall.y, gy: fall.y };
        await flyBall(land, epic ? 130 : 200, epic ? 0 : 3);
        setBallFx([]);
        playSprite("puff_dust", land.x, land.y, { anchor: "bottom" });
        ripple(land.x, land.y, "#ffffff", epic ? 14 : 9);
        if (epic) courtShake("m");
        await ballBounce(side, holder, epic ? Math.max(res.power, 120) : res.power * 0.8, epic);
        releaseBlock();
        log(`${who(side, hc)} spikes. Stuffed by ${who(other(side), blocker)}!`);
        await wait(400);
        return { winner: other(side), reason: `${sideWord(other(side))} ${blocker.name} blocked it` };
      }
      log(`${who(side, hc)} spikes${lvl >= 4 || wasNuke ? " with huge power" : ""}!`);
      // aimed play: the nearest Star who can get there goes for it (blockers are still up at the net)
      let pick = null;
      if (geo) {
        pick = resolveLanding(other(side), geo.pt, "spike", { exclude: Rules.blockersOf(O), noCover: action.special === "lanceCharge" });
        action.target = pick.pos;
        resetShifts(side, 700); // the attackers get back into position
      } else if (M.grid) {
        // hit straight at a blocker's spot and it gets past the block: someone else has to dive for it
        if (Rules.blockersOf(O).includes(action.target)) {
          pick = resolveLanding(other(side), homeFeet(other(side), action.target), "spike", { exclude: Rules.blockersOf(O), noCover: action.special === "lanceCharge" });
          if (pick.noReach) pick.land = homeFeet(other(side), action.target);
          action.target = pick.pos;
        }
        resetShifts(side, 700);
      }
      const flight = { ms: epic ? 110 : Math.max(220, 400 - lvl * 30), arc: epic ? 0 : 4, power: res.power, lvl, nuke: wasNuke, epic, after: null };
      if (pick && pick.noReach) flight.landAt = geo ? geo.pt : pick.land;
      flight.after = () => { if (res.chillTarget && Rules.afflict(O.at[action.target], "chill", 2, T, hc)) { // Roguelike: Cold Front
        const cp = headPt(other(side), action.target);
        pop(other(side), action.target, "Chilled!", "ability"); playSprite("puff_ice", cp.x, cp.y + 8); updateStatus();
      }
      if (res.poison || res.burn) {
        const victim = O.at[action.target];
        const kind = res.burn ? "burn" : "poison";
        const word = res.burn ? "Burned!" : "Poisoned!";
        const vp = headPt(other(side), action.target);
        if (Rules.afflict(victim, kind, res.burnRallies || 3, T, hc)) { // this rally + the next two (Searing Spikes: + the next one)
          pop(other(side), action.target, word, "ability");
          playSprite(res.burn ? "puff_fire" : "puff_toxic", vp.x, vp.y + 8);
          log(`<span class="abil">${who(other(side), victim)} is ${word}</span>`);
        } else pop(other(side), action.target, "Thick Hide", "passive");
        updateStatus();
      }
      rgProc(side, hc, "spike", O.at[action.target]); // Roguelike: Ember Touch and friends
      };
      if (res.chillAttacker && Rules.afflict(hc, "chill", 3, O)) {
        const hp = headPt(side, holder);
        pop(side, holder, "Chilled!", "ability");
        playSprite("puff_ice", hp.x, hp.y + 8);
        updateStatus();
      }
      incoming = { fromOpp: true, side: other(side), pos: action.target, power: res.power, kind: "spike", aim: res.aimMult * (pick ? pick.f : 1), attacker: hc, attackerSide: side, flight, setBy: res.setBy, noCover: action.special === "lanceCharge", picked: pick, land: geo ? geo.pt : pick && pick.land };
      O.blockers = [];
      continue;
    }

    // ----- tip: a soft shot just over the block -----
    if (action.type === "tip") {
      const z = M.grid ? Rules.tipSpot(other(side), action.target) : Rules.clampZone(other(side), "tip", action.aim);
      const r = M.grid ? 0 : Rules.aimRadius(T, holder, q, "ok", "tip");
      const land = M.grid ? z : Rules.landPoint(z, r);
      T.at[holder]._off = { x: side === "player" ? 2.5 : -2.5, y: 0 };
      placeStar(side, holder, 140);
      await wait(140);
      anim(hc, "jump");
      M.blockEls = Rules.blockersOf(O).map((bp) => elOf.get(O.at[bp]));
      raiseBlock(); // they jump for a spike that never comes
      await wait(160);
      checkAlive(token);
      setHolder(null);
      Sound.play("bump");
      pop(side, holder, "Tip!", "good");
      if (other(side) === "cpu" && O.lean) { Rules.applyLean(O, O.lean, O.blockers); placeShifts("cpu", 260); }
      if (!M.grid) showLanding(z, r, land);
      Rules.clearRecovering(T);
      updateStatus();
      if (!Rules.landsIn(other(side), land)) {
        const net = Math.abs(land.x - 50) < Rules.GEO.netGap + 0.5;
        await flyBall(net ? { x: 50, y: land.y - 10, gy: land.y } : { x: land.x, y: land.y, gy: land.y }, 450, 10);
        popAt(net ? 50 : land.x, land.y - 8, net ? "NET!" : "OUT!", "bad");
        releaseBlock();
        log(`${who(side, hc)}'s tip went ${net ? "into the net" : "out"}.`);
        resetShifts(side);
        await wait(400);
        return { winner: other(side), reason: `${sideWord(side)} ${hc.name}'s tip went ${net ? "into the net" : "out"}` };
      }
      const res = Rules.tip(T, holder);
      const anchor = Rules.anchorFor(O, action.target, Rules.blockersOf(O)); // Divot's Anchored: tips into his lane are his
      let pick;
      if (anchor !== null) {
        const st = Rules.clampStand(other(side), land);
        O.at[anchor]._off = { x: st.x - homeFeet(other(side), anchor).x, y: st.y - homeFeet(other(side), anchor).y };
        placeStar(other(side), anchor, 220);
        pick = { pos: anchor, f: 1 };
      } else pick = resolveLanding(other(side), land, "tip", { exclude: Rules.blockersOf(O) });
      log(`${who(side, hc)} tips it over the block!`);
      resetShifts(side, 700);
      await flyBall(pick.noReach ? { x: land.x, y: land.y, gy: land.y } : headPt(other(side), pick.pos), 520, 14);
      releaseBlock();
      O.blockers = [];
      incoming = { fromOpp: true, side: other(side), pos: pick.pos, power: res.power, kind: "tip", aim: pick.f, attacker: hc, attackerSide: side, picked: pick, land };
      continue;
    }

    // ----- sneaky seed (attack on 2) -----
    if (action.type === "sneaky") {
      anim(hc, "jump");
      setHolder(null);
      Rules.clearRecovering(T);
      Sound.play("spike");
      const res = Rules.sneaky(T, holder, levelFor(side));
      const tgt = headPt(other(side), action.target);
      if (res.out) {
        await flyBall({ x: side === "player" ? 99 : 1, y: tgt.y, gy: tgt.gy }, 500, 10);
        log(`${who(side, hc)}'s sneaky attack went out!`);
        return { winner: other(side), reason: `${sideWord(side)} ${hc.name}'s sneaky attack went out` };
      }
      log(`${who(side, hc)} attacks on the 2nd touch!`);
      await flyBall(tgt, 450, 10);
      playSprite("puff_seed", tgt.x, tgt.y + 6);
      incoming = { fromOpp: true, side: other(side), pos: action.target, power: res.power, kind: "spike", aim: res.aimMult, noCover: action.special === "lanceCharge" };
      continue;
    }

    // ----- free ball -----
    anim(hc, "dig");
    setHolder(null);
    Rules.clearRecovering(T);
    elOf.forEach((el) => el.classList.remove("blocking"));
    O.blockerPos = null;
    if (M.aim || M.grid) { O.blockers = []; resetShifts(other(side)); resetShifts(side); $("leanMark").classList.add("hidden"); }
    updateStatus();
    Sound.play("bump");
    const res = Rules.freeBall(T, holder);
    const tgt = headPt(other(side), action.target);
    if (res.out) {
      await flyBall({ x: side === "player" ? 99 : 1, y: tgt.y, gy: tgt.gy }, 700, 25);
      log(`${who(side, hc)} sends it over… out!`);
      return { winner: other(side), reason: `${sideWord(side)} ${hc.name}'s free ball went out` };
    }
    log(`${who(side, hc)} sends a free ball over.`);
    await flyBall(tgt, 850, 30);
    incoming = { fromOpp: true, side: other(side), pos: action.target, power: res.power, kind: "free", aim: 1 };
  }
}

// Stops the current match and clears the match screen
function stopMatch() {
  matchToken++;
  if (M && M.pending) { const p = M.pending; M.pending = null; p.resolve({ type: "abort" }); }
  if (M && M.cancelServe) M.cancelServe();
  M = null;
  Rules.unseed();
  ["timing", "banner", "servePick", "endOverlay", "match", "ultBtn", "blockAlert", "intro", "vsIntro", "turnTimer"].forEach((id) => $(id).classList.add("hidden"));
  document.querySelectorAll(".abil-btn").forEach((b) => b.remove());
  tip.classList.add("hidden");
}
function backToBuilder() {
  stopMatch();
  $("builder").classList.remove("hidden");
  renderBuilder();
  updateMusic();
}
// The match grows with the window as one piece: the court gets as big as fits, and the score bar,
// buttons, name tags and pop-ups scale by the same factor (--ms), so nothing reflows.
const HEADROOM = 1.12; // the court box is 12% taller than the 2:1 playing area: room above the back line for tall Stars
function sizeMatch() {
  const m = $("match");
  if (!m || m.classList.contains("hidden")) return;
  const cs = getComputedStyle(m);
  const W = m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = window.innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const EXTRA = 145, REF = 1180; // room the score bar + buttons need at normal size (measured ~132px); court width they are drawn for
  const AR = 0.5 * HEADROOM; // court box height / width (the playing area is 2:1, plus headroom on top for tall Stars)
  let w = Math.min(W, (H - EXTRA) / AR);
  if (w > REF) w = Math.min(W, H / (AR + EXTRA / REF)); // bigger: the score bar and buttons grow too
  const root = document.documentElement.style;
  root.setProperty("--cw", Math.max(300, w) + "px");
  root.setProperty("--ms", Math.max(1, w / REF).toFixed(3));
}
window.addEventListener("resize", () => { sizeMatch(); if (M) { $("court").style.setProperty("--px", fxScale() + "px"); updateFlames(); } });
let endAction = { first: () => backToBuilder(), second: () => { backToBuilder(); showScreen("menu"); } };
$("quitMatch").addEventListener("click", () => {
  if (M && M.online) {
    if (confirm("Leave the match? You'll forfeit and your opponent wins.")) Online.forfeit();
    return;
  }
  if (M && M.mode === "rogue") {
    if (!M.ended && confirm("Forfeit this match? It counts as a loss and costs a life.")) Rogue.matchEnd(false, true);
    return;
  }
  backToBuilder();
});
$("playAgain").addEventListener("click", () => endAction.first());
$("endSecond").addEventListener("click", () => endAction.second());

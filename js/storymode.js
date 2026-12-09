// =====================================================================
//  VolleyStars story mode screens: regions, region path, Recruit Draft,
//  championship rewards.
// =====================================================================

let storyRegion = 0;   // which region the story screen is showing
let storyPick = null;  // which battle is selected on the path ({ r, b })

function renderStory() {
  refreshTokenBadges();
  if (!Story.regionOpen(storyRegion)) storyRegion = 0;

  // ----- region tabs -----
  const tabs = $("regionTabs");
  tabs.innerHTML = "";
  REGIONS.forEach((reg, r) => {
    const open = Story.regionOpen(r), done = Story.regionDone(r), n = reg.battles.length;
    const b = document.createElement("button");
    b.className = "region-tab" + (r === storyRegion ? " on" : "") + (open ? "" : " locked") + (done ? " done" : "");
    b.style.setProperty("--rc", reg.color);
    b.disabled = !open;
    b.innerHTML = `<div class="rt-num">${done ? ico("trophy") + " " : open ? "" : ico("lock") + " "}Chapter ${r + 1}</div>
      <div class="rt-name">${open ? reg.name : "???"}</div>
      <div class="rt-prog">${open ? `${Math.min(n, Story.progress(r))} / ${n}` : `Beat ${REGIONS[r - 1].name}`}</div>`;
    b.addEventListener("click", () => { storyRegion = r; storyPick = null; Sound.play("click"); renderStory(); });
    tabs.appendChild(b);
  });

  // ----- the path: winds downward, one stop per battle -----
  const reg = REGIONS[storyRegion], R = storyRegion;
  const n = reg.battles.length, prog = Story.progress(R);
  // pick the next battle to play, unless a battle you can still play is already picked
  if (!storyPick || storyPick.r !== R || !Story.battleOpen(R, storyPick.b)) storyPick = { r: R, b: Math.min(prog, n - 1) };
  const path = $("storyPath");
  path.style.setProperty("--rc", reg.color);
  const STEP = 150, TOP = 90;
  const pts = reg.battles.map((_, i) => ({ x: 50 + Math.sin(i * 1.05) * 26, y: TOP + i * STEP }));
  const H = TOP + (n - 1) * STEP + 110;
  let trail = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1], c = pts[i], my = (a.y + c.y) / 2;
    trail += ` C ${a.x} ${my}, ${c.x} ${my}, ${c.x} ${c.y}`;
  }
  const doneUpTo = Math.min(prog, n - 1);
  let trailDone = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i <= doneUpTo; i++) {
    const a = pts[i - 1], c = pts[i], my = (a.y + c.y) / 2;
    trailDone += ` C ${a.x} ${my}, ${c.x} ${my}, ${c.x} ${c.y}`;
  }
  path.innerHTML = `
    <div class="chapter-banner" style="--rc:${reg.color}">
      <div class="cb-num">Chapter ${R + 1}</div>
      <div class="cb-name">${escapeHtml(reg.name)}</div>
      <div class="cb-blurb">${escapeHtml(reg.blurb)}</div>
    </div>
    <div class="path-area" style="height:${H}px">
      <svg class="path-svg" viewBox="0 0 100 ${H}" preserveAspectRatio="none">
        <path d="${trail}" class="ps-bg"/><path d="${prog ? trailDone : ""}" class="ps-done"/>
      </svg>
    </div>
    <div class="chapter-end">${Story.regionDone(R) ? `${ico("trophy")} Chapter complete!` : "· · ·"}</div>`;
  const area = path.querySelector(".path-area");
  reg.battles.forEach((bt, i) => {
    const beaten = i < prog;
    const state = beaten ? "done" : Story.battleOpen(R, i) ? "open" : "locked";
    const node = document.createElement("button");
    node.className = `stop ${state}` + (bt.champion ? " champ" : "") + (storyPick.b === i ? " picked" : "");
    node.style.left = pts[i].x + "%";
    node.style.top = pts[i].y + "px";
    const cap = byId(bt.team[1]) || byId(Object.values(bt.team)[0]);
    const label = bt.coach ? castOf(bt.coach).name : bt.name;
    node.innerHTML = `
      <div class="stop-disc">${state === "locked" ? ico("lock", "big") : `<img src="${spriteSrc(cap.looks[0])}" alt="">`}${beaten ? '<span class="stop-check">✓</span>' : ""}${bt.champion ? `<span class="stop-crown">${ico("crown")}</span>` : ""}</div>
      <div class="stop-label">${state === "locked" ? `Battle ${i + 1}` : escapeHtml(label)}</div>`;
    node.disabled = state === "locked";
    node.addEventListener("click", () => { Sound.play("click"); storyPick = { r: R, b: i }; renderStory(); });
    area.appendChild(node);
  });
  renderBattleCard();
  // keep the selected stop in view
  const picked = path.querySelector(".stop.picked"), key = `${R}:${storyPick.b}`;
  if (picked && path._scrolledFor !== key) {
    path.scrollTop = Math.max(0, area.offsetTop + picked.offsetTop - path.clientHeight / 2 + 40);
    path._scrolledFor = key;
  }

  // ----- your collection -----
  const col = $("collection");
  col.innerHTML = "";
  const order = "SABCD";
  const owned = CREATURES.filter((c) => Story.owned(c.id) > 0).sort((a, b) => order.indexOf(a.rank) - order.indexOf(b.rank));
  owned.forEach((c) => {
    const el = document.createElement("div");
    el.className = "col-item";
    el.innerHTML = `<img src="${spriteSrc(skinImg(c))}" alt=""${sizeStyle(c)}><div>${rankHTML(c)} ${c.name}</div><b>×${Story.owned(c.id)}</b>`;
    attachTooltip(el, () => c);
    col.appendChild(el);
  });
  const ults = Story.ults();
  $("storyUlts").innerHTML = ults.length
    ? "Ultimates: " + ults.map((u) => `<b>${CONFIG.ultimates[u].name}</b>`).join(", ")
    : "Ultimates: <span class='muted'>none yet (win a Regional Championship)</span>";
}

// ---------- after a story match ----------
// ---------- the selected battle ----------
function renderBattleCard() {
  const { r, b } = storyPick;
  const reg = REGIONS[r], bt = reg.battles[b];
  const box = $("battleCard");
  const beaten = b < Story.progress(r), open = Story.battleOpen(r, b);
  const coach = bt.coach ? castOf(bt.coach) : null;
  const first = storyTokens(r, !!bt.champion, true), again = storyTokens(r, !!bt.champion, false);
  const courtId = storyCourt(r, b);
  const sprites = [...new Set(Object.values(bt.team))].map((id) => `<img src="${spriteSrc(byId(id).looks[0])}" alt="" title="${bt.shadow ? "Shadow " : ""}${byId(id).name}"${bt.shadow ? ' class="shadowed"' : ""}>`).join("");
  const sceneKeys = ["pre", "win", "after"].filter((k) => bt.scenes && bt.scenes[k] && Story.seen(storySceneKey(r, b, k)));
  box.style.setProperty("--rc", reg.color);
  box.innerHTML = `
    <div class="bc-top">
      <div class="bc-portrait"></div>
      <div class="bc-id">
        <div class="bc-kicker">${bt.champion ? `${ico("crown")} Regional Championship` : `Battle ${b + 1} of ${reg.battles.length}`}${beaten ? " · Won" : ""}</div>
        <div class="bc-name">${open ? (coach ? `Coach ${escapeHtml(coach.name)}` : escapeHtml(bt.name)) : "???"}</div>
        ${open && coach ? `<div class="bc-team">${logoCard(bt.logo || "ball", bt.color || "#d93a3a")} ${escapeHtml(bt.name)}</div>` : ""}
      </div>
    </div>
    ${open ? `<p class="bc-sum">${escapeHtml(bt.summary || "")}</p>
    <div class="bc-stars">${sprites}</div>
    <div class="bc-facts">
      <span>${courtThumb(courtId)} ${courtById(courtId).name}</span>
      <span>First to ${bt.points || (bt.champion ? 7 : 3)}</span>
      <span><span class="token-icon">★</span> ${beaten ? `${again} (replay)` : first}</span>
    </div>
    <div class="bc-actions">
      <button id="battleGo" class="btn">${beaten ? "Replay" : bt.champion ? "Challenge the Champion!" : "Challenge!"}</button>
      ${sceneKeys.length ? '<button id="battleScenes" class="btn secondary">Rewatch story</button>' : ""}
    </div>` : `<p class="muted bc-sum">Win the battle before this one to unlock it.</p>`}`;
  if (coach && open) Dialogue.portrait(box.querySelector(".bc-portrait"), bt.coach);
  else box.querySelector(".bc-portrait").innerHTML = `<div class="pt-blob" style="--pc:#3a4058"><b>?</b></div>`;
  const go = $("battleGo");
  if (go) go.addEventListener("click", async () => {
    Sound.play("click");
    await playStoryScene(r, b, "pre");
    enterBuilder("story", { region: r, battle: b });
  });
  const rw = $("battleScenes");
  if (rw) rw.addEventListener("click", async () => {
    Sound.play("click");
    for (const k of sceneKeys) await playStoryScene(r, b, k, true);
  });
}

// ---------- in-match coach lines (the "lines" in js/chapters/) ----------
// Each moment speaks at most once a match, one line per point, a handful per match.
const StoryBarks = (() => {
  let used = new Set(), count = 0, wasBehind = false, pending = null;
  const battle = () => {
    if (M && M.mode === "rogue") return M.rogue && M.rogue.bark ? M.rogue.bark : null; // roguelike bosses talk too
    if (!M || M.mode !== "story") return null;
    const bt = REGIONS[M.region].battles[M.battle];
    return bt && bt.coach && bt.lines ? bt : null;
  };
  function say(moment) {
    const bt = battle();
    if (!bt || used.has(moment) || !(bt.lines[moment] || []).length) return false;
    if (count >= (bt.champion ? 8 : 5)) return false;
    used.add(moment); count++;
    let line = bt.lines[moment][Math.floor(Math.random() * bt.lines[moment].length)];
    const big = line.startsWith("!");
    if (big) line = line.slice(1);
    let expr = null;
    const m = line.match(/^\(([^)]+)\)\s*/);
    if (m) { expr = m[1]; line = line.slice(m[0].length); }
    if (big) pending = { say: bt.coach, expr, text: line };
    else setTimeout(() => Dialogue.bark(bt.coach, line, { expr }), 250);
    return true;
  }
  return {
    start() { used = new Set(); count = 0; wasBehind = false; pending = null; say("start"); },
    say,
    // after each point: the most dramatic thing that's true right now
    point(winner) {
      if (!battle()) return;
      const you = M.score.player, them = M.score.cpu, P = M.pointsToWin, W = M.winBy;
      const mp = (a, b) => a + 1 >= P && a + 1 - b >= W;
      if (you - them <= -2) wasBehind = true;
      const order = [];
      if (mp(you, them)) order.push("mpYou");
      if (mp(them, you)) order.push("mpThem");
      if (winner === "player" && wasBehind && you >= them) order.push("comeback");
      if (you - them >= 2) order.push("leadYou");
      if (them - you >= 2) order.push("leadThem");
      order.push(winner === "player" ? "scoreYou" : "scoreThem");
      order.some((k) => say(k));
    },
    async between() {
      if (!pending) return;
      const p = pending; pending = null;
      Dialogue.hideBark();
      await Dialogue.play([p], { overlay: true });
    },
  };
})();

// ---------- story scenes (js/chapters/): each plays once ----------
function storySceneKey(r, b, kind) { return `${REGIONS[r].id || "r" + r}:${REGIONS[r].battles[b].id || b}:${kind}`; }
async function playStoryScene(r, b, kind, force = false) {
  const bt = REGIONS[r] && REGIONS[r].battles[b];
  const text = bt && bt.scenes && bt.scenes[kind];
  if (!text) return;
  const key = storySceneKey(r, b, kind);
  if (Story.seen(key) && !force) return;
  Story.markSeen(key);
  await Dialogue.play(text, { music: REGIONS[r].chapter && REGIONS[r].chapter.sceneMusic });
}

async function showStoryEnd(won) {
  const r = M.region, b = M.battle;
  const reg = REGIONS[r], bt = reg.battles[b];
  Dialogue.hideBark();
  await playStoryScene(r, b, won && Story.progress(r) <= b ? "win" : won ? "none" : "lose");
  if (!won) {
    $("endTitle").textContent = "Defeated…";
    $("endScore").textContent = `${bt.name}: ${M.score.player} – ${M.score.cpu}. Tweak your team and try again!`;
    $("playAgain").textContent = "Try again";
    $("endSecond").textContent = "Back to the map";
    endAction = { first: () => backToBuilder(), second: () => { backToBuilder(); showScreen("story"); } };
    $("endOverlay").classList.remove("hidden");
    return;
  }
  const wasNew = Story.progress(r) <= b;
  Story.beat(r, b);
  const earned = storyTokens(r, !!bt.champion, wasNew);
  Story.addTokens(earned);
  $("endTitle").innerHTML = bt.champion ? `${reg.name} Champion! ${ico("trophy")}` : "Victory!";
  const tokensLine = `<div class="token-earn"><span class="token-icon">★</span> +${earned} Star Tokens${wasNew ? "" : " (replay)"} · ${Story.tokens()} total</div>`;
  const after = () => championRewards(r, b, wasNew);
  if (bt.noRecruit) { // this coach won't let any of their Stars go (e.g. Sterling)
    $("endScore").innerHTML = `${escapeHtml(bt.name)}: ${M.score.player} – ${M.score.cpu}. ${escapeHtml(bt.noRecruit)}${tokensLine}`;
    $("playAgain").textContent = "Continue";
    $("endSecond").textContent = "Back to the map";
    const go = () => { $("endOverlay").classList.add("hidden"); after(); };
    endAction = { first: go, second: go };
    $("endOverlay").classList.remove("hidden");
    return;
  }
  $("endScore").innerHTML = `${escapeHtml(bt.name)}: ${M.score.player} – ${M.score.cpu}. Time to recruit!${tokensLine}`;
  $("playAgain").textContent = "Recruit!";
  $("endSecond").textContent = "Skip recruiting";
  endAction = {
    first: () => { $("endOverlay").classList.add("hidden"); showDraft(bt, reg, after); },
    second: () => { $("endOverlay").classList.add("hidden"); after(); },
  };
  $("endOverlay").classList.remove("hidden");
}

// ---------- the Recruit Draft: pick 1 of 3 ----------
function draftOffers(bt, reg) {
  const offers = [];
  // weighted by how many of each creature were on the team you beat
  // Stars listed in  noDraft  (e.g. ones going home to their old coach) are never offered
  const keep = new Set(bt.noDraft || []);
  let pool = Object.values(bt.team).filter((id) => !keep.has(id));
  if (!pool.length) pool = Object.values(bt.team);
  const distinct = [...new Set(pool)];
  const pickFromTeam = () => {
    const left = pool.filter((id) => !offers.some((o) => o.id === id));
    const src = left.length ? left : pool;
    return src[Math.floor(Math.random() * src.length)];
  };
  // championship: the champion's best creature is guaranteed
  if (bt.champion) {
    const order = "SABCD";
    const best = [...distinct].sort((a, b) => order.indexOf(byId(a).rank) - order.indexOf(byId(b).rank))[0];
    offers.push({ id: best });
  }
  while (offers.length < 3) offers.push({ id: pickFromTeam() });
  // a rare wildcard from the region's pool replaces one offer
  const chance = bt.champion ? STORY_DRAFT.champWildcardChance : STORY_DRAFT.wildcardChance;
  if (Math.random() < chance) {
    const cands = CREATURES.filter((c) => reg.wild[c.rank] && !keep.has(c.id) && !offers.some((o) => o.id === c.id));
    if (cands.length) {
      const w = cands.map((c) => reg.wild[c.rank]);
      let roll = Math.random() * w.reduce((a, b) => a + b, 0), k = 0;
      while (roll > w[k]) { roll -= w[k]; k++; }
      offers[bt.champion ? 2 : Math.floor(Math.random() * 3)] = { id: cands[k].id, wild: true };
    }
  }
  return offers.sort(() => Math.random() - 0.5);
}

function showDraft(bt, reg, then) {
  const offers = draftOffers(bt, reg);
  const box = $("draftCards");
  box.innerHTML = "";
  $("draftTitle").textContent = bt.champion ? "Champion's Recruit Draft" : "Recruit Draft";
  $("draftSub").textContent = bt.draftText || (bt.champion
    ? "The champions are impressed. Pick one to join your team!"
    : `Some of ${bt.name} want to join you. Pick one!`);
  offers.forEach((o, i) => {
    const c = byId(o.id);
    const card = document.createElement("button");
    card.className = "draft-card" + (o.wild ? " wild" : "");
    card.style.animationDelay = i * 0.12 + "s";
    card.innerHTML = `
      ${o.wild ? `<div class="wild-tag">${ico("sparkle")} Wildcard</div>` : ""}
      <img src="${spriteSrc(c.looks[0])}" alt=""${sizeStyle(c)}>
      <div class="dc-name">${rankHTML(c)} ${c.name}</div>
      ${badgesHTML(c)}
      ${STATS.map(([k, short, color]) => `
        <div class="stat-row"><span>${short}</span>
          <div class="stat-bar"><div style="width:${c[k]}%;background:${color}"></div></div>
          <span>${c[k]}</span></div>`).join("")}
      <div class="abil"><b>${c.passive.name}</b> (passive)<br><b>${c.active.name}</b> (active)</div>
      <div class="dc-own">You have ${Story.owned(c.id)} → <b>${Story.owned(c.id) + 1}</b></div>`;
    attachTooltip(card, () => c);
    card.addEventListener("click", () => {
      Story.add(c.id);
      Sound.play(o.wild ? "ult" : "ability");
      tip.classList.add("hidden");
      $("draft").classList.add("hidden");
      toast(`${c.name} joined your team! (×${Story.owned(c.id)})`);
      then();
    });
    box.appendChild(card);
  });
  $("draft").classList.remove("hidden");
}

// ---------- championship: unlock an ultimate, open the next region ----------
function championRewards(r, b, firstTime) {
  const bt = REGIONS[r].battles[b];
  const finish = async () => {
    backToBuilder();
    storyPick = null; // the path jumps to the next battle
    if (firstTime) { showScreen("story"); await playStoryScene(r, b, "after"); }
    if (bt.champion && firstTime && r + 1 < REGIONS.length) {
      storyRegion = r + 1;
      toast(`New region unlocked: ${REGIONS[r + 1].name}!`);
    } else if (bt.champion && firstTime) {
      toast("You conquered every region!", "trophy");
    }
    showScreen("story");
  };
  const locked = Object.keys(CONFIG.ultimates).filter((u) => !Story.ults().includes(u));
  if (!(bt.champion && firstTime && locked.length)) { finish(); return; }
  const box = $("ultUnlockCards");
  box.innerHTML = "";
  locked.forEach((id) => {
    const u = CONFIG.ultimates[id];
    const card = document.createElement("button");
    card.className = "ult-card big";
    card.innerHTML = `<b>${u.name}</b><span>${u.text}</span>`;
    card.addEventListener("click", () => {
      Story.unlockUlt(id);
      Sound.play("ult");
      $("ultUnlock").classList.add("hidden");
      toast(`Ultimate unlocked: ${u.name}!`);
      finish();
    });
    box.appendChild(card);
  });
  $("ultUnlock").classList.remove("hidden");
}

// little message that pops up at the bottom of the screen
function toast(text, icon = null) { // icon: a pixel icon name shown before the text
  document.querySelectorAll(".toast").forEach((t) => t.remove()); // newest message replaces the last
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = text;
  if (icon) el.insertAdjacentHTML("afterbegin", ico(icon) + " ");
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

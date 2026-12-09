// =====================================================================
//  VolleyStars Roguelike: an endless run.
//  Start with six random D-rank Stars. Every win: recruit (swap one in) and pick a powerup card.
//  Battle 5 of each region is a Mini-Boss (first to 5), battle 10 a Boss (first to 7),
//  then you travel to a neighbouring region. 3 lives; the run autosaves between matches.
//  Content (regions, cards, items) lives in js/rogue_data.js.
// =====================================================================

const Rogue = (() => {
  const KEY = "volleystars-rogue", BEST = "volleystars-rogue-best";
  let run = null;
  let sel = null; // position picked on the run screen (click two Stars to swap them)
  try { run = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { run = null; }
  if (run && run.v !== 1) run = null;
  const save = () => { try { if (run) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch (e) {} };
  const best = () => { try { return JSON.parse(localStorage.getItem(BEST) || "{}"); } catch (e) { return {}; } };
  const setBest = (b) => { try { localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} };

  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const weighted = (items, wf) => {
    const w = items.map(wf);
    let roll = Math.random() * w.reduce((a, b) => a + b, 0), k = 0;
    while (k < items.length - 1 && roll > w[k]) { roll -= w[k]; k++; }
    return items[k];
  };
  const RO = ROGUE.rankOrder;
  const rankIdx = (r) => RO.indexOf(r);
  const kindOf = (wave) => { const b = ((wave - 1) % 10) + 1; return b === 10 ? "boss" : b === 5 ? "mini" : "normal"; };
  const stageOf = (wave) => ((wave - 1) % 10) + 1;

  // ---------------- building teams ----------------
  function starters() {
    const pickD = (cls, n) => {
      const pool = CREATURES.filter((c) => c.rank === "D" && c.classes[0] === cls);
      const out = [];
      while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
      return out;
    };
    const [s1, s2] = pickD("spiker", 2), [t1, t2] = pickD("setter", 2), [r1, r2] = pickD("receiver", 2);
    // spikers up front on the wings, a setter in the middle; passers in the back
    const at = { 4: s1, 2: s2, 3: t1, 6: t2, 5: r1, 1: r2 };
    const team = {};
    Rules.POSITIONS.forEach((p) => { team[p] = { id: at[p], skills: [] }; });
    return team;
  }

  // how strong the other team's Stars are: a target rank (0 = D ... 4 = S) that climbs every battle
  const rankTarget = (wave, kind) => Math.min(4.4, 0.05 + (wave - 1) * 0.085 + (kind === "boss" ? 0.7 : kind === "mini" ? 0.35 : 0));
  function pickStar(cls, t, reg, taken) {
    const pool = CREATURES.filter((c) => c.classes.includes(cls) && !taken.includes(c.id));
    return weighted(pool, (c) => Math.exp(-((rankIdx(c.rank) - t) ** 2) / 0.6) * ((c.tags || []).some((g) => reg.tags.includes(g)) ? 3.5 : 1) + 0.0005).id;
  }
  // the CPU's powerups: a budget that grows exponentially with the wave
  function cpuLoadout(wave, kind, team) {
    let budget = Math.floor(1.3 * (1.095 ** wave - 1) * (kind === "boss" ? 1.35 : kind === "mini" ? 1.15 : 1) + (kind === "boss" ? 2 : kind === "mini" ? 1 : 0));
    const lo = { team: [], skills: {} };
    Rules.POSITIONS.forEach((p) => { lo.skills[p] = []; });
    const prefer = { spiker: /powerArm|precision|pinpoint|weights|warmUp|backflip|sneakyHands|hotStreak|clutch/, setter: /goldenTouch|focus|hypeMan/, receiver: /softHands|footwork|vision|luckyCharm|bumpMaster|ironWill/ };
    let guard = 0;
    while (budget > 0 && guard++ < 400) {
      const maxR = Math.min(4, budget - 1);
      const r = Math.max(0, maxR - Math.floor(Math.random() ** 1.6 * (maxR + 1)));
      const rank = RO[r];
      const open = Rules.POSITIONS.filter((p) => lo.skills[p].length < ROGUE.maxSkills);
      let done = false;
      if (open.length && Math.random() < 0.65) {
        const cands = ROGUE.skills.filter((s) => s.rank === rank);
        const s = rnd(cands);
        if (s) {
          const fits = open.filter((p) => !(s.needNot && byId(team[p]).classes.includes(s.needNot)) && !lo.skills[p].some((x) => rogueCard(x).family && rogueCard(x).family === s.family || x === s.id));
          const good = fits.filter((p) => Object.keys(prefer).some((cls) => prefer[cls].test(s.id) && byId(team[p]).classes.includes(cls)));
          const p = good.length && Math.random() < 0.75 ? rnd(good) : rnd(fits.length ? fits : []);
          if (p) { lo.skills[p].push(s.id); done = true; }
        }
      }
      if (!done) {
        const cands = ROGUE.training.filter((t) => t.rank === rank && !t.ult && (ROGUE.stackable.includes(t.id) || !lo.team.includes(t.id)));
        const t = rnd(cands);
        if (t) { lo.team.push(t.id); done = true; }
      }
      if (done) budget -= r + 1;
      else if (r === 0) break;
    }
    return lo;
  }
  const TEAM_COLORS = ["#d93a3a", "#e07a1a", "#c9a21a", "#3a9a4a", "#1a8a9a", "#3a5ad0", "#7a3ad0", "#c93a8a", "#5a5a6a"];
  function genOpponent() {
    const wave = run.wave, kind = kindOf(wave), reg = rogueRegion(run.region);
    const t = rankTarget(wave, kind);
    const [nS, nT, nR] = rnd([[2, 2, 2], [3, 1, 2], [2, 1, 3], [3, 2, 1]]);
    const ids = [];
    const take = (cls, n) => { for (let i = 0; i < n; i++) ids.push(pickStar(cls, t, reg, ids)); };
    take("spiker", nS); take("setter", nT); take("receiver", nR);
    const order = [4, 2, 3, 5, 6, 1];
    const team = {}, looks = {};
    ids.forEach((id, i) => { team[order[i]] = id; looks[order[i]] = Math.floor(Math.random() * byId(id).looks.length); });
    const smart = Math.min(0.97, 0.12 + 0.02 * wave + (kind === "boss" ? 0.12 : kind === "mini" ? 0.06 : 0));
    const base = ["nuclear", "comboStar", "fortress"], extra = Object.keys(CONFIG.rogueUltimates);
    const ult = wave >= 3 || kind !== "normal" ? rnd(wave >= 12 ? [...base, ...extra] : base) : null;
    const coach = kind === "boss" ? reg.boss : kind === "mini" ? reg.mini : null;
    const bl = coach && ROGUE.bossLines[coach];
    return {
      kind, team, looks, smart, timing: smart * 0.92, ult, coach,
      loadout: cpuLoadout(wave, kind, team),
      name: bl ? bl.team : rnd(reg.teams), logo: bl ? bl.logo : rnd(reg.logos), color: bl ? bl.color : rnd(TEAM_COLORS),
      points: ROGUE.points[kind], court: kind === "boss" ? reg.bossCourt : reg.court,
    };
  }

  // ---------------- powerups in a match ----------------
  const SPECIAL = ["stat", "statAll", "addClass", "immune", "immuneTo"];
  const liteMatch = (c, w) => !w || ((!w.tag || (c.tags || []).some((g) => w.tag.includes(g))) && (!w.cls || c.classes.includes(w.cls)));
  function applyLoadout(team, lo) {
    if (!lo) return;
    const tcards = (lo.team || []).map(rogueCard).filter(Boolean);
    const stars = Rules.POSITIONS.map((p) => team.at[p]);
    const elems = (c) => (c.tags || []).filter((g) => ROGUE_ELEMENTS.includes(g));
    const elemCount = {};
    stars.forEach((c) => elems(c).forEach((g) => { elemCount[g] = (elemCount[g] || 0) + 1; }));
    team.rg = [];
    tcards.forEach((card) => (card.fx || []).map((e) => ({ ...e, n: card.name })).forEach((e) => {
      if (SPECIAL.includes(e.h)) return;
      if (e.perTag) {
        const n = stars.filter((c) => (c.tags || []).includes(e.perTag)).length - 1;
        if (n > 0) team.rg.push({ ...e, v: e.v * n });
      } else team.rg.push(e);
    }));
    Rules.POSITIONS.forEach((p) => {
      const c = team.at[p];
      c.rg = [];
      c.rgNames = (lo.skills && lo.skills[p] || []).map(rogueCard).filter(Boolean).map((k) => `${k.name} (${k.rank})`);
      let mult = 1;
      const noSt = (st) => { c.immuneTo = [...new Set([...(c.immuneTo || []), ...[].concat(st)])]; };
      (lo.skills && lo.skills[p] || []).map(rogueCard).filter(Boolean).forEach((card) => (card.fx || []).map((e) => ({ ...e, n: card.name })).forEach((e) => {
        if (e.h === "addClass") { if (!c.classes.includes(e.cls)) c.classes.push(e.cls); }
        else if (e.h === "immune") c.immune = true;
        else if (e.h === "immuneTo") noSt(e.st);
        else if (e.h === "stat") c[e.stat] += e.v;
        else if (e.h === "statAll") mult += e.v;
        else c.rg.push(e);
      }));
      tcards.forEach((card) => (card.fx || []).forEach((e) => {
        if (e.h === "stat" && liteMatch(c, e.when)) c[e.stat] += e.v;
        if (e.h === "immune" && liteMatch(c, e.when)) c.immune = true;
        if (e.h === "immuneTo" && liteMatch(c, e.when)) noSt(e.st);
        if (e.h !== "statAll") return;
        if (e.perElement) mult += Math.min(e.cap || 1, e.v * Object.keys(elemCount).length);
        else if (e.mono) { if (elems(c).some((g) => elemCount[g] >= e.mono)) mult += e.v; }
        else if (liteMatch(c, e.when)) mult += e.v;
      }));
      if (mult !== 1) ["str", "ctrl", "def", "per"].forEach((k) => { c[k] = Math.round(c[k] * mult); });
    });
    const um = Rules.rgAdd(team, null, "ultMax");
    if (um) team.ultMax = Math.max(4, Math.round(CONFIG.ultMax * (1 + um)));
  }
  const playerLoadout = () => {
    const skills = {};
    Rules.POSITIONS.forEach((p) => { skills[p] = [...run.team[p].skills]; });
    return { team: [...run.training, ...run.curses], skills };
  };

  // ---------------- starting a match ----------------
  async function fight() {
    const o = run.opp, reg = rogueRegion(run.region);
    const at = {}, cpuAt = {};
    Rules.POSITIONS.forEach((p) => {
      const base = byId(run.team[p].id);
      at[p] = Rules.makeInstance(base, 0);
      at[p].img = skinImg(base);
      cpuAt[p] = Rules.makeInstance(byId(o.team[p]), o.looks[p] || 0);
    });
    if (o.coach && ROGUE.bossLines[o.coach]) {
      await Dialogue.play(`@bg ${reg.bg}\n@right ${o.coach}\n${ROGUE.bossLines[o.coach].intro}`);
    }
    Rules.unseed();
    showScreen("builder"); // the match screen opens from here (like Free Play and Story)
    beginMatch({
      mode: "rogue", smart: o.smart, timingSkill: o.timing, at, cpuAt, ult: run.ult, cpuUlt: o.ult,
      serving: Math.random() < 0.5 ? "player" : "cpu", points: o.points, court: o.court,
      rogue: {
        team: { name: o.name, logo: o.logo, color: o.color }, boss: o.kind === "normal" ? null : reg.eclipse && o.kind === "boss" ? "eclipse" : o.kind,
        bark: o.coach ? { coach: o.coach, lines: ROGUE.bossBarks, champion: o.kind === "boss" } : null,
        player: playerLoadout(), cpu: o.loadout,
      },
    });
    updateBag();
  }

  // ---------------- after a match ----------------
  async function matchEnd(won, forfeit = false) {
    Dialogue.hideBark && Dialogue.hideBark();
    const kind = run.opp.kind;
    if (!won) {
      run.lives--;
      run.losses = (run.losses || 0) + 1;
      if (run.lives <= 0) { run.phase = "over"; recordBest(); save(); leaveMatch(); return; }
      run.phase = "map";
      run.notice = `${forfeit ? "You forfeited" : "Defeated"}! You lost a life (${run.lives} left). Regroup and try again.`;
      run.opp = genOpponent(); // a fresh lineup to try again against
      save(); leaveMatch(); return;
    }
    const earned = ROGUE.tokens(run.wave, kind);
    Story.addTokens(earned);
    run.tokens += earned;
    run.wins++;
    const bonusRerolls = kind === "boss" ? 3 : kind === "mini" ? 1 : 0; // beating bosses refills your rerolls a bit
    run.rerolls += bonusRerolls;
    run.notice = `Beat ${run.opp.name}! +${earned} Star Tokens${bonusRerolls ? ` and +${bonusRerolls} reroll${bonusRerolls > 1 ? "s" : ""}` : ""}.`;
    recordBest();
    // recruit offers: 3 of the Stars you just beat (or, with a Golden Ticket, 3 A/S Stars)
    let offers;
    if (run.goldenTicket) {
      const pool = CREATURES.filter((c) => c.rank === "A" || c.rank === "S").map((c) => c.id);
      offers = []; while (offers.length < 3 && pool.length) offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      run.goldenTicket = false;
    } else {
      const pool = [...new Set(Object.values(run.opp.team))];
      offers = []; while (offers.length < 3 && pool.length) offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    run.phase = "recruit";
    run.offers = offers;
    run.boosted = kind !== "normal";
    save();
    leaveMatch();
  }
  function leaveMatch() {
    stopMatch();
    showScreen("rogue");
  }
  function recordBest() {
    const b = best();
    if (!b.wave || run.wave > b.wave) { b.wave = run.wave; b.region = rogueRegion(run.region).name; }
    setBest(b);
  }
  function advance() {
    if (kindOf(run.wave) === "boss") {
      const reg = rogueRegion(run.region);
      run.phase = "region";
      run.offers = reg.links.filter((id) => id !== run.from).slice(0, 3);
      if (run.offers.length < 2) run.offers = reg.links.slice(0, 3);
      save(); render(); return;
    }
    nextWave();
  }
  function nextWave() {
    run.wave++;
    run.phase = "map";
    run.opp = genOpponent();
    save(); render();
  }

  // ---------------- powerup cards ----------------
  function allowed(p) {
    if (p.kind === "training") {
      if (p.ult) return run.ult !== p.ult;
      return ROGUE.stackable.includes(p.id) || !run.training.includes(p.id);
    }
    if (p.kind === "curse") return !run.curses.includes(p.id) && (!p.costLife || run.lives > 1);
    if (p.kind === "skill") return Rules.POSITIONS.some((pos) => canTake(pos, p));
    if (p.kind === "item") return !(p.id === "extraLife" && run.lives >= ROGUE.maxLives) && !(p.id === "goldenTicket" && run.goldenTicket);
    return true;
  }
  function canTake(pos, p) {
    const m = run.team[pos];
    if (m.skills.length >= ROGUE.maxSkills) return false;
    if (p.needNot && byId(m.id).classes.includes(p.needNot)) return false;
    if (m.skills.includes(p.id)) return false;
    return true;
  }
  // Card luck grows slowly as the run goes on: each rank above D gets a little likelier every battle
  // (S cards: 1.5% at the start, ~5% by battle 20, ~13% by battle 50; capped at battle 81)
  function rankWeightsNow(boosted) {
    const base = boosted ? ROGUE.bossRankWeights : ROGUE.rankWeights;
    const f = Math.min(3, 1 + 0.025 * ((run ? run.wave : 1) - 1));
    const out = {};
    RO.forEach((r, i) => { out[r] = base[r] * f ** i; });
    return out;
  }
  function rollCards(boosted) {
    const out = [];
    const listOf = { skill: ROGUE.skills, training: ROGUE.training, curse: ROGUE.curses, item: ROGUE.items };
    let guard = 0;
    while (out.length < 3 && guard++ < 300) {
      const type = weighted(Object.keys(ROGUE.typeWeights), (k) => ROGUE.typeWeights[k]);
      const w = rankWeightsNow(boosted);
      let r = rankIdx(weighted(RO, (k) => w[k]));
      let pick = null;
      for (; r >= 0 && !pick; r--) {
        const c = listOf[type].filter((p) => p.rank === RO[r] && allowed(p) && !out.includes(p.id));
        if (c.length) pick = rnd(c);
      }
      if (pick) out.push(pick.id);
    }
    return out;
  }
  function takeCard(id, pos) {
    const p = rogueCard(id);
    if (p.kind === "skill") run.team[pos].skills.push(id);
    if (p.kind === "training") { run.training.push(id); if (p.ult) run.ult = p.ult; }
    if (p.kind === "curse") { run.curses.push(id); if (p.costLife) run.lives--; }
    if (p.kind === "item") {
      if (p.id === "rerollPack") run.rerolls += 2;
      else if (p.id === "extraLife") run.lives = Math.min(ROGUE.maxLives, run.lives + 1);
      else if (p.id === "goldenTicket") run.goldenTicket = true;
      else run.bag.push(id);
    }
    Sound.play(rankIdx(p.rank) >= 3 ? "ult" : "ability");
    toast(`${p.name} (${p.rank})${p.kind === "skill" ? ` → ${byId(run.team[pos].id).name}` : ""}`);
    advance();
  }

  // ---------------- drawing ----------------
  const $b = () => $("rogueBody");
  const rankTag = (r) => `<span class="rk rk-${r}" style="--rk:${RANKS[r].color}">${r}</span>`;
  const KIND_NAME = { skill: "Skill", training: "Training", curse: "Curse", item: "Item" };
  const KIND_ICON = { skill: "⭐", training: "🏋", curse: "💀", item: "🎒" };
  function cardHTML(id, extra = "") {
    const p = rogueCard(id);
    return `<div class="rg-card k-${p.kind} r-${p.rank} ${extra}" style="--rk:${RANKS[p.rank].color}">
      <div class="rgc-top"><span class="rgc-kind">${KIND_ICON[p.kind]} ${KIND_NAME[p.kind]}${p.instant ? " · instant" : ""}</span>${rankTag(p.rank)}</div>
      <b class="rgc-name">${escapeHtml(p.name)}</b>
      <span class="rgc-text">${escapeHtml(p.text)}</span></div>`;
  }
  const chip = (id) => { const p = rogueCard(id); return p ? `<span class="rg-chip r-${p.rank}" style="--rk:${RANKS[p.rank].color}" title="${escapeHtml(p.name + " (" + p.rank + "): " + p.text)}">${escapeHtml(p.name)}</span>` : ""; };
  // look: the other team's own colour variant (index into c.looks). Your Stars (and recruits) wear your Locker Room skins.
  function starCard(id, skills, cls = "", pos = null, look = null) {
    const c = byId(id);
    const img = look == null ? skinImg(c) : c.looks[look] || c.looks[0];
    return `<div class="rg-star ${cls}" ${pos != null ? `data-pos="${pos}"` : ""}>
      <img src="${spriteSrc(img)}" alt=""${sizeStyle(c)}>
      <div class="rgs-name">${rankHTML(c)} ${escapeHtml(c.name)}</div>
      ${badgesHTML(c)}
      ${skills ? `<div class="rgs-skills">${skills.map(chip).join("")}${"<span class=\"rg-chip empty\">+</span>".repeat(Math.max(0, ROGUE.maxSkills - skills.length))}</div>` : ""}
    </div>`;
  }
  function hearts() {
    return `<span class="rg-hearts">${"♥".repeat(Math.max(0, run.lives))}<i>${"♥".repeat(Math.max(0, ROGUE.lives - run.lives))}</i></span>`;
  }
  function stagePips() {
    const s = stageOf(run.wave);
    return `<div class="rg-pips">${Array.from({ length: 10 }, (_, i) => {
      const k = i + 1, cls = k === 10 ? "boss" : k === 5 ? "mini" : "";
      return `<span class="pip ${cls} ${k < s ? "done" : k === s ? "now" : ""}">${k === 10 ? "👑" : k === 5 ? "★" : ""}</span>`;
    }).join("")}</div>`;
  }

  function render() {
    refreshTokenBadges();
    hideModal();
    if (!run) return renderHub();
    if (run.phase === "over") return renderOver();
    renderRun();
    if (run.phase === "recruit") showRecruit();
    else if (run.phase === "cards") showCards();
    else if (run.phase === "region") showRegions();
  }

  function renderHub() {
    const b = best();
    $b().innerHTML = `<div class="rg-hub panel">
      <h2>An endless run</h2>
      <ul class="rg-rules">
        <li>Start with <b>six random D-rank Stars</b>: 2 Spikers, 2 Setters, 2 Receivers.</li>
        <li>Games are <b>first to 3</b>. Battle 5 of each region is a <b>Mini-Boss</b> (first to 5) and battle 10 a <b>Boss</b> (first to 7). Always win by 2.</li>
        <li>After every win, <b>recruit</b> one of the Stars you beat by trading one of yours, then pick <b>1 of 3 powerup cards</b>: Skills, Training, Items and Curses, ranked D to S. You start with <b>5 rerolls</b>, and get +1 for beating a Mini-Boss and +3 for a Boss.</li>
        <li>Beat a region's Boss to travel to a new one. Every win pays <b>Star Tokens</b>. You have <b>3 lives</b>.</li>
      </ul>
      <p class="rg-best">${b.wave ? `Best run: <b>battle ${b.wave}</b>${b.region ? ` (${escapeHtml(b.region)})` : ""}` : "No runs yet. Good luck!"}</p>
      <button id="rgNew" class="btn primary big-btn">Start a new run</button>
    </div>`;
    $("rgNew").addEventListener("click", newRun);
  }

  function newRun() {
    Sound.play("click");
    const reg = rnd(ROGUE.regions);
    run = {
      v: 1, wave: 1, region: reg.id, from: null, team: starters(), training: [], curses: [], bag: [],
      ult: null, lives: ROGUE.lives, rerolls: ROGUE.rerolls, tokens: 0, wins: 0, phase: "map", offers: null, started: Date.now(),
    };
    run.opp = genOpponent();
    run.notice = `Your run begins in ${reg.name}! Click two of your Stars to swap their spots.`;
    save();
    render();
    showModal("Your starting team", "Six random D-rank Stars. Make them legends!",
      `<div class="rm-stars">${Rules.POSITIONS.map((p) => starCard(run.team[p].id, null)).join("")}</div>`,
      [{ label: "Let's go!", primary: true, fn: () => { hideModal(); } }]);
  }

  function renderOver() {
    const reg = rogueRegion(run.region);
    $b().innerHTML = `<div class="rg-hub panel rg-over">
      <h2>Run over</h2>
      <p>Your run ended at <b>battle ${run.wave}</b> in <b>${escapeHtml(reg.name)}</b> after ${run.wins} win${run.wins === 1 ? "" : "s"}.</p>
      <p><span class="token-icon">★</span> ${run.tokens} Star Tokens earned this run.</p>
      <div class="rm-stars">${Rules.POSITIONS.map((p) => starCard(run.team[p].id, run.team[p].skills)).join("")}</div>
      <button id="rgDone" class="btn primary big-btn">Back</button>
    </div>`;
    $("rgDone").addEventListener("click", () => { Sound.play("click"); run = null; save(); render(); });
  }

  function renderRun() {
    const reg = rogueRegion(run.region), o = run.opp, kind = o.kind;
    const bgUrl = `assets/backgrounds/${reg.bg}.png`;
    const grid = (team, cls, order, skills) => `<div class="rg-grid ${cls}">${order.map((p) => skills
      ? starCard(team[p].id, team[p].skills, "slot" + (sel === p ? " sel" : ""), p)
      : starCard(team[p], null, "slot opp", null, o.looks[p] || 0)).join("")}</div>`;
    const ultName = run.ult ? Rules.ultInfo(run.ult).name : "None yet";
    const kindLabel = kind === "boss" ? `<span class="rg-boss">👑 BOSS</span>` : kind === "mini" ? `<span class="rg-mini">★ MINI-BOSS</span>` : "";
    const lo = o.loadout, cpuCount = lo.team.length + Object.values(lo.skills).reduce((a, s) => a + s.length, 0);
    $b().innerHTML = `
      <div class="rg-banner" style="--rc:${reg.color};background-image:linear-gradient(90deg,#000c,#0006 60%,#0000),url(${bgUrl})">
        <div><div class="rg-region">${escapeHtml(reg.name)}</div><div class="rg-wave">Battle ${run.wave} · stage ${stageOf(run.wave)} of 10</div></div>
        ${stagePips()}
        <div class="rg-stats">${hearts()}<span title="Rerolls left">🎲 ${run.rerolls}</span><span title="Star Tokens earned this run">★ ${run.tokens}</span></div>
      </div>
      ${run.notice ? `<p class="rg-notice">${escapeHtml(run.notice)}</p>` : ""}
      <div class="rg-main">
        <div class="panel rg-mine">
          <h2>Your team</h2>
          <p class="small muted">Click two Stars to swap spots. Hover for abilities.</p>
          <div class="rg-rows"><span>Back row</span><span>Front row ▸</span></div>
          ${grid(run.team, "mine", [5, 4, 6, 3, 1, 2], true)}
          <div class="rg-loadout">
            <div><b>Ultimate:</b> ${escapeHtml(ultName)}</div>
            <div><b>Training:</b> ${run.training.length ? run.training.map(chip).join("") : '<span class="muted">none</span>'}</div>
            ${run.curses.length ? `<div><b>Curses:</b> ${run.curses.map(chip).join("")}</div>` : ""}
            <div><b>Bag (${run.bag.length}/${ROGUE.bagSize}):</b> ${run.bag.length ? run.bag.map(chip).join("") : '<span class="muted">empty</span>'}</div>
          </div>
        </div>
        <div class="panel rg-opp">
          <h2>${kindLabel} ${escapeHtml(o.name)}</h2>
          <div class="rg-opp-head">${logoCard(o.logo, o.color, "small")}
            <div class="small">${o.coach ? `Coach <b>${escapeHtml(castOf(o.coach).name)}</b><br>` : ""}First to <b>${o.points}</b>, win by 2 · ${courtThumb(o.court)} ${escapeHtml(courtById(o.court).name)}<br>
            Ultimate: <b>${o.ult ? escapeHtml(Rules.ultInfo(o.ult).name) : "None"}</b> · Powerups: <b>${cpuCount}</b></div></div>
          <div class="rg-rows opp"><span>◂ Net · Front row</span><span>Back row</span></div>
          ${grid(o.team, "theirs", [2, 1, 3, 6, 4, 5], false)}
          ${cpuCount ? `<details class="rg-cpu-pu"><summary class="small">Their powerups</summary><div>${lo.team.map(chip).join("")}${Rules.POSITIONS.filter((p) => lo.skills[p].length).map((p) => `<div class="small">${escapeHtml(byId(o.team[p]).name)}: ${lo.skills[p].map(chip).join("")}</div>`).join("")}</div></details>` : ""}
          <button id="rgFight" class="btn primary big-btn">${kind === "boss" ? "Face the Boss!" : kind === "mini" ? "Face the Mini-Boss!" : "Fight!"}</button>
          <button id="rgAbandon" class="btn secondary small-btn">Abandon run</button>
        </div>
      </div>`;
    $b().querySelectorAll(".rg-grid.mine .rg-star").forEach((el) => {
      const p = +el.dataset.pos;
      attachTooltip(el, () => byId(run.team[p].id));
      el.addEventListener("click", () => {
        if (sel == null) { sel = p; Sound.play("click"); }
        else if (sel === p) sel = null;
        else { const t = run.team[sel]; run.team[sel] = run.team[p]; run.team[p] = t; sel = null; Sound.play("swing"); save(); }
        tip.classList.add("hidden");
        renderRun();
      });
    });
    $b().querySelectorAll(".rg-grid.theirs .rg-star").forEach((el, i) => {
      const p = [2, 1, 3, 6, 4, 5][i];
      attachTooltip(el, () => byId(o.team[p]));
    });
    $("rgFight").addEventListener("click", () => { Sound.play("click"); run.notice = ""; save(); fight(); });
    $("rgAbandon").addEventListener("click", () => {
      if (!confirm("Abandon this run? It ends right now.")) return;
      recordBest(); run.phase = "over"; save(); render();
    });
  }

  // ---------------- modals ----------------
  function showModal(title, sub, body, buttons) {
    $("rmTitle").textContent = title;
    $("rmSub").innerHTML = sub || "";
    $("rmBody").innerHTML = body;
    const bx = $("rmButtons");
    bx.innerHTML = "";
    (buttons || []).forEach((b) => {
      const el = document.createElement("button");
      el.className = "btn " + (b.primary ? "primary" : "secondary");
      el.textContent = b.label;
      if (b.disabled) el.disabled = true;
      el.addEventListener("click", () => { Sound.play("click"); b.fn(); });
      bx.appendChild(el);
    });
    $("rogueModal").classList.remove("hidden");
  }
  function hideModal() { $("rogueModal").classList.add("hidden"); tip.classList.add("hidden"); }

  function showRecruit() {
    showModal(run.opp.coach ? "Boss Recruit" : "Recruit", `${escapeHtml(run.notice || "")} Pick a Star to join you. You'll trade one of yours for it.`,
      `<div class="rm-stars offers">${run.offers.map((id) => starCard(id, null, "offer")).join("")}</div>`,
      [{ label: "Skip recruiting", fn: () => { run.phase = "cards"; run.offers = rollCards(run.boosted); save(); render(); } }]);
    $("rmBody").querySelectorAll(".rg-star").forEach((el, i) => {
      const id = run.offers[i];
      attachTooltip(el, () => byId(id));
      el.addEventListener("click", () => { Sound.play("click"); chooseSwap(id); });
    });
  }
  function chooseSwap(newId) {
    const nc = byId(newId);
    showModal(`Who makes room for ${nc.name}?`, "The Star you trade away leaves with its skills. The new Star takes its spot.",
      `<div class="rm-stars">${Rules.POSITIONS.map((p) => starCard(run.team[p].id, run.team[p].skills, "", p)).join("")}</div>`,
      [{ label: "◂ Back", fn: () => render() }]);
    $("rmBody").querySelectorAll(".rg-star").forEach((el) => {
      const p = +el.dataset.pos;
      attachTooltip(el, () => byId(run.team[p].id));
      el.addEventListener("click", () => {
        const old = byId(run.team[p].id).name;
        run.team[p] = { id: newId, skills: [] };
        Sound.play("ability");
        toast(`${nc.name} joined! ${old} left the team.`);
        run.phase = "cards"; run.offers = rollCards(run.boosted); save(); render();
      });
    });
  }

  function showCards() {
    const full = run.bag.length >= ROGUE.bagSize;
    showModal(run.boosted ? "Boss Reward: pick a powerup" : "Pick a powerup", run.boosted ? "Rare cards are more likely after a boss!" : "",
      `<div class="rm-cards">${run.offers.map((id) => { const p = rogueCard(id); return cardHTML(id, p.kind === "item" && !p.instant && full ? "off" : ""); }).join("")}</div>
       ${full ? '<p class="small muted">Your bag is full: use items in matches to make room.</p>' : ""}`,
      [
        { label: `🎲 Reroll (${run.rerolls} left)`, disabled: run.rerolls <= 0, fn: () => { run.rerolls--; run.offers = rollCards(run.boosted); save(); Sound.play("swing"); render(); } },
        { label: "Skip", fn: () => { advance(); } },
      ]);
    $("rmBody").querySelectorAll(".rg-card").forEach((el, i) => {
      const id = run.offers[i], p = rogueCard(id);
      if (el.classList.contains("off")) return;
      el.addEventListener("click", () => {
        Sound.play("click");
        if (p.kind === "skill") chooseStar(id);
        else takeCard(id);
      });
    });
  }
  function chooseStar(id) {
    const p = rogueCard(id);
    showModal(`Give ${p.name} to…`, `${escapeHtml(p.text)} Each Star holds up to ${ROGUE.maxSkills} skills.`,
      `<div class="rm-stars">${Rules.POSITIONS.map((pos) => starCard(run.team[pos].id, run.team[pos].skills, canTake(pos, p) ? "" : "off", pos)).join("")}</div>`,
      [{ label: "◂ Back", fn: () => render() }]);
    $("rmBody").querySelectorAll(".rg-star").forEach((el) => {
      const pos = +el.dataset.pos;
      attachTooltip(el, () => byId(run.team[pos].id));
      if (el.classList.contains("off")) return;
      el.addEventListener("click", () => takeCard(id, pos));
    });
  }

  function showRegions() {
    const reg = rogueRegion(run.region);
    showModal(`${reg.name} conquered!`, "Where to next? Each region has its own Stars, court and bosses.",
      `<div class="rm-regions">${run.offers.map((id) => { const r = rogueRegion(id); return `<button class="rg-region-card" data-id="${id}" style="--rc:${r.color};background-image:linear-gradient(#0000,#000d 70%),url(assets/backgrounds/${r.bg}.png)">
        <b>${escapeHtml(r.name)}</b><span>${r.tags.map((t) => t[0].toUpperCase() + t.slice(1)).join(" · ")} Stars</span>${courtThumb(r.court)}</button>`; }).join("")}</div>`, []);
    $("rmBody").querySelectorAll(".rg-region-card").forEach((el) => {
      el.addEventListener("click", () => {
        Sound.play("ult");
        run.from = run.region;
        run.region = el.dataset.id;
        run.notice = `Welcome to ${rogueRegion(run.region).name}!`;
        nextWave();
      });
    });
  }

  // ---------------- the item bag (in a match) ----------------
  function updateBag() {
    const b = $("bagBtn");
    const on = M && M.mode === "rogue" && run;
    b.classList.toggle("hidden", !on);
    if (!on) { $("bagPop").classList.add("hidden"); return; }
    b.textContent = `🎒 Bag (${run.bag.length})`;
  }
  function renderBagPop() {
    const pop = $("bagPop");
    pop.innerHTML = run.bag.length
      ? run.bag.map((id, i) => `<button class="bag-item" data-i="${i}" title="${escapeHtml(rogueCard(id).text)}">${rankTag(rogueCard(id).rank)} ${escapeHtml(rogueCard(id).name)}</button>`).join("") + '<div class="small muted">Use on your turn.</div>'
      : '<div class="small muted">Your bag is empty.</div>';
    pop.querySelectorAll(".bag-item").forEach((el) => el.addEventListener("click", (e) => { e.stopPropagation(); useItem(+el.dataset.i); }));
  }
  $("bagBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    const pop = $("bagPop");
    if (pop.classList.contains("hidden")) { renderBagPop(); pop.classList.remove("hidden"); } else pop.classList.add("hidden");
  });
  document.addEventListener("click", () => $("bagPop").classList.add("hidden"));
  function useItem(i) {
    if (!M || !M.pending || M.ended) { toast("Use items when it's your turn."); return; }
    const id = run.bag[i], P = M.player;
    const all = (fn) => Rules.POSITIONS.forEach((p) => fn(P.at[p], p));
    switch (id) {
      case "energyDrink": all((c) => { c.winded = 0; }); break;
      case "salts": all((c) => { c.poison = 0; c.burn = 0; c.chill = 0; c.shock = 0; }); break;
      case "airHorn": swing("player", 3, M.pending.holderPos || 1); break;
      case "cola": all((c) => { c.cooldown = 0; }); break;
      case "battery":
        if (!P.ult) { toast("You don't have an ultimate yet."); return; }
        Rules.chargeUlt(P, Math.ceil(Rules.ultMax(P) / 2)); updateUltHUD(); break;
      case "safetyPad": P.buffs.safetyNet = (P.buffs.safetyNet || 0) + 1; break;
      case "stickyTape": Rules.POSITIONS.forEach((p) => { M.cpu.at[p].cooldown = Math.max(M.cpu.at[p].cooldown, 3); }); break;
      case "whistle":
        if (M.score.player + 1 >= M.pointsToWin && M.score.player + 1 - M.score.cpu >= M.winBy) { toast("The Golden Whistle can't win the match for you!"); return; }
        M.score.player++; updateScore(); break;
      default: return;
    }
    run.bag.splice(i, 1);
    save();
    const it = rogueCard(id);
    Sound.play("ability");
    popAt(27, 12, it.name + "!", "ult");
    log(`<span class="abil">You used ${escapeHtml(it.name)}!</span>`);
    $("bagPop").classList.add("hidden");
    updateStatus();
    updateBag();
    refreshControls();
  }

  return {
    render,
    applyMods(Mt) {
      if (!Mt.rogue) return;
      applyLoadout(Mt.player, Mt.rogue.player);
      applyLoadout(Mt.cpu, Mt.rogue.cpu);
    },
    matchEnd,
    run: () => run,
    // for testing
    _gen: { genOpponent, cpuLoadout, rollCards, starters },
    _set: (r) => { run = r; },
  };
})();

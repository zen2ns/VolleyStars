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
  if (run && !run.specialAt) { run.specialAt = []; run.coins = ROGUE.startCoins; run.purified = []; } // runs from before special stages: they start next region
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
  // what a stage is: boss (10), mini (5), special (two per region, run.specialAt), or a normal fight
  const kindOf = (wave) => {
    const b = ((wave - 1) % 10) + 1;
    if (b === 10) return "boss";
    if (b === 5) return "mini";
    return run && run.specialAt && run.specialAt.includes(b) ? "special" : "normal";
  };
  // pick this region's two special-stage slots: one in stages 1-4, one in 6-9 (never the very first battle of a run)
  const rollSpecialSlots = (first) => [first ? 2 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)];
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
    const pure = lo.purified || [];
    const tcards = (lo.team || []).map(rogueCard).filter(Boolean)
      .map((k) => (pure.includes(k.id) ? { ...k, fx: k.fx.filter((e) => !e.bad) } : k)); // Purifier: drawback washed off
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
    return { team: [...run.training, ...run.curses], skills, purified: run.purified || [] };
  };

  // ---------------- starting a match ----------------
  async function fight() {
    const o = run.opp, reg = rogueRegion(run.region);
    const at = {}, cpuAt = {};
    Rules.POSITIONS.forEach((p) => {
      const base = byId(run.team[p].id), m = run.team[p];
      at[p] = Rules.makeInstance(base, 0);
      at[p].img = skinImg(base);
      if (m.boost) { ["str", "ctrl", "def", "per"].forEach((k) => { at[p][k] += m.boost; }); at[p].rank = m.rank; } // Training Hall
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
    const coins = ROGUE.coins(run.wave, kind);
    run.coins = (run.coins || 0) + coins;
    run.wins++;
    const bonusRerolls = kind === "boss" ? 3 : kind === "mini" ? 1 : 0; // beating bosses refills your rerolls a bit
    run.rerolls += bonusRerolls;
    run.notice = `Beat ${run.opp.name}! +${coins} Coins, +${earned} Star Tokens${bonusRerolls ? ` and +${bonusRerolls} reroll${bonusRerolls > 1 ? "s" : ""}` : ""}.`;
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
    if (kindOf(run.wave) === "special") {
      run.phase = "special";
      run.special = genSpecial();
      run.opp = null;
    } else {
      run.phase = "map";
      run.special = null;
      run.opp = genOpponent();
    }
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
  function rollCards(boosted, n = 3, kinds = null) {
    const out = [];
    const listOf = { skill: ROGUE.skills, training: ROGUE.training, curse: ROGUE.curses, item: ROGUE.items };
    let guard = 0;
    while (out.length < n && guard++ < 300) {
      const type = weighted(kinds || Object.keys(ROGUE.typeWeights), (k) => ROGUE.typeWeights[k]);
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
  function takeCard(id, pos, after = advance) {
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
    after();
  }

  // ---------------- drawing ----------------
  const $b = () => $("rogueBody");
  const rankTag = (r) => `<span class="rk rk-${r}" style="--rk:${RANKS[r].color}">${r}</span>`;
  const KIND_NAME = { skill: "Skill", training: "Training", curse: "Curse", item: "Item" };
  const KIND_ICON = { skill: ico("star"), training: ico("dumbbell"), curse: ico("curse"), item: ico("bag") };
  function cardHTML(id, extra = "") {
    const p = rogueCard(id);
    return `<div class="rg-card k-${p.kind} r-${p.rank} ${extra}" style="--rk:${RANKS[p.rank].color}">
      <div class="rgc-top"><span class="rgc-kind">${KIND_ICON[p.kind]} ${KIND_NAME[p.kind]}${p.instant ? " · instant" : ""}</span>${rankTag(p.rank)}</div>
      <b class="rgc-name">${escapeHtml(p.name)}</b>
      <span class="rgc-text">${escapeHtml(p.text)}</span></div>`;
  }
  const chip = (id) => { const p = rogueCard(id); return p ? `<span class="rg-chip r-${p.rank}" style="--rk:${RANKS[p.rank].color}" title="${escapeHtml(p.name + " (" + p.rank + "): " + p.text)}">${escapeHtml(p.name)}</span>` : ""; };
  // look: the other team's own colour variant (index into c.looks). Your Stars (and recruits) wear your Locker Room skins.
  function starCard(id, skills, cls = "", pos = null, look = null, rank = null) {
    const c = rank ? { ...byId(id), rank } : byId(id); // rank: raised at the Training Hall
    const img = look == null ? skinImg(c) : c.looks[look] || c.looks[0];
    return `<div class="rg-star ${cls}" ${pos != null ? `data-pos="${pos}"` : ""}>
      <img src="${spriteSrc(img)}" alt=""${sizeStyle(c)}>
      <div class="rgs-name">${rankHTML(c)} ${escapeHtml(c.name)}</div>
      ${badgesHTML(c)}
      ${skills ? `<div class="rgs-skills">${skills.map(chip).join("")}${"<span class=\"rg-chip empty\">+</span>".repeat(Math.max(0, ROGUE.maxSkills - skills.length))}</div>` : ""}
    </div>`;
  }
  // one of your Stars (with its skills and any Training Hall rank)
  // a Star of yours as it will play: Training Hall rank and stats included (for tooltips)
  const memberView = (pos) => {
    const m = run.team[pos], c = byId(m.id);
    if (!m.boost) return c;
    const v = { ...c, rank: m.rank };
    ["str", "ctrl", "def", "per"].forEach((k) => { v[k] = c[k] + m.boost; });
    return v;
  };
  const memberCard = (pos, cls = "") => { const m = run.team[pos]; return starCard(m.id, m.skills, cls, pos, null, m.rank || null); };
  function hearts() {
    return `<span class="rg-hearts">${"♥".repeat(Math.max(0, run.lives))}<i>${"♥".repeat(Math.max(0, ROGUE.lives - run.lives))}</i></span>`;
  }
  function stagePips() {
    const s = stageOf(run.wave);
    return `<div class="rg-pips">${Array.from({ length: 10 }, (_, i) => {
      const k = i + 1, sp = (run.specialAt || []).includes(k), cls = k === 10 ? "boss" : k === 5 ? "mini" : sp ? "special" : "";
      return `<span class="pip ${cls} ${k < s ? "done" : k === s ? "now" : ""}">${k === 10 ? ico("crown") : k === 5 ? "★" : sp ? "✦" : ""}</span>`;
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
    else if (run.phase === "special") showSpecial();
  }

  function renderHub() {
    const b = best();
    $b().innerHTML = `<div class="rg-hub panel">
      <h2>An endless run</h2>
      <ul class="rg-rules">
        <li>Start with <b>six random D-rank Stars</b>: 2 Spikers, 2 Setters, 2 Receivers.</li>
        <li>Games are <b>first to 3</b>. Battle 5 of each region is a <b>Mini-Boss</b> (first to 5) and battle 10 a <b>Boss</b> (first to 7). Always win by 2.</li>
        <li>After every win, <b>recruit</b> one of the Stars you beat by trading one of yours, then pick <b>1 of 3 powerup cards</b>: Skills, Training, Items and Curses, ranked D to S. You start with <b>5 rerolls</b>, and get +1 for beating a Mini-Boss and +3 for a Boss.</li>
        <li>Two stages in every region are <b>special stages</b> instead of fights: a Shop, a Training Hall, a Gambling Den and more. Wins pay <b>Coins</b> to spend there.</li>
        <li>Beat a region's Boss to travel to a new one. Every win also pays <b>Star Tokens</b>. You have <b>3 lives</b>.</li>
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
      coins: ROGUE.startCoins, purified: [], specialAt: rollSpecialSlots(true),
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
      <div class="rm-stars">${Rules.POSITIONS.map((p) => memberCard(p)).join("")}</div>
      <button id="rgDone" class="btn primary big-btn">Back</button>
    </div>`;
    $("rgDone").addEventListener("click", () => { Sound.play("click"); run = null; save(); render(); });
  }

  function renderRun() {
    const reg = rogueRegion(run.region), o = run.opp, kind = o ? o.kind : "special";
    const bgUrl = `assets/backgrounds/${reg.bg}.png`;
    const grid = (team, cls, order, skills) => `<div class="rg-grid ${cls}">${order.map((p) => skills
      ? memberCard(p, "slot" + (sel === p ? " sel" : ""))
      : starCard(team[p], null, "slot opp", null, o.looks[p] || 0)).join("")}</div>`;
    const ultName = run.ult ? Rules.ultInfo(run.ult).name : "None yet";
    const kindLabel = kind === "boss" ? `<span class="rg-boss">${ico("crown")} BOSS</span>` : kind === "mini" ? `<span class="rg-mini">★ MINI-BOSS</span>` : "";
    const lo = o ? o.loadout : null, cpuCount = o ? lo.team.length + Object.values(lo.skills).reduce((a, s) => a + s.length, 0) : 0;
    const sp = run.special && ROGUE.specials[run.special.type];
    $b().innerHTML = `
      <div class="rg-banner" style="--rc:${reg.color};background-image:linear-gradient(90deg,#000c,#0006 60%,#0000),url(${bgUrl})">
        <div><div class="rg-region">${escapeHtml(reg.name)}</div><div class="rg-wave">${kind === "special" ? "Special stage" : `Battle ${run.wave}`} · stage ${stageOf(run.wave)} of 10</div></div>
        ${stagePips()}
        <div class="rg-stats">${hearts()}<span title="Coins (spend them at special stages)">${ico("coin")} ${run.coins || 0}</span><span title="Rerolls left">${ico("dice")} ${run.rerolls}</span><span title="Star Tokens earned this run">★ ${run.tokens}</span></div>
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
            ${run.curses.length ? `<div><b>Curses:</b> ${run.curses.map((id) => chip(id) + ((run.purified || []).includes(id) ? `<span title="Purified: no drawback">${ico("sparkle")}</span>` : "")).join("")}</div>` : ""}
            <div><b>Bag (${run.bag.length}/${ROGUE.bagSize}):</b> ${run.bag.length ? run.bag.map(chip).join("") : '<span class="muted">empty</span>'}</div>
          </div>
        </div>
        ${!o ? `<div class="panel rg-opp rg-special-panel">
          <h2>✦ Special stage</h2>
          <div class="rg-sp-big">${sp ? ico(sp.icon, "huge") : "✦"}</div>
          <h2>${sp ? escapeHtml(sp.name) : ""}</h2>
          <p>${sp ? escapeHtml(sp.text) : ""}</p>
          <button id="rgEnter" class="btn primary big-btn">Enter</button>
          <button id="rgAbandon" class="btn secondary small-btn">Abandon run</button>
        </div>` : `<div class="panel rg-opp">
          <h2>${kindLabel} ${escapeHtml(o.name)}</h2>
          <div class="rg-opp-head">${logoCard(o.logo, o.color, "small")}
            <div class="small">${o.coach ? `Coach <b>${escapeHtml(castOf(o.coach).name)}</b><br>` : ""}First to <b>${o.points}</b>, win by 2 · ${courtThumb(o.court)} ${escapeHtml(courtById(o.court).name)}<br>
            Ultimate: <b>${o.ult ? escapeHtml(Rules.ultInfo(o.ult).name) : "None"}</b> · Powerups: <b>${cpuCount}</b></div></div>
          <div class="rg-rows opp"><span>◂ Net · Front row</span><span>Back row</span></div>
          ${grid(o.team, "theirs", [2, 1, 3, 6, 4, 5], false)}
          ${cpuCount ? `<details class="rg-cpu-pu"><summary class="small">Their powerups</summary><div>${lo.team.map(chip).join("")}${Rules.POSITIONS.filter((p) => lo.skills[p].length).map((p) => `<div class="small">${escapeHtml(byId(o.team[p]).name)}: ${lo.skills[p].map(chip).join("")}</div>`).join("")}</div></details>` : ""}
          <button id="rgFight" class="btn primary big-btn">${kind === "boss" ? "Face the Boss!" : kind === "mini" ? "Face the Mini-Boss!" : "Fight!"}</button>
          <button id="rgAbandon" class="btn secondary small-btn">Abandon run</button>
        </div>`}
      </div>`;
    $b().querySelectorAll(".rg-grid.mine .rg-star").forEach((el) => {
      const p = +el.dataset.pos;
      attachTooltip(el, () => memberView(p));
      el.addEventListener("click", () => {
        if (sel == null) { sel = p; Sound.play("click"); }
        else if (sel === p) sel = null;
        else { const t = run.team[sel]; run.team[sel] = run.team[p]; run.team[p] = t; sel = null; Sound.play("swing"); save(); }
        tip.classList.add("hidden");
        renderRun();
      });
    });
    if (!o) $("rgEnter").addEventListener("click", () => { Sound.play("click"); showSpecial(); });
    $b().querySelectorAll(".rg-grid.theirs .rg-star").forEach((el, i) => {
      const p = [2, 1, 3, 6, 4, 5][i];
      attachTooltip(el, () => byId(o.team[p]));
    });
    if (o) $("rgFight").addEventListener("click", () => { Sound.play("click"); run.notice = ""; save(); fight(); });
    $("rgAbandon").addEventListener("click", () => {
      if (!confirm("Abandon this run? It ends right now.")) return;
      recordBest(); run.phase = "over"; save(); render();
    });
  }

  // ---------------- modals ----------------
  function showModal(title, sub, body, buttons) {
    $("rmTitle").innerHTML = title;
    $("rmSub").innerHTML = sub || "";
    $("rmBody").innerHTML = body;
    const bx = $("rmButtons");
    bx.innerHTML = "";
    (buttons || []).forEach((b) => {
      const el = document.createElement("button");
      el.className = "btn " + (b.primary ? "primary" : "secondary");
      el.innerHTML = b.label;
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
  function chooseSwap(newId, after = null) {
    const nc = byId(newId);
    showModal(`Who makes room for ${nc.name}?`, "The Star you trade away leaves with its skills. The new Star takes its spot.",
      `<div class="rm-stars">${Rules.POSITIONS.map((p) => memberCard(p)).join("")}</div>`,
      [{ label: "◂ Back", fn: () => render() }]);
    $("rmBody").querySelectorAll(".rg-star").forEach((el) => {
      const p = +el.dataset.pos;
      attachTooltip(el, () => memberView(p));
      el.addEventListener("click", () => {
        const old = byId(run.team[p].id).name;
        run.team[p] = { id: newId, skills: [] };
        Sound.play("ability");
        toast(`${nc.name} joined! ${old} left the team.`);
        if (after) { after(); return; }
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
        { label: `${ico("dice")} Reroll (${run.rerolls} left)`, disabled: run.rerolls <= 0, fn: () => { run.rerolls--; run.offers = rollCards(run.boosted); save(); Sound.play("swing"); render(); } },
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
  function chooseStar(id, after = advance) {
    const p = rogueCard(id);
    showModal(`Give ${p.name} to…`, `${escapeHtml(p.text)} Each Star holds up to ${ROGUE.maxSkills} skills.`,
      `<div class="rm-stars">${Rules.POSITIONS.map((pos) => memberCard(pos, canTake(pos, p) ? "" : "off")).join("")}</div>`,
      [{ label: "◂ Back", fn: () => render() }]);
    $("rmBody").querySelectorAll(".rg-star").forEach((el) => {
      const pos = +el.dataset.pos;
      attachTooltip(el, () => memberView(pos));
      if (el.classList.contains("off")) return;
      el.addEventListener("click", () => takeCard(id, pos, after));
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
        run.specialAt = rollSpecialSlots(false);
        run.notice = `Welcome to ${rogueRegion(run.region).name}!`;
        nextWave();
      });
    });
  }


  // ---------------- special stages ----------------
  const POS = Rules.POSITIONS;
  const rankOfM = (p) => run.team[p].rank || byId(run.team[p].id).rank;
  const nextRank = (r) => RO[Math.min(4, rankIdx(r) + 1)];
  const hasSkills = () => POS.some((p) => run.team[p].skills.length);
  // skills that have a higher rank in their family (Power Arm D -> C...)
  function upgradeOf(id) {
    const k = rogueCard(id);
    if (!k || !k.family) return null;
    return ROGUE.skills.filter((x) => x.family === k.family && rankIdx(x.rank) > rankIdx(k.rank)).sort((a, b) => rankIdx(a.rank) - rankIdx(b.rank))[0] || null;
  }
  const upgradeable = () => POS.flatMap((p) => run.team[p].skills.map((id, i) => ({ p, i, id, up: upgradeOf(id) }))).filter((x) => x.up);
  const dirtyCurses = () => run.curses.filter((id) => !(run.purified || []).includes(id) && rogueCard(id).fx.some((e) => e.bad));
  const SPECIAL_OK = {
    shop: () => true,
    training: () => POS.some((p) => rankOfM(p) !== "S"),
    forge: () => upgradeable().length > 0,
    refresh: hasSkills,
    purifier: () => dirtyCurses().length > 0,
    gamble: () => true,
    chaos: () => hasSkills() || run.training.some((id) => !rogueCard(id).ult),
    dojo: () => hasSkills() && POS.some((p) => run.team[p].skills.length < ROGUE.maxSkills),
    chest: () => true,
    scout: () => true,
    spring: () => run.lives < ROGUE.maxLives,
  };
  function genSpecial(force = null) {
    const types = Object.keys(ROGUE.specials).filter((t) => SPECIAL_OK[t]() && t !== run.lastSpecial);
    const type = force || rnd(types.length ? types : ["shop"]);
    run.lastSpecial = type;
    const sp = { type };
    if (type === "shop") { sp.offers = rollCards(false, 4); sp.sold = []; }
    if (type === "scout") {
      const avg = Math.round(POS.reduce((a, p) => a + rankIdx(rankOfM(p)), 0) / 6);
      const want = RO[Math.min(4, avg + 1)], mine = POS.map((p) => run.team[p].id);
      let pool = CREATURES.filter((c) => c.rank === want && !mine.includes(c.id)).map((c) => c.id);
      if (pool.length < 3) pool = CREATURES.filter((c) => Math.abs(rankIdx(c.rank) - rankIdx(want)) <= 1 && !mine.includes(c.id)).map((c) => c.id);
      sp.offers = []; while (sp.offers.length < 3 && pool.length) sp.offers.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return sp;
  }
  function leaveSpecial() { run.special = null; run.notice = ""; nextWave(); }
  function pay(n) {
    if ((run.coins || 0) < n) { toast(`Not enough Coins (you have ${run.coins || 0}).`); Sound.play("shank"); return false; }
    run.coins -= n;
    return true;
  }
  const coinTag = (n) => `<span class="rg-price${(run.coins || 0) < n ? " poor" : ""}">${ico("coin")} ${n}</span>`;
  const leaveBtn = { label: "Leave ▸", primary: true, fn: leaveSpecial };
  // a random skill of this rank that this Star can hold (not one it has)
  function randomSkill(rank, id, have) {
    const c = byId(id);
    const ok = ROGUE.skills.filter((k) => k.rank === rank && !(k.needNot && c.classes.includes(k.needNot)) && !have.includes(k.id) && !have.some((h) => rogueCard(h).family && rogueCard(h).family === k.family));
    return ok.length ? rnd(ok).id : null;
  }

  function showSpecial() {
    const sp = run.special;
    if (!sp) return;
    const info = ROGUE.specials[sp.type];
    const title = `${ico(info.icon)} ${escapeHtml(info.name)}`;
    const sub = `${escapeHtml(info.text)} · You have <b>${ico("coin")} ${run.coins || 0}</b> Coins.`;
    const body = $("rmBody");
    const starsOf = (cls = () => "") => `<div class="rm-stars">${POS.map((p) => memberCard(p, cls(p))).join("")}</div>`;
    const wire = (fn) => body.querySelectorAll(".rg-star").forEach((el) => {
      const p = +el.dataset.pos;
      attachTooltip(el, () => memberView(p));
      if (!el.classList.contains("off")) el.addEventListener("click", () => fn(p));
    });
    const again = () => { save(); render(); };

    if (sp.type === "shop") {
      showModal(title, sub, `<div class="rm-cards shop">${sp.offers.map((id, i) => `<div class="rg-shop-item">${cardHTML(id, sp.sold.includes(i) ? "off sold" : "")}${sp.sold.includes(i) ? '<span class="rg-price">Sold</span>' : coinTag(ROGUE.cardPrice[rogueCard(id).rank])}</div>`).join("")}</div>`,
        [{ label: `${ico("refresh")} New stock (${ico("coin")} ${ROGUE.shopReroll})`, fn: () => { if (pay(ROGUE.shopReroll)) { sp.offers = rollCards(false, 4); sp.sold = []; again(); } } }, leaveBtn]);
      body.querySelectorAll(".rg-card").forEach((el, i) => {
        if (sp.sold.includes(i)) return;
        const id = sp.offers[i], k = rogueCard(id), price = ROGUE.cardPrice[k.rank];
        el.addEventListener("click", () => {
          if ((run.coins || 0) < price) { pay(price); return; }
          if (k.kind === "item" && !k.instant && run.bag.length >= ROGUE.bagSize) { toast("Your bag is full."); return; }
          const done = () => { run.coins -= price; sp.sold.push(i); again(); };
          if (k.kind === "skill") chooseStar(id, done); else takeCard(id, null, done);
        });
      });
    } else if (sp.type === "training") {
      showModal(title, sub + " Pick a Star to train.", `<div class="rm-stars">${POS.map((p) => {
        const r = rankOfM(p), to = nextRank(r);
        return `<div class="rg-shop-item">${memberCard(p, r === "S" ? "off" : "")}${r === "S" ? '<span class="muted small">Max rank</span>'
          : `<span class="small">${r} → ${to} (+${ROGUE.rankUpStats[to]} stats) ${coinTag(ROGUE.rankUpPrice[to])}</span>`}</div>`;
      }).join("")}</div>`, [leaveBtn]);
      wire((p) => {
        const m = run.team[p], to = nextRank(rankOfM(p));
        if (!pay(ROGUE.rankUpPrice[to])) return;
        m.rank = to; m.boost = (m.boost || 0) + ROGUE.rankUpStats[to];
        Sound.play("ult"); toast(`${byId(m.id).name} trained up to rank ${to}! (+${ROGUE.rankUpStats[to]} to every stat)`);
        again();
      });
    } else if (sp.type === "forge") {
      const ups = upgradeable();
      showModal(title, sub, ups.length ? `<div class="rg-list">${ups.map((u, i) => `<button class="rg-row" data-i="${i}">${chip(u.id)} → ${chip(u.up.id)} <span class="muted small">on ${escapeHtml(byId(run.team[u.p].id).name)}</span> ${coinTag(ROGUE.cardPrice[u.up.rank])}</button>`).join("")}</div>`
        : '<p class="muted">Nothing left to upgrade.</p>', [leaveBtn]);
      body.querySelectorAll(".rg-row").forEach((el) => el.addEventListener("click", () => {
        const u = ups[+el.dataset.i];
        if (!pay(ROGUE.cardPrice[u.up.rank])) return;
        run.team[u.p].skills[u.i] = u.up.id;
        Sound.play("ult"); toast(`Upgraded to ${u.up.name} (${u.up.rank})!`);
        again();
      }));
    } else if (sp.type === "refresh") {
      showModal(title, sub + " Click a skill to remove it.", `<div class="rg-list">${POS.filter((p) => run.team[p].skills.length).map((p) => `<div class="rg-row static"><b>${escapeHtml(byId(run.team[p].id).name)}:</b> ${run.team[p].skills.map((id, i) => `<button class="rg-x" data-p="${p}" data-i="${i}">${chip(id)} ✕</button>`).join("")}</div>`).join("") || '<p class="muted">No skills left.</p>'}</div>`, [leaveBtn]);
      body.querySelectorAll(".rg-x").forEach((el) => el.addEventListener("click", () => {
        const m = run.team[+el.dataset.p], id = m.skills.splice(+el.dataset.i, 1)[0];
        Sound.play("swing"); toast(`Removed ${rogueCard(id).name}.`); again();
      }));
    } else if (sp.type === "purifier") {
      const list = dirtyCurses();
      showModal(title, sub, sp.used ? '<p>The water has gone still. One curse per visit.</p>' : `<div class="rg-list">${list.map((id) => `<button class="rg-row" data-id="${id}">${chip(id)} <span class="small">${escapeHtml(rogueCard(id).text)}</span></button>`).join("")}</div>`, [leaveBtn]);
      body.querySelectorAll(".rg-row").forEach((el) => el.addEventListener("click", () => {
        run.purified = [...(run.purified || []), el.dataset.id]; sp.used = true;
        Sound.play("ult"); toast(`${rogueCard(el.dataset.id).name} purified: no more drawback!`); again();
      }));
    } else if (sp.type === "gamble") {
      if (sp.result) {
        showModal(title, "The dice have spoken!", `<div class="rm-stars offers">${memberCard(sp.result.pos)}</div><p>${escapeHtml(sp.result.text)}</p>`, [leaveBtn]);
        return;
      }
      showModal(title, sub + " Pick a Star to gamble away. Free, once per visit.", starsOf(), [leaveBtn]);
      wire((p) => {
        const old = run.team[p], oldName = byId(old.id).name;
        const pool = CREATURES.filter((c) => c.id !== old.id);
        const nu = rnd(pool), skills = [];
        old.skills.forEach((id) => { const k = randomSkill(rogueCard(id).rank, nu.id, skills); if (k) skills.push(k); });
        run.team[p] = { id: nu.id, skills };
        sp.result = { pos: p, text: `${oldName} was traded for ${nu.name} (rank ${nu.rank})${skills.length ? ` with ${skills.length} random skill${skills.length > 1 ? "s" : ""}` : ""}!` };
        Sound.play(rankIdx(nu.rank) >= 3 ? "ult" : "ability"); again();
      });
    } else if (sp.type === "chaos") {
      if (sp.used) { showModal(title, "The shrine falls silent.", '<p>Your whole team has been rerolled. Good luck!</p>', [leaveBtn]); return; }
      showModal(title, sub, `<p>Every Skill on every Star, and every Training card (except Playbooks), becomes a random card of the same rank. Curses and items stay.</p>`,
        [{ label: `${ico("chaos")} Reroll everything`, fn: () => {
          POS.forEach((p) => { const m = run.team[p], out = []; m.skills.forEach((id) => { const k = randomSkill(rogueCard(id).rank, m.id, out); out.push(k || id); }); m.skills = out; });
          run.training = run.training.map((id) => {
            const k = rogueCard(id);
            if (k.ult) return id;
            const opts = ROGUE.training.filter((t) => t.rank === k.rank && !t.ult && t.id !== id);
            return opts.length ? rnd(opts).id : id;
          });
          sp.used = true; Sound.play("ult"); again();
        } }, leaveBtn]);
    } else if (sp.type === "dojo") {
      if (sp.moving) {
        const m = run.team[sp.moving.p], id = m.skills[sp.moving.i], k = rogueCard(id);
        showModal(title, `Move ${escapeHtml(k.name)} to which Star?`, starsOf((p) => (p !== sp.moving.p && canTake(p, k) ? "" : "off")),
          [{ label: "◂ Back", fn: () => { sp.moving = null; again(); } }]);
        wire((p) => { m.skills.splice(sp.moving.i, 1); run.team[p].skills.push(id); sp.moving = null; Sound.play("ability"); toast(`${k.name} moved to ${byId(run.team[p].id).name}.`); again(); });
        return;
      }
      showModal(title, sub + " Click a skill to move it.", `<div class="rg-list">${POS.filter((p) => run.team[p].skills.length).map((p) => `<div class="rg-row static"><b>${escapeHtml(byId(run.team[p].id).name)}:</b> ${run.team[p].skills.map((id, i) => `<button class="rg-x" data-p="${p}" data-i="${i}">${chip(id)} ➜</button>`).join("")}</div>`).join("")}</div>`, [leaveBtn]);
      body.querySelectorAll(".rg-x").forEach((el) => el.addEventListener("click", () => { sp.moving = { p: +el.dataset.p, i: +el.dataset.i }; again(); }));
    } else if (sp.type === "chest") {
      if (!sp.card) {
        showModal(title, sub, '<div class="rg-sp-big">${ico("gift", "huge")}</div>', [{ label: "Open it!", primary: true, fn: () => {
          const cursed = Math.random() < 0.25 && ROGUE.curses.some(allowed);
          sp.card = cursed ? rnd(ROGUE.curses.filter(allowed)).id : rollCards(false, 1, ["skill", "training", "item"])[0];
          Sound.play(cursed ? "shank" : "perfect"); again();
        } }, leaveBtn]);
        return;
      }
      const k = rogueCard(sp.card), cursed = k.kind === "curse";
      if (sp.taken) { showModal(title, "The chest is empty.", cardHTML(sp.card, "off"), [leaveBtn]); return; }
      const take = () => { const done = () => { sp.taken = true; again(); }; if (k.kind === "skill") chooseStar(sp.card, done); else takeCard(sp.card, null, done); };
      showModal(title, cursed ? "Oh no, it's cursed! It sticks to your team." : "Look what was inside!", `<div class="rm-cards one">${cardHTML(sp.card)}</div>`,
        cursed ? [{ label: "Take it (you have to)", primary: true, fn: take }]
          : [{ label: "Take it", primary: true, fn: () => { if (k.kind === "item" && !k.instant && run.bag.length >= ROGUE.bagSize) { toast("Your bag is full."); return; } take(); } }, { label: "Leave it", fn: leaveSpecial }]);
    } else if (sp.type === "scout") {
      showModal(title, sub + " Pick a Star to buy; you'll trade one of yours for it.", `<div class="rm-stars offers">${sp.offers.map((id) => `<div class="rg-shop-item">${starCard(id, null, (sp.bought ? "off" : "") + " offer")}${coinTag(ROGUE.starPrice[byId(id).rank])}</div>`).join("")}</div>`, [leaveBtn]);
      body.querySelectorAll(".rg-star").forEach((el, i) => {
        const id = sp.offers[i];
        attachTooltip(el, () => byId(id));
        if (sp.bought) return;
        el.addEventListener("click", () => {
          const price = ROGUE.starPrice[byId(id).rank];
          if ((run.coins || 0) < price) { pay(price); return; }
          chooseSwap(id, () => { run.coins -= price; sp.bought = true; again(); });
        });
      });
    } else if (sp.type === "spring") {
      showModal(title, sub, `<div class="rg-sp-big">${ico("fountain", "huge")}</div><p>Lives: ${hearts()}</p>`, [
        { label: `Drink (${ico("coin")} ${ROGUE.springPrice} for +1 life)`, disabled: sp.used || run.lives >= ROGUE.maxLives, fn: () => {
          if (!pay(ROGUE.springPrice)) return;
          run.lives = Math.min(ROGUE.maxLives, run.lives + 1); sp.used = true; Sound.play("ult"); toast("+1 life!"); again();
        } }, leaveBtn]);
    }
  }

  // ---------------- the item bag (in a match) ----------------
  function updateBag() {
    const b = $("bagBtn");
    const on = M && M.mode === "rogue" && run;
    b.classList.toggle("hidden", !on);
    if (!on) { $("bagPop").classList.add("hidden"); return; }
    b.innerHTML = `${ico("bag")} Bag (${run.bag.length})`;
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
    _gen: { genOpponent, cpuLoadout, rollCards, starters, genSpecial },
    _set: (r) => { run = r; },
  };
})();

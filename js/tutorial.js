// =====================================================================
//  VolleyStars first-time tutorial.
//  Runs once, on a brand-new save: name your team, play the first Story
//  battle with tips, recruit, then a quick look at Online and the Shop.
//  While it runs, only the things it points at can be clicked.
//  Once finished it never comes back (not even when replaying battle 1).
// =====================================================================

const Tutorial = (() => {
  const KEY = "volleystars-tutorial";
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return "done"; } };
  const set = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };

  let active = false, steps = [], idx = 0, allow = [], ui = null, timer = null, shownKey = "";
  let seen = new Set();            // match lessons already explained in full
  const visible = (id) => { const el = $(id); return !!el && !el.classList.contains("hidden"); };
  const onScreen = (id) => visible(id) && !document.querySelector(".overlay:not(.hidden)");

  // ---------- the pieces on screen ----------
  function build() {
    ui = {
      dim: document.createElement("div"),
      hole: document.createElement("div"),
      bubble: document.createElement("div"),
    };
    ui.dim.className = "tut-dim";
    ui.hole.className = "tut-hole";
    ui.bubble.className = "tut-bubble";
    document.body.append(ui.dim, ui.hole, ui.bubble);
  }
  function teardown() {
    if (!ui) return;
    Object.values(ui).forEach((el) => el.remove());
    ui = null;
  }

  // ---------- only let the allowed things be clicked ----------
  const BLOCK = ["pointerdown", "mousedown", "mouseup", "click", "dblclick", "touchstart", "touchend", "contextmenu"];
  function allowed(t) {
    if (!(t instanceof Element)) return false;
    if (ui && ui.bubble.contains(t)) return true;
    if (t.closest("#fsBtn")) return true; // fullscreen always works
    if (t.closest("#dialogue")) return true; // story scenes are clicked through
    return allow.some((sel) => t.closest(sel));
  }
  function guard(e) {
    if (!active || allowed(e.target)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  }
  BLOCK.forEach((ev) => window.addEventListener(ev, guard, { capture: true, passive: false }));

  // ---------- drawing a step ----------
  function show(view) {
    if (!view) {
      allow = [];
      ui.bubble.classList.add("hidden");
      ui.hole.classList.add("hidden");
      ui.dim.classList.add("hidden");
      shownKey = "";
      return;
    }
    allow = view.allow || [];
    const key = view.key + "|" + view.text;
    if (key !== shownKey) {
      shownKey = key;
      ui.bubble.innerHTML = `<div class="tut-text">${view.text}</div>` +
        (view.buttons ? `<div class="tut-btns">${view.buttons.map((b, i) =>
          `<button class="btn ${b.secondary ? "secondary" : "primary"} tut-btn" data-i="${i}">${b.label}</button>`).join("")}</div>` : "");
      ui.bubble.querySelectorAll(".tut-btn").forEach((btn) => btn.addEventListener("click", () => {
        Sound.play("click");
        view.buttons[+btn.dataset.i].go();
      }));
      ui.bubble.classList.remove("tut-pop");
      void ui.bubble.offsetWidth;
      ui.bubble.classList.add("tut-pop");
    }
    ui.bubble.classList.remove("hidden");
    ui.bubble.classList.toggle("wide", !!view.wide);
    // spotlight
    const target = view.target && [...document.querySelectorAll(view.target)].find((el) => el.offsetParent !== null);
    ui.dim.classList.toggle("hidden", !view.dim || !!target);
    if (view.dim && target) {
      const r = target.getBoundingClientRect(), pad = view.pad ?? 8;
      Object.assign(ui.hole.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + 2 * pad + "px", height: r.height + 2 * pad + "px" });
      ui.hole.classList.remove("hidden");
    } else ui.hole.classList.add("hidden");
    place(view.place || "auto", target);
  }
  function place(where, target) {
    const b = ui.bubble, vw = window.innerWidth, vh = window.innerHeight;
    const bw = b.offsetWidth, bh = b.offsetHeight, gap = 18;
    let x = (vw - bw) / 2, y = (vh - bh) / 2;
    if (where === "top") y = 10;
    else if (where === "bottom") y = vh - bh - 10;
    else if (where === "auto" && target) {
      const r = target.getBoundingClientRect();
      x = r.left + r.width / 2 - bw / 2;
      if (r.bottom + gap + bh < vh) y = r.bottom + gap;
      else if (r.top - gap - bh > 0) y = r.top - gap - bh;
      else { // no room above or below: beside it
        y = Math.min(vh - bh - 10, Math.max(10, r.top + r.height / 2 - bh / 2));
        x = r.right + gap + bw < vw ? r.right + gap : r.left - gap - bw;
      }
    }
    b.style.left = Math.max(10, Math.min(vw - bw - 10, x)) + "px";
    b.style.top = Math.max(10, Math.min(vh - bh - 10, y)) + "px";
  }

  // ---------- running the steps ----------
  function tick() {
    if (!active) return;
    if (typeof Dialogue !== "undefined" && Dialogue.active()) { show(null); return; } // a story scene is playing
    // skip over steps that are already done
    while (idx < steps.length && steps[idx].done && steps[idx].done()) idx++;
    if (idx >= steps.length) { finish(); return; }
    const s = steps[idx];
    const view = s.view ? s.view() : s.ready && !s.ready() ? null : s;
    show(view);
  }
  const next = () => { idx++; tick(); };

  function start() {
    if (active) return;
    active = true;
    set("started");
    seen = new Set(); firstOn = {}; extrasOn = new Map();
    shownKey = "";
    timingRun = serveRun = 0; wasTiming = wasServe = false;
    build();
    steps = makeSteps();
    idx = 0;
    showScreen("menu");
    timer = setInterval(tick, 120);
    tick();
  }
  function finish() {
    active = false;
    set("done");
    clearInterval(timer);
    teardown();
    allow = [];
  }

  // ---------- the match coach ----------
  // Each decision on screen gets an id; a lesson's full text stays up for the whole decision
  // it was first shown on, then later ones get the short reminder.
  let firstOn = {};                // lesson key -> decision id it was explained on
  let extrasOn = new Map();        // decision id -> extra notes shown with it
  let timingRun = 0, serveRun = 0, wasTiming = false, wasServe = false;
  function matchView() {
    if (!M || M.mode !== "story") return null;
    const tv = visible("timing"), sv = visible("servePick");
    if (tv && !wasTiming) timingRun++;
    if (sv && !wasServe) serveRun++;
    wasTiming = tv; wasServe = sv;
    const p = M.pending;
    const id = tv ? "t" + timingRun : sv ? "s" + serveRun : p;
    if (!id) return null;
    if (!extrasOn.has(id)) {
      const ex = [];
      if (M.score.player + M.score.cpu > 0 && !seen.has("momentum")) {
        seen.add("momentum");
        ex.push(`The bar at the top is <b>momentum</b>. Good plays push it your way and make your spikes stronger.
          Faded Stars are <b>winded</b> from a big spike and hit weaker for a bit.`);
      }
      if (p && !tv && !sv && document.querySelector(".abil-btn") && !seen.has("ability")) {
        seen.add("ability");
        ex.push(`A Star's glowing <b>ability button</b> means its special move is ready. Click it before your move to use it
          (hover any Star to read what it does).`);
      }
      extrasOn.set(id, ex);
    }
    const extra = extrasOn.get(id);
    const lesson = (key, full, short, allowList, opts = {}) => {
      if (!(key in firstOn)) firstOn[key] = id;
      const first = firstOn[key] === id;
      return { key: "m-" + key, text: (first ? full : short) + extra.map((t) => `<p class="tut-extra">${t}</p>`).join(""),
        allow: allowList(first), place: opts.place || "bottom", wide: first || extra.length > 0 };
    };
    const free = ["#sfxBtn", "#musicBtn"];
    const a = document.querySelector(".abil-btn") ? [".abil-btn"] : [];

    if (tv) {
      return lesson("timing",
        `<b>Timing!</b> Click, tap or press <b>Space</b> when the marker is on the <b>gold</b>. Gold is perfect (it never goes out), green is good.`,
        `Hit the <b>gold</b>!`, () => ["#court", ...free], { place: "top" });
    }
    if (sv) {
      return lesson("serveType",
        `<b>Your serve!</b> A <b>Float</b> serve always goes in but is easy to receive. A <b>Hard</b> serve is powerful but uses the timing bar, and can go out.`,
        `Pick a serve.`, () => ["#serveFloat", "#serveHard", ...free]);
    }
    if (p.blockChoice) {
      return lesson("block",
        `<b>They're about to spike!</b> Click one of your glowing <b>front-row</b> Stars to jump up and block it, or press <b>No block</b> so everyone digs better.`,
        `Pick a blocker, or <b>No block</b>.`, () => [".crt.pick-block", "#noBlock", ...free]);
    }
    if (p.serve) {
      return lesson("serveTarget",
        `Now pick who to serve at. Opponents glowing <b class="tut-red">brighter red</b> are more likely to fumble it.`,
        `Pick who to serve at.`, () => [".crt.pick-opp", ...a, ...free]);
    }
    if (p.canSpike && !M.freeOn) {
      return lesson("spike",
        `<b>Spike it!</b> Click an opponent to aim at. <b class="tut-red">Brighter red</b> means a better chance to score.
          Hover a target first to see which blockers are in the way.`,
        `Aim your spike!`, (first) => [".crt.pick-opp", ...(first ? [] : ["#freeToggle"]), ...a, ...free]);
    }
    if (p.canSpike || p.touch >= 3) {
      return lesson("free",
        `This is your last touch, so send it over: click an opponent to send them a <b>free ball</b>.`,
        `Send it over.`, () => [".crt.pick-opp", "#freeToggle", ...a, ...free]);
    }
    if (p.touch === 1) {
      return lesson("bump",
        `The ball's on your side! The Star with the <b>gold ring</b> has it. You get <b>3 touches</b>: pass, set, spike.
          First <b>pass</b> to a teammate. The <b class="tut-green">brightest green</b> ones are setters, who pass best.`,
        `Pass to a teammate.`, (first) => [".crt.pick-mate", ...(first ? [] : [".crt.pick-opp"]), ...a, ...free]);
    }
    return lesson("set",
      `Now <b>set</b> it up for a hitter. The <b class="tut-green">brightest green</b> Stars are spikers ready to hit.
        Spikers in the <b>front row</b> (next to the net) hit hardest. Faintly glowing Stars can spike too, just weaker.`,
      `Set up a spiker.`, (first) => [".crt.pick-mate", ...(first ? [] : [".crt.pick-opp"]), ...a, ...free]);
  }

  // ---------- the script ----------
  function makeSteps() {
    let recruited = false, wonFirst = false;
    return [
      { key: "welcome", dim: true, place: "center", wide: true,
        text: `<h2>Welcome to VolleyStars! ${ico("ball")}</h2>Turn-based volleyball with creatures called <b>Stars</b>.
          <p>Do you already know how to play? If not, a quick tutorial will set up your team and teach you
          during your first match. It only takes a few minutes.</p>`,
        buttons: [
          { label: "I know how to play (skip)", secondary: true, go: () => finish() },
          { label: "Teach me!", go: () => next() },
        ] },

      { key: "cust", dim: true, target: "#menuCustomize", allow: ["#menuCustomize"],
        text: `First, let's make the team yours. Click <b>Customize</b>.`,
        done: () => !visible("menu") },
      { key: "locker", dim: true, target: "#goLocker", allow: ["#goLocker"],
        ready: () => visible("customize"),
        text: `Open the <b>Locker Room</b>.`,
        done: () => visible("locker") },
      { key: "coach", dim: true, target: ".coach-section", allow: [".coach-section"], pad: 6,
        ready: () => visible("locker"),
        text: `First, who are <b>you</b>? Type in <b>your name</b> and pick your look. You're the new coach!`,
        buttons: [{ label: "Next", go: () => next() }] },
      { key: "name", dim: true, target: ".team-section", allow: [".team-section"], pad: 6,
        ready: () => visible("locker"),
        text: `Now your <b>team</b>. Give it a <b>name</b>, a <b>color</b> and a <b>logo</b>. Other coaches will see them, and your shirt matches the color!`,
        buttons: [{ label: "Done ✓", go: () => { showScreen("menu"); next(); } }] },

      { key: "story", dim: true, target: "#menuStory", allow: ["#menuStory"],
        ready: () => visible("menu"),
        text: `Looking good, <b>${"{team}"}</b>! Now click <b>Story</b> to start your journey.`,
        done: () => visible("story") },
      { key: "collection", dim: true, target: ".collection-panel", ready: () => visible("story"),
        text: `These are <b>your Stars</b>. In Story you can only field Stars you own. You'll win more by recruiting them from teams you beat.`,
        buttons: [{ label: "Next", go: () => next() }] },
      { key: "battle1", dim: true, target: "#battleGo", allow: ["#battleGo", ".stop.open"],
        ready: () => {
          if (visible("story") && !$("battleGo")) { storyPick = null; renderStory(); } // always land on the playable battle
          return visible("story") && !!$("battleGo");
        },
        text: `Story has <b>5 regions</b>, each with a <b>Champion</b> at the end. Beat all five to reach the Grand Cup! Your first battle is ready: click <b>Challenge!</b>`,
        done: () => visible("builder") || visible("match") },

      { key: "grid", dim: true, target: ".court-preview", ready: () => visible("builder"),
        text: `This is your lineup. The <b>front row</b> is next to the net: those Stars block, and they spike harder.
          Whoever stands in spot <b>1</b> serves. To change it, click a Star in the list, then click a spot.`,
        buttons: [{ label: "Next", go: () => next() }],
        done: () => visible("match") },
      { key: "challenge", dim: true, target: "#startMatch", allow: ["#startMatch"], ready: () => visible("builder"),
        text: `Your team's ready. Click <b>Challenge!</b>`,
        done: () => visible("match") },

      // the match itself: tips for each kind of move
      { key: "match", view: () => {
          if (visible("endOverlay")) return null;
          if (!visible("match")) return null;
          return matchView();
        },
        done: () => visible("endOverlay") },

      // after the match: lost → try again; won → recruit
      { key: "after", view: () => {
          if (Story.progress(0) >= 1) { wonFirst = true; return null; }
          if (visible("endOverlay")) {
            return { key: "lost", dim: true, target: "#playAgain", allow: ["#playAgain"],
              text: `So close! Every match is a new chance. Click <b>Try again</b>.` };
          }
          if (visible("builder")) {
            return { key: "retry", dim: true, target: "#startMatch", allow: ["#startMatch"], text: `Click <b>Challenge!</b> to go again.` };
          }
          if (visible("match")) return matchView();
          return null;
        },
        done: () => Story.progress(0) >= 1 },
      { key: "won", dim: true, target: "#playAgain", allow: ["#playAgain"], wide: true,
        ready: () => visible("endOverlay"),
        text: `<b>You won!</b> ${ico("party")} You earned <b>Star Tokens</b> (more on those soon).
          Beating a team also lets you <b>recruit</b> one of its Stars. Click <b>Recruit!</b>`,
        done: () => visible("draft") || recruited },
      { key: "draft", dim: true, target: "#draftCards", allow: [".draft-card"], wide: true,
        ready: () => visible("draft"),
        text: `Pick one Star to join you. Hover a card to read its abilities. Every copy you own lets you field one more of that Star,
          and stronger teams later on have rarer Stars to recruit.`,
        done: () => { if (!visible("draft") && visible("story")) recruited = true; return recruited; } },
      { key: "next", dim: true, target: ".collection-panel", ready: () => visible("story"),
        text: `Your new Star is in your collection, and <b>Battle 2</b> is open. You can replay battles any time for more recruits and tokens.`,
        buttons: [{ label: "Next", go: () => next() }] },
      { key: "back", dim: true, target: "#story .back-btn", allow: ["#story .back-btn"], ready: () => visible("story"),
        text: `Two more things to show you. Head back to the <b>Menu</b>.`,
        done: () => visible("menu") },
      { key: "online", dim: true, target: "#menuOnline", ready: () => visible("menu"),
        text: `<b>Online</b>: play a friend! One of you hosts a room and the other types in its 4-letter code.`,
        buttons: [{ label: "Next", go: () => next() }] },
      { key: "shop", dim: true, target: "#menuCustomize", ready: () => visible("menu"),
        text: `<b>Customize</b> has the <b>Shop</b>: spend your Star Tokens on recolors for the Stars you've recruited.
          Story wins pay tokens, and Champions pay triple!`,
        buttons: [{ label: "Next", go: () => next() }] },
      { key: "end", dim: true, place: "center", ready: () => visible("menu"),
        text: `<h2>You're all set! ${ico("star")}</h2>Keep going in Story to recruit more Stars and take down all 5 regions. Have fun!`,
        buttons: [{ label: "Play!", go: () => { finish(); } }] },
    ].map((s) => {
      // live text: put the team's name in
      if (s.text && s.text.includes("{team}")) {
        const tpl = s.text;
        Object.defineProperty(s, "text", { get: () => tpl.replace("{team}", escapeHtml(Story.teamInfo().name)) });
      }
      return s;
    });
  }

  // ---------- first load ----------
  function boot() {
    const st = get();
    if (st === "done") return;
    // players who already have a save never see it; a tutorial cut short restarts if battle 1 isn't won yet
    if ((st === null && !Story.isNew()) || (st === "started" && Story.progress(0) >= 1)) { set("done"); return; }
    start();
  }
  window.addEventListener("resize", () => { shownKey = ""; tick(); });

  return { boot, tick, start, active: () => active };
})();

Tutorial.boot();

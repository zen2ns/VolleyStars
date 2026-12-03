// =====================================================================
//  VolleyStars dialogue: story scenes and in-match coach lines.
//
//  A scene is plain text, one line each (see js/chapters/ for real ones):
//
//    @bg beach                      background (assets/backgrounds/beach.png, or a placeholder)
//    @card Chapter 1 | Sunny Shores big title card
//    @left player happy             put someone on the left (or @right), optional expression
//    @leave right                   take them off (left / right / all)
//    gus(grumpy): You're late.      a line: who(expression): text
//    player: Sorry!                 expression can be left out (keeps the last one)
//    > The waves crash.             narration (no speaker)
//    @shake   @flash   @wait 600    effects
//    // a comment
//
//  In text: {coach} = your coach name, {team} = your team name, *word* = bold.
//  Everything here is skippable.
// =====================================================================

const Dialogue = (() => {
  // ---------- placeholder backgrounds (replace with assets/backgrounds/<name>.png) ----------
  const BG = {
    farm:    "linear-gradient(#7fc8f0 0 45%, #a8dcf5 45% 55%, #6fbf5a 55% 75%, #5aa84a 75%)",
    village: "linear-gradient(#8fd0f5 0 50%, #f2d29a 50% 60%, #e0b878 60% 80%, #3fa0d8 80%)",
    beach:   "linear-gradient(#7fd0ff 0 40%, #49a8e8 40% 55%, #2f86c8 55% 62%, #f4dfa0 62% 85%, #e8c97f 85%)",
    sunset:  "linear-gradient(#3a2a6a 0 20%, #8a3a7a 20% 38%, #e8646a 38% 52%, #ffb35a 52% 60%, #2f6aa8 60% 70%, #f0d090 70%)",
    stadium: "linear-gradient(#1a1f3a 0 30%, #2a3060 30% 55%, #c9973f 55% 60%, #d4a860 60%)",
    night:   "linear-gradient(#0a0c20 0 50%, #151a38 50% 70%, #26305a 70%)",
    // Thornwood (fallbacks; the art is in assets/backgrounds)
    forest:  "linear-gradient(#9fd8a0 0 22%, #3f8a4a 22% 50%, #2e6a3a 50% 72%, #7a5a34 72% 78%, #4f8a3a 78%)",
    camp:    "linear-gradient(#a8dcf0 0 30%, #4f9a50 30% 52%, #c8a060 52% 60%, #e8c890 60% 64%, #6aaa4a 64%)",
    grove:   "linear-gradient(#ffe6a0 0 18%, #8acb6a 18% 40%, #3f8a46 40% 66%, #2a5a30 66%)",
    forest_night: "linear-gradient(#0c0a20 0 30%, #1a2238 30% 52%, #142a24 52% 75%, #0e1c18 75%)",
    // Gloom Marsh (fallbacks; the art is in assets/backgrounds)
    marsh:   "linear-gradient(#6a6a86 0 30%, #8a8aa0 30% 45%, #4a5a4a 45% 62%, #3a4a3e 62% 78%, #5a4a3a 78%)",
    marsh_night: "linear-gradient(#0e0a1e 0 35%, #2a2448 35% 48%, #1a2a24 48% 74%, #14201c 74%)",
    festival: "linear-gradient(#2a1a48 0 40%, #f08a2a 40% 44%, #3a2a5a 44% 70%, #e86aa0 70% 74%, #5a3a2a 74%)",
    theater: "linear-gradient(#1a0a14 0 12%, #6a1a2a 12% 70%, #3a2a1a 70% 74%, #2a1a10 74%)",
    // Frostwater Bay (placeholders until the art exists: assets/backgrounds/<name>.png)
    harbor:  "linear-gradient(#bfe0f4 0 30%, #e8f4fc 30% 42%, #8aa8c0 42% 52%, #d8ecf8 52% 80%, #6a7a8a 80%)",
    harbor_night: "linear-gradient(#060a20 0 35%, #141e40 35% 48%, #2a3a5a 48% 56%, #3a4a6a 56% 80%, #1a2234 80%)",
    aquarium: "linear-gradient(#04142a 0 15%, #0a3a6a 15% 70%, #1a5a8a 70% 76%, #0a1a2a 76%)",
    rink:    "linear-gradient(#141a3a 0 30%, #f0c040 30% 32%, #2a3460 32% 58%, #d8f0ff 58% 90%, #a8c8e0 90%)",
    lighthouse: "linear-gradient(#f4b48a 0 20%, #c8a0c0 20% 40%, #8ab0d8 40% 55%, #e8f4ff 55% 78%, #5a6a7a 78%)",
    icebreaker: "linear-gradient(#a8d0ec 0 35%, #e8f4fc 35% 50%, #b82a2a 50% 56%, #6a5a50 56% 80%, #3a3430 80%)",
    black:   "#000",
  };
  const bgCss = (name) => {
    if (!name) return BG.farm;
    if (name.startsWith("#")) return name;
    return `url(assets/backgrounds/${name}.png) center/cover no-repeat, ${BG[name] || BG.farm}`;
  };

  // ---------- text helpers ----------
  const vars = (t) => t
    .replace(/\{coach\}/g, escapeHtml(Story.coach().name))
    .replace(/\{team\}/g, escapeHtml(Story.teamInfo().name));
  const rich = (t) => vars(escapeHtml(t)).replace(/\*([^*]+)\*/g, "<b>$1</b>");
  const nameOf = (id) => vars(castOf(id).name);

  // ---------- portraits ----------
  // The player's shirt (and the girl's hair tie) is painted in this blue palette; it's swapped for
  // shades of the team colour, pixel for pixel. Add more art colours here to recolour them too.
  const SHIRT = [["#5b92df", 0.28], ["#3d6fc4", 0], ["#2f539c", -0.22], ["#243f7a", -0.4], ["#1c2750", -0.62]];
  const shirtCache = {};
  function shirtSwap(src, color, done) {
    const key = src + color;
    if (shirtCache[key]) return done(shirtCache[key]);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
      const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const map = SHIRT.map(([from, t]) => [hex(from), hex(t >= 0 ? mixHex(color, "#ffffff", t) : mixHex(color, "#000000", -t))]);
      for (let i = 0; i < px.length; i += 4) {
        if (!px[i + 3]) continue;
        const hit = map.find(([f]) => Math.abs(f[0] - px[i]) + Math.abs(f[1] - px[i + 1]) + Math.abs(f[2] - px[i + 2]) < 24);
        if (hit) [px[i], px[i + 1], px[i + 2]] = hit[1];
      }
      g.putImageData(d, 0, 0);
      done((shirtCache[key] = c.toDataURL()));
    };
    img.onerror = () => done(null);
    img.src = src;
  }
  const folderOf = (who) => (who === "player" ? "player_" + (Story.coach().look || "boy") : castOf(who).art || who);
  const shirtOf = (who) => (who === "player" ? Story.teamInfo().color : castOf(who).shirt || null);
  const colorOf = (who) => (who === "player" ? Story.teamInfo().color : castOf(who).color);
  const voiceOf = (who) => (who === "player" ? (Story.coach().look === "girl" ? 640 : 470) : castOf(who).voice);

  // Fill a portrait box: the real picture if it exists, else a coloured placeholder
  function portrait(el, who, expr) {
    const c = castOf(who);
    expr = expr || c.exprs[0];
    const asked = expr;
    if (c.alias && c.alias[expr]) expr = c.alias[expr]; // e.g. Gus "grumpy" uses his neutral face
    const tries = [`assets/portraits/${folderOf(who)}/${expr}.png`, `assets/portraits/${folderOf(who)}/${c.exprs[0]}.png`];
    const placeholder = () => {
      el.innerHTML = `<div class="pt-blob" style="--pc:${colorOf(who)}"><b>${escapeHtml(nameOf(who).replace(/^\W+/, "").slice(0, 2))}</b><span>${escapeHtml(expr)}</span></div>`;
    };
    const tryNext = (i) => {
      if (i >= tries.length) return placeholder();
      const show = (src) => { el.innerHTML = `<img class="pt-img" src="${src}" alt="">`; };
      if (shirtOf(who)) shirtSwap(tries[i], shirtOf(who), (url) => (url ? show(url) : tryNext(i + 1)));
      else { const im = new Image(); im.onload = () => show(tries[i]); im.onerror = () => tryNext(i + 1); im.src = tries[i]; }
    };
    el.dataset.who = who; el.dataset.expr = asked;
    el.style.setProperty("--pc", colorOf(who));
    el.classList.add("pt-frame");
    el.classList.toggle("pt-silhouette", !!c.silhouette); // hooded strangers: just a dark outline
    tryNext(0);
  }

  // ---------- parsing ----------
  function parse(text) {
    const out = [];
    text.split("\n").forEach((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith("//")) return;
      if (line.startsWith("@")) {
        const [cmd, ...rest] = line.slice(1).split(/\s+/);
        out.push({ cmd, args: rest, raw: line.slice(cmd.length + 1).trim() });
      } else if (line.startsWith(">")) {
        out.push({ say: null, text: line.slice(1).trim() });
      } else {
        const m = line.match(/^([a-z0-9_]+)(?:\(([a-z0-9_ -]+)\))?\s*:\s*(.*)$/i);
        if (m) out.push({ say: m[1].toLowerCase(), expr: m[2] && m[2].trim(), text: m[3] });
        else out.push({ say: null, text: line });
      }
    });
    return out;
  }

  // ---------- the scene player ----------
  let ui = null, active = false, scene = false, sceneMusic = "cheerful";
  function build() {
    if (ui) return ui;
    const root = document.createElement("div");
    root.id = "dialogue";
    root.className = "dlg hidden";
    root.innerHTML = `<div class="dlg-frame">
      <div class="dlg-bg"></div>
      <div class="dlg-card hidden"><b></b><span></span></div>
      <div class="dlg-stage">
        <div class="dlg-pt left"></div>
        <div class="dlg-pt right"></div>
      </div>
      <div class="dlg-box">
        <div class="dlg-name"></div>
        <div class="dlg-text"></div>
        <div class="dlg-next">▼</div>
      </div>
      <button class="dlg-skip btn secondary tiny">Skip ▸▸</button></div>`;
    document.body.appendChild(root);
    // story scenes are laid out at 1920x1080 and scaled to fit the window (16:9, black bars)
    const fit = () => root.style.setProperty("--dk", Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit(); window.addEventListener("resize", fit);
    ui = {
      root, bg: root.querySelector(".dlg-bg"), card: root.querySelector(".dlg-card"),
      left: root.querySelector(".dlg-pt.left"), right: root.querySelector(".dlg-pt.right"),
      box: root.querySelector(".dlg-box"), name: root.querySelector(".dlg-name"), text: root.querySelector(".dlg-text"),
      next: root.querySelector(".dlg-next"), skip: root.querySelector(".dlg-skip"),
    };
    return ui;
  }

  // opts.overlay: a quick line over the match (no background, just a dim)
  function play(script, opts = {}) {
    const steps = typeof script === "string" ? parse(script) : script;
    if (!steps || !steps.length) return Promise.resolve();
    build();
    return new Promise((resolve) => {
      active = true;
      const U = ui;
      U.root.classList.remove("hidden");
      U.root.classList.remove("out");
      U.root.classList.toggle("overlay", !!opts.overlay);
      scene = !opts.overlay;
      // scene music: an  @music  line before the first spoken line sets it, otherwise the cheerful theme
      const firstLine = steps.findIndex((s) => !s.cmd);
      const lead = steps.slice(0, firstLine < 0 ? steps.length : firstLine).find((s) => s.cmd === "music");
      sceneMusic = (lead && lead.args[0]) || opts.music || "cheerful";
      if (scene && typeof updateMusic === "function") updateMusic(); // story scenes: story music
      U.bg.style.background = opts.overlay ? "#0009" : bgCss("farm");
      U.left.innerHTML = U.right.innerHTML = "";
      U.left.dataset.who = U.right.dataset.who = "";
      U.left.className = "dlg-pt left"; U.right.className = "dlg-pt right";
      U.card.classList.add("hidden");
      U.box.classList.add("hidden");
      let i = -1, typing = null, waitTimer = null, done = false;
      const exprNow = {};

      const finish = () => {
        if (done) return;
        done = true; active = false;
        if (scene) { scene = false; if (typeof updateMusic === "function") updateMusic(); }
        clearInterval(typing); clearTimeout(waitTimer);
        U.root.classList.add("out");
        setTimeout(() => { U.root.classList.add("hidden"); U.root.classList.remove("out"); }, 180);
        document.removeEventListener("keydown", onKey, true);
        resolve();
      };
      const slotOf = (who) => (U.left.dataset.who === who ? U.left : U.right.dataset.who === who ? U.right : null);
      const place = (side, who, expr) => {
        const el = side === "left" ? U.left : U.right;
        const other = side === "left" ? U.right : U.left;
        if (other.dataset.who === who) { other.innerHTML = ""; other.dataset.who = ""; other.classList.remove("on"); }
        if (expr) exprNow[who] = expr;
        if (el.dataset.who !== who || el.dataset.expr !== (exprNow[who] || castOf(who).exprs[0])) portrait(el, who, exprNow[who]);
        el.classList.add("in");
      };
      const typeOut = (html, voice) => {
        clearInterval(typing);
        // reveal character by character (tags and &codes; appear whole, so nothing flickers)
        const parts = html.split(/(<[^>]+>|&[#a-z0-9]+;)/i);
        let shown = "", pi = 0, ci = 0, n = 0;
        U.text.innerHTML = "";
        U.next.classList.add("hidden");
        typing = setInterval(() => {
          while (pi < parts.length && (parts[pi].startsWith("<") || ci >= parts[pi].length)) {
            if (parts[pi].startsWith("<")) shown += parts[pi];
            pi++; ci = 0;
          }
          if (pi >= parts.length) { clearInterval(typing); typing = null; U.next.classList.remove("hidden"); return; }
          const whole = parts[pi].startsWith("&") && parts[pi].endsWith(";");
          const ch = whole ? parts[pi] : parts[pi][ci];
          ci = whole ? parts[pi].length : ci + 1;
          shown += ch;
          U.text.innerHTML = shown;
          if (voice && /[a-z0-9]/i.test(ch) && n++ % 2 === 0) Sound.blip(voice);
        }, 24);
        U._full = html;
      };

      const step = () => {
        clearTimeout(waitTimer);
        if (done) return;
        i++;
        if (i >= steps.length) return finish();
        const s = steps[i];
        if (s.cmd) {
          const a = s.args;
          switch (s.cmd) {
            case "bg": U.bg.style.background = bgCss(a[0]); break;
            case "left": case "right": place(s.cmd, a[0].toLowerCase(), a[1]); break;
            case "leave": {
              const sides = a[0] === "all" || !a[0] ? ["left", "right"] : [a[0]];
              sides.forEach((sd) => { const el = sd === "left" ? U.left : U.right; el.innerHTML = ""; el.dataset.who = ""; el.classList.remove("on", "in"); });
              break;
            }
            case "shake": U.root.classList.remove("shake"); void U.root.offsetWidth; U.root.classList.add("shake"); Sound.play("block"); break;
            case "flash": U.root.classList.remove("dlg-flash"); void U.root.offsetWidth; U.root.classList.add("dlg-flash"); break;
            case "sfx": Sound.play(a[0]); break;
            case "music": sceneMusic = a[0] || "cheerful"; if (typeof updateMusic === "function") updateMusic(); break;
            case "wait": U.box.classList.add("hidden"); waitTimer = setTimeout(step, Number(a[0]) || 500); return;
            case "card": {
              const [title, sub] = s.raw.split("|").map((t) => t.trim());
              U.box.classList.add("hidden");
              U.card.querySelector("b").innerHTML = rich(title || "");
              U.card.querySelector("span").innerHTML = rich(sub || "");
              U.card.classList.remove("hidden");
              Sound.play("ult");
              U._card = true;
              return; // waits for a click
            }
          }
          return step();
        }
        U.card.classList.add("hidden"); U._card = false;
        // a spoken line
        U.box.classList.remove("hidden");
        if (s.say) {
          if (s.expr) exprNow[s.say] = s.expr;
          let el = slotOf(s.say);
          if (!el) { place(castOf(s.say).side || "right", s.say, s.expr); el = slotOf(s.say); }
          else if (s.expr && el.dataset.expr !== s.expr) portrait(el, s.say, s.expr);
          [U.left, U.right].forEach((p) => p.classList.toggle("on", p === el));
          [U.left, U.right].forEach((p) => p.classList.toggle("dim", p !== el && !!p.dataset.who));
          const c = castOf(s.say);
          U.name.innerHTML = `${escapeHtml(nameOf(s.say))}${c.title && s.say !== "player" ? `<small>${escapeHtml(vars(c.title))}</small>` : ""}`;
          U.name.style.setProperty("--nc", colorOf(s.say));
          U.name.classList.remove("hidden");
          U.box.classList.toggle("from-right", el === U.right);
          typeOut(rich(s.text), voiceOf(s.say));
        } else {
          [U.left, U.right].forEach((p) => { p.classList.remove("on"); p.classList.toggle("dim", !!p.dataset.who); });
          U.name.classList.add("hidden");
          U.box.classList.remove("from-right");
          typeOut(`<i>${rich(s.text)}</i>`, null);
        }
      };

      const advance = () => {
        if (done) return;
        if (typing) { clearInterval(typing); typing = null; U.text.innerHTML = U._full; U.next.classList.remove("hidden"); return; }
        Sound.play("click");
        step();
      };
      const onKey = (e) => {
        if (!active) return;
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); advance(); }
        else if (e.key === "Escape") { e.preventDefault(); finish(); }
      };
      U.root.onclick = (e) => { if (e.target.closest(".dlg-skip")) return; advance(); };
      U.skip.onclick = (e) => { e.stopPropagation(); Sound.play("click"); finish(); };
      document.addEventListener("keydown", onKey, true);
      step();
    });
  }

  // ---------- in-match lines ----------
  let barkEl = null, barkTimer = null;
  function bark(who, text, { expr = null, ms = 3600 } = {}) {
    if (!barkEl) {
      barkEl = document.createElement("div");
      barkEl.className = "bark hidden";
      barkEl.innerHTML = `<div class="bark-pt"></div><div class="bark-body"><b></b><span></span></div>`;
      document.body.appendChild(barkEl);
    }
    portrait(barkEl.querySelector(".bark-pt"), who, expr);
    barkEl.querySelector("b").textContent = nameOf(who);
    barkEl.querySelector("b").style.color = mixHex(colorOf(who), "#ffffff", 0.35);
    barkEl.querySelector("span").innerHTML = rich(text);
    barkEl.classList.add("hidden");
    barkEl.classList.toggle("top", typeof Tutorial !== "undefined" && Tutorial.active()); // keep clear of tutorial tips
    void barkEl.offsetWidth;
    barkEl.classList.remove("hidden");
    placeBark();
    const v = voiceOf(who);
    for (let k = 0; k < Math.min(6, text.length / 4); k++) setTimeout(() => Sound.blip(v), k * 55);
    clearTimeout(barkTimer);
    barkTimer = setTimeout(() => barkEl.classList.add("hidden"), ms);
  }
  // Lines sit at the court's top-right: beside the court when there's room on the right,
  // otherwise tucked inside its top-right corner (clicks pass through). Falls back to the
  // bottom-right corner of the screen when no court is showing.
  function placeBark() {
    if (!barkEl || barkEl.classList.contains("hidden")) return;
    const court = document.getElementById("court");
    const r = court && court.offsetParent ? court.getBoundingClientRect() : null;
    const st = barkEl.style;
    barkEl.classList.remove("beside", "inside");
    st.left = st.top = st.right = st.maxWidth = st.width = "";
    if (!r || !r.width) return;
    const vw = document.documentElement.clientWidth;
    const room = vw - r.right - 24;
    if (room >= 230) {
      barkEl.classList.add("beside");
      const w = Math.min(room, 440);
      st.width = w + "px"; st.left = (r.right + 12) + "px"; st.top = Math.max(8, r.top) + "px";
    } else {
      barkEl.classList.add("inside");
      st.right = (vw - r.right + 14) + "px"; st.top = (r.top + 14) + "px";
      st.maxWidth = Math.min(600, r.width * 0.65) + "px";
    }
  }
  window.addEventListener("resize", placeBark);
  window.addEventListener("scroll", placeBark, true);
  function hideBark() { if (barkEl) barkEl.classList.add("hidden"); clearTimeout(barkTimer); }

  return { play, parse, bark, hideBark, active: () => active, scene: () => active && scene, sceneMusic: () => sceneMusic, portrait };
})();

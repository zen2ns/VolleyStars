// =====================================================================
//  VolleyStars main menu, the Path, and Settings.
// =====================================================================

const SCREENS = ["menu", "story", "settings", "builder", "match", "customize", "shop", "locker", "online", "odraft", "rogue"];
function showScreen(id) {
  SCREENS.forEach((s) => $(s).classList.toggle("hidden", s !== id));
  tip.classList.add("hidden");
  if (id === "story") renderStory();
  if (id === "settings") renderSettings();
  if (id === "customize") renderCustomize();
  if (id === "shop") renderShop();
  if (id === "locker") renderLocker();
  if (id === "online") Online.renderOnline();
  if (id === "rogue") Rogue.render();
  Parade.active(id === "menu");
  updateMusic();
}

// ---------- which music is playing ----------
// story scenes: cheerful by default, or the scene's  @music  · story map/setup: menu theme
// Team Eclipse battles (Shadow Stars): the Eclipse theme · matches: battle, or Champion Clash for
// important story battles (champions, or any battle with  important: true ) · everything else: menu.
// A story battle can also name its own track:  music: "assets/music/whatever.ogg"
function battleMusic() {
  if (!M) return "battle";
  const bt = M.mode === "story" && REGIONS[M.region] && REGIONS[M.region].battles[M.battle];
  if (bt) return bt.music || (bt.shadow ? "eclipse" : bt.champion || bt.important ? "clash" : "battle");
  if (M.mode === "rogue" && M.rogue && M.rogue.boss) return M.rogue.boss === "eclipse" ? "eclipse" : "clash";
  return "battle";
}
function updateMusic() {
  if (typeof Sound === "undefined") return;
  if (Dialogue.scene()) return Sound.music(Dialogue.sceneMusic());
  const inMatch = M && !$("match").classList.contains("hidden");
  if (inMatch) {
    if (!M.ended) return Sound.music(battleMusic());
    if (M.mode === "story" || M.mode === "rogue") return Sound.music("menu");
    return; // free play / online results: let the battle music keep going
  }
  const scr = SCREENS.find((s) => !$(s).classList.contains("hidden"));
  Sound.music("menu"); // menus, including the story map and story team setup
}
updateMusic();
document.querySelectorAll(".back-btn[data-go]").forEach((b) =>
  b.addEventListener("click", () => { Sound.play("click"); showScreen(b.dataset.go); }));

// ---------- settings (saved in the browser) ----------
const Settings = (() => {
  let s = { sfx: 80, music: 40, points: 15, anim: true };
  try { s = { ...s, ...JSON.parse(localStorage.getItem("volleystars-settings") || "{}") }; } catch (e) {}
  function apply() {
    CONFIG.pointsToWin = +s.points;
    Sound.setVolumes(s.sfx / 100, s.music / 100);
  }
  function save() { try { localStorage.setItem("volleystars-settings", JSON.stringify(s)); } catch (e) {} apply(); }
  apply();
  return { get: () => s, set: (k, v) => { s[k] = v; save(); } };
})();

function renderSettings() {
  const s = Settings.get();
  $("setSfx").value = s.sfx; $("setSfxVal").textContent = s.sfx + "%";
  $("setMusic").value = s.music; $("setMusicVal").textContent = s.music + "%";
  $("setPoints").value = String(s.points);
  $("setAnim").checked = s.anim !== false;
  $("resetMsg").textContent = "";
  $("giftMsg").textContent = "";
  $("resetPath").textContent = "Reset account";
  resetArmed = false;
}
$("setSfx").addEventListener("input", (e) => { Settings.set("sfx", +e.target.value); $("setSfxVal").textContent = e.target.value + "%"; });
$("setSfx").addEventListener("change", () => Sound.play("perfect"));
$("setMusic").addEventListener("input", (e) => { Settings.set("music", +e.target.value); $("setMusicVal").textContent = e.target.value + "%"; });
$("setPoints").addEventListener("change", (e) => { Settings.set("points", +e.target.value); Sound.play("click"); });
$("setAnim").addEventListener("change", (e) => { Settings.set("anim", e.target.checked); Sound.play("click"); });
let resetArmed = false;
$("resetPath").addEventListener("click", () => {
  if (!resetArmed) { resetArmed = true; $("resetPath").textContent = "Erase everything? Click again"; return; }
  // a fresh start: story, Stars, tokens, skins, team name, gift codes, and the welcome tutorial
  Story.reset();
  storyRegion = 0; storyPick = null; // the Story screen starts over too
  resetArmed = false;
  $("resetPath").textContent = "Reset account";
  try { localStorage.removeItem("volleystars-tutorial"); } catch (e) {}
  if (typeof Tutorial !== "undefined") Tutorial.start(); else showScreen("menu");
});

// ---------- gift codes (one use each per story save) ----------
const GIFT_CODES = { VOLLEYSTARS: 30, ZEN: 1000, SPIKER: 200 };
function redeemGift() {
  const code = $("giftInput").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const msg = $("giftMsg");
  msg.className = "gift-msg small";
  if (!code) return;
  if (code === "DEV") { // developer code: 6 of every Star, usable any number of times
    Story.fillCollection(6);
    msg.textContent = "DEV: you now have 6 of every Star in Story mode.";
    msg.classList.add("good"); Sound.play("ult"); $("giftInput").value = ""; return;
  }
  if (!(code in GIFT_CODES)) { msg.textContent = "That code doesn't exist."; msg.classList.add("bad"); Sound.play("shank"); return; }
  if (Story.redeemed(code)) { msg.textContent = "You've already redeemed that code."; msg.classList.add("bad"); Sound.play("shank"); return; }
  Story.redeem(code, GIFT_CODES[code]);
  msg.textContent = `+${GIFT_CODES[code]} Star Tokens! You now have ${Story.tokens()}.`;
  msg.classList.add("good");
  $("giftInput").value = "";
  Sound.play("ult");
}
$("giftRedeem").addEventListener("click", redeemGift);
$("giftInput").addEventListener("keydown", (e) => { if (e.key === "Enter") redeemGift(); });
// letters and numbers only, no spaces
$("giftInput").addEventListener("input", (e) => { e.target.value = e.target.value.replace(/[^a-zA-Z0-9]/g, ""); });

// ---------- menu buttons ----------
$("menuFree").addEventListener("click", () => { Sound.play("click"); enterBuilder("free"); });
$("menuStory").addEventListener("click", () => { Sound.play("click"); showScreen("story"); });
$("menuRogue").addEventListener("click", () => { Sound.play("click"); showScreen("rogue"); });
$("menuSettings").addEventListener("click", () => { Sound.play("click"); showScreen("settings"); });
$("menuCustomize").addEventListener("click", () => { Sound.play("click"); showScreen("customize"); });
$("goShop").addEventListener("click", () => { Sound.play("click"); showScreen("shop"); });
$("goLocker").addEventListener("click", () => { Sound.play("click"); showScreen("locker"); });
$("builderBack").addEventListener("click", () => {
  Sound.play("click");
  if (builder.mode === "online") { if (confirm("Leave this online game?")) Online.leave(); return; }
  showScreen(builder.mode === "story" ? "story" : "menu");
});
$("menuOnline").addEventListener("click", () => { Sound.play("click"); showScreen("online"); });
$("onlineBack").addEventListener("click", () => { Sound.play("click"); Online.leave(); });

// ---------- the parade: creatures run across the bottom of the menu ----------
// Two rows: a front row, and a smaller, slower, dimmer row further back. Stars keep their real
// sizes relative to each other (same as on court), and some run in their recolors to show them off.
const Parade = (() => {
  let on = false;
  const timers = {};
  const ROWS = {
    front: { base: 66, y: [2, 12], dur: [6, 8.5], gap: [2200, 4200], n: [2, 4], z: 3 },
    back:  { base: 42, y: [46, 56], dur: [9, 12], gap: [1800, 3600], n: [2, 4], z: 1 },
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  function runner(c, img, skinName, row, delay, dir, withBall) {
    const R = ROWS[row], box = $("parade");
    const el = document.createElement("div");
    el.className = "runner " + row;
    const k = Math.max(0.6, Math.min(1, innerHeight / 800)); // smaller windows, smaller Stars
    const w = R.base * k * sizeOf({ ...c, img }); // the same size rule as on court
    el.style.width = w + "px";
    el.style.bottom = rnd(...R.y) * Math.max(0.6, Math.min(1, innerHeight / 800)) + "px";
    el.style.zIndex = R.z;
    const facesRight = (c.faces || "left") === "right";
    const flip = (dir > 0) !== facesRight; // look the way it's running
    const tf = [flip ? "scaleX(-1)" : "", c.sink ? `translateY(${c.sink * 100}%)` : ""].join(" ").trim();
    el.innerHTML = `<div class="runner-tag">${escapeHtml(c.name)}${skinName ? ` · ${escapeHtml(skinName)}` : ""}</div>
      <div class="runner-hop" style="animation-duration:${rnd(0.32, 0.42).toFixed(2)}s">
      <img src="${spriteSrc(img)}" alt="" style="${tf ? `transform:${tf}` : ""}"></div>
      ${withBall ? '<img class="runner-ball" src="assets/volleyball.png" alt="">' : ""}`;
    const dur = rnd(...R.dur);
    el.style.animation = `${dir > 0 ? "runRight" : "runLeft"} ${dur}s linear ${delay}s forwards`;
    el.addEventListener("click", () => {
      el.classList.add("tagged");
      el.querySelector(".runner-hop").classList.add("big-hop");
      Sound.play("set");
      setTimeout(() => { el.querySelector(".runner-hop").classList.remove("big-hop"); el.classList.remove("tagged"); }, 1600);
    });
    box.appendChild(el);
    setTimeout(() => el.remove(), (dur + delay) * 1000 + 200);
  }
  function wave(row) {
    if (!on) return;
    const R = ROWS[row];
    const dir = Math.random() < 0.5 ? 1 : -1;
    const n = Math.round(rnd(...R.n));
    const ballAt = row === "front" && Math.random() < 0.6 ? Math.floor(Math.random() * n) : -1;
    let delay = 0;
    for (let i = 0; i < n; i++) {
      const c = CREATURES[Math.floor(Math.random() * CREATURES.length)];
      // about a third run in one of their recolors (owned or not: this is the showcase)
      const skins = c.recolors || [];
      const sk = skins.length && Math.random() < 0.35 ? skins[Math.floor(Math.random() * skins.length)] : null;
      runner(c, sk ? sk.img : c.looks[0], sk ? sk.name : "", row, delay, dir, i === ballAt);
      delay += rnd(0.7, 1.3);
    }
    timers[row] = setTimeout(() => wave(row), rnd(...R.gap));
  }
  return {
    active(v) {
      if (v === on) return;
      on = v;
      Object.values(timers).forEach(clearTimeout);
      if (on) { timers.front = setTimeout(() => wave("front"), 400); timers.back = setTimeout(() => wave("back"), 1400); }
      else $("parade").innerHTML = "";
    },
  };
})();

// ---------- fullscreen button (bottom-right corner, every screen) ----------
(() => {
  const btn = $("fsBtn"), root = document.documentElement;
  const can = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!can || document.fullscreenEnabled === false) return; // e.g. iPhone Safari: no fullscreen for pages
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const ICON_ON = '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
  const draw = () => {
    btn.innerHTML = isFull() ? ICON_OFF : ICON_ON;
    btn.title = isFull() ? "Exit fullscreen" : "Fullscreen";
  };
  btn.addEventListener("click", () => {
    Sound.play("click");
    if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    btn.blur();
  });
  document.addEventListener("fullscreenchange", draw);
  document.addEventListener("webkitfullscreenchange", draw);
  draw();
  btn.classList.remove("hidden");
})();

// start on the main menu
showScreen("menu");

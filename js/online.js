// =====================================================================
//  VolleyStars Online: play a friend with a room code.
//
//  How it works: the two browsers connect directly (peer-to-peer, through PeerJS).
//  Both run the exact same match from the same random seed, so every dice roll
//  matches. They only send each other their *choices* (serve, pass, spike target,
//  timing, block, abilities). After every rally the host sends a snapshot of the
//  match; if the guest's copy has drifted it quietly corrects itself.
//
//  Testing tip: open two tabs with ?net=local on the URL to connect them inside one
//  browser without the internet.
// =====================================================================

const Online = (() => {
  const PROTOCOL = 27;                       // bump when messages change, so old and new versions don't mix
  const PREFIX = "volleystars-v1-";
  const LOCAL = new URLSearchParams(location.search).get("net") === "local";
  const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I mix-ups
  const TURN_SECONDS = 30;
  const DRAFT_SECONDS = 30;
  const RULES = {
    any: { name: "Any Stars", text: "Both players build a team from every Star, like Free Play." },
    story: { name: "Story collection", text: "Each player can only use Stars (and ultimates) they've collected in Story mode." },
    triple: { name: "Triple draft", text: "6 rounds: each player picks 1 of 3 random Stars (any rank, C the most common). Both players get their own choices." },
    regular: { name: "Regular draft", text: "6 rounds: one player picks 1 of 2 random Stars and the other gets the leftover. You take turns picking." },
  };

  let peer = null, conn = null, chan = null;
  let role = null;           // "host" | "guest"
  let code = null;
  let opp = null;            // the other player's identity { name, logo, color }
  let settings = { rules: "any", points: 7, court: "classic" };
  const okCourt = (id) => (COURTS.some((c) => c.id === id) ? id : "classic");
  let phase = "idle";        // idle | waiting | lobby | draft | build | match | over
  let myTeam = null, oppTeam = null;
  let rematch = { me: false, them: false };
  let oppGone = false;       // they left or disconnected (so a late "bye" doesn't overwrite the message)
  let lastSeen = 0, heartbeat = null;
  // match messages
  let inbox = [], waiter = null;
  let rallyBox = [], rallyWaiter = null;
  // lag control: how far the other screen has got, and the guest's own after-rally pictures
  let theirRally = 0, mySnaps = new Map(), hostSnaps = new Map(), fixNeeded = false;
  let timer = null;

  // ---------- helpers ----------
  const me = () => Story.teamInfo();
  const isHost = () => role === "host";
  const msgEl = () => $("onlineMsg");
  function say(text, bad = false) { msgEl().textContent = text; msgEl().classList.toggle("bad", bad); }
  function cleanId(id) {
    const o = id || {};
    let color = TEAM_COLORS.includes(o.color) ? o.color : "#c92a3a";
    // same color as you? shift theirs to the next swatch so the two teams are easy to tell apart
    if (color === me().color) color = TEAM_COLORS[(TEAM_COLORS.indexOf(color) + 3) % TEAM_COLORS.length];
    return {
      name: String(o.name || "Opponent").replace(/\s+/g, " ").trim().slice(0, 18) || "Opponent",
      logo: TEAM_LOGOS.includes(o.logo) ? o.logo : "ball",
      color,
    };
  }
  function cleanTeam(t) {
    const out = { slots: {}, imgs: {}, ult: CONFIG.ultimates[t && t.ult] ? t.ult : null };
    Rules.POSITIONS.forEach((p) => {
      const id = t && t.slots && t.slots[p];
      out.slots[p] = byId(id) ? id : CREATURES[0].id;
      out.imgs[p] = String((t.imgs && t.imgs[p]) || "");
    });
    return out;
  }

  // ---------- connection ----------
  function loadPeerJS() {
    if (window.Peer) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js";
      s.onload = resolve;
      s.onerror = () => reject(new Error("Couldn't load the online library. Check your internet connection."));
      document.head.appendChild(s);
    });
  }
  function send(msg) {
    if (LOCAL) { if (chan) chan.postMessage({ code, from: role, msg }); return; }
    if (conn && conn.open) conn.send(msg);
  }
  function newCode() { let c = ""; for (let i = 0; i < 4; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]; return c; }

  async function host() {
    reset();
    role = "host";
    phase = "waiting";
    say("Opening a room…");
    if (LOCAL) {
      code = newCode();
      openLocal();
      showLobby();
      return;
    }
    try { await loadPeerJS(); } catch (e) { say(e.message, true); phase = "idle"; return; }
    const tryOpen = (attempt) => {
      code = newCode();
      peer = new Peer(PREFIX + code, { debug: 0 });
      peer.on("open", () => showLobby());
      peer.on("connection", (c) => {
        if (conn) { c.on("open", () => { c.send({ t: "full" }); setTimeout(() => c.close(), 300); }); return; }
        useConn(c);
      });
      peer.on("error", (e) => {
        if (e.type === "unavailable-id" && attempt < 4) { peer.destroy(); tryOpen(attempt + 1); return; }
        if (phase === "waiting" || phase === "idle") { say("Couldn't open a room: " + (e.message || e.type), true); backToStart(); }
      });
    };
    tryOpen(0);
  }

  async function join(rawCode) {
    const c = String(rawCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.length !== 4) { say("Room codes are 4 letters/numbers.", true); return; }
    reset();
    role = "guest";
    code = c;
    phase = "waiting";
    say(`Joining ${c}…`);
    if (LOCAL) {
      openLocal();
      send({ t: "hello", v: PROTOCOL, id: me() });
      setTimeout(() => { if (phase === "waiting" && role === "guest") { say(`No game found with code ${c}.`, true); leave(true); } }, 4000);
      return;
    }
    try { await loadPeerJS(); } catch (e) { say(e.message, true); phase = "idle"; return; }
    peer = new Peer({ debug: 0 });
    peer.on("open", () => {
      const cc = peer.connect(PREFIX + c, { reliable: true, serialization: "json" });
      useConn(cc);
    });
    peer.on("error", (e) => {
      if (e.type === "peer-unavailable") say(`No game found with code ${c}.`, true);
      else say("Connection problem: " + (e.message || e.type), true);
      if (phase === "waiting") backToStart();
    });
  }

  function useConn(c) {
    conn = c;
    c.on("open", () => {
      if (role === "guest") send({ t: "hello", v: PROTOCOL, id: me() });
      startHeartbeat();
    });
    c.on("data", (m) => receive(m));
    c.on("close", () => lost());
    c.on("error", () => lost());
  }
  function openLocal() {
    chan = new BroadcastChannel("volleystars-net");
    chan.onmessage = (e) => {
      const d = e.data;
      if (!d || d.code !== code || d.from === role) return;
      receive(d.msg);
    };
    startHeartbeat();
  }
  function startHeartbeat() {
    lastSeen = Date.now();
    clearInterval(heartbeat);
    heartbeat = setInterval(() => {
      if (phase === "idle") return;
      send({ t: "ping" });
      if (opp && Date.now() - lastSeen > 15000) lost();
    }, 3000);
  }

  // ---------- incoming messages ----------
  function receive(m) {
    if (!m || typeof m !== "object") return;
    lastSeen = Date.now();
    switch (m.t) {
      case "ping": return;
      case "full": say("That room already has two players.", true); leave(true); return;
      case "hello":
        if (m.v !== PROTOCOL) {
          send({ t: "version" });
          say("Your opponent is on a different version of the game. Both of you should refresh the page.", true);
          return;
        }
        if (opp && role === "host") return; // already have a guest
        opp = cleanId(m.id);
        if (role === "host") send({ t: "hello", v: PROTOCOL, id: me() }), send({ t: "settings", ...settings });
        phase = "lobby";
        Sound.play("whistle");
        showLobby();
        return;
      case "version": say("Your opponent is on a different version of the game. Both of you should refresh the page.", true); return;
      case "settings":
        settings = { rules: RULES[m.rules] ? m.rules : "any", points: [3, 7, 11, 15].includes(m.points) ? m.points : 7, court: okCourt(m.court) };
        renderLobby();
        return;
      case "begin": beginTeams(m); return;
      case "pick": Draft.onPick(m); return;
      case "team":
        oppTeam = cleanTeam(m.team);
        if (phase === "build" && builder.mode === "online") renderBuilder();
        if (isHost() && myTeam) go();
        return;
      case "go": if (!isHost()) startMatch(m); return;
      case "d": inbox.push(m.d); flushInbox(); return;
      case "rally": onRally(m); return;
      case "rp": theirRally = Math.max(theirRally, m.n | 0); return;
      case "quit": oppLeft(`${opp ? opp.name : "Your opponent"} left the match.`); return;
      case "rematch": rematch.them = true; checkRematch(); return;
      case "bye": oppLeft(`${opp ? opp.name : "Your opponent"} left the game.`); return;
      default: return;
    }
  }

  // ---------- lobby ----------
  function showLobby() {
    showScreen("online");
    $("onlineStart").classList.add("hidden");
    $("onlineLobby").classList.remove("hidden");
    renderLobby();
  }
  function renderLobby() {
    $("roomCode").textContent = code || "····";
    const m = me();
    $("lobbyMe").innerHTML = `${logoCard(m.logo, m.color, "big")}<b>${escapeHtml(m.name)}</b><span class="muted small">${isHost() ? "Host" : "Guest"}</span>`;
    $("lobbyOpp").innerHTML = opp
      ? `${logoCard(opp.logo, opp.color, "big")}<b>${escapeHtml(opp.name)}</b><span class="muted small">${isHost() ? "Guest" : "Host"}</span>`
      : `<div class="lobby-empty">Waiting for a friend to join…<br><span class="muted small">Send them the room code above.</span></div>`;
    $("setRules").value = settings.rules;
    $("setPts").value = String(settings.points);
    // the host picks from the courts they own; the guest just sees the host's pick
    const courts = isHost() ? COURTS.filter((c) => Story.ownsCourt(c.id)) : [courtById(settings.court)];
    $("setCourt").innerHTML = courts.map((c) => `<option value="${c.id}">${c.name}</option>`).join("");
    $("setCourt").value = settings.court;
    $("setRules").disabled = $("setPts").disabled = $("setCourt").disabled = !isHost();
    $("rulesInfo").textContent = RULES[settings.rules].text;
    $("lobbyStart").classList.toggle("hidden", !isHost());
    $("lobbyStart").disabled = !opp;
    $("lobbyMsg").textContent = !opp ? "" : isHost() ? "Pick the rules, then press Start." : `Waiting for ${opp.name} to start…`;
  }
  function changeSettings() {
    if (!isHost()) return;
    settings = { rules: $("setRules").value, points: Number($("setPts").value), court: okCourt($("setCourt").value) };
    send({ t: "settings", ...settings });
    renderLobby();
  }

  // ---------- team phase ----------
  // The host decides everything random about the team phase (draft offers) and sends it along.
  function startTeams() {
    if (!isHost() || !opp) return;
    const m = { t: "begin", rules: settings.rules, points: settings.points, court: settings.court };
    if (settings.rules === "triple" || settings.rules === "regular") m.draft = Draft.generate(settings.rules);
    send(m);
    beginTeams(m);
  }
  function beginTeams(m) {
    settings = { rules: m.rules, points: m.points, court: okCourt(m.court) };
    myTeam = null; oppTeam = null;
    rematch = { me: false, them: false };
    if (m.draft) { phase = "draft"; Draft.start(m.draft); return; }
    phase = "build";
    const all = Object.keys(CONFIG.ultimates);
    if (m.rules === "story") {
      const limits = { ...Story.collection() };
      enterBuilder("online", { limits, ults: Story.ults(), title: "Online · Story collection", start: Story.team().slots });
    } else {
      const free = builder.mode === "story" || builder.mode === "online" ? (builder._free || {}).slots : builder.slots;
      enterBuilder("online", { limits: null, ults: all, title: "Online · Any Stars", start: free || {} });
    }
  }
  // Called from the team builder when you press Ready
  function ready(team) {
    myTeam = { slots: team.slots, ult: team.ult, imgs: {} };
    Rules.POSITIONS.forEach((p) => { myTeam.imgs[p] = skinImg(byId(team.slots[p])); });
    send({ t: "team", team: myTeam });
    if (isHost() && oppTeam) go();
  }
  // Host: both teams are in, start the match
  function go() {
    if (phase !== "build") return;
    const m = { t: "go", seed: Math.floor(Math.random() * 4294967296), homeServes: Math.random() < 0.5 };
    send(m);
    startMatch(m);
  }
  function startMatch(m) {
    if (!myTeam || !oppTeam) { setTimeout(() => startMatch(m), 200); return; } // the team message is still on its way
    phase = "match";
    inbox = []; rallyBox = [];
    waiter = null; rallyWaiter = null;
    resetSync();
    startOnlineMatch({
      mine: myTeam, theirs: oppTeam, seed: m.seed >>> 0, points: settings.points, court: settings.court,
      iServe: isHost() ? m.homeServes : !m.homeServes, home: isHost(),
    });
  }

  // ---------- during the match ----------
  function sendDecision(d) { send({ t: "d", d }); }
  function flushInbox() {
    if (waiter && inbox.length) { const w = waiter; waiter = null; w(inbox.shift()); }
  }
  // Waits for the other player's next decision (kind is what we expect: "serve", "block" or "act")
  function nextDecision(kind, token) {
    return new Promise((resolve, reject) => {
      const take = (d) => {
        if (token !== matchToken) return reject(new Abort());
        if (!d || d.k !== kind) { outOfSync(); return reject(new Abort()); }
        resolve(d);
      };
      if (inbox.length) take(inbox.shift());
      else waiter = take;
    });
  }

  // A compact picture of the whole match, in "home"/"away" terms so both screens agree
  function snapshot() {
    const side = (h) => (h === M.home ? "player" : "cpu"); // h = true for home
    const teamSnap = (T) => {
      const at = {}, inst = {};
      Rules.POSITIONS.forEach((p) => {
        const c = T.at[p];
        at[p] = c.uid;
        inst[c.uid] = [c.cooldown, c.winded, c.spikes, c.read, c.poison, c.burn, c.chill, c.recovering ? 1 : 0];
      });
      return { at, inst, ult: T.ultCharge, nl: T.nineLivesUsed ? 1 : 0, ace: T.aceStreak || 0 };
    };
    return {
      score: [M.score[side(true)], M.score[side(false)]],
      serving: M.serving === side(true) ? "h" : "a",
      rng: Rules.rngState(),
      h: teamSnap(M[side(true)]),
      a: teamSnap(M[side(false)]),
    };
  }
  function applySnapshot(s) {
    const side = (h) => (h === M.home ? "player" : "cpu");
    const load = (T, t) => {
      const byUid = {};
      Rules.POSITIONS.forEach((p) => { byUid[T.at[p].uid] = T.at[p]; });
      Rules.POSITIONS.forEach((p) => {
        const c = byUid[t.at[p]];
        if (!c) return;
        T.at[p] = c;
        [c.cooldown, c.winded, c.spikes, c.read, c.poison, c.burn, c.chill] = t.inst[c.uid];
        c.recovering = !!t.inst[c.uid][7];
      });
      T.ultCharge = t.ult;
      T.nineLivesUsed = !!t.nl;
      T.aceStreak = t.ace || 0;
    };
    load(M[side(true)], s.h);
    load(M[side(false)], s.a);
    M.score[side(true)] = s.score[0];
    M.score[side(false)] = s.score[1];
    M.serving = s.serving === "h" ? side(true) : side(false);
    Rules.setRngState(s.rng);
    placeAll(); updateScore(); updateStatus(); updateUltHUD();
  }
  function resetSync() { theirRally = 0; mySnaps = new Map(); hostSnaps = new Map(); fixNeeded = false; }
  // True when this screen is behind the other one: they have already made a move we haven't
  // shown yet, or already finished the rally we're still playing. The game then plays faster.
  function behind() {
    return phase === "match" && !!M && (inbox.length > 0 || theirRally > (M.rally || 0));
  }
  // Guest: the host's picture of the match after rally n
  function onRally(m) {
    theirRally = Math.max(theirRally, m.n | 0);
    if (rallyWaiter) { if (m.n === M.rally) { const w = rallyWaiter; rallyWaiter = null; w(m); } return; }
    hostSnaps.set(m.n, m.snap);
    compare(m.n);
  }
  function compare(n) {
    if (!hostSnaps.has(n) || !mySnaps.has(n)) return;
    if (JSON.stringify(hostSnaps.get(n)) !== mySnaps.get(n)) {
      console.warn("VolleyStars online: out of step after rally", n, "- fixing at the next rally");
      fixNeeded = true;
    }
    hostSnaps.delete(n); mySnaps.delete(n);
  }
  // After every rally. The host sends its picture of the match. The guest doesn't stop to wait for
  // it: it keeps its own picture and compares when the host's arrives. Only if they ever differ
  // does the guest wait at the end of a rally and take the host's picture.
  function rallySync(token) {
    if (isHost()) { send({ t: "rally", n: M.rally, snap: snapshot() }); return Promise.resolve(); }
    send({ t: "rp", n: M.rally });
    if (!fixNeeded) {
      mySnaps.set(M.rally, JSON.stringify(snapshot()));
      compare(M.rally);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const take = (snap) => {
        if (token !== matchToken || !M) return resolve();
        applySnapshot(snap);
        fixNeeded = false;
        mySnaps = new Map(); hostSnaps = new Map();
        resolve();
      };
      if (hostSnaps.has(M.rally)) take(hostSnaps.get(M.rally));
      else rallyWaiter = (m) => take(m.snap);
    });
  }
  function outOfSync() {
    stopTimer();
    stopMatch();
    endScreen("Out of sync", "The two games got out of step, so this match was stopped. Sorry! Start a new one from the lobby.");
  }

  // 30-second decision timer
  function startTimer(onTimeout) {
    stopTimer();
    const el = $("turnTimer");
    const end = Date.now() + TURN_SECONDS * 1000;
    const tick = () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      el.innerHTML = `${ico("timer")} ${left}`;
      el.classList.toggle("low", left <= 10);
      if (left <= 0) { stopTimer(); onTimeout(); }
    };
    el.classList.remove("hidden");
    tick();
    timer = setInterval(tick, 250);
    return stopTimer;
  }
  function stopTimer() { clearInterval(timer); timer = null; $("turnTimer").classList.add("hidden"); }

  function matchOver(won, a, b) {
    phase = "over";
    stopTimer();
    $("endTitle").innerHTML = won ? `You win! ${ico("ball")}` : `${escapeHtml(opp.name)} wins!`;
    $("endScore").textContent = `Final score: ${a} – ${b}`;
    $("playAgain").textContent = "Rematch";
    $("endSecond").textContent = "Leave";
    endAction = {
      first: () => {
        rematch.me = true;
        send({ t: "rematch" });
        $("playAgain").textContent = "Waiting for opponent…";
        $("playAgain").disabled = true;
        checkRematch();
      },
      second: () => { leave(); },
    };
    $("playAgain").disabled = false;
    $("endOverlay").classList.remove("hidden");
  }
  function checkRematch() {
    if (phase === "over" && rematch.me && rematch.them) {
      $("playAgain").disabled = false;
      stopMatch();
      phase = "lobby";
      showLobby();
    } else if (phase === "over" && rematch.them) {
      $("endScore").textContent += ` · ${opp.name} wants a rematch!`;
    }
  }
  function endScreen(title, text) {
    $("endTitle").textContent = title;
    $("endScore").textContent = text;
    $("playAgain").textContent = "Back to Online";
    $("endSecond").textContent = "Main menu";
    $("playAgain").disabled = false;
    endAction = { first: () => { leave(); showScreen("online"); }, second: () => { leave(); } };
    $("match").classList.remove("hidden");
    $("endOverlay").classList.remove("hidden");
  }
  function forfeit() {
    send({ t: "quit" });
    stopMatch();
    leave();
  }
  // The other player left or dropped: whatever you were doing, you're sent back to the Online screen
  function oppLeft(text) {
    if (oppGone || phase === "idle") return;
    oppGone = true;
    const wasMatch = phase === "match";
    stopMatch();
    reset();
    if (builder.mode === "online") builder.mode = "free";
    backToStart();
    showScreen("online");
    say(wasMatch ? `${text} You win by forfeit.` : text, true);
    Sound.play("whistle");
  }
  function lost() {
    if (phase === "idle") return;
    oppLeft(`${opp ? opp.name : "Your opponent"} disconnected.`);
  }

  // ---------- leaving ----------
  function reset() {
    clearInterval(heartbeat);
    stopTimer();
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    try { if (chan) chan.close(); } catch (e) {}
    peer = conn = chan = null;
    role = null; code = null; opp = null; phase = "idle"; oppGone = false;
    myTeam = oppTeam = null;
    inbox = []; rallyBox = []; waiter = rallyWaiter = null;
    resetSync();
    Draft.stop();
  }
  // Leave the room. quiet = stay on the Online screen (used after errors)
  function leave(quiet = false) {
    if (phase !== "idle") send({ t: "bye" });
    stopMatch();
    reset();
    if (builder.mode === "online") builder.mode = "free";
    backToStart();
    if (!quiet) showScreen("menu");
  }
  function backToStart() {
    phase = "idle";
    $("onlineStart").classList.remove("hidden");
    $("onlineLobby").classList.add("hidden");
  }
  window.addEventListener("beforeunload", () => { if (phase !== "idle") send({ t: "bye" }); });

  // ---------- the Online screen ----------
  function renderOnline() {
    const m = me();
    $("onlineMe").innerHTML = `${logoCard(m.logo, m.color, "big")}<div><b>${escapeHtml(m.name)}</b>
      <span class="muted small">Your Story team is your online identity. Change it in the Locker Room.</span></div>`;
    const unnamed = m.name === "My Team";
    $("onlineName").classList.toggle("hidden", !unnamed);
    $("hostBtn").disabled = $("joinBtn").disabled = unnamed;
    if (phase === "idle") { $("onlineStart").classList.remove("hidden"); $("onlineLobby").classList.add("hidden"); }
    if (LOCAL) $("onlineLocal").classList.remove("hidden");
  }
  $("hostBtn").addEventListener("click", () => { Sound.play("click"); host(); });
  $("joinBtn").addEventListener("click", () => { Sound.play("click"); join($("joinCode").value); });
  $("joinCode").addEventListener("input", (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4); });
  $("joinCode").addEventListener("keydown", (e) => { if (e.key === "Enter") join(e.target.value); });
  $("onlineNameSave").addEventListener("click", () => {
    const v = $("onlineNameInput").value.replace(/\s+/g, " ").trim().slice(0, 18);
    if (!v || v === "My Team") { say("Pick a name for your team first.", true); return; }
    Story.setTeamInfo("name", v);
    say("");
    renderOnline();
  });
  $("setRules").addEventListener("change", changeSettings);
  $("setPts").addEventListener("change", changeSettings);
  $("setCourt").addEventListener("change", changeSettings);
  $("lobbyStart").addEventListener("click", () => { Sound.play("click"); startTeams(); });
  $("lobbyLeave").addEventListener("click", () => { Sound.play("click"); leave(true); say(""); });
  $("copyCode").addEventListener("click", () => {
    try { navigator.clipboard.writeText(code); $("copyCode").textContent = "Copied!"; setTimeout(() => { $("copyCode").textContent = "Copy"; }, 1200); } catch (e) {}
  });

  // ---------- drafts ----------
  const Draft = (() => {
    let d = null;      // { type, pattern, offers, round, mine: [], theirs: [], myPick: {}, oppPick: {} }
    let dTimer = null;
    // Draft odds by rank: lower ranks show up more often, C the most
    const RANK_WEIGHT = { S: 5, A: 12, B: 22, C: 35, D: 26 };
    function randomStar(exclude) {
      const ranks = Object.keys(RANK_WEIGHT).filter((r) => CREATURES.some((c) => c.rank === r && !exclude.includes(c.id)));
      let roll = Math.random() * ranks.reduce((s, r) => s + RANK_WEIGHT[r], 0);
      let rank = ranks[ranks.length - 1];
      for (const r of ranks) { roll -= RANK_WEIGHT[r]; if (roll < 0) { rank = r; break; } }
      const pool = CREATURES.filter((c) => c.rank === rank && !exclude.includes(c.id));
      return pool[Math.floor(Math.random() * pool.length)].id;
    }
    function drawOptions(n) {
      const out = [];
      while (out.length < n) out.push(randomStar(out));
      return out;
    }
    function generate(type) {
      const rounds = [0, 1, 2, 3, 4, 5];
      if (type === "triple") return { type, offers: { h: rounds.map(() => drawOptions(3)), a: rounds.map(() => drawOptions(3)) } };
      return { type, offers: rounds.map(() => drawOptions(2)) };
    }
    const myKey = () => (isHost() ? "h" : "a");
    // regular draft: home picks rounds 1, 3, 5; away picks 2, 4, 6
    const pickerKey = (r) => (r % 2 === 0 ? "h" : "a");
    const optionsFor = (r) => (d.type === "triple" ? d.offers[myKey()][r] : d.offers[r]);
    const iPick = () => d.type === "triple" ? d.myPick[d.round] == null : pickerKey(d.round) === myKey() && d.myPick[d.round] == null;

    function start(draft) {
      d = { ...draft, round: 0, mine: [], theirs: [], myPick: {}, oppPick: {} };
      showScreen("odraft");
      render();
    }
    function stop() { clearInterval(dTimer); dTimer = null; d = null; }
    function startPickTimer() {
      clearInterval(dTimer);
      if (!d || !iPick()) { $("odraftTimer").textContent = ""; return; }
      const end = Date.now() + DRAFT_SECONDS * 1000;
      const r = d.round;
      const tick = () => {
        if (!d || d.round !== r || !iPick()) { clearInterval(dTimer); return; }
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        $("odraftTimer").innerHTML = `${ico("timer")} ${left}`;
        $("odraftTimer").classList.toggle("low", left <= 10);
        if (left <= 0) { clearInterval(dTimer); const o = optionsFor(r); choose(o[Math.floor(Math.random() * o.length)]); }
      };
      tick();
      dTimer = setInterval(tick, 250);
    }
    function choose(id) {
      if (!d || !iPick() || !optionsFor(d.round).includes(id)) return;
      Sound.play("click");
      d.myPick[d.round] = id;
      send({ t: "pick", round: d.round, id });
      settle();
    }
    function onPick(m) {
      if (!d) return;
      d.oppPick[m.round] = m.id;
      settle();
    }
    // move on once this round's picks are all in
    function settle() {
      const r = d.round;
      if (d.type === "triple") {
        if (d.myPick[r] == null || d.oppPick[r] == null) return render();
        d.mine.push(d.myPick[r]);
        d.theirs.push(d.oppPick[r]);
      } else {
        const picker = pickerKey(r), opts = d.offers[r];
        const picked = picker === myKey() ? d.myPick[r] : d.oppPick[r];
        if (picked == null) return render();
        const leftover = opts.find((id) => id !== picked) || picked;
        if (picker === myKey()) { d.mine.push(picked); d.theirs.push(leftover); } else { d.theirs.push(picked); d.mine.push(leftover); }
      }
      d.round++;
      Sound.play("ability");
      if (d.round >= 6) { render(); setTimeout(finish, 900); return; }
      render();
    }
    function finish() {
      if (!d) return;
      const limits = {};
      d.mine.forEach((id) => { limits[id] = (limits[id] || 0) + 1; });
      const start = {};
      Rules.POSITIONS.forEach((p, i) => { start[p] = d.mine[i]; });
      const picks = { mine: d.mine, theirs: d.theirs };
      stop();
      Draft.last = picks;
      phase = "build";
      enterBuilder("online", { limits, ults: Object.keys(CONFIG.ultimates), title: "Online · Arrange your draft", start });
    }
    function card(id, clickable) {
      const c = byId(id);
      return `<button class="draft-opt${clickable ? "" : " off"}" data-id="${id}" ${clickable ? "" : "disabled"}>
        <img src="${spriteSrc(skinImg(c))}" alt=""${sizeStyle(c)}>
        <div class="name">${rankHTML(c)} ${c.name}</div>${badgesHTML(c)}
        ${STATS.map(([k, short, color]) => `<div class="stat-row"><span>${short}</span><div class="stat-bar"><div style="width:${c[k]}%;background:${color}"></div></div><span>${c[k]}</span></div>`).join("")}
        <div class="abil"><b>${c.passive.name}</b> (passive)<br><b>${c.active.name}</b> (active)</div></button>`;
    }
    const mini = (ids) => Array.from({ length: 6 }, (_, i) => ids[i]
      ? `<div class="draft-mini"><img src="${spriteSrc(byId(ids[i]).looks[0])}" alt=""${sizeStyle(byId(ids[i]))}><span>${byId(ids[i]).name}</span></div>`
      : `<div class="draft-mini empty"></div>`).join("");
    function render() {
      if (!d) return;
      const done = d.round >= 6;
      const r = Math.min(d.round, 5);
      $("odraftTitle").textContent = `${RULES[d.type].name}`;
      $("odraftRound").textContent = done ? "Draft complete!" : `Round ${d.round + 1} of 6`;
      const mine = iPick();
      let status;
      if (done) status = "Get ready to arrange your team…";
      else if (d.type === "triple") status = d.myPick[r] != null ? `Waiting for ${opp.name} to pick…` : "Pick one Star for your team.";
      else status = pickerKey(r) === myKey() ? (d.myPick[r] != null ? "…" : `Your pick! ${opp.name} gets the other one.`) : `${opp.name} is picking. You get whichever they leave.`;
      $("odraftStatus").textContent = status;
      $("odraftOptions").innerHTML = done ? "" : optionsFor(r).map((id) => card(id, mine)).join("");
      $("odraftOptions").querySelectorAll(".draft-opt").forEach((b) => b.addEventListener("click", () => choose(b.dataset.id)));
      $("odraftOptions").querySelectorAll(".draft-opt").forEach((b) => attachTooltip(b, () => byId(b.dataset.id)));
      $("odraftMine").innerHTML = mini(d.mine);
      $("odraftTheirs").innerHTML = mini(d.theirs);
      $("odraftTheirsLabel").textContent = `${opp.name}'s picks`;
      startPickTimer();
    }
    return { generate, start, stop, onPick, last: null };
  })();
  $("odraftLeave").addEventListener("click", () => { if (confirm("Leave the draft? This ends the game for both of you.")) leave(); });

  // what the opponent panel in the team builder shows about the draft
  function draftSummary() {
    const p = Draft.last;
    if (!p || settings.rules === "any" || settings.rules === "story") return `<span class="muted">${RULES[settings.rules].name} · First to ${settings.points} · ${courtById(settings.court).name}</span>`;
    return `<div class="muted small">They drafted:</div><div class="opp-drafted">${p.theirs.map((id) => byId(id).name).join(", ")}</div>`;
  }

  return {
    renderOnline, host, join, leave, ready, forfeit,
    sendDecision, nextDecision, rallySync, behind, startTimer, stopTimer, matchOver,
    opponent: () => opp || { name: "Opponent", logo: "ball", color: "#c92a3a" },
    oppReady: () => !!oppTeam,
    draftSummary,
    inMatch: () => phase === "match",
    _debug: () => ({ role, code, phase, settings, inbox: inbox.length }),
  };
})();

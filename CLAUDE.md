# VolleyStars: notes for Claude

A turn-based creature volleyball game: static HTML/CSS/JS, no build step. Live at volleystars.site (GitHub Pages, repo zen2ns/VolleyStars).
README.md explains how to play; this file is how we work on it.

## How the owner likes to work
- **Push straight to `main`** when a change is done and tested. No branches or PRs unless asked.
- **Run `python3 tools/bump_version.py` before every commit** (stamps `?v=` on scripts/CSS so browsers don't mix cached files).
- **Balance and design: talk first.** When they're giving feedback or brainstorming about balance, explain the numbers and options, then wait for "go". Don't change numbers on your own.
- **Ask questions as multiple choice** (the question tool), with a recommended option first. Make small creative calls yourself (names of minor things, colours, wording) and say what you chose.
- **Never redraw or "fix" art they drew.** Their sprites are used as-is; only recolor via the skin tool, or resize/position in code.
- Messages they send mid-task are additions: finish the current thing, then do those.
- **No he/she/his/her in ability descriptions** (`js/creatures.js` `text:`). Reword without pronouns.
- They like seeing proof: screenshot the result (Playwright) before saying it's done.
- Keep replies short and plain; explain game terms, not code.

## Testing
- Local server: `python3 -m http.server 8765` from the repo root (it sometimes dies; restart it).
- Full match smoke test: `python3 tools/test_match.py [starId ...]` plays most of a Free Play match headless with those Stars on both teams. Pass = `ERR []`.
- For anything visual, write a short Playwright script, screenshot, and look. `localStorage.setItem('volleystars-tutorial','done')` skips the welcome popup; `showScreen('shop')` etc. jumps to screens.
- Unit-check rules in the page: `Rules.makeTeam(side, at, 1)`, `Rules.set/receive/spike/blockChances/spikeBasePower/abilityReady/useAbility`.

## Online
- `js/online.js` has `PROTOCOL`. **Bump it whenever rules, Stars, or synced messages change**, so old and new versions don't get matched.

## Code map
- `js/creatures.js`: every Star: id, name, looks/recolors, `faces` ("left" default / "right" = which way the art faces), `size`, `sink`, `holdAt`/`holdX` (where the ball sits when held), classes, rank D–S, tags, stats (str/ctrl/def/per), passive, active.
- `js/rules.js`: all game math. `CONFIG` at the top holds the knobs. `GEO` = court geometry. `Rules.*` (spike, set, receive, blockChances, abilityReady, useAbility, endRally...), `AI.*` = CPU brain (decide, spikeTarget, preRally, blockersGeo...).
- `js/game.js`: match flow and animation (`playRally`), player controls (`refreshControls`, `onCreatureClick`), ability FX (`abilityFx`), the team builder.
- `js/menu.js`: menu, home-screen parade, music choice (`battleMusic`). `js/customize.js`: Customize/Shop (recolors, courts, Meowzart's music shop). `js/courts.js`: courts and `TRACKS` (music shop list).
- `js/rogue.js` / `rogue_data.js`: the roguelike (CPU powerup budget `cpuBudget`, cards). `js/save.js`: `Story` (tokens, owned items, settings).
- `js/story*.js`, `chapters/`, `dialogue.js`, `cast.js`: story mode. `tutorial.js`: tutorial (uses classic rules).

## Rules in one breath
- Offline modes use **grid play** (`M.grid`): click Stars to target, timing bar. Blockers are picked right before the hit; 2+ blockers group toward the hitter (`GEO.groupShift`). `CONFIG.gridBlock` scales block chance by spike timing (perfect timing mostly beats an average block). Back-row spikes get blocked less (`backRow`).
- The **tip** is unblockable and lands just over the net in a lane; diggers are chosen by reach (`Rules.diggers`, `reachOf`).
- Stars shift position "for feel" and reset when the ball is passed on. The aimed-spike prototype (`M.aim`) is off but kept.
- Online and the tutorial use the classic rules.
- Per-rally team state lives in `team.buffs` (cleared in `Rules.endRally`). Per-Star state that must not be shared lives on the Star (e.g. Turtillery's `c.bombard`).

## Adding a new Star (the usual process)
1. Ask: name options, then class/rank if not given, then passive + active options (multiple choice).
2. Copy their image to `assets/creatures/<id>.png` (if it's an upscaled JPEG, rebuild it at true pixel size with a transparent background).
3. Add the entry in `js/creatures.js` (stats fitting the rank; compare totals with others of that rank: S ≈ 366–377).
4. Implement abilities in `rules.js` (+ `AI.preRally`/`AI.decide` so the CPU uses them) and visuals in `game.js` `abilityFx`.
5. Skins: add PARTS (exact colours from the sprite) and SKINS (3 looks) in `tools/make_custom_skins.py`, run it. Higher ranks get fancier skins (`{"fade":…}`, `{"tips":…}`, `"shimmer"`).
6. Idle: add a rig in `tools/make_idle.py`, run `python3 tools/make_idle.py <id>`.
7. Screenshot it on court (size, facing), run `tools/test_match.py <id>`, bump PROTOCOL, bump version, commit, push.

## Tools
- `tools/make_custom_skins.py`: recolor skins from part palettes. `tools/make_idle.py`: idle animation sheets (breathe/float, glow rules).
- `tools/make_battle_themes.py`: synthesizes the shop's battle themes (surf, neon, thunder, arcade, lava, tiki) with numpy + ffmpeg. `make_eclipse_theme.py`, `make_menu_theme.py`, `make_scene_music.py`, `make_spooky_theme.py`: the other made-here tracks. New tracks: add a function there, render, add to `TRACKS` in `js/courts.js`; keep loudness near -12 dB mean.
- `tools/make_fx.py`: effect sprite sheets.

## Recent additions (Dec 2026)
- Stars: Zappelope, Finnip, Cindroar (A setter, Backdraft 90% 2nd-touch spike, layered mane/tail glow), Baboom, Divot (Anchored, Air Hose: click a teammate), Turtillery (Heavy Shell, Bombard charge-then-fire), Nibbat → Batrix → Vampyrix bat family (Twilight / Nightfall / Blackout darkness; Bloodsucker).
- Roguelike: CPU powerups grow steadily after battle 25 (not exponentially); max 2 copies of a stackable card.
- Free Play: ultimate dropdown with all ultimates (incl. roguelike ones); music pick from owned tracks.
- Shop: Music tab run by Meowzart the keyboard cat (click him for jokes), sort by name/price.
- Home screen: two-row parade of Stars at true relative sizes, some in skins.

## Ideas they mentioned for later
Rename the roguelike to "Play"/Champion Path, story and tutorial updates, online update for grid rules, run history, daily seeded run, S-rank Cinder Roar (Cindroar evolution).

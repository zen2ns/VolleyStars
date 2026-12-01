// =====================================================================
//  Story coach teams, built from simple rules instead of fixed lineups,
//  so new Stars join the story automatically once they're added.
//
//  team: {
//    ranks: ["D"],                 which ranks this coach can field
//    tags: ["water", "beach"],     favourite themes (picked first; see tags in creatures.js)
//    signature: ["frillet"],       always on the team if that Star exists (first = captain)
//    need: { setter: 1, spiker: 2 }, at least this many of a class
//    copies: 2,                    most copies of one Star (default 2)
//    exclude: ["desacti"],         never field these Stars
//    fixed: { 1: "moofle", ... }   optional exact lineup (skips the rules)
//  }
//  The same coach always fields the same team (it's seeded by the battle),
//  until the roster changes.
// =====================================================================

const StoryTeams = (() => {
  const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const has = (c, cls) => c.classes.includes(cls);
  const RANKS = "DCBAS";

  // Put 6 Stars on the court: spikers in the front corners, a setter front-middle, receivers in the back.
  function arrange(list) {
    const at = {}, left = [...list];
    const take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
    at[4] = take((c) => has(c, "spiker")) || take(() => true);
    at[2] = take((c) => has(c, "spiker")) || take((c) => !has(c, "receiver")) || take(() => true);
    at[3] = take((c) => has(c, "setter")) || take((c) => has(c, "spiker")) || take(() => true);
    for (const p of [1, 6, 5]) at[p] = take((c) => has(c, "receiver")) || take(() => true);
    const out = {};
    Rules.POSITIONS.forEach((p) => { out[p] = at[p].id; });
    return out;
  }

  function build(rule, key) {
    if (rule.fixed) return { ...rule.fixed };
    const rand = rng(hash(key + "|" + CREATURES.length));
    const copies = rule.copies || 2;
    const ranks = rule.ranks || ["D"];
    const banned = new Set(rule.exclude || []);
    const allowed = CREATURES.filter((c) => !banned.has(c.id));
    let pool = allowed.filter((c) => ranks.includes(c.rank));
    if (pool.length < 3) { // not enough Stars of those ranks yet: allow anything up to the highest asked-for rank
      const top = Math.max(...ranks.map((r) => RANKS.indexOf(r)));
      pool = allowed.filter((c) => RANKS.indexOf(c.rank) <= top);
    }
    const tags = rule.tags || [];
    const liked = (c) => (c.tags || []).some((t) => tags.includes(t));
    const picks = [];
    const count = (id) => picks.filter((c) => c.id === id).length;
    const pick = (cands) => {
      cands = cands.filter((c) => count(c.id) < copies);
      if (!cands.length) return false;
      const w = cands.map((c) => (liked(c) ? 4 : 1) / (1 + count(c.id) * 2)); // themed Stars first, few duplicates
      let roll = rand() * w.reduce((a, b) => a + b, 0), k = 0;
      while (roll > w[k] && k < w.length - 1) { roll -= w[k]; k++; }
      picks.push(cands[k]);
      return true;
    };
    (rule.signature || []).forEach((id) => { const c = byId(id); if (c && picks.length < 6) picks.push(c); });
    Object.entries(rule.need || {}).forEach(([cls, n]) => {
      while (picks.filter((c) => has(c, cls)).length < n && picks.length < 6) if (!pick(pool.filter((c) => has(c, cls)))) break;
    });
    while (picks.length < 6) if (!pick(pool) && !pick(allowed)) break;
    return arrange(picks);
  }

  const cache = {};
  return {
    // the team for a story battle (cached per page load)
    team(rule, key) { return cache[key] || (cache[key] = build(rule, key)); },
    build,
  };
})();

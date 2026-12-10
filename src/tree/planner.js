// Build planner rules: which nodes can be walked, shortest paths for allocation, what falls off
// when a node is removed, share links, and summed stats.

export const MAX_PASSIVES = 123; // level 100 (99 points) plus quest rewards
export const MAX_ASCENDANCY = 8;

/** Nodes a path may cross: the main tree, without other classes' starts. */
export const mainWalkable = (start) => (n) => !n.a && !n.u && n.k !== "mastery" && (n.k !== "start" || n === start);
/** Nodes of one ascendancy. */
export const ascWalkable = (asc) => (n) => n.a === asc && !n.u && n.k !== "mastery";

/** Shortest list of new nodes that connects `target` to the allocated set, or null. */
export function pathTo(tree, alloc, target, ok) {
  if (alloc.has(target) || !ok(target)) return null;
  const prev = new Map();
  const queue = [];
  for (const n of alloc) if (ok(n)) {
    prev.set(n, null);
    queue.push(n);
  }
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    if (n === target) break;
    for (const m of tree.neighbours(n)) {
      if (prev.has(m) || !ok(m)) continue;
      prev.set(m, n);
      queue.push(m);
    }
  }
  if (!prev.has(target)) return null;
  const path = [];
  for (let n = target; n && !alloc.has(n); n = prev.get(n)) path.push(n);
  return path;
}

/** Nodes that drop out when `node` is removed (it, plus anything no longer linked to `root`). */
export function removalOf(tree, alloc, node, root, ok) {
  if (!alloc.has(node) || node === root) return null;
  const keep = new Set([root]);
  const queue = [root];
  for (let i = 0; i < queue.length; i++) {
    for (const m of tree.neighbours(queue[i])) {
      if (m === node || keep.has(m) || !alloc.has(m) || !ok(m)) continue;
      keep.add(m);
      queue.push(m);
    }
  }
  return [...alloc].filter((n) => ok(n) && !keep.has(n));
}

// ---- share links: b~<class>~<ascendancy start id or 0>~<node ids in base 36>[~<choices>] ----
// choices: <node id>.<option index>, base 36, joined by "-" (attribute picks, "select one" notables)
export function encodeBuild(className, ascStart, alloc, start, pick) {
  const ids = [...alloc].filter((n) => n !== start && n !== ascStart).map((n) => n.id.toString(36));
  const parts = ["b", className, ascStart ? ascStart.id : 0, ids.join("-")];
  const picks = [...(pick || [])].filter(([n]) => alloc.has(n)).map(([n, i]) => `${n.id.toString(36)}.${i.toString(36)}`);
  if (picks.length) parts.push(picks.join("-"));
  return parts.join("~");
}

export function decodeBuild(tree, param) {
  if (!param?.startsWith("b~")) return null;
  const [, className, ascId, ids = "", picks = ""] = param.split("~");
  const cls = tree.classes.find((c) => c.name === className);
  if (!cls) return null;
  const asc = Number(ascId) ? tree.byId.get(Number(ascId)) : null;
  const nodes = ids
    .split("-")
    .filter(Boolean)
    .map((s) => tree.byId.get(parseInt(s, 36)))
    .filter(Boolean);
  const pick = new Map();
  for (const p of picks.split("-").filter(Boolean)) {
    const [id, i] = p.split(".");
    const n = tree.byId.get(parseInt(id, 36)), k = parseInt(i, 36);
    if (n?.ch && k >= 0 && k < n.ch.length) pick.set(n, k);
  }
  return { className, start: cls.node, asc: asc?.k === "ascstart" ? asc : null, nodes, pick };
}

/** A node's stat lines with its chosen option (attribute, "select one" notable) folded in. */
export function statsOf(n, pick) {
  const i = pick?.get(n);
  const c = i !== undefined ? n.ch?.[i] : null;
  if (!c) return n.s;
  // an attribute node's "+5 to any Attribute" becomes the picked attribute
  return n.at ? c.s : [...n.s.filter((l) => !/^Select one/i.test(l)), ...c.s];
}

/** Add up stat lines that only differ by their numbers ("+10 to Strength" twice -> "+20 to Strength"). */
export function sumStats(nodes, pick) {
  const groups = new Map();
  for (const n of nodes) {
    for (const line of statsOf(n, pick)) {
      if (/^[a-z0-9_]+ = -?[\d.]+$/.test(line)) continue; // hidden stat with no in-game text
      const nums = line.match(/-?\d+(\.\d+)?/g) || [];
      const key = line.replace(/-?\d+(\.\d+)?/g, "#");
      const g = groups.get(key);
      if (!g) groups.set(key, { key, nums: nums.map(Number), count: 1, line });
      else {
        g.count++;
        if (g.nums.length === nums.length) g.nums = g.nums.map((v, i) => v + Number(nums[i]));
        else g.nums = null;
      }
    }
  }
  const out = [];
  for (const g of groups.values()) {
    let i = 0;
    const text = g.count > 1 && g.nums ? g.key.replace(/#/g, () => round(g.nums[i++])) : g.line;
    out.push({ text, count: g.count });
  }
  return out.sort((a, b) => b.count - a.count || a.text.localeCompare(b.text));
}

const round = (v) => String(Math.round(v * 100) / 100);

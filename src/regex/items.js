// Random items rolled the way the game rolls them, from items.json (exported by `poe2dm web`):
// a base that can drop at the item level, a rarity, then prefixes and suffixes picked by their spawn
// weights for the base's tags, at most one per mod family, with values rolled inside their ranges.
// Plus the game's search: the same rules as the in-game "Type keywords here..." box.

export const GRID = { cols: 12, rows: 12 };
export const PAGES = 3;
export const MAX_QUERY = 250; // the game's search box takes at most 250 characters

const rand = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rand(list.length)];

/** Weighted pick; `weight(x)` <= 0 means never. */
function pickWeighted(list, weight) {
  let total = 0;
  const ws = list.map((x) => {
    const w = Math.max(0, weight(x));
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) if ((r -= ws[i]) < 0) return list[i];
  return list[list.length - 1];
}

/** A spawn weight for an item: the first listed tag the item has decides it (as in the game). */
function weightFor(weights, tags) {
  for (const [t, w] of weights) if (tags.has(t)) return w;
  return 0;
}

/** "+(10-19) to maximum Life" -> "+14 to maximum Life" (decimals kept when the range has them). */
function rollLine(line) {
  return line.replace(/\((-?\d+(?:\.\d+)?)[–-](-?\d+(?:\.\d+)?)\)/g, (_, a, b) => {
    const lo = Number(a), hi = Number(b);
    const dec = a.includes(".") || b.includes(".");
    const v = lo + Math.random() * (hi - lo);
    return dec ? v.toFixed(1).replace(/\.0$/, "") : String(Math.round(v));
  });
}

/** Prepare items.json once: tag sets, and each base's mod pool. */
export function prepareItems(data) {
  const byClass = new Map();
  for (const b of data.bases) {
    b.tagSet = new Set(b.t);
    if (!byClass.has(b.c)) byClass.set(b.c, []);
    byClass.get(b.c).push(b);
  }
  return { ...data, classes: [...byClass.keys()].sort(), byClass, pools: new Map() };
}

function poolOf(D, base) {
  let p = D.pools.get(base);
  if (!p) {
    p = D.mods.map((m) => ({ m, w: weightFor(m.w, base.tagSet) })).filter((x) => x.w > 0);
    D.pools.set(base, p);
  }
  return p;
}

/** One random item. `classes`: limit to these item classes (empty = any). */
export function rollItem(D, { classes = [] } = {}) {
  const cls = pick(classes.length ? classes : D.classes);
  const ilvl = 1 + rand(82);
  const bases = D.byClass.get(cls).filter((b) => b.lvl <= ilvl);
  const base = bases.length ? pick(bases) : D.byClass.get(cls)[0];
  const r = Math.random();
  const rarity = r < 0.25 ? "Normal" : r < 0.6 ? "Magic" : "Rare";

  const mods = [];
  if (rarity !== "Normal") {
    const [maxP, maxS] = rarity === "Magic" ? [1, 1] : [3, 3];
    const want = rarity === "Magic" ? 1 + rand(2) : 4 + rand(3);
    const pool = poolOf(D, base).filter((x) => x.m.lvl <= ilvl);
    const families = new Set();
    let p = 0, s = 0;
    for (let i = 0; i < want; i++) {
      const choice = pickWeighted(pool, (x) =>
        families.has(x.m.f) || (x.m.g === "p" ? p >= maxP : s >= maxS) ? 0 : x.w,
      );
      if (!choice) break;
      families.add(choice.m.f);
      if (choice.m.g === "p") p++;
      else s++;
      mods.push({ g: choice.m.g, name: choice.m.n, lines: choice.m.l.map(rollLine) });
    }
    // prefixes are listed first, as on the item
    mods.sort((a, b) => (a.g === b.g ? 0 : a.g === "p" ? -1 : 1));
  }

  let name = base.n;
  let title = null; // rares have a name above the base
  if (rarity === "Magic") {
    const pre = mods.find((m) => m.g === "p")?.name;
    const suf = mods.find((m) => m.g === "s")?.name;
    name = [pre, base.n, suf].filter(Boolean).join(" ");
  } else if (rarity === "Rare") {
    const words = (list) => pickWeighted(list, (w) => weightFor(w.w, base.tagSet)) || pick(list);
    title = `${words(D.rarePrefix).t.trim()} ${words(D.rareSuffix).t.trim()}`;
  }

  const item = {
    id: Math.random().toString(36).slice(2),
    base,
    rarity,
    ilvl,
    title,
    name,
    implicits: base.imp.map(rollLine),
    mods: mods.flatMap((m) => m.lines),
    w: base.w,
    h: base.h,
  };
  item.text = itemText(item);
  return item;
}

/** The item as text, the way the game's search sees it (tooltip lines). */
export function itemText(it) {
  return [
    `Item Class: ${it.base.c}`,
    `Rarity: ${it.rarity}`,
    it.title, // rares: their name, then the base on the next line
    it.name,
    ...it.base.p,
    `Requires: ${it.base.r.join(", ")}`,
    `Item Level: ${it.ilvl}`,
    ...it.implicits,
    ...it.mods,
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Fill `pages` grids of cols x rows with random items, each placed at the first free spot scanning
 * down columns (as the game fills a stash tab). Returns [{ items: [{ ...item, x, y }] }].
 */
export function rollPages(D, opts) {
  const out = [];
  for (let p = 0; p < PAGES; p++) {
    const used = Array.from({ length: GRID.rows }, () => new Array(GRID.cols).fill(false));
    const fits = (x, y, w, h) => {
      if (x + w > GRID.cols || y + h > GRID.rows) return false;
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (used[j][i]) return false;
      return true;
    };
    const items = [];
    for (let tries = 0; tries < 120; tries++) {
      const it = rollItem(D, opts);
      let spot = null;
      for (let x = 0; x < GRID.cols && !spot; x++) for (let y = 0; y < GRID.rows && !spot; y++) if (fits(x, y, it.w, it.h)) spot = [x, y];
      if (!spot) continue;
      const [x, y] = spot;
      for (let j = y; j < y + it.h; j++) for (let i = x; i < x + it.w; i++) used[j][i] = true;
      items.push({ ...it, x, y });
    }
    out.push({ items });
  }
  return out;
}

/**
 * Split a search into terms the way the game does: spaces separate terms unless inside "quotes",
 * and a "!" in front negates the term, written either before or inside the quotes
 * (!"text" or "!text", the form regex tools such as poe.re produce).
 */
export function parseTerms(query) {
  const terms = [];
  const re = /(!?)"([^"]*)"?|(\S+)/g;
  let m;
  while ((m = re.exec(query))) {
    let neg = m[1] === "!";
    let src = m[2] !== undefined ? m[2] : m[3];
    if (src.startsWith("!") && src.length > 1) {
      neg = !neg;
      src = src.slice(1);
    }
    if (src) terms.push({ neg, src });
  }
  return terms;
}

/**
 * The game's search, as a matcher: every term must match, a negated term must not, and each term
 * is a case-insensitive regular expression tested against the item's text.
 * Returns { test(text), error } (error is set when a term isn't valid regex).
 */
export function compileSearch(query) {
  const compiled = [];
  for (const t of parseTerms(query)) {
    try {
      compiled.push({ neg: t.neg, re: new RegExp(t.src, "i") });
    } catch (e) {
      return { test: () => false, error: `“${t.src}” isn't valid regex: ${e.message.replace(/^.*?: /, "")}`, terms: 0 };
    }
  }
  return { test: (text) => compiled.every((c) => c.re.test(text) !== c.neg), error: null, terms: compiled.length };
}

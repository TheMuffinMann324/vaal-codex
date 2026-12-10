import { slug } from "../skills/ranges.js";

export const GEM_COLOUR = { str: "#d8614f", dex: "#6cbf6a", int: "#5f95e8", "": "#b8b0a2" };
export const COLOUR_NAME = { str: "Strength", dex: "Dexterity", int: "Intelligence" };

export const TYPES = [
  { id: "Skill", label: "Skill Gems", short: "Skills", icon: "uncut-skill-gem.png" },
  { id: "Spirit", label: "Spirit Gems", short: "Spirit", icon: "uncut-spirit-gem.png" },
  { id: "Support", label: "Support Gems", short: "Supports", icon: "uncut-support-gem.png" },
];

const cache = new WeakMap();

/** gems.json -> list with slug + search text, plus lookups. Cached per loaded file. */
export function prepareGems(data) {
  if (!cache.has(data)) {
    const list = data.list.map((g) => ({
      ...g,
      slug: slug(g.n),
      text: [g.n, g.k, g.cat, ...g.t, g.d || "", ...g.s1, ...g.s20, ...(g.q || []), ...sourceList(g), g.gr ? "granted" : ""].join("\n").toLowerCase(),
    }));
    cache.set(data, { list, bySlug: new Map(list.map((g) => [g.slug, g])), atlas: data.atlas, art: data.art });
  }
  return cache.get(data);
}

export const colourOf = (g) => GEM_COLOUR[g.col] ?? GEM_COLOUR[""];

/** Where a skill comes from besides gems: item types, unique items, passives (ascendancy: node). */
export function sourceList(g) {
  const s = g.src || {};
  return [...(s.items || []), ...(s.uniques || []), ...(s.passives || [])];
}

/** "Absent Amulet, Deadeye: Called Shots and 3 more" */
export function sourceText(g, max = 4) {
  const all = sourceList(g);
  if (!all.length) return null;
  return all.length > max ? `${all.slice(0, max).join(", ")} and ${all.length - max} more` : all.join(", ");
}

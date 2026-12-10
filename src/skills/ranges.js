// Merge a stat line at level 1 with the same line at level 20 into the game's range form:
// "Deals 8 to 12 Fire Damage" + "Deals 224 to 336 Fire Damage" -> "Deals (8–224) to (12–336) Fire Damage".
// Lines come back as segments: { t: "text" } or { n: "number or (range)" } so numbers can be coloured.

const NUM = /[+-]?\d+(?:\.\d+)?/g;
const skeleton = (s) => s.replace(NUM, "#");

function split(line) {
  const text = line.split(NUM);
  const nums = line.match(NUM) || [];
  return { text, nums };
}

function segments(text, nums) {
  const out = [];
  text.forEach((t, i) => {
    if (t) out.push({ t });
    if (i < nums.length) out.push({ n: nums[i] });
  });
  return out;
}

export function rangeLine(lo, hi) {
  const a = split(lo);
  if (hi === undefined || hi === lo) return segments(a.text, a.nums);
  const b = split(hi);
  const nums = a.nums.map((n, i) => {
    const m = b.nums[i];
    if (m === undefined || m === n) return n;
    const sign = n.startsWith("+") && m.startsWith("+") ? "+" : "";
    return `${sign}(${n.replace(/^\+/, "")}–${m.replace(/^\+/, "")})`;
  });
  return segments(a.text, nums);
}

/** Pair level-1 and level-20 lines that read the same apart from numbers, and merge each pair. */
export function rangeLines(level1 = [], level20 = []) {
  if (!level20.length) return level1.map((l) => rangeLine(l));
  const used = new Set();
  const out = [];
  for (const hi of level20) {
    const k = skeleton(hi);
    const i = level1.findIndex((l, j) => !used.has(j) && skeleton(l) === k);
    if (i >= 0) {
      used.add(i);
      out.push(rangeLine(level1[i], hi));
    } else out.push(rangeLine(hi));
  }
  level1.forEach((l, j) => !used.has(j) && out.push(rangeLine(l)));
  return out;
}

/** Quality lines are exported at 20% quality; show the first number as "(0–n)" like the game. */
export function qualityLine(line) {
  const { text, nums } = split(line);
  return segments(
    text,
    nums.map((n, i) => (i === 0 ? `${n.startsWith("+") ? "+" : ""}(0–${n.replace(/^\+/, "")})` : n)),
  );
}

export const slug = (name) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

import { useData } from "../data.js";

/** Every gem level in one table (gem-levels/<slug>.json): requirement, cost, damage and each stat that changes. */
export default function GemLevels({ g }) {
  if (!g.lvf) return null;
  return <Levels key={g.slug} g={g} />;
}

const NUM = /[+-]?\d+(?:\.\d+)?/g;

function buildColumns(data) {
  const cols = [];
  const add = (key, header, get) => {
    const vals = data.map(get);
    if (vals.some((v) => v !== null && v !== undefined && v !== "")) cols.push({ key, header, vals });
  };
  const varies = (get) => new Set(data.map((r) => JSON.stringify(get(r) ?? null))).size > 1;

  add("req", "Requires Level", (r) => r.req);
  for (const a of ["Str", "Dex", "Int"]) add(`attr:${a}`, a, (r) => r.attr?.[a]);
  const unit = data.find((r) => r.cost)?.cost.replace(/^[\d.]+\s*/, "");
  add("cost", unit || "Cost", (r) => r.cost?.match(NUM)?.[0]);
  add("res", "Spirit", (r) => r.res?.match(NUM)?.[0]);

  // attack damage per part ("Trap", "Projectiles"), or the skill's single figure
  const parts = [];
  for (const r of data) for (const s of r.sec) if (s.ad && !parts.includes(s.l ?? "")) parts.push(s.l ?? "");
  if (parts.length) {
    for (const p of parts) add(`ad:${p}`, p || "Damage", (r) => r.sec.find((s) => (s.l ?? "") === p)?.ad && `${r.sec.find((s) => (s.l ?? "") === p).ad}%`);
  } else if (data.some((r) => r.ad)) {
    add("ad", "Damage", (r) => r.ad && `${r.ad}%`);
  }
  if (varies((r) => r.crit)) add("crit", "Crit", (r) => r.crit && `${r.crit}%`);
  if (varies((r) => r.cd)) add("cd", "Cooldown", (r) => r.cd && `${r.cd}s`);
  if (varies((r) => r.u)) add("u", "Uses", (r) => r.u);

  // every stat line whose numbers change between levels, matched by its wording
  const keys = [];
  const cells = data.map((r) => {
    const m = new Map();
    for (const s of r.sec) {
      for (const line of s.s) {
        const tpl = line.replace(NUM, "#");
        const key = `${s.l ?? ""}|${tpl}`;
        if (!keys.some((k) => k.key === key)) keys.push({ key, label: s.l, tpl });
        m.set(key, (line.match(NUM) || []).join("–"));
      }
    }
    return m;
  });
  for (const k of keys) {
    const vals = cells.map((m) => m.get(k.key) ?? "");
    if (new Set(vals).size > 1) cols.push({ key: k.key, header: k.tpl, sub: k.label, vals, stat: true });
  }
  return cols;
}

function Levels({ g }) {
  const { data, error } = useData(`gem-levels/${g.slug}.json`);
  if (error) return null;
  if (!data) return <div className="mx-5 mb-5 h-24 animate-pulse rounded-xl border border-iron bg-soot md:mx-7" />;
  const cols = buildColumns(data);

  return (
    <section className="border-t border-iron p-5 md:p-7">
      <h3 className="mb-3 font-heading text-[18px] text-[#e0a944]">
        Level Effect <span className="text-ash">/{data.length}</span>
      </h3>
      <div className="overflow-x-auto rounded-lg border border-iron">
        <table className="w-full min-w-max border-collapse text-[13.5px] tabular-nums">
          <thead>
            <tr className="border-b border-iron bg-[#101318] text-left">
              <th className="px-3 py-2.5 font-bold text-white">Level</th>
              {cols.map((c) => (
                <th key={c.key} className="max-w-56 px-3 py-2.5 align-bottom font-bold text-white" title={c.stat ? c.header : undefined}>
                  {c.sub && <div className="text-[11px] font-semibold text-ash">{c.sub}</div>}
                  <div className={c.stat ? "line-clamp-2 text-[12.5px] font-semibold whitespace-normal" : ""}>{c.header}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={r.lv} className={i % 2 ? "bg-[#0b0d11]" : "bg-[#14171d]"}>
                <td className="border-t border-iron/60 px-3 py-2.5 text-bone">{r.lv}</td>
                {cols.map((c) => (
                  <td key={c.key} className="border-t border-iron/60 px-3 py-2.5 text-bone">
                    {c.vals[i] ?? ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

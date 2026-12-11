import { useEffect, useState } from "react";
import { useData } from "../data.js";
import { cn } from "@/lib/utils";

/** Level picker for a gem: every gem level's requirement, cost, damage and stats (gem-levels/<slug>.json). */
export default function GemLevels({ g }) {
  if (!g.lvf) return null;
  return <Levels key={g.slug} g={g} />;
}

function Levels({ g }) {
  const { data, error } = useData(`gem-levels/${g.slug}.json`);
  const [lv, setLv] = useState(1);
  useEffect(() => setLv(1), [g]);
  if (error) return null;
  if (!data) return <div className="h-24 animate-pulse rounded-xl border border-iron bg-soot" />;
  const max = data.length;
  const row = data[Math.min(lv, max) - 1];
  const facts = [
    ["Requires level", row.req],
    ["Cost", row.cost],
    ["Reservation", row.res],
    ["Attack damage", row.ad && `${row.ad}% of base`],
    ["Critical hit chance", row.crit && `${row.crit}%`],
    ["Cooldown", row.cd && `${row.cd.toFixed(2)} sec`],
    ["Uses", row.u],
  ].filter(([, v]) => v !== null && v !== undefined && v !== "");
  const quick = [1, 5, 10, 15, 20, max].filter((v, i, a) => v <= max && a.indexOf(v) === i);

  return (
    <section className="border-t border-iron p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[15px] font-bold text-white">
          Gem level <span className="text-bronze tabular-nums">{row.lv}</span>
          <span className="ml-1 text-[13px] font-medium text-ash">of {max}</span>
        </h3>
        <div className="flex gap-1">
          {quick.map((v) => (
            <button
              key={v}
              onClick={() => setLv(v)}
              className={cn(
                "h-7 min-w-9 rounded-md border px-2 text-[12.5px] font-bold tabular-nums",
                lv === v ? "border-bronze bg-bronze text-[#17110a]" : "border-iron bg-raise text-bone hover:border-[#3a404c]",
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <input
        type="range"
        min={1}
        max={max}
        value={lv}
        onChange={(e) => setLv(+e.target.value)}
        aria-label="Gem level"
        className="mt-3 w-full accent-[#e0a944]"
      />

      <div className="mt-4 grid gap-5 md:grid-cols-[260px_1fr]">
        <dl className="self-start rounded-xl border border-iron bg-soot px-4">
          {facts.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 border-b border-iron py-2 text-[13.5px] last:border-0">
              <dt className="text-ash">{k}</dt>
              <dd className="text-right font-semibold text-white tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="space-y-3">
          {row.sec.map((s, i) => (
            <div key={i}>
              {s.l && <div className="mb-1 text-[12px] font-bold tracking-wide text-ash uppercase">{s.l}</div>}
              <ul className="space-y-0.5 text-[13.5px] text-[#8888ff]">
                {s.s.map((l, j) => (
                  <li key={j}>{l}</li>
                ))}
              </ul>
            </div>
          ))}
          {!row.sec.length && <p className="text-[13px] text-ash">No stats at this level.</p>}
        </div>
      </div>
    </section>
  );
}

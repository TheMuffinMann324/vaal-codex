import { useEffect, useMemo, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useData, dataUrl } from "../data.js";
import { CLASS_ORDER, createTreeView, prepare, title } from "../tree/engine.js";
import { prepareGems, colourOf } from "../lib/gems.js";
import { href } from "../lib/route.js";
import AtlasIcon from "../components/AtlasIcon.jsx";
import GameIcon from "../components/GameIcon.jsx";
import { SITE_NAME } from "../components/SiteHeader.jsx";

/** A still render of the real passive tree. `frame(W, H)` picks the zoom and centre. */
function TreeStill({ tree, frame, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const view = createTreeView(ref.current, tree, dataUrl(tree.atlas.src), {
      interactive: false,
      filter: { asc: false, unused: false },
      frame,
    });
    return () => view.destroy();
  }, [tree, frame]);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

const heroFrame = (W, H) => {
  const wide = W >= 1000;
  return { scale: (H * (wide ? 1.35 : 1.1)) / 18000, ox: W * (wide ? 0.7 : 0.5), oy: H * 0.5 };
};
const cardFrame = (W, H) => ({ scale: (Math.max(W, H) * 2.4) / 18000, ox: W * 0.5, oy: H * 0.62 });

const when = (t) => new Date(t * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function Home() {
  const treeData = useData("tree.json").data;
  const gemsData = useData("gems.json").data;
  const tree = treeData && prepare(treeData);
  const gems = gemsData && prepareGems(gemsData);

  const keystones = useMemo(
    () => (tree ? tree.nodes.filter((n) => n.k === "keystone" && !n.u).sort((a, b) => a.n.localeCompare(b.n)) : []),
    [tree],
  );
  const gemCount = useMemo(() => {
    const c = {};
    for (const g of gems?.list || []) c[g.k] = (c[g.k] || 0) + 1;
    return c;
  }, [gems]);
  const mosaic = useMemo(() => {
    const skills = (gems?.list || []).filter((g) => g.k !== "Support");
    const step = Math.max(1, Math.floor(skills.length / 21));
    return skills.filter((_, i) => i % step === 0).slice(0, 21);
  }, [gems]);

  const stats = [
    ["Passive skills", tree?.nodes.filter((n) => !n.u && n.k !== "mastery").length],
    ["Notables", tree?.counts.notable],
    ["Keystones", tree?.counts.keystone],
    ["Skill gems", gems?.list.length],
  ];

  return (
    <div className="bg-soot">
      {/* hero */}
      <section className="relative overflow-hidden border-b border-iron">
        {tree && <TreeStill tree={tree} frame={heroFrame} className="absolute inset-0 block size-full opacity-90" />}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#0c0e12_0%,rgb(12_14_18/0.94)_30%,rgb(12_14_18/0.35)_60%,rgb(12_14_18/0.1)_100%)] max-lg:bg-[linear-gradient(0deg,#0c0e12_10%,rgb(12_14_18/0.8)_55%,rgb(12_14_18/0.35))]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-soot to-transparent" />

        <div className="relative mx-auto max-w-[1240px] px-5 pt-24 pb-14 md:px-8 md:pt-32 md:pb-16">
          <div className="max-w-[580px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-iron bg-stone/80 py-1 pr-3 pl-1.5 text-[13px] font-medium text-ash">
              {treeData?.ptr ? (
                <span className="rounded-full bg-[#2a2440] px-2 py-0.5 text-[12px] font-semibold text-[#c9b6ee]">{treeData.ptr.label}</span>
              ) : (
                <span className="rounded-full bg-[#1f2a1f] px-2 py-0.5 text-[12px] font-semibold text-[#8fd18a]">Live</span>
              )}
              {!treeData
                ? "Loading game data"
                : treeData.ptr
                  ? `${treeData.ptr.league} passive tree, with Duelist and Shadow`
                  : `Game data from ${when(treeData.generated)}`}
            </div>
            <h1 className="mt-6 font-heading text-[44px] leading-[1.04] font-extrabold tracking-[-0.035em] text-white md:text-[64px]">
              Plan your build with data straight from the game.
            </h1>
            <p className="mt-5 max-w-[480px] text-[17px] leading-relaxed text-ash">
              Explore the full Path of Exile 2 passive tree and look up every skill, spirit and support gem with its
              in-game tooltip.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={href("tree")}
                className="inline-flex h-12 items-center gap-2.5 rounded-lg bg-bronze pr-5 pl-3 text-[15px] font-bold text-[#17110a] hover:bg-[#ebb757]"
              >
                <GameIcon name="book-of-skill.png" className="size-7" />
                Open Passive Tree
              </a>
              <a
                href={href("skills")}
                className="inline-flex h-12 items-center gap-2.5 rounded-lg border border-[#2e3440] bg-stone/80 pr-5 pl-3 text-[15px] font-bold text-bone hover:border-[#3d4553] hover:bg-raise"
              >
                <GameIcon name="uncut-skill-gem.png" className="size-7" />
                Browse Skill Gems
              </a>
            </div>
          </div>

          <dl className="mt-20 grid max-w-[720px] grid-cols-2 gap-px overflow-hidden rounded-xl border border-iron bg-iron sm:grid-cols-4">
            {stats.map(([label, v]) => (
              <div key={label} className="flex flex-col-reverse bg-stone/90 px-5 py-4">
                <dt className="text-[13px] font-medium text-ash">{label}</dt>
                <dd className="text-[26px] font-extrabold tracking-[-0.03em] text-white tabular-nums">
                  {v === undefined ? "–" : v.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        {/* the two tools */}
        <section className="grid gap-5 py-16 md:grid-cols-2">
          <a href={href("tree")} className="group overflow-hidden rounded-2xl border border-iron bg-stone hover:border-[#323946]">
            <div className="relative h-56 overflow-hidden border-b border-iron bg-soot">
              {tree && <TreeStill tree={tree} frame={cardFrame} className="absolute inset-0 block size-full" />}
              <div className="absolute inset-0 bg-gradient-to-t from-stone/70 to-transparent" />
            </div>
            <div className="flex items-start gap-4 p-6">
              <GameIcon name="book-of-skill.png" className="size-11" />
              <div className="flex-1">
                <h2 className="flex items-center gap-1.5 font-heading text-[20px] text-white">
                  Passive Tree
                  <ArrowUpRight className="size-4 text-ash group-hover:text-bronze" />
                </h2>
                <p className="mt-1 text-ash">
                  Plan a build: pick a class and ascendancy, click passives to take the shortest path, and share the
                  link. Search all {tree ? tree.nodes.length.toLocaleString() : "…"} nodes.
                </p>
              </div>
            </div>
          </a>

          <a href={href("skills")} className="group overflow-hidden rounded-2xl border border-iron bg-stone hover:border-[#323946]">
            <div className="relative h-56 overflow-hidden border-b border-iron bg-soot">
              <div className="absolute inset-0 grid grid-cols-7 place-items-center gap-3 p-5">
                {gems &&
                  mosaic.map((g) => (
                    <AtlasIcon
                      key={g.slug}
                      atlas={gems.atlas}
                      index={g.i}
                      size={48}
                      className="rounded-lg border"
                      style={{ borderColor: `color-mix(in srgb, ${colourOf(g)} 45%, #232833)` }}
                    />
                  ))}
              </div>
              <div className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_45%,transparent,rgb(19_22_28/0.85))]" />
            </div>
            <div className="flex items-start gap-4 p-6">
              <GameIcon name="uncut-skill-gem.png" className="size-11" />
              <div className="flex-1">
                <h2 className="flex items-center gap-1.5 font-heading text-[20px] text-white">
                  Skill Gems
                  <ArrowUpRight className="size-4 text-ash group-hover:text-bronze" />
                </h2>
                <p className="mt-1 text-ash">
                  {gemCount.Skill ?? "…"} skills, {gemCount.Spirit ?? "…"} spirit gems and {gemCount.Support ?? "…"}{" "}
                  supports, filterable by colour, type and category.
                </p>
              </div>
            </div>
          </a>
        </section>

        {/* keystones */}
        <section className="pb-16">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-[26px] text-white">Keystones</h2>
              <p className="mt-1 text-ash">Build-defining passives. Select one to see it on the tree.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {!tree && Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
            {keystones.map((n) => (
              <a
                key={n.id}
                href={href("tree", n.id)}
                className="flex gap-4 rounded-xl border border-iron bg-stone p-4 hover:border-[#323946] hover:bg-raise"
              >
                <AtlasIcon atlas={tree.atlas} index={n.i} size={48} className="socket rounded-lg" />
                <div className="min-w-0">
                  <div className="text-[15px] font-bold text-white">{title(n)}</div>
                  <ul className="mt-1 space-y-0.5 text-[13.5px] leading-snug text-[#9eb0e6]">
                    {n.s.slice(0, 3).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* ascendancies, by class: each opens a new build with that ascendancy in the tree's centre */}
        <section className="border-t border-iron py-16">
          <h2 className="font-heading text-[26px] text-white">Start from an ascendancy</h2>
          <p className="mt-1 text-ash">Pick one to open the planner with it already chosen.</p>
          <div className="mt-8 space-y-6">
            {CLASS_ORDER.map((cls) => {
              const discs = (tree?.discs || []).filter((d) => d.cls === cls);
              if (!discs.length) return null;
              return (
                <div key={cls} className="grid gap-3 md:grid-cols-[140px_minmax(0,1fr)] md:items-center">
                  <h3 className="text-[15px] font-bold text-bone">{cls}</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {discs.map((d) => (
                      <a
                        key={d.name}
                        href={href("tree", `b~${cls}~${d.start.id}~`)}
                        className="group relative h-24 overflow-clip rounded-xl border border-iron bg-soot hover:border-[#5c4d86]"
                      >
                        {d.art && <img src={dataUrl(d.art)} alt="" loading="lazy" className="absolute inset-0 size-full scale-[1.4] object-cover opacity-70 group-hover:opacity-90" />}
                        <span className="absolute inset-0 bg-gradient-to-r from-soot/90 via-soot/40 to-transparent" />
                        <span className="absolute bottom-3 left-4 text-[16px] font-bold text-white">{d.name}</span>
                        {d.preview && (
                          <span className="absolute top-2.5 right-2.5 rounded bg-[#2a2440]/90 px-1.5 py-px text-[11px] font-bold text-[#c9b6ee]">1.0 preview</span>
                        )}
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>      </div>

      <footer className="border-t border-iron">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-5 py-8 text-[13px] text-ash md:px-8">
          <span className="flex items-center gap-2.5">
            <GameIcon name="vaal-orb.png" className="size-6" />
            <span className="font-bold text-bone">{SITE_NAME}</span>
          </span>
          <span>Fan project, not affiliated with Grinding Gear Games. Game art and data belong to them.</span>
        </div>
      </footer>
    </div>
  );
}

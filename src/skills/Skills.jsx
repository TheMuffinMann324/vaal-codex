import { memo, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, LayoutGrid, Rows3, Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useData } from "../data.js";
import { prepareGems, colourOf, TYPES, GEM_COLOUR, COLOUR_NAME } from "../lib/gems.js";
import { go } from "../lib/route.js";
import Loading from "../components/Loading.jsx";
import AtlasIcon from "../components/AtlasIcon.jsx";
import GameIcon from "../components/GameIcon.jsx";
import GemTooltip from "./GemTooltip.jsx";
import GemDialog from "./GemDialog.jsx";

const COLOURS = [
  { id: "str", label: "Strength" },
  { id: "dex", label: "Dexterity" },
  { id: "int", label: "Intelligence" },
  { id: "", label: "Hybrid or none" },
];
const SORTS = {
  name: { label: "Name", key: (g) => g.n },
  level: { label: "Level", key: (g) => g.lr?.[0] ?? 0 },
  category: { label: "Category", key: (g) => (g.k === "Support" ? "~" : g.cat) },
};
const VIEW_KEY = "vaal-codex-gem-view";
// gems you can find vs. skills only items or passives grant (Cast on Critical, Called Shots...)
const SOURCES = [
  { id: "gem", label: "Gems you can find", test: (g) => !g.gr },
  { id: "granted", label: "Granted by items or passives", test: (g) => !!g.gr },
];

export default function Skills({ slugParam }) {
  const { data, error } = useData("gems.json");
  if (!data) return <Loading error={error} what="skill gems" />;
  return <SkillsPage gems={prepareGems(data)} slugParam={slugParam} />;
}

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Facet({ title, children }) {
  return (
    <section className="border-b border-iron py-4 last:border-0">
      <h3 className="mb-2 text-[12.5px] font-bold text-white">{title}</h3>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

function FacetRow({ on, onClick, count, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[13.5px] font-semibold",
        on ? "bg-raise text-white" : "text-bone hover:bg-raise/60",
      )}
    >
      <span
        className={cn(
          "grid size-4 flex-none place-items-center rounded-[4px] border",
          on ? "border-bronze bg-bronze text-[#17110a]" : "border-[#3a404c]",
        )}
      >
        {on && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
      <span className="text-[12px] font-medium text-ash tabular-nums">{count}</span>
    </button>
  );
}

function Filters({ gems, f, set }) {
  const [allCats, setAllCats] = useState(false);
  const count = (pred) => gems.list.filter(pred).length;
  const categories = useMemo(() => {
    const c = {};
    for (const g of gems.list) if (g.k !== "Support") c[g.cat] = (c[g.cat] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [gems]);
  const weapons = useMemo(() => {
    const c = {};
    for (const g of gems.list) if (g.w) c[g.w] = (c[g.w] || 0) + 1;
    return Object.entries(c).sort((a, b) => b[1] - a[1]);
  }, [gems]);
  return (
    <div>
      <Facet title="Gem type">
        {TYPES.map((t) => (
          <FacetRow key={t.id} on={f.types.includes(t.id)} onClick={() => set({ types: toggle(f.types, t.id) })} count={count((g) => g.k === t.id)}>
            <GameIcon name={t.icon} className="size-5 flex-none" />
            {t.label}
          </FacetRow>
        ))}
      </Facet>
      <Facet title="Source">
        {SOURCES.map((o) => (
          <FacetRow key={o.id} on={f.sources.includes(o.id)} onClick={() => set({ sources: toggle(f.sources, o.id) })} count={count(o.test)}>
            {o.label}
          </FacetRow>
        ))}
      </Facet>
      <Facet title="Colour">
        {COLOURS.map((c) => (
          <FacetRow key={c.id || "none"} on={f.colours.includes(c.id)} onClick={() => set({ colours: toggle(f.colours, c.id) })} count={count((g) => g.col === c.id)}>
            <span className="size-2.5 flex-none rounded-full" style={{ background: GEM_COLOUR[c.id] }} />
            {c.label}
          </FacetRow>
        ))}
      </Facet>
      <Facet title="Category">
        {(allCats ? categories : categories.slice(0, 7)).map(([c, n]) => (
          <FacetRow key={c} on={f.cats.includes(c)} onClick={() => set({ cats: toggle(f.cats, c) })} count={n}>
            {c}
          </FacetRow>
        ))}
        {categories.length > 7 && (
          <button onClick={() => setAllCats(!allCats)} className="px-2 pt-1 text-[12.5px] font-bold text-bronze hover:underline">
            {allCats ? "Show fewer" : `Show all ${categories.length}`}
          </button>
        )}
      </Facet>
      <Facet title="Weapon">
        {weapons.slice(0, 10).map(([w, n]) => (
          <FacetRow key={w} on={f.weapons.includes(w)} onClick={() => set({ weapons: toggle(f.weapons, w) })} count={n}>
            {w}
          </FacetRow>
        ))}
      </Facet>
    </div>
  );
}

function SkillsPage({ gems, slugParam }) {
  const [f, setF] = useState({ query: "", types: [], colours: [], cats: [], weapons: [], sources: [] });
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));
  const [sort, setSort] = useState({ by: "name", dir: 1 });
  const [view, setView] = useState(() => localStorage.getItem(VIEW_KEY) || "grid");
  useEffect(() => localStorage.setItem(VIEW_KEY, view), [view]);
  const q = useDeferredValue(f.query.trim().toLowerCase());
  const searchRef = useRef(null);

  const shown = useMemo(() => {
    const key = SORTS[sort.by].key;
    return gems.list
      .filter(
        (g) =>
          (!f.types.length || f.types.includes(g.k)) &&
          (!f.colours.length || f.colours.includes(g.col)) &&
          (!f.cats.length || (g.k !== "Support" && f.cats.includes(g.cat))) &&
          (!f.weapons.length || f.weapons.includes(g.w)) &&
          (!f.sources.length || SOURCES.some((o) => f.sources.includes(o.id) && o.test(g))) &&
          (!q || g.text.includes(q)),
      )
      .sort((a, b) => {
        const x = key(a), y = key(b);
        return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * sort.dir || a.n.localeCompare(b.n);
      });
  }, [gems, f.types, f.colours, f.cats, f.weapons, f.sources, q, sort]);
  const groups = useMemo(
    () => TYPES.map((t) => ({ ...t, items: shown.filter((g) => g.k === t.id) })).filter((t) => t.items.length),
    [shown],
  );

  const chips = [
    ...f.types.map((v) => ({ label: TYPES.find((t) => t.id === v).label, clear: () => set({ types: toggle(f.types, v) }) })),
    ...f.colours.map((v) => ({ label: COLOURS.find((c) => c.id === v).label, clear: () => set({ colours: toggle(f.colours, v) }) })),
    ...f.cats.map((v) => ({ label: v, clear: () => set({ cats: toggle(f.cats, v) }) })),
    ...f.weapons.map((v) => ({ label: v, clear: () => set({ weapons: toggle(f.weapons, v) }) })),
    ...f.sources.map((v) => ({ label: SOURCES.find((o) => o.id === v).label, clear: () => set({ sources: toggle(f.sources, v) }) })),
  ];
  const filtered = chips.length > 0 || !!f.query;
  const reset = () => setF({ query: "", types: [], colours: [], cats: [], weapons: [], sources: [] });

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && !/input|textarea/i.test(document.activeElement?.tagName)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // in-game tooltip on hover (mouse only), shown straight away like the game does
  const [hover, setHover] = useState(null);
  const onHover = useCallback((g, el) => {
    if (!g) return setHover(null);
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setHover({ g, rect: el.getBoundingClientRect() });
  }, []);
  useEffect(() => {
    const scroller = document.getElementById("skills-scroll");
    const clear = () => setHover(null);
    scroller?.addEventListener("scroll", clear, { passive: true });
    return () => scroller?.removeEventListener("scroll", clear);
  }, []);

  const open = gems.bySlug.get(slugParam);
  const order = shown.includes(open) ? shown : gems.list;
  const openGem = useCallback((g) => {
    setHover(null);
    go("skills", g.slug);
  }, []);

  const sortBy = (by) => setSort((s) => (s.by === by ? { by, dir: -s.dir } : { by, dir: 1 }));

  return (
    <div className="min-h-full">
      <div className="mx-auto grid max-w-[1480px] gap-8 px-4 pt-8 pb-24 md:px-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* ---------- filters ---------- */}
        <aside className="sticky top-6 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto pr-1 lg:block">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-white">Filters</h2>
            {filtered && (
              <button onClick={reset} className="text-[12.5px] font-bold text-bronze hover:underline">
                Clear all
              </button>
            )}
          </div>
          <Filters gems={gems} f={f} set={set} />
        </aside>

        <main className="min-w-0">
          <div className="flex items-end gap-4">
            <GameIcon name="uncut-skill-gem.png" className="size-14" />
            <div>
              <h1 className="text-[30px] leading-none font-extrabold tracking-[-0.03em] text-white">Skill Gems</h1>
              <p className="mt-2 text-[14px] text-ash">
                Every skill, spirit and support gem. Hover one for its in-game tooltip; select it for details and a link.
              </p>
            </div>
          </div>

          {/* toolbar */}
          <div className="sticky top-0 z-20 -mx-1 mt-6 bg-soot/95 px-1 py-3 backdrop-blur">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-56 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ash" />
                <Input
                  ref={searchRef}
                  value={f.query}
                  onChange={(e) => set({ query: e.target.value })}
                  onKeyDown={(e) => e.key === "Escape" && set({ query: "" })}
                  placeholder="Search names, tags and stats"
                  className="h-10 rounded-lg border-iron bg-stone pr-10 pl-9 text-[14px] placeholder:text-ash"
                />
                {f.query ? (
                  <button
                    onClick={() => set({ query: "" })}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ash hover:text-bone"
                    aria-label="Clear search"
                  >
                    <X className="size-4" />
                  </button>
                ) : (
                  <Kbd className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md border border-iron bg-soot font-sans">/</Kbd>
                )}
              </div>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="h-10 font-semibold lg:hidden">
                    <SlidersHorizontal /> Filters{chips.length ? ` (${chips.length})` : ""}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] overflow-y-auto border-iron bg-stone p-4">
                  <SheetHeader className="p-0">
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <Filters gems={gems} f={f} set={set} />
                </SheetContent>
              </Sheet>

              <div className="flex h-10 items-center gap-1 rounded-lg border border-iron bg-stone p-1" role="group" aria-label="Sort by">
                <span className="px-2 text-[12.5px] font-semibold text-ash">Sort</span>
                {Object.entries(SORTS).map(([id, s]) => (
                  <button
                    key={id}
                    onClick={() => sortBy(id)}
                    aria-pressed={sort.by === id}
                    className={cn(
                      "flex h-full items-center gap-1 rounded-md px-2.5 text-[13px] font-semibold",
                      sort.by === id ? "bg-raise text-white shadow-[inset_0_0_0_1px_#2e3440]" : "text-ash hover:text-bone",
                    )}
                  >
                    {s.label}
                    {sort.by === id && (sort.dir > 0 ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />)}
                  </button>
                ))}
              </div>

              <div className="flex h-10 items-center gap-1 rounded-lg border border-iron bg-stone p-1" role="group" aria-label="View">
                {[
                  ["grid", LayoutGrid, "Grid view"],
                  ["table", Rows3, "Table view"],
                ].map(([id, Icon, label]) => (
                  <button
                    key={id}
                    onClick={() => setView(id)}
                    aria-label={label}
                    aria-pressed={view === id}
                    title={label}
                    className={cn(
                      "grid h-full w-9 place-items-center rounded-md",
                      view === id ? "bg-raise text-white shadow-[inset_0_0_0_1px_#2e3440]" : "text-ash hover:text-bone",
                    )}
                  >
                    <Icon className="size-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-2.5 flex min-h-7 flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[13px] font-semibold text-ash tabular-nums">
                {shown.length === gems.list.length ? `${gems.list.length} gems` : `${shown.length} of ${gems.list.length} gems`}
              </span>
              {chips.map((c) => (
                <button
                  key={c.label}
                  onClick={c.clear}
                  className="flex items-center gap-1 rounded-full border border-iron bg-stone py-0.5 pr-1.5 pl-2.5 text-[12.5px] font-semibold text-bone hover:border-[#3d4553]"
                  aria-label={`Remove filter ${c.label}`}
                >
                  {c.label}
                  <X className="size-3.5 text-ash" />
                </button>
              ))}
            </div>
          </div>

          {shown.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[#2e3440] py-20 text-center">
              <p className="text-[16px] font-bold text-white">No gems match these filters</p>
              <p className="mt-1 text-ash">Try a shorter search, or clear the filters to see all {gems.list.length} gems.</p>
              <Button variant="outline" className="mt-5 font-semibold" onClick={reset}>
                Clear filters
              </Button>
            </div>
          )}

          {view === "grid" ? (
            groups.map((group) => (
              <section key={group.id} className="mt-6 mb-10">
                <div className="mb-3 flex items-center gap-2.5">
                  <GameIcon name={group.icon} className="size-7" />
                  <h2 className="text-[17px] font-bold text-white">{group.label}</h2>
                  <span className="rounded-full border border-iron bg-stone px-2 py-0.5 text-[12px] font-semibold text-ash tabular-nums">
                    {group.items.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {group.items.map((g) => (
                    <GemTile key={g.slug} g={g} atlas={gems.atlas} onHover={onHover} onOpen={openGem} />
                  ))}
                </div>
              </section>
            ))
          ) : (
            shown.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-xl border border-iron">
                <table className="w-full min-w-[760px] text-left text-[13.5px]">
                  <thead className="bg-stone text-[12px] font-bold text-ash">
                    <tr>
                      {[
                        ["Gem", "name"],
                        ["Category", "category"],
                        ["Colour"],
                        ["Weapon"],
                        ["Level", "level"],
                        ["Cost"],
                        ["Tags"],
                      ].map(([h, s]) => (
                        <th key={h} className="border-b border-iron px-3 py-2.5 font-bold">
                          {s ? (
                            <button onClick={() => sortBy(s)} className="flex items-center gap-1 hover:text-white">
                              {h}
                              {sort.by === s && (sort.dir > 0 ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />)}
                            </button>
                          ) : (
                            h
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((g) => (
                      <GemRow key={g.slug} g={g} atlas={gems.atlas} onHover={onHover} onOpen={openGem} />
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </main>
      </div>

      {hover && <HoverTooltip {...hover} atlas={gems.atlas} />}
      <GemDialog g={open} gems={gems} order={order} onClose={() => go("skills")} />
    </div>
  );
}

/** Marks a skill that only items or passives grant (it never drops as a gem). */
function GrantedTag() {
  return <span className="flex-none rounded bg-[#2a2440] px-1.5 py-px text-[10.5px] font-bold text-[#c9b6ee]">Granted</span>;
}

const GemTile = memo(function GemTile({ g, atlas, onHover, onOpen }) {
  const c = colourOf(g);
  const tags = g.t.filter((t) => t !== g.cat && t !== "Support").slice(0, 3);
  return (
    <button
      onClick={() => onOpen(g)}
      onMouseEnter={(e) => onHover(g, e.currentTarget)}
      onMouseLeave={() => onHover(null)}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 70px" }}
      className="flex items-center gap-3 rounded-xl border border-iron bg-stone p-2.5 pr-3 text-left hover:border-[#343b48] hover:bg-raise"
    >
      <AtlasIcon atlas={atlas} index={g.i} size={46} className="rounded-lg border" style={{ borderColor: `color-mix(in srgb, ${c} 50%, #232833)` }} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[14.5px] leading-tight font-bold text-white">{g.n}</span>
          {g.gr && <GrantedTag />}
        </div>
        <div className="mt-1 truncate text-[12.5px] font-medium text-ash">
          <span className="font-semibold" style={{ color: c }}>
            {g.k === "Support" ? "Support" : g.cat}
          </span>
          {tags.length > 0 && <span>, {tags.join(", ").toLowerCase()}</span>}
        </div>
      </div>
      {g.lr?.[0] > 1 && <span className="flex-none text-[12px] font-semibold text-ash tabular-nums">Lv {g.lr[0]}</span>}
    </button>
  );
});

const GemRow = memo(function GemRow({ g, atlas, onHover, onOpen }) {
  const c = colourOf(g);
  return (
    <tr
      onClick={() => onOpen(g)}
      onMouseEnter={(e) => onHover(g, e.currentTarget)}
      onMouseLeave={() => onHover(null)}
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 49px" }}
      className="cursor-pointer border-b border-iron last:border-0 hover:bg-raise"
    >
      <td className="px-3 py-2">
        <a
          href={`#/skills/${g.slug}`}
          onClick={(e) => e.preventDefault()}
          className="flex items-center gap-2.5 font-bold text-white"
          tabIndex={-1}
        >
          <AtlasIcon atlas={atlas} index={g.i} size={32} className="rounded-md border" style={{ borderColor: `color-mix(in srgb, ${c} 50%, #232833)` }} />
          {g.n}
          {g.gr && <GrantedTag />}
        </a>
      </td>
      <td className="px-3 py-2 font-semibold" style={{ color: c }}>
        {g.k === "Support" ? "Support" : g.cat}
      </td>
      <td className="px-3 py-2 text-bone">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: c }} />
          {COLOUR_NAME[g.col] || (g.a.length > 1 ? "Hybrid" : "None")}
        </span>
      </td>
      <td className="px-3 py-2 text-bone">{g.w || <span className="text-ash">Any</span>}</td>
      <td className="px-3 py-2 text-bone tabular-nums">{g.lr?.[0] ?? <span className="text-ash">–</span>}</td>
      <td className="px-3 py-2 text-bone">{g.cr?.[0] || g.cost || (g.res ? `${g.res} Spirit` : <span className="text-ash">–</span>)}</td>
      <td className="max-w-[260px] truncate px-3 py-2 text-ash">{g.t.filter((t) => t !== g.cat).join(", ")}</td>
    </tr>
  );
});

function HoverTooltip({ g, rect, atlas }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    const el = ref.current.getBoundingClientRect();
    const gap = 10;
    let left = rect.right + gap;
    if (left + el.width > window.innerWidth - 8) left = rect.left - el.width - gap;
    if (left < 8) left = Math.max(8, Math.min(window.innerWidth - el.width - 8, rect.left));
    let top = Math.max(64, Math.min(rect.top, window.innerHeight - el.height - 8));
    // table rows are wide: put the tooltip below or above the row instead of beside it
    if (rect.width > 600) {
      left = Math.min(window.innerWidth - el.width - 8, rect.left + 48);
      top = rect.bottom + 6 + el.height < window.innerHeight ? rect.bottom + 6 : Math.max(64, rect.top - el.height - 6);
    }
    setPos({ left, top });
  }, [rect, g]);
  return (
    <div ref={ref} className="pointer-events-none fixed z-40 w-[430px]" style={pos ? pos : { left: -9999, top: 0, visibility: "hidden" }}>
      <GemTooltip g={g} atlas={atlas} compact />
    </div>
  );
}

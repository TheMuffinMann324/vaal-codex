import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useData, dataUrl } from "../data.js";
import Loading from "../components/Loading.jsx";
import GameIcon from "../components/GameIcon.jsx";

// in-game tooltip colours
const UNIQUE = "#af6025";
const MAGIC = "#8888ff";

export default function Uniques({ param }) {
  const { data, error } = useData("uniques.json");
  const list = useMemo(
    () =>
      data?.list.map((u) => ({
        ...u,
        text: [u.n, u.b, u.c, u.ic, ...(u.im || []), ...(u.x || []), ...(u.rm || []), u.f || ""].join("\n").toLowerCase(),
      })),
    [data],
  );
  if (!data) return <Loading error={error} what="unique items" />;
  return <UniquesPage list={list} initialQuery={param} />;
}

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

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

function Filters({ list, f, set }) {
  const cats = useMemo(() => {
    const c = {};
    for (const u of list) c[u.c] = (c[u.c] || 0) + 1;
    return Object.entries(c).sort((a, b) => a[0].localeCompare(b[0]));
  }, [list]);
  return (
    <div>
      <section className="border-b border-iron py-4">
        <h3 className="mb-2 text-[12.5px] font-bold text-white">Patch</h3>
        <FacetRow on={f.onlyNew} onClick={() => set({ onlyNew: !f.onlyNew })} count={list.filter((u) => u.new).length}>
          New this patch
        </FacetRow>
      </section>
      <section className="py-4">
        <h3 className="mb-2 text-[12.5px] font-bold text-white">Item type</h3>
        <div className="space-y-0.5">
          {cats.map(([c, n]) => (
            <FacetRow key={c} on={f.cats.includes(c)} onClick={() => set({ cats: toggle(f.cats, c) })} count={n}>
              {c}
            </FacetRow>
          ))}
        </div>
      </section>
    </div>
  );
}

function Lines({ lines, colour, className }) {
  if (!lines?.length) return null;
  return (
    <div className={cn("space-y-0.5", className)} style={{ color: colour }}>
      {lines.map((l, i) => (
        <p key={i}>{l}</p>
      ))}
    </div>
  );
}

const Divider = () => <div className="mx-auto my-2.5 h-px w-4/5 bg-gradient-to-r from-transparent via-[#af602566] to-transparent" />;

const UniqueCard = memo(function UniqueCard({ u }) {
  const hasMods = u.x?.length || u.rm?.length;
  return (
    <article className="mb-4 break-inside-avoid overflow-hidden rounded-xl border border-[#3b2a1a] bg-[#0f0c09] shadow-[0_1px_0_#ffffff08_inset]">
      <header className="relative border-b border-[#3b2a1a] bg-gradient-to-b from-[#2a1b0f] to-[#150e08] px-4 py-2.5 text-center">
        {u.new && (
          <span className="absolute top-2 right-2 rounded-full bg-bronze px-2 py-0.5 text-[10.5px] font-extrabold tracking-wide text-[#17110a] uppercase">
            New
          </span>
        )}
        <h3 className="text-[16px] leading-tight font-bold" style={{ color: UNIQUE }}>
          {u.n}
        </h3>
        {u.b && <p className="text-[13.5px] font-semibold" style={{ color: UNIQUE }}>{u.b}</p>}
      </header>
      <div className="px-4 pt-3 pb-4 text-center text-[13px] leading-snug">
        {u.img && (
          <img
            src={dataUrl(u.img)}
            alt=""
            loading="lazy"
            className="mx-auto mb-3 max-h-40 object-contain"
            style={{ aspectRatio: `${u.w || 1} / ${u.h || 1}` }}
          />
        )}
        {u.p?.length > 0 && <Lines lines={u.p} colour="#9a9a9a" />}
        {u.r?.length > 0 && (
          <p className="mt-1 text-[12.5px] text-[#9a9a9a]">
            Requires <span className="text-bone">{u.r.join(", ")}</span>
          </p>
        )}
        {u.im?.length > 0 && (
          <>
            <Divider />
            <Lines lines={u.im} colour={MAGIC} />
          </>
        )}
        {hasMods ? (
          <>
            <Divider />
            <Lines lines={u.x} colour={MAGIC} />
            {u.rm?.length > 0 && (
              <div className="mt-2">
                <p className="text-[11.5px] font-bold tracking-wide text-ash uppercase">One of</p>
                <Lines lines={u.rm} colour={MAGIC} />
              </div>
            )}
          </>
        ) : (
          <>
            <Divider />
            <p className="text-[12.5px] text-ash italic">Modifiers not known yet</p>
          </>
        )}
        {u.f && (
          <>
            <Divider />
            <p className="text-[12.5px] whitespace-pre-line italic" style={{ color: UNIQUE }}>
              {u.f}
            </p>
          </>
        )}
      </div>
    </article>
  );
});

function UniquesPage({ list, initialQuery }) {
  const [f, setF] = useState({ query: initialQuery || "", cats: [], onlyNew: false });
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));
  const q = useDeferredValue(f.query.trim().toLowerCase());
  const searchRef = useRef(null);

  const shown = useMemo(
    () =>
      list
        .filter((u) => (!f.cats.length || f.cats.includes(u.c)) && (!f.onlyNew || u.new) && (!q || u.text.includes(q)))
        .sort((a, b) => a.n.localeCompare(b.n)),
    [list, f.cats, f.onlyNew, q],
  );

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

  const filtered = f.cats.length > 0 || f.onlyNew || !!f.query;
  const reset = () => setF({ query: "", cats: [], onlyNew: false });

  return (
    <div className="min-h-full">
      <div className="mx-auto grid max-w-[1480px] gap-8 px-4 pt-8 pb-24 md:px-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="sticky top-6 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto pr-1 lg:block">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold text-white">Filters</h2>
            {filtered && (
              <button onClick={reset} className="text-[12.5px] font-bold text-bronze hover:underline">
                Clear all
              </button>
            )}
          </div>
          <Filters list={list} f={f} set={set} />
        </aside>

        <main className="min-w-0">
          <div className="flex items-end gap-4">
            <GameIcon name="unique-icon.png" className="size-14" />
            <div>
              <h1 className="text-[30px] leading-none font-extrabold tracking-[-0.03em] text-white">Unique Items</h1>
              <p className="mt-2 text-[14px] text-ash">
                Every unique item in the game files, with its base, requirements, modifiers and roll ranges.
              </p>
            </div>
          </div>

          <div className="sticky top-0 z-20 -mx-1 mt-6 bg-soot/95 px-1 py-3 backdrop-blur">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-56 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ash" />
                <Input
                  ref={searchRef}
                  value={f.query}
                  onChange={(e) => set({ query: e.target.value })}
                  onKeyDown={(e) => e.key === "Escape" && set({ query: "" })}
                  placeholder="Search names, bases and modifiers"
                  className="h-10 rounded-lg border-iron bg-stone pr-10 pl-9 text-[14px] placeholder:text-ash"
                />
                {f.query && (
                  <button
                    onClick={() => set({ query: "" })}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ash hover:text-bone"
                    aria-label="Clear search"
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="h-10 border-iron bg-stone lg:hidden">
                    <SlidersHorizontal className="size-4" /> Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 overflow-y-auto border-iron bg-soot">
                  <SheetHeader>
                    <SheetTitle>Filters</SheetTitle>
                  </SheetHeader>
                  <div className="px-4">
                    <Filters list={list} f={f} set={set} />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
            <p className="mt-2 text-[12.5px] text-ash">
              {shown.length} of {list.length} uniques
              {filtered && (
                <button onClick={reset} className="ml-2 font-bold text-bronze hover:underline">
                  Clear filters
                </button>
              )}
            </p>
          </div>

          {shown.length ? (
            <div className="mt-4 columns-1 gap-4 sm:columns-2 xl:columns-3 2xl:columns-4">
              {shown.map((u) => (
                <UniqueCard key={u.n} u={u} />
              ))}
            </div>
          ) : (
            <p className="mt-16 text-center text-ash">No uniques match.</p>
          )}
        </main>
      </div>
    </div>
  );
}

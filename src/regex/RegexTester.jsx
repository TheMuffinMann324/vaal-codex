import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useData, dataUrl } from "../data.js";
import Loading from "../components/Loading.jsx";
import GameIcon from "../components/GameIcon.jsx";
import { GRID, MAX_QUERY, PAGES, compileSearch, parseTerms, prepareItems, rollPages } from "./items.js";

const CELL = 46; // px per inventory cell on screen
const QUERY_KEY = "vaal-codex-regex";

export default function RegexTester() {
  const { data, error } = useData("items.json");
  const D = useMemo(() => data && prepareItems(data), [data]);
  if (!D) return <Loading error={error} what="the item data" />;
  return <Tester D={D} />;
}

function Tester({ D }) {
  const [cls, setCls] = useState("");
  const [pages, setPages] = useState(() => rollPages(D, {}));
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState(() => localStorage.getItem(QUERY_KEY) || "");
  const [hover, setHover] = useState(null); // { it, rect }
  useEffect(() => localStorage.setItem(QUERY_KEY, query), [query]);

  const refresh = (c = cls) => {
    setPages(rollPages(D, { classes: c ? [c] : [] }));
    setHover(null);
  };
  const search = useMemo(() => compileSearch(query), [query]);
  const active = query.trim().length > 0 && !search.error;
  const items = pages[page].items;
  const matches = useMemo(() => (active ? new Set(items.filter((it) => search.test(it.text))) : null), [items, search, active]);
  const allMatches = useMemo(
    () => (active ? pages.map((p) => p.items.filter((it) => search.test(it.text)).length) : null),
    [pages, search, active],
  );

  return (
    <div className="mx-auto flex max-w-[1100px] flex-col items-center px-4 pt-8 pb-16">
      <div className="mb-6 max-w-[640px] text-center">
        <h1 className="font-heading text-[30px] font-extrabold tracking-[-0.02em] text-white">Regex Tester</h1>
        <p className="mt-1 text-[14.5px] text-ash">
          Random items rolled from the game's own bases and modifiers. Type a search the way you would in game: matching items light up,
          the rest grey out. Hover an item to see which lines matched.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => refresh()}
          className="flex h-10 items-center gap-2 rounded-lg border border-[#5a4a2c] bg-[linear-gradient(#2c2416,#1a150d)] pr-4 pl-2 text-[14px] font-bold text-[#f0d79a] hover:border-[#8a7040] hover:brightness-110"
        >
          <GameIcon name="chaos-orb.png" className="size-7" />
          Refresh items
        </button>
        <select
          value={cls}
          onChange={(e) => {
            setCls(e.target.value);
            refresh(e.target.value);
          }}
          className="h-10 rounded-lg border border-iron bg-stone px-3 text-[14px] font-semibold text-bone"
          aria-label="Item type"
        >
          <option value="">All item types</option>
          {D.classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="vendor">
        <div className="vendor-title">Regex Tester</div>
        <div className="vendor-tabs">
          {Array.from({ length: PAGES }, (_, i) => (
            <button key={i} onClick={() => setPage(i)} className={cn("vendor-tab", i === page && "on")}>
              -{i + 1}-
              {allMatches && <span className="vendor-tab-count">{allMatches[i]}</span>}
            </button>
          ))}
        </div>
        <div className="vendor-grid" style={{ width: GRID.cols * CELL, height: GRID.rows * CELL, "--cell": `${CELL}px` }}>
          {items.map((it) => {
            const hit = matches?.has(it);
            return (
              <div
                key={it.id}
                className={cn("vendor-item", `r-${it.rarity.toLowerCase()}`, active && (hit ? "hit" : "miss"))}
                style={{ left: it.x * CELL, top: it.y * CELL, width: it.w * CELL, height: it.h * CELL }}
                onMouseEnter={(e) => setHover({ it, rect: e.currentTarget.getBoundingClientRect() })}
                onMouseLeave={() => setHover(null)}
              >
                <img src={dataUrl(it.base.a)} alt="" draggable={false} />
              </div>
            );
          })}
        </div>
        <div className="vendor-search">
          <div className={cn("vendor-input", search.error && "bad")}>
            <Search className="size-5 flex-none text-[#b9a77c]" />
            <input
              value={query}
              maxLength={MAX_QUERY}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type keywords here..."
              spellCheck={false}
              aria-label="Search items"
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search" className="vendor-clear">
                <X className="size-4" strokeWidth={3} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex min-h-6 flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[13px]">
        {search.error ? (
          <span className="font-semibold text-[#e5604a]">{search.error}</span>
        ) : active ? (
          <span className="font-semibold text-bone">
            {matches.size} of {items.length} items on this page match
            <span className="text-ash"> · {allMatches.reduce((a, b) => a + b, 0)} across all tabs</span>
          </span>
        ) : (
          <span className="text-ash">Spaces separate terms (all must match) · "quote" a phrase · ! excludes (!"…" or "!…") · regex is case-insensitive</span>
        )}
        <span className={cn("tabular-nums", query.length >= MAX_QUERY ? "text-[#e5604a]" : "text-ash")}>
          {query.length}/{MAX_QUERY}
        </span>
      </div>

      {hover && <ItemTip hover={hover} query={active ? query : ""} />}
    </div>
  );
}

/** Lines a positive search term matches get highlighted in the tooltip. */
function useLineMatcher(query) {
  return useMemo(() => {
    if (!query) return () => false;
    const res = [];
    for (const t of parseTerms(query)) {
      if (t.neg) continue;
      try {
        res.push(new RegExp(t.src, "i"));
      } catch {
        /* the box shows the error */
      }
    }
    return (line) => res.some((r) => r.test(line));
  }, [query]);
}

const RARITY_COLOUR = { Normal: "#c8c8c8", Magic: "#8888ff", Rare: "#ffff77" };

/** The item as the game's tooltip shows it. */
function ItemTip({ hover, query }) {
  const { it, rect } = hover;
  const lit = useLineMatcher(query);
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: rect.right + 10, top: rect.top });
  useEffect(() => {
    const r = ref.current.getBoundingClientRect();
    let left = rect.right + 10;
    if (left + r.width > window.innerWidth - 8) left = rect.left - r.width - 10;
    const top = Math.max(72, Math.min(rect.top, window.innerHeight - r.height - 8));
    setPos({ left: Math.max(8, left), top });
  }, [rect, it]);
  // one tooltip line; `text` is what the search sees (children may hold styling)
  const L = ({ text, children, className }) => <div className={cn(lit(text ?? children) && "lit", className)}>{children}</div>;
  return (
    <div ref={ref} className={cn("item-tip pointer-events-none fixed z-50", `r-${it.rarity.toLowerCase()}`)} style={pos}>
      <div className="item-tip-head" style={{ color: RARITY_COLOUR[it.rarity] }}>
        {it.title && <L>{it.title}</L>}
        <L>{it.name}</L>
      </div>
      <div className="item-tip-body">
        <L className="cls" text={`Item Class: ${it.base.c}`}>
          {it.base.c}
        </L>
        {it.base.p.map((p, i) => {
          const [k, v] = p.split(": ");
          return (
            <L key={i} text={p}>
              {k}: <span className="v">{v}</span>
            </L>
          );
        })}
        <div className="sep" />
        <L text={`Requires: ${it.base.r.join(", ")}`}>
          Requires: <span className="v">{it.base.r.join(", ")}</span>
        </L>
        <L text={`Item Level: ${it.ilvl}`}>
          Item Level: <span className="v">{it.ilvl}</span>
        </L>
        {it.implicits.length > 0 && (
          <>
            <div className="sep" />
            {it.implicits.map((l, i) => (
              <L key={i} className="mod">
                {l}
              </L>
            ))}
          </>
        )}
        {it.mods.length > 0 && (
          <>
            <div className="sep" />
            {it.mods.map((l, i) => (
              <L key={i} className="mod">
                {l}
              </L>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

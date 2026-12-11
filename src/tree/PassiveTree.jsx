import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Crosshair,
  History,
  Link2,
  Maximize,
  Minus,
  PanelLeft,
  Plus,
  Redo2,
  RotateCcw,
  Search,
  Undo2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useData, dataUrl } from "../data.js";
import { replaceQuietly } from "../lib/route.js";
import Loading from "../components/Loading.jsx";
import AtlasIcon from "../components/AtlasIcon.jsx";
import { CLASS_ORDER, applyOverrides, createTreeView, prepare, title, KIND } from "./engine.js";
import {
  MAX_ASCENDANCY,
  MAX_PASSIVES,
  ascWalkable,
  decodeBuild,
  encodeBuild,
  mainWalkable,
  pathTo,
  removalOf,
  statsOf,
  sumStats,
} from "./planner.js";

const SAVE_KEY = "vaal-codex-build";
const NO_PICKS = new Map();

export default function PassiveTree({ active, nodeParam }) {
  const { data, error } = useData("tree.json");
  const tree = useMemo(() => data && prepare(data), [data]);
  if (!tree) return <Loading error={error} what="the passive tree" />;
  return <Planner tree={tree} active={active} nodeParam={nodeParam} />;
}

const isSquare = (n) => n.k === "keystone" || n.k === "jewel";

/** Round class / ascendancy art cropped into a tile (the source art is a circle on black). */
function ArtTile({ src, className, children }) {
  return (
    <div className={cn("relative overflow-clip bg-[#07080b]", className)}>
      {src && <img src={dataUrl(src)} alt="" className="absolute inset-0 size-full scale-[1.35] object-cover" />}
      {children}
    </div>
  );
}

function NodeIcon({ node, tree, size }) {
  return (
    <AtlasIcon
      atlas={tree.atlas}
      index={node.i}
      size={size}
      className={cn("flex-none border-2", isSquare(node) ? "rounded-lg" : "rounded-full")}
      style={{ borderColor: node.ring }}
    />
  );
}

function NodeDetails({ node, tree, pick, onChoose, cls }) {
  const sub = [node.free ? "Weapon Mastery" : KIND[node.k], node.k !== "ascstart" && node.a].filter(Boolean);
  const lines = statsOf(node, pick !== undefined ? new Map([[node, pick]]) : null);
  return (
    <div>
      <div className="flex items-center gap-3">
        <NodeIcon node={node} tree={tree} size={44} />
        <div className="min-w-0">
          <div className="text-[16px] leading-tight font-bold brightness-125" style={{ color: node.ring }}>
            {node.k === "start" && cls && node.c?.includes(cls) ? cls : title(node)}
          </div>
          <div className="mt-0.5 text-[12px] font-semibold text-ash">{sub.join(", ")}</div>
        </div>
      </div>
      {lines.length > 0 && (
        <div className="mt-3 space-y-1 text-[13.5px] leading-snug font-medium text-[#a7b6ec]">
          {lines.map((s, i) => (
            <div key={i}>{s}</div>
          ))}
        </div>
      )}
      {node.ch && <Choices node={node} tree={tree} pick={pick} onChoose={onChoose} />}
      {node.f && <p className="mt-3 font-[Alegreya] text-[14px] whitespace-pre-line text-[#b89c6e] italic">{node.f}</p>}
      {node.pv && <PreviewNote className="mt-3" />}
    </div>
  );
}

/** The options of an attribute node or a "select one" notable; pickable once it is allocated. */
function Choices({ node, tree, pick, onChoose }) {
  return (
    <div className="mt-3">
      <div className="mb-1.5 text-[12px] font-bold text-ash">
        {onChoose ? (pick === undefined ? "Choose one:" : "Your choice (click to change):") : "Select one, once allocated:"}
      </div>
      <div className="space-y-1">
        {node.ch.map((c, i) => (
          <button
            key={i}
            type="button"
            disabled={!onChoose}
            onClick={() => onChoose?.(i)}
            className={cn(
              "flex w-full items-start gap-2 rounded-lg border px-2 py-1.5 text-left",
              i === pick ? "border-bronze bg-[#2a2212]" : "border-iron",
              onChoose ? "hover:border-bronze/70 hover:bg-raise" : "cursor-default opacity-80",
            )}
          >
            {c.i !== undefined && <AtlasIcon atlas={tree.atlas} index={c.i} size={24} className="mt-px flex-none rounded-full" />}
            <span className="min-w-0">
              <span className={cn("block text-[13px] font-bold", i === pick ? "text-[#ffe08a]" : "text-bone")}>{c.n}</span>
              {c.s.map((l, k) => (
                <span key={k} className="block text-[12px] leading-snug text-[#a7b6ec]">
                  {l}
                </span>
              ))}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ActionLine({ info, planning, choosing }) {
  const { node, add, remove, note } = info;
  if (note) return <span className="text-ash">{note}</span>;
  if (!planning || node.k === "start" || node.k === "ascstart") return null;
  if (choosing && remove?.length) return <span className="text-bronze">Click to choose its option; click again to remove</span>;
  if (add?.length) return <span className="text-[#7fb4ff]">Click to allocate: {add.length} {add.length === 1 ? "point" : "points"}</span>;
  if (remove?.length) return <span className="text-[#e5604a]">Click to remove: frees {remove.length} {remove.length === 1 ? "point" : "points"}</span>;
  return <span className="text-ash">Not reachable from your class start</span>;
}

function Meter({ label, used, max }) {
  const over = used > max;
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline justify-between gap-2 text-[12px]">
        <span className="truncate font-semibold text-ash">{label}</span>
        <span className={cn("font-bold tabular-nums", over ? "text-[#e5604a]" : "text-white")}>
          {used}
          <span className="font-medium text-ash">/{max}</span>
        </span>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-soot">
        <div className={cn("h-full rounded-full", over ? "bg-[#e5604a]" : "bg-bronze")} style={{ width: `${Math.min(100, (used / max) * 100)}%` }} />
      </div>
    </div>
  );
}

function ToolButton({ label, onClick, disabled, children, className }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          className={cn(
            "grid size-9 place-items-center rounded-lg text-ash hover:bg-raise hover:text-white disabled:pointer-events-none disabled:opacity-35",
            className,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

// ---------------------------------------------------------------- character dialog

function CharacterDialog({ open, onOpenChange, tree, classes, cls, asc, onApply }) {
  const [pick, setPick] = useState({ cls, asc });
  useEffect(() => {
    if (open) setPick({ cls: cls || classes[0]?.name, asc });
  }, [open, cls, asc, classes]);
  const info = classes.find((c) => c.name === pick.cls);
  const disc = info?.discs.find((d) => d.name === pick.asc);
  const changed = pick.cls !== cls || (pick.asc || null) !== (asc || null);
  const clears = cls && pick.cls !== cls;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl border-iron bg-stone p-0 sm:max-w-[860px]">
        <ArtTile src={disc?.art || info?.art} className="h-48 border-b border-iron sm:h-56">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#13161c_10%,rgb(19_22_28/0.6)_45%,transparent)]" />
          <div className="absolute bottom-5 left-6">
            <DialogTitle className="text-[30px] leading-none font-extrabold tracking-[-0.03em] text-white">{pick.asc || pick.cls}</DialogTitle>
            <DialogDescription className="mt-1.5 text-[14px] font-semibold text-bone">
              {pick.asc ? `${pick.cls} ascendancy` : "Choose a class, then an ascendancy"}
            </DialogDescription>
          </div>
        </ArtTile>

        <div className="p-6">
          <h3 className="mb-2.5 text-[13px] font-bold text-white">Class</h3>
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {classes.map((c) => {
              const on = c.name === pick.cls;
              return (
                <button
                  key={c.name}
                  onClick={() => setPick({ cls: c.name, asc: null })}
                  aria-pressed={on}
                  className={cn("group overflow-hidden rounded-xl border-2 text-left", on ? "border-bronze" : "border-transparent hover:border-[#3d4553]")}
                >
                  <ArtTile src={c.art} className="aspect-[3/4]">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    <span className="absolute inset-x-0 bottom-1.5 text-center text-[12px] font-bold text-white">{c.name}</span>
                    {on && (
                      <span className="absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full bg-bronze text-[#17110a]">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </ArtTile>
                </button>
              );
            })}
          </div>

          <h3 className="mt-6 mb-2.5 text-[13px] font-bold text-white">Ascendancy</h3>
          <div className="grid gap-2 sm:grid-cols-[120px_repeat(3,minmax(0,1fr))]">
            <button
              onClick={() => setPick((p) => ({ ...p, asc: null }))}
              aria-pressed={!pick.asc}
              className={cn(
                "grid h-28 place-items-center rounded-xl border-2 bg-soot text-center",
                !pick.asc ? "border-bronze" : "border-iron hover:border-[#3d4553]",
              )}
            >
              <span>
                <span className="block text-[13px] font-bold text-white">None yet</span>
                <span className="block text-[12px] text-ash">Base class only</span>
              </span>
            </button>
            {info?.discs.map((d) => {
              const on = d.name === pick.asc;
              return (
                <button
                  key={d.name}
                  onClick={() => setPick((p) => ({ ...p, asc: d.name }))}
                  aria-pressed={on}
                  className={cn("overflow-hidden rounded-xl border-2 text-left", on ? "border-[#a58be0]" : "border-transparent hover:border-[#3d4553]")}
                >
                  <ArtTile src={d.art} className="h-28">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute bottom-2 left-3 text-[14px] font-bold text-white">{d.name}</span>
                    {d.preview && (
                      <span className="absolute top-2 right-2 rounded bg-[#2a2440]/90 px-1.5 py-px text-[11px] font-bold text-[#c9b6ee]">1.0 preview</span>
                    )}
                  </ArtTile>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 border-t border-iron px-6 py-4">
          <p className="flex-1 text-[12.5px] text-ash">
            {clears ? "Changing class clears your points. Undo brings them back." : changed ? "Your points are kept." : "No changes yet."}
          </p>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="font-semibold">
            Cancel
          </Button>
          <Button
            className="font-bold"
            disabled={!pick.cls || (!changed && !!cls)}
            onClick={() => {
              onApply(pick.cls, pick.asc);
              onOpenChange(false);
            }}
          >
            {cls ? "Apply" : "Start planning"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------- planner

function Planner({ tree, active, nodeParam }) {
  const canvasRef = useRef(null);
  const viewRef = useRef(null);
  const searchRef = useRef(null);

  // the build: { cls, asc (ascendancy start node), alloc (Set of nodes) }, with labelled undo history
  const [build, setBuildState] = useState({ cls: null, asc: null, alloc: new Set(), pick: NO_PICKS });
  const history = useRef({ past: [], future: [] });
  const buildRef = useRef(build);
  buildRef.current = build;
  const commit = useCallback((next, label) => {
    const prev = buildRef.current;
    const value = typeof next === "function" ? next(prev) : next;
    if (value === prev) return;
    const h = history.current;
    h.past.push({ state: prev, label });
    if (h.past.length > 200) h.past.shift();
    h.future = [];
    buildRef.current = value;
    setBuildState(value);
  }, []);
  const undo = useCallback(() => {
    const h = history.current;
    const last = h.past.pop();
    if (!last) return;
    h.future.push({ state: buildRef.current, label: last.label });
    buildRef.current = last.state;
    setBuildState(last.state);
  }, []);
  const redo = useCallback(() => {
    const h = history.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push({ state: buildRef.current, label: next.label });
    buildRef.current = next.state;
    setBuildState(next.state);
  }, []);

  // the tree can be rebuilt while the page is open (a hot reload while developing): move the build
  // onto the new tree's nodes by id, and drop history and hover that point at the old ones
  const treeRef = useRef(tree);
  useEffect(() => {
    if (treeRef.current === tree) return;
    treeRef.current = tree;
    const map = (n) => (n ? tree.byId.get(n.id) || null : null);
    setBuildState((b) => ({
      ...b,
      asc: map(b.asc),
      alloc: new Set([...b.alloc].map(map).filter(Boolean)),
      pick: new Map([...(b.pick || NO_PICKS)].map(([n, i]) => [map(n), i]).filter(([n]) => n)),
    }));
    history.current = { past: [], future: [] };
    setSelected(null);
    setHover(null);
  }, [tree]);

  const { cls, asc: ascStart, alloc } = build;
  const pick = build.pick || NO_PICKS;
  const asc = ascStart?.a || null;
  // nodes that read differently for this class / ascendancy (before anything below reads them)
  if (tree) applyOverrides(tree, cls, asc);
  const start = useMemo(() => tree.classes.find((c) => c.name === cls)?.node || null, [tree, cls]);

  const [hover, setHover] = useState(null); // { node, x, y, add, remove, note }
  const [discHover, setDiscHover] = useState(null); // { d, x, y }
  const [selected, setSelected] = useState(null);
  const selectedRef = useRef(null);
  selectedRef.current = selected;
  const [rightTab, setRightTab] = useState("inspect");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const classes = useMemo(
    () =>
      CLASS_ORDER.filter((n) => tree.classes.some((c) => c.name === n)).map((name) => ({
        name,
        art: tree.classArt[name],
        discs: tree.discs.filter((d) => d.cls === name),
      })),
    [tree],
  );
  const classInfo = classes.find((c) => c.name === cls);
  const ascDisc = classInfo?.discs.find((d) => d.name === asc);

  // ---------- class / ascendancy ----------
  const applyCharacter = useCallback(
    (name, ascName) => {
      const node = tree.classes.find((c) => c.name === name)?.node;
      const disc = tree.discs.find((d) => d.name === ascName && d.cls === name);
      if (!node) return;
      commit((b) => {
        const keep = b.cls === name ? [...b.alloc].filter((n) => !n.a || n.a === ascName) : [node];
        const set = new Set(keep);
        if (disc) set.add(disc.start);
        return { cls: name, asc: disc?.start || null, alloc: set, pick: b.cls === name ? b.pick : NO_PICKS };
      }, ascName && name === buildRef.current.cls ? `Chose ${ascName}` : `Started a ${ascName || name} build`);
      if (name !== buildRef.current.cls || !buildRef.current.cls) viewRef.current?.look(0, 0, 0.09);
    },
    [tree, commit],
  );
  const reset = () =>
    start && commit({ cls, asc: ascStart, alloc: new Set([start, ...(ascStart ? [ascStart] : [])]), pick: NO_PICKS }, "Reset all points");

  // ---------- load a shared build, the last one, or a linked node ----------
  const loaded = useRef(false);
  useEffect(() => {
    const param = nodeParam || (!loaded.current ? localStorage.getItem(SAVE_KEY) : "");
    const first = !loaded.current;
    loaded.current = true;
    const b = decodeBuild(tree, param);
    if (b) {
      setBuildState({ cls: b.className, asc: b.asc, alloc: new Set([b.start, ...(b.asc ? [b.asc] : []), ...b.nodes]), pick: b.pick });
      return;
    }
    const n = nodeParam && tree.byId.get(Number(nodeParam));
    if (n) {
      viewRef.current?.centerOn(n, 0.35);
      setSelected(n);
    } else if (first) setDialog(true);
  }, [nodeParam, tree]);

  useEffect(() => {
    if (!cls || !start) return;
    const code = encodeBuild(cls, ascStart, alloc, start, pick);
    localStorage.setItem(SAVE_KEY, code);
    if (active) replaceQuietly("tree", code);
  }, [cls, ascStart, alloc, start, active, pick]);
  const choose = useCallback(
    (n, i) => commit((b) => ({ ...b, pick: new Map(b.pick || NO_PICKS).set(n, i) }), `Chose ${n.ch[i].n} on ${title(n)}`),
    [commit],
  );

  // ---------- planning rules for one node ----------
  const plan = useCallback(
    (n) => {
      if (!n) return {};
      if (!start) return n.k === "start" ? { note: "Click to start a build with this class" } : {};
      if (n.a && n.a !== asc) return { note: `Click to switch to ${n.a}` };
      if (n.k === "start" || n.k === "ascstart") return {};
      if (n.a) {
        const ok = ascWalkable(asc);
        return alloc.has(n) ? { remove: removalOf(tree, alloc, n, ascStart, ok) } : { add: pathTo(tree, alloc, n, ok) };
      }
      const ok = mainWalkable(start);
      return alloc.has(n) ? { remove: removalOf(tree, alloc, n, start, ok) } : { add: pathTo(tree, alloc, n, ok) };
    },
    [tree, alloc, start, ascStart, asc],
  );

  const onPick = useCallback(
    (n) => {
      if (!n) return;
      setSelected(n);
      if (!start) {
        if (n.k === "start") {
          const name = n.c?.find((c) => CLASS_ORDER.includes(c));
          if (name) applyCharacter(name, null);
        }
        viewRef.current?.setMarked(n);
        return;
      }
      if (n.a && n.a !== asc) {
        const d = tree.discByName.get(n.a);
        if (d) handlers.current.switchTo(d);
        return;
      }
      const firstLook = n.ch && alloc.has(n) && selectedRef.current !== n;
      setSelected(n);
      if (firstLook) return; // its options open in the inspector; clicking it again removes it
      const { add, remove } = plan(n);
      if (add?.length) commit((b) => ({ ...b, alloc: new Set([...b.alloc, ...add]) }), `Allocated ${title(n)} (+${add.length})`);
      else if (remove?.length)
        commit((b) => ({ ...b, alloc: new Set([...b.alloc].filter((m) => !remove.includes(m))) }), `Removed ${title(n)} (−${remove.length})`);
      setHover((h) => (h ? { ...h, add: null, remove: null } : h));
    },
    [plan, start, asc, tree, applyCharacter, commit, alloc],
  );
  // the planner re-renders only when the hovered node changes; the cards follow the cursor themselves
  const hoverRef = useRef(null);
  hoverRef.current = hover;
  const onHover = useCallback(
    (n, x, y) => {
      if ((hoverRef.current?.node || null) === (n || null)) return;
      setHover(n ? { node: n, x, y, ...plan(n) } : null);
    },
    [plan],
  );
  // after a click (or undo) the hovered node's path and cost change
  useEffect(() => setHover((h) => (h ? { node: h.node, x: h.x, y: h.y, ...plan(h.node) } : h)), [plan]);
  const handlers = useRef({});
  // an ascendancy on the outer ring was clicked: make it the chosen one
  const switchTo = (d) => {
    const b = buildRef.current;
    const spent = [...b.alloc].some((n) => n.k !== "start" && n.k !== "ascstart" && !n.a);
    if (b.cls && b.cls !== d.cls && spent && !window.confirm(`Switch to ${d.name}? This changes your class to ${d.cls} and clears your passives. Undo brings them back.`)) return;
    applyCharacter(d.cls, d.name);
    setHover(null);
    viewRef.current?.look(0, 0, 0.12);
  };
  handlers.current = {
    onPick,
    onHover,
    switchTo,
    openDialog: () => setDialog(true),
    onHoverDisc: (d, x, y) => {
      const next = d && d.name !== asc ? d : null;
      setDiscHover((cur) => ((cur?.d || null) === next ? cur : next ? { d: next, x, y } : null));
    },
  };

  useEffect(() => {
    const view = createTreeView(canvasRef.current, tree, dataUrl(tree.atlas.src), {
      filter: { asc: true, unused: false },
      discUrl: dataUrl,
      onHover: (n, x, y) => handlers.current.onHover(n, x, y),
      onPick: (n) => handlers.current.onPick(n),
      // the hub shows the class portrait until an ascendancy is chosen: clicking it opens the chooser
      onPickDisc: (d) => (d.portrait ? handlers.current.openDialog() : d.name !== buildRef.current.asc?.a && handlers.current.switchTo(d)),
      onHoverDisc: (d, x, y) => handlers.current.onHoverDisc(d, x, y),
    });
    viewRef.current = view;
    return () => view.destroy();
  }, [tree]);

  useEffect(() => {
    viewRef.current?.setBuild({
      allocated: start ? alloc : null,
      start,
      className: cls,
      ascendancy: asc,
      pick,
      add: hover?.add ? new Set(hover.add) : null,
      remove: hover?.remove ? new Set(hover.remove) : null,
    });
  }, [alloc, start, cls, asc, hover, pick]);

  // ---------- search ----------
  const matches = useMemo(() => {
    const t = query.trim().toLowerCase();
    if (!t) return null;
    const rank = { keystone: 0, notable: 1, jewel: 2, normal: 3, start: 4 };
    return tree.nodes
      .filter((n) => !n.u && n.k !== "mastery" && (!n.a || n.a === asc) && n.k !== "ascstart" && n.text.includes(t))
      .sort((a, b) => (rank[a.k] ?? 5) - (rank[b.k] ?? 5) || title(a).localeCompare(title(b)));
  }, [query, tree, asc]);
  useEffect(() => viewRef.current?.setMatches(matches ? new Set(matches) : null), [matches]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e) => {
      const typing = /input|textarea/i.test(document.activeElement?.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
      if ((e.ctrlKey || e.metaKey) && !typing && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, undo, redo]);

  const goTo = (n) => {
    setSelected(n);
    viewRef.current.centerOn(n, n.a ? 0.5 : 0.32);
    setSearchOpen(false);
  };

  // ---------- numbers ----------
  const mainUsed = [...alloc].filter((n) => !n.a && n.k !== "start").length;
  // Weapon Masteries are free to allocate and cost no points
  const ascUsed = [...alloc].filter((n) => n.a && n.k !== "ascstart" && !n.free).length;
  const stats = useMemo(() => sumStats([...alloc].filter((n) => n.k !== "start" && n.k !== "ascstart"), pick), [alloc, pick]);
  const keyNodes = [...alloc].filter((n) => n.k === "keystone" || n.k === "notable");
  const inspect = hover?.node ? hover : selected ? { node: selected, ...plan(selected) } : null;
  const copyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="absolute inset-0 flex overflow-hidden bg-soot">
      {/* ================= left: character and build ================= */}
      {leftOpen && <div className="absolute inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setLeftOpen(false)} />}
      <aside
        className={cn(
          "absolute inset-y-0 left-0 z-30 w-[300px] flex-none flex-col border-r border-iron bg-stone lg:static lg:flex",
          leftOpen ? "flex" : "hidden",
        )}
      >
        {/* character */}
        <ArtTile src={ascDisc?.art || classInfo?.art} className="h-36 flex-none border-b border-iron">
          <div className="absolute inset-0 bg-gradient-to-t from-stone via-stone/40 to-transparent" />
          <div className="absolute inset-x-4 bottom-3 flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-white">{asc || cls || "No class yet"}</div>
              <div className="truncate text-[12.5px] font-semibold text-bone">{cls ? (asc ? `${cls} ascendancy` : `${cls}, no ascendancy`) : "Pick a class to start"}</div>
            </div>
            <Button size="sm" variant={cls ? "outline" : "default"} className="font-bold" onClick={() => setDialog(true)}>
              {cls ? "Change" : "Choose class"}
            </Button>
          </div>
        </ArtTile>

        <div className="flex gap-4 border-b border-iron px-4 py-3">
          <Meter label="Passives" used={mainUsed} max={MAX_PASSIVES} />
          <Meter label="Ascendancy" used={ascUsed} max={MAX_ASCENDANCY} />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {stats.length ? (
            <div className="space-y-5">
              {keyNodes.length > 0 && (
                <section>
                  <h3 className="mb-2 text-[12px] font-bold text-ash">Notables and keystones</h3>
                  <div className="space-y-0.5">
                    {keyNodes.map((k) => (
                      <button key={k.id} onClick={() => goTo(k)} className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left hover:bg-raise">
                        <NodeIcon node={k} tree={tree} size={24} />
                        <span className="truncate text-[13px] font-bold brightness-125" style={{ color: k.ring }}>
                          {k.n}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <section>
                <h3 className="mb-2 text-[12px] font-bold text-ash">Total stats</h3>
                <ul className="space-y-1.5 text-[13px] leading-snug font-medium text-[#a7b6ec]">
                  {stats.map((s) => (
                    <li key={s.text} className="flex gap-2">
                      <span className="flex-1">{s.text}</span>
                      {s.count > 1 && <span className="flex-none text-[11.5px] font-bold text-ash">×{s.count}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          ) : (
            <ol className="space-y-3.5 text-[13px]">
              {[
                ["Choose a class", "Use the button above, or click a class start in the middle of the tree.", !!cls],
                ["Pick an ascendancy", "It appears in the centre of the tree, like in game.", !!asc],
                ["Allocate passives", "Click a node: the shortest path is taken, highlighted on hover.", mainUsed > 0],
                ["Share the link", "The page address always holds your build.", false],
              ].map(([t, d, done], i) => (
                <li key={t} className="flex gap-3">
                  <span
                    className={cn(
                      "grid size-6 flex-none place-items-center rounded-full text-[12px] font-bold",
                      done ? "bg-bronze text-[#17110a]" : "border border-[#2e3440] text-ash",
                    )}
                  >
                    {done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  <span>
                    <span className="block font-bold text-white">{t}</span>
                    <span className="text-ash">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>

      {/* ================= centre: toolbar and tree ================= */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="relative z-10 flex h-14 flex-none items-center gap-1.5 border-b border-iron bg-stone px-2">
          <ToolButton label="Build panel" onClick={() => setLeftOpen(true)} className="lg:hidden">
            <PanelLeft className="size-4" />
          </ToolButton>

          {/* search with results */}
          <div className="relative w-full max-w-[340px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ash" />
            <Input
              ref={searchRef}
              value={query}
              placeholder="Search passives"
              className="h-9 rounded-lg border-iron bg-soot pr-9 pl-9 text-[13.5px] placeholder:text-ash"
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches?.[0]) goTo(matches[0]);
                if (e.key === "Escape") {
                  setQuery("");
                  e.currentTarget.blur();
                }
              }}
            />
            {query ? (
              <button onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 text-ash hover:text-bone" aria-label="Clear search">
                <X className="size-4" />
              </button>
            ) : (
              <Kbd className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md border border-iron font-sans">/</Kbd>
            )}
            {searchOpen && matches && (
              <div className="absolute top-11 left-0 w-[380px] max-w-[calc(100vw-1rem)] overflow-hidden rounded-xl border border-iron bg-stone shadow-[0_24px_60px_rgb(0_0_0/0.6)]">
                <div className="border-b border-iron px-3 py-2 text-[12px] font-semibold text-ash">
                  {matches.length ? `${matches.length.toLocaleString()} matches, lit up on the tree` : `No passive matches "${query.trim()}"`}
                </div>
                <div className="max-h-[420px] overflow-y-auto p-1">
                  {matches.slice(0, 100).map((n) => (
                    <button
                      key={n.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => goTo(n)}
                      className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-raise"
                    >
                      <NodeIcon node={n} tree={tree} size={28} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13.5px] font-semibold text-white">{title(n)}</div>
                        <div className="truncate text-[12px] text-ash">{n.s[0] || KIND[n.k]}</div>
                      </div>
                      {alloc.has(n) && <Check className="size-4 flex-none text-bronze" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mx-1 hidden h-6 w-px bg-iron md:block" />
          <ToolButton label="Undo (Ctrl Z)" onClick={undo} disabled={!history.current.past.length}>
            <Undo2 className="size-4" />
          </ToolButton>
          <ToolButton label="Redo (Ctrl Y)" onClick={redo} disabled={!history.current.future.length}>
            <Redo2 className="size-4" />
          </ToolButton>
          <ToolButton label="Reset all points" onClick={reset} disabled={!cls || (mainUsed === 0 && ascUsed === 0)}>
            <RotateCcw className="size-4" />
          </ToolButton>

          <div className="ml-auto flex items-center gap-1.5">
            <ToolButton label="Zoom out" onClick={() => viewRef.current.zoom(1 / 1.6)}>
              <Minus className="size-4" />
            </ToolButton>
            <ToolButton label="Zoom in" onClick={() => viewRef.current.zoom(1.6)}>
              <Plus className="size-4" />
            </ToolButton>
            <ToolButton label="Centre on your class" onClick={() => viewRef.current.look(0, 0, 0.09)}>
              <Crosshair className="size-4" />
            </ToolButton>
            <ToolButton label="Show the whole tree" onClick={() => viewRef.current.fit()}>
              <Maximize className="size-4" />
            </ToolButton>
            <Button size="sm" className="ml-1 h-9 font-bold" disabled={!cls} onClick={copyLink}>
              {copied ? <Check /> : <Link2 />} <span className="hidden sm:inline">{copied ? "Link copied" : "Share build"}</span>
            </Button>
          </div>
        </div>

        <div className="relative min-h-0 flex-1">
          <canvas ref={canvasRef} className="tree-canvas absolute inset-0 block size-full" />
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_30px_rgb(0_0_0/0.55)]" />
          {hover?.node && active && <HoverCard hover={hover} tree={tree} planning={!!start} cls={cls} pick={alloc.has(hover.node) ? pick.get(hover.node) : undefined} chosen={selected === hover.node} />}
          {!hover?.node && discHover && active && <DiscCard {...discHover} cls={cls} />}
        </div>
      </div>

      {/* ================= right: inspector and history ================= */}
      <aside className="hidden w-[320px] flex-none flex-col border-l border-iron bg-stone xl:flex">
        <div className="flex gap-1 border-b border-iron p-2" role="tablist">
          {[
            ["inspect", "Inspector"],
            ["history", "History"],
          ].map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={rightTab === id}
              onClick={() => setRightTab(id)}
              className={cn(
                "flex-1 rounded-lg py-2 text-[13px] font-bold",
                rightTab === id ? "bg-raise text-white shadow-[inset_0_0_0_1px_#2e3440]" : "text-ash hover:text-bone",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {rightTab === "inspect" ? (
            inspect ? (
              <div>
                <NodeDetails
                  node={inspect.node}
                  tree={tree}
                  cls={cls}
                  pick={alloc.has(inspect.node) ? pick.get(inspect.node) : undefined}
                  onChoose={start && alloc.has(inspect.node) ? (i) => choose(inspect.node, i) : null}
                />
                <div className="mt-4 border-t border-iron pt-3 text-[12.5px] font-bold">
                  <ActionLine info={inspect} planning={!!start} choosing={!!inspect.node.ch && selected !== inspect.node} />
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#2e3440] p-5 text-center">
                <p className="text-[14px] font-bold text-white">Hover a passive</p>
                <p className="mt-1 text-[13px] text-ash">Its stats show here. Click it to allocate the path to it, or click an allocated one to remove it.</p>
              </div>
            )
          ) : history.current.past.length ? (
            <ol className="space-y-1">
              {[...history.current.past].reverse().map((h, i) => (
                <li key={history.current.past.length - i} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px]", i === 0 ? "bg-raise text-white" : "text-bone")}>
                  <History className="size-3.5 flex-none text-ash" />
                  <span className="flex-1 truncate">{h.label || "Change"}</span>
                  {i === 0 && (
                    <button onClick={undo} className="text-[12px] font-bold text-bronze hover:underline">
                      Undo
                    </button>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[13px] text-ash">Changes you make show up here, newest first.</p>
          )}
        </div>
      </aside>

      <CharacterDialog open={dialog} onOpenChange={setDialog} tree={tree} classes={classes} cls={cls} asc={asc} onApply={applyCharacter} />
    </div>
  );
}

/** The mouse position, starting from (x0, y0): only the component using it re-renders as it moves. */
function useCursor(x0, y0) {
  const [p, setP] = useState({ x: x0, y: y0 });
  useEffect(() => {
    let raf = 0, last = null;
    const on = (e) => {
      last = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), setP(last)));
    };
    window.addEventListener("mousemove", on);
    return () => {
      window.removeEventListener("mousemove", on);
      cancelAnimationFrame(raf);
    };
  }, []);
  return p;
}

function HoverCard({ hover, tree, planning, pick, cls, chosen }) {
  const { node } = hover;
  const { x, y } = useCursor(hover.x, hover.y);
  const ref = useRef(null);
  const [pos, setPos] = useState({ left: x + 18, top: y + 18 });
  useEffect(() => {
    const r = ref.current.getBoundingClientRect();
    let left = x + 18;
    if (left + r.width > window.innerWidth - 12) left = x - r.width - 18;
    setPos({ left: Math.max(12, left), top: Math.min(y + 18, window.innerHeight - r.height - 12) });
  }, [x, y, node]);
  return (
    <div ref={ref} className="pointer-events-none fixed z-40" style={pos}>
      <PassiveTip info={hover} planning={planning} pick={pick} cls={cls} chosen={chosen} />
    </div>
  );
}

/** What a node is, as the game's tooltip says it: Small, Notable, Keystone, Knight Notable... */
function kindLine(n) {
  if (n.k === "start") return "Class Start";
  if (n.k === "ascstart") return "Ascendancy Start";
  if (n.free) return "Weapon Mastery";
  if (n.at) return "Attribute";
  const k = { normal: "Small", notable: "Notable", keystone: "Keystone", jewel: "Jewel Socket" }[n.k] || KIND[n.k];
  return n.a ? `${n.a} ${k}` : k;
}

/** The hover card, drawn like the game's passive tooltip: framed name, kind, stats, then what a click does. */
function PassiveTip({ info, planning, pick, cls, chosen }) {
  const { node, add, remove, note } = info;
  const name = node.k === "start" && cls && node.c?.includes(cls) ? cls : title(node);
  const lines = statsOf(node, pick !== undefined ? new Map([[node, pick]]) : null);
  const tone = node.a ? "asc" : node.k === "keystone" ? "keystone" : node.k === "notable" ? "notable" : "";
  const n = (k) => `${k} ${k === 1 ? "point" : "points"}`;
  let foot = null;
  if (note) foot = note;
  else if (planning && node.k !== "start" && node.k !== "ascstart") {
    if (remove?.length && node.ch && !chosen) foot = "Allocated · click to choose its option";
    else if (remove?.length) foot = <>Allocated · click to remove <span className="text-[#e5604a]">(frees {n(remove.length)})</span></>;
    else if (add?.length) foot = <>If allocated: <span className="text-white">{n(add.length)}</span></>;
    else foot = "Not reachable from your class start";
  }
  return (
    <div className="pt-tip">
      <div className="pt-tip-head">
        <div className={cn("pt-tip-name", tone)}>{name}</div>
      </div>
      <div className="pt-tip-body">
        <div className="pt-tip-kind">{kindLine(node)}</div>
        {lines.length > 0 && (
          <>
            <div className="pt-tip-sep" />
            <div className="pt-tip-stats">
              {lines.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          </>
        )}
        {node.ch && (
          <div className="pt-tip-choices">
            <div className="lbl">{pick === undefined ? "Select one:" : "Chosen:"}</div>
            {node.ch.map((c, i) => (
              <div key={i} className={cn("opt", i === pick && "on")}>
                {c.n}
              </div>
            ))}
          </div>
        )}
        {node.f && <div className="pt-tip-flavour">{node.f}</div>}
        {node.pv && <div className="pt-tip-flavour not-italic">1.0 preview, rebuilt from GGG's reveal</div>}
      </div>
      {foot && (
        <>
          <div className="pt-tip-sep mx-[7px]" />
          <div className="pt-tip-foot">{foot}</div>
        </>
      )}
    </div>
  );
}

function DiscCard({ d, x: x0, y: y0, cls }) {
  const { x, y } = useCursor(x0, y0);
  const action = d.portrait
    ? "Click to choose an ascendancy"
    : cls && d.cls !== cls
      ? `Click to switch to ${d.cls}, ${d.name}`
      : `Click to make ${d.name} your ascendancy`;
  return (
    <div
      className="pointer-events-none fixed z-40 flex items-center gap-3 rounded-xl border border-iron bg-stone/97 p-2 pr-4 shadow-[0_20px_50px_rgb(0_0_0/0.55)]"
      style={{ left: Math.min(x + 18, window.innerWidth - 300), top: y + 18 }}
    >
      <ArtTile src={d.art} className="size-12 flex-none rounded-lg" />
      <div>
        <div className="text-[14px] font-bold text-white">{d.name}</div>
        <div className="text-[12px] font-semibold text-ash">
          {d.portrait ? "No ascendancy yet" : `${d.cls} ascendancy`}
          {d.preview && <span className="ml-1.5 rounded bg-[#2a2440] px-1.5 py-px text-[11px] font-bold text-[#c9b6ee]">1.0 preview</span>}
        </div>
        <div className="mt-0.5 text-[12px] font-bold text-[#b9a3f0]">{action}</div>
      </div>
    </div>
  );
}
/** Shown on anything rebuilt from the 1.0 reveal rather than read from the game files. */
export function PreviewNote({ className }) {
  return (
    <p className={cn("rounded-lg border border-[#3a3156] bg-[#1c1a28] px-2.5 py-2 text-[12px] leading-snug text-[#c9b6ee]", className)}>
      1.0 preview, rebuilt from GGG's reveal. Positions are approximate and icons are stand-ins until the patch is in the game files.
    </p>
  );
}
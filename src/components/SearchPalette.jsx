import { useEffect, useMemo, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { CornerDownLeft, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { useData } from "../data.js";
import { prepareGems, colourOf } from "../lib/gems.js";
import { prepare, title, KIND } from "../tree/engine.js";
import { go } from "../lib/route.js";
import AtlasIcon from "./AtlasIcon.jsx";
import GameIcon from "./GameIcon.jsx";

const SEARCHABLE_NODES = new Set(["notable", "keystone", "jewel", "start", "ascstart"]);

function rank(name, q) {
  const n = name.toLowerCase();
  if (n === q) return 0;
  if (n.startsWith(q)) return 1;
  if (n.split(/\s+/).some((w) => w.startsWith(q))) return 2;
  return n.includes(q) ? 3 : -1;
}

/** ⌘K / Ctrl+K: jump to any gem or notable passive. */
export default function SearchPalette({ open, onOpenChange }) {
  const [q, setQ] = useState("");
  const gemsData = useData("gems.json").data;
  const treeData = useData("tree.json").data;
  const gems = gemsData && prepareGems(gemsData);
  const tree = treeData && prepare(treeData);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    const best = (items, name, limit) =>
      items
        .map((it) => [rank(name(it), t), it])
        .filter(([r]) => r >= 0)
        .sort((a, b) => a[0] - b[0] || name(a[1]).localeCompare(name(b[1])))
        .slice(0, limit)
        .map(([, it]) => it);
    if (!t) {
      return {
        gems: [],
        nodes: tree ? tree.nodes.filter((n) => n.k === "keystone" && !n.u).slice(0, 6) : [],
      };
    }
    return {
      gems: gems ? best(gems.list, (g) => g.n, 8) : [],
      nodes: tree ? best(tree.nodes.filter((n) => !n.u && SEARCHABLE_NODES.has(n.k)), title, 8) : [],
    };
  }, [q, gems, tree]);

  const pick = (fn) => {
    onOpenChange(false);
    fn();
  };

  const item =
    "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-[14px] font-semibold outline-none data-[selected=true]:bg-raise data-[selected=true]:text-bone";
  const heading =
    "px-1 py-1 **:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:pb-1.5 **:[[cmdk-group-heading]]:text-[12px] **:[[cmdk-group-heading]]:font-bold **:[[cmdk-group-heading]]:text-ash";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="top-[16%] translate-y-0 gap-0 overflow-hidden rounded-2xl border-iron bg-stone p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search skill gems and passive skills</DialogDescription>
        <CommandPrimitive shouldFilter={false} loop className="flex flex-col">
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-4 text-muted-foreground" />
            <CommandPrimitive.Input
              value={q}
              onValueChange={setQ}
              placeholder="Search skill gems, notables and keystones"
              className="h-13 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ash"
            />
            <Kbd>Esc</Kbd>
          </div>
          <CommandPrimitive.List className="max-h-[min(60vh,460px)] overflow-y-auto">
            <CommandPrimitive.Empty className="py-12 text-center text-[16px] text-ash">
              No gem or notable is called “{q}”. Try part of the name.
            </CommandPrimitive.Empty>
            {results.gems.length > 0 && (
              <CommandPrimitive.Group heading="Skill gems" className={heading}>
                {results.gems.map((g) => (
                  <CommandPrimitive.Item
                    key={g.slug}
                    value={`gem-${g.slug}`}
                    onSelect={() => pick(() => go("skills", g.slug))}
                    className={item}
                  >
                    <AtlasIcon
                      atlas={gems.atlas}
                      index={g.i}
                      size={30}
                      className="rounded-md border"
                      style={{ borderColor: colourOf(g) }}
                    />
                    <span className="flex-1 truncate">{g.n}</span>
                    <span className="text-[12px] font-medium text-ash">{g.k === "Support" ? "Support" : g.cat}</span>
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}
            {results.nodes.length > 0 && (
              <CommandPrimitive.Group heading={q ? "Passive tree" : "Keystones"} className={heading}>
                {results.nodes.map((n) => (
                  <CommandPrimitive.Item
                    key={n.id}
                    value={`node-${n.id}`}
                    onSelect={() => pick(() => go("tree", n.id))}
                    className={item}
                  >
                    <AtlasIcon
                      atlas={tree.atlas}
                      index={n.i}
                      size={30}
                      className={cn("border-2", n.k === "keystone" ? "rounded-lg" : "rounded-full")}
                      style={{ borderColor: n.ring }}
                    />
                    <span className="flex-1 truncate">{title(n)}</span>
                    <span className="text-[12px] font-medium text-ash">{n.a && n.k !== "ascstart" ? n.a : KIND[n.k]}</span>
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}
          </CommandPrimitive.List>
          <div className="flex items-center gap-4 border-t border-iron bg-soot px-4 py-2 text-[12px] text-ash">
            <span className="flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft className="size-3" />
              </Kbd>
              to open
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <GameIcon name="uncut-skill-gem.png" className="size-4" />
              {gems ? gems.list.length.toLocaleString() : "…"} gems and{" "}
              {tree ? (tree.counts.notable + tree.counts.keystone).toLocaleString() : "…"} notables & keystones
            </span>
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  );
}

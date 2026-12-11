import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Link2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { go } from "../lib/route.js";
import { colourOf, COLOUR_NAME, TYPES } from "../lib/gems.js";
import AtlasIcon from "../components/AtlasIcon.jsx";
import GameIcon from "../components/GameIcon.jsx";
import GemTooltip from "./GemTooltip.jsx";
import GemLevels from "./GemLevels.jsx";

function Fact({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-iron py-2.5 text-[13.5px] last:border-0">
      <dt className="text-ash">{label}</dt>
      <dd className="text-right font-semibold text-white">{children}</dd>
    </div>
  );
}

/** A gem opened from the grid: in-game tooltip on the left, art and facts on the right. ←/→ step through the list. */
export default function GemDialog({ g, gems, order, onClose }) {
  const [copied, setCopied] = useState(false);
  const i = g ? order.indexOf(g) : -1;
  const prev = i > 0 ? order[i - 1] : null;
  const next = i >= 0 && i < order.length - 1 ? order[i + 1] : null;

  useEffect(() => {
    if (!g) return;
    const onKey = (e) => {
      if (e.key === "ArrowLeft" && prev) go("skills", prev.slug);
      if (e.key === "ArrowRight" && next) go("skills", next.slug);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [g, prev, next]);
  useEffect(() => setCopied(false), [g]);

  const copy = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
  };

  const type = g && TYPES.find((t) => t.id === g.k);
  const colourName = g && (COLOUR_NAME[g.col] || (g.a.length > 1 ? "Hybrid" : "Colourless"));

  return (
    <Dialog open={!!g} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl border-iron bg-stone p-0 sm:max-w-[980px]">
        {g && (
          <>
            <DialogTitle className="sr-only">{g.n}</DialogTitle>
            <DialogDescription className="sr-only">{g.d || `${g.k} gem`}</DialogDescription>

            <div className="relative grid gap-6 p-5 md:grid-cols-[1fr_300px] md:p-7">
              <GemTooltip g={g} atlas={gems.atlas} />

              <aside className="flex flex-col gap-5">
                <div className="flex items-center gap-4">
                  <AtlasIcon
                    atlas={gems.art}
                    index={g.art}
                    size={80}
                    className="rounded-full"
                    style={{ backgroundColor: "transparent", filter: "drop-shadow(0 8px 18px rgba(0,0,0,.7))" }}
                  />
                  <div className="min-w-0">
                    <div className="font-heading text-[22px] leading-tight text-white">{g.n}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ash">
                      {type && <GameIcon name={type.icon} className="size-4" />}
                      {type?.label.replace(/s$/, "")}
                    </div>
                  </div>
                </div>

                <dl className="rounded-xl border border-iron bg-soot px-4">
                  {g.k !== "Support" && <Fact label="Category">{g.cat}</Fact>}
                  <Fact label="Colour">
                    <span className="inline-flex items-center gap-2">
                      <span className="size-2.5 rotate-45 rounded-[2px]" style={{ background: colourOf(g) }} />
                      {colourName}
                    </span>
                  </Fact>
                  <Fact label="Attributes">{g.a.length ? g.a.join(", ") : "None"}</Fact>
                  <Fact label="Max level">{g.max}</Fact>
                  {g.w && <Fact label="Weapon">{g.w}</Fact>}
                  {g.res && <Fact label="Spirit">{g.res}</Fact>}
                </dl>

                {g.t.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-[13px] font-bold text-white">Tags</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {g.t.map((t) => (
                        <Badge key={t} variant="secondary" className="rounded-md border border-iron bg-raise text-[12px] font-semibold text-bone">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-auto flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={copy} className="flex-1 font-semibold">
                    {copied ? <Check /> : <Link2 />}
                    {copied ? "Link copied" : "Copy link"}
                  </Button>
                  <Button variant="outline" size="icon-sm" disabled={!prev} onClick={() => go("skills", prev.slug)} aria-label="Previous gem">
                    <ChevronLeft />
                  </Button>
                  <Button variant="outline" size="icon-sm" disabled={!next} onClick={() => go("skills", next.slug)} aria-label="Next gem">
                    <ChevronRight />
                  </Button>
                </div>
                <p className="hidden items-center gap-1.5 text-[12.5px] text-ash md:flex">
                  <Kbd>←</Kbd>
                  <Kbd>→</Kbd> next or previous gem, <Kbd>Esc</Kbd> to close
                </p>
              </aside>
            </div>
            <GemLevels g={g} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { href } from "../lib/route.js";
import GameIcon from "./GameIcon.jsx";

export const SITE_NAME = "Vaal Codex";

const NAV = [
  { page: "tree", label: "Passive Tree", icon: "book-of-skill.png" },
  { page: "skills", label: "Skill Gems", icon: "uncut-skill-gem.png" },
  // { page: "uniques", label: "Uniques", icon: "unique-icon.png" }, // hidden until the new uniques' mods are known
  { page: "regex", label: "Regex Tester", icon: "chaos-orb.png" },
];

export default function SiteHeader({ page, onSearch }) {
  return (
    <header className="relative z-30 grid h-16 flex-none grid-cols-[1fr_auto_1fr] items-center border-b border-iron bg-soot/95 px-4 backdrop-blur md:px-6">
      <a href={href("home")} className="flex items-center gap-2.5 justify-self-start" aria-label={`${SITE_NAME} home`}>
        <GameIcon name="vaal-orb.png" className="size-9" />
        <span className="hidden text-[17px] font-bold tracking-[-0.02em] text-bone sm:inline">{SITE_NAME}</span>
      </a>

      <nav className="flex items-center gap-1 rounded-full border border-iron bg-stone p-1" aria-label="Sections">
        {NAV.map((n) => {
          const on = page === n.page;
          return (
            <a
              key={n.page}
              href={href(n.page)}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 rounded-full pr-4 pl-2 text-[14px] font-semibold",
                on ? "bg-raise text-bone shadow-[inset_0_0_0_1px_#2e3440]" : "text-ash hover:text-bone",
              )}
            >
              <GameIcon name={n.icon} className={cn("size-6", !on && "opacity-70 grayscale-[40%]")} />
              <span className="hidden sm:inline">{n.label}</span>
            </a>
          );
        })}
      </nav>

      <div className="flex items-center justify-self-end">
        <button
          onClick={onSearch}
          aria-label="Search"
          className="flex h-10 items-center gap-2.5 rounded-lg border border-iron bg-stone px-3 text-[14px] text-ash hover:border-[#323946] hover:text-bone lg:w-72"
        >
          <Search className="size-4" />
          <span className="hidden lg:inline">Search gems and passives</span>
          <kbd className="ml-auto hidden rounded-md border border-iron bg-soot px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ash lg:inline">
            Ctrl K
          </kbd>
        </button>
      </div>
    </header>
  );
}

import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useRoute } from "./lib/route.js";
import SiteHeader from "./components/SiteHeader.jsx";
import SearchPalette from "./components/SearchPalette.jsx";
import Home from "./pages/Home.jsx";
import PassiveTree from "./tree/PassiveTree.jsx";
import Skills from "./skills/Skills.jsx";
import Uniques from "./uniques/Uniques.jsx";
import RegexTester from "./regex/RegexTester.jsx";

export default function App() {
  const { page, param } = useRoute();
  const [searchOpen, setSearchOpen] = useState(false);
  const [treeVisited, setTreeVisited] = useState(page === "tree");
  if (page === "tree" && !treeVisited) setTreeVisited(true);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-full flex-col">
        <SiteHeader page={page} onSearch={() => setSearchOpen(true)} />
        <main className="relative min-h-0 flex-1">
          {page === "home" && (
            <div className="absolute inset-0 overflow-y-auto">
              <Home />
            </div>
          )}
          {/* the tree stays mounted once opened so it keeps its pan/zoom across tabs */}
          {treeVisited && (
            <section className={cn("absolute inset-0", page !== "tree" && "invisible")}>
              <PassiveTree active={page === "tree"} nodeParam={page === "tree" ? param : ""} />
            </section>
          )}
          {page === "regex" && (
            <div className="absolute inset-0 overflow-y-auto">
              <RegexTester />
            </div>
          )}
          {page === "uniques" && (
            <div className="absolute inset-0 overflow-y-auto">
              <Uniques param={param} />
            </div>
          )}
          {page === "skills" && (
            <div className="absolute inset-0 overflow-y-auto" id="skills-scroll">
              <Skills slugParam={param} />
            </div>
          )}
        </main>
      </div>
      <SearchPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </TooltipProvider>
  );
}

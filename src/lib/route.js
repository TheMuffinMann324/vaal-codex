import { useEffect, useState } from "react";

// Routes live in the URL hash so the static build works on GitHub Pages without a 404 fallback:
//   #/              home
//   #/tree          passive tree        #/tree/<nodeId>   tree centred on a node
//   #/skills        skill gems          #/skills/<slug>   a gem opened in the detail dialog
//   #/uniques       unique items     #/uniques/<search>
//   #/regex         regex tester (random items + the game's search)

// "uniques" is hidden for now (src/uniques/Uniques.jsx); add it back here and in SiteHeader to show it
export const PAGES = ["home", "tree", "skills", "regex"];

function read() {
  const [page = "", ...rest] = window.location.hash.replace(/^#\/?/, "").split("/");
  return { page: PAGES.includes(page) ? page : "home", param: decodeURIComponent(rest.join("/")) };
}

export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}

export const href = (page, param) => `#/${page === "home" ? "" : page}${param ? `/${encodeURIComponent(param)}` : ""}`;

export function go(page, param) {
  window.location.hash = href(page, param).slice(1);
}

/** Change the URL without triggering a route change (e.g. reflect the pinned tree node). */
export function replaceQuietly(page, param) {
  history.replaceState(null, "", href(page, param));
}

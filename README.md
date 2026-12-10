# Vaal Codex

A React + Vite site with a **Passive Tree** tab, a **Skills** tab and a **Regex Tester**. All data and icons come
from the installed game files through `poe2dm`.

## Updating the data

After a game patch, double-click `Update PoE2 Datamine.bat`. It also writes this site's data.
Or run it by hand from the `poe2dm` folder:

```powershell
.\poe2dm.exe web -o ..\web\public\data
```

This writes `tree.json`, `gems.json`, `tree-icons.jpg` and `gem-icons.jpg` (icon sprite sheets), and
`items.json` + `item-art/` (equipment bases, their modifier pools and rare-name words, for the
Regex Tester), and `tree-art/` (the passive screen's own textures: node frames in their normal / can-allocate /
allocated states, class start plates, connection textures, the backdrop).

The tree is the 1.0 PTR one (with Duelist, Shadow, Knight, Infiltrator and Assassin) while
`poe2dm/ptr_tree.json` exists; the updater refreshes it with `poe2dm update-ptr`. For a new
`tree.json` you already have, drag it onto `Update PoE2 Datamine.bat`. Master at Arms
isn't in the PTR data yet, so it stays a hand-built preview (`src/tree/preview.js`) until it is.

## Developing

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

## GitHub Pages

The build is fully static, and `base: "./"` in `vite.config.js` makes it work at any path
(for example `https://<user>.github.io/<repo>/`). Tabs live in the URL hash (`#/tree`,
`#/skills`), so reloading or sharing a link works without a 404 fallback.

To deploy, either upload the contents of `dist/`, or use a GitHub Actions workflow that runs
`npm ci && npm run build` in `web/` and publishes `web/dist`. Set Settings → Pages → Source to
"GitHub Actions".

## Layout

| File | What |
|---|---|
| `src/App.jsx` | Page shell; routes are `#/`, `#/tree[/<nodeId>]`, `#/skills[/<gem-slug>]` (see `src/lib/route.js`) |
| `src/components/SiteHeader.jsx` | Top bar: logo, tabs with game art icons (Book of Skill, Uncut Skill Gem), search button |
| `src/components/SearchPalette.jsx` | Ctrl+K search across gems and notable/keystone passives |
| `src/pages/Home.jsx` | Landing page: stats, feature cards, keystone showcase |
| `src/regex/RegexTester.jsx` | Regex Tester: the vendor window, refresh, item tooltip with matched lines highlighted |
| `src/regex/items.js` | Rolls random items like the game (spawn weights by tag, one mod per family) and the game's search rules (terms, "quotes", !negation) |
| `src/tree/engine.js` | Canvas renderer for the tree (pan, zoom, hover, pick), drawn with the game's frames and line textures |
| `src/tree/art.js` | Loads `tree-art/`: which frame a node wears, line textures turned into nested strokes |
| `src/tree/planner.js` | Planner rules: shortest-path allocation, removal, share links (with attribute / "select one" choices), stat totals |
| `src/tree/PassiveTree.jsx` | Search, class/ascendancy jump menus, filters, node details, hover card |
| `src/skills/Skills.jsx` | Gem grid grouped by type, with filters and in-game hover tooltips |
| `src/skills/GemDialog.jsx` | Gem detail dialog (←/→ to browse, copy link) |
| `src/skills/GemTooltip.jsx` | The gem drawn like the in-game tooltip |
| `src/skills/ranges.js` | Merges level 1 and level 20 lines into game-style `(a–b)` ranges |
| `src/components/ui/` | shadcn/ui components (Radix, Nova preset); add more with `npx shadcn@latest add <name>` |
| `src/index.css` | Tailwind v4 theme: dark palette with gold accents, Geist / Cinzel / Alegreya SC fonts, tooltip styles |

import { withPreviews } from "./preview.js";
import { ICON_FILL, START_CENTRE, frameOf, loadArt } from "./art.js";
import { dataUrl } from "../data.js";
// Canvas renderer for the passive tree: pan, zoom, hover, pick, and build-planner state
// (allocated nodes, path preview). Framework-free so React re-renders never touch the drawing
// loop; the component talks to it through the returned API.

export const STYLE = {
  normal: { r: 21, min: 1.1, c: "#8d8676" },
  notable: { r: 30, min: 2.0, c: "#d4ad62" },
  keystone: { r: 43, min: 3.2, c: "#e07848" },
  jewel: { r: 30, min: 2.0, c: "#5f9cf0" },
  mastery: { r: 34, min: 0, c: "#48443c" },
  start: { r: 110, min: 4.5, c: "#6fcf8a" },
  ascstart: { r: 22, min: 2.6, c: "#ae8af0" },
};
const ASC_RING = { normal: "#8a70b8", notable: "#c4a0ff", keystone: "#e07848", jewel: "#5f9cf0" };

export const KIND = {
  normal: "Passive",
  notable: "Notable",
  keystone: "Keystone",
  jewel: "Jewel Socket",
  mastery: "Cluster",
  start: "Class Start",
  ascstart: "Ascendancy",
};

// a class start is shared by an old and a new class (Duelist / Mercenary); classes not in the game are left out
export const title = (n) =>
  n.k === "ascstart" ? n.a : n.k === "start" && n.c ? n.c.filter((c) => CLASS_ORDER.includes(c)).join(" / ") || n.c[n.c.length - 1] : n.n;

const prepared = new WeakMap();

/** Index the raw tree.json once: node lookup, edges with node refs, adjacency, colours, search text. */
export function prepare(T) {
  if (!prepared.has(T)) prepared.set(T, build(T));
  return prepared.get(T);
}

function build(raw) {
  const T = withPreviews(raw);
  // work on copies: placing the ascendancies moves nodes, and the loaded tree.json must stay as it
  // came (it is shared, and a reload of this module would otherwise move them a second time)
  const nodes = T.nodes.map((n) => ({ ...n }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = T.edges
    .map(([a, b, arc, hidden]) => ({ a: byId.get(a), b: byId.get(b), arc: arc || undefined, hidden: !!hidden }))
    .filter((e) => e.a && e.b);
  const adj = new Map(nodes.map((n) => [n, []]));
  for (const e of edges) {
    adj.get(e.a).push(e);
    adj.get(e.b).push(e);
  }
  for (const n of nodes) {
    if (n.ov) n.base = { n: n.n, s: n.s, i: n.i };
    n.text = searchText(n);
    n.ring = n.a && n.k !== "ascstart" ? ASC_RING[n.k] || STYLE[n.k].c : STYLE[n.k].c;
  }
  // a node from another copy of the tree (a build kept across a hot reload) has none here
  const neighbours = (n) => (adj.get(n) || []).map((e) => (e.a === n ? e.b : e.a));
  const live = nodes.filter((n) => !n.u);
  const counts = {};
  for (const n of live) counts[n.k] = (counts[n.k] || 0) + 1;
  // class starts (one node can be shared by two classes) and ascendancy starts
  const classes = live
    .filter((n) => n.k === "start" && n.c)
    .flatMap((n) => n.c.map((c) => ({ name: c, node: n })))
    .sort((a, b) => a.name.localeCompare(b.name));
  const ascendancies = live.filter((n) => n.k === "ascstart").sort((a, b) => a.a.localeCompare(b.a));
  const discs = layoutAscendancies(nodes, edges, ascendancies, T.ascArt || {}, T.ascFrames || {});
  const out = {
    overridden: nodes.filter((n) => n.ov),
    overrideKey: "|",
    discs,
    discByName: new Map(discs.map((d) => [d.name, d])),
    placed: undefined,
    nodes,
    byId,
    edges,
    neighbours,
    atlas: T.atlas,
    counts,
    classes,
    ascendancies,
    ascArt: T.ascArt || {},
    classArt: T.classArt || {},
    generated: T.generated,
    art: T.art,
  };
  placeAscendancies(out, null);
  return out;
}

const searchText = (n) => [n.n, ...n.s, n.a || "", KIND[n.k], ...(n.c || [])].join("\n").toLowerCase();

/**
 * Some nodes read differently for some classes (and Abyssal Lich): GGG's export lists those
 * versions per node. Show the one for the build's ascendancy, else its class, else the node itself.
 * Returns true when anything changed.
 */
export function applyOverrides(tree, cls, asc) {
  const key = `${cls || ""}|${asc || ""}`;
  if (tree.overrideKey === key) return false;
  tree.overrideKey = key;
  for (const n of tree.overridden) {
    const o = (asc && n.ov[asc]) || (cls && n.ov[cls]) || n.base;
    n.n = o.n;
    n.s = o.s;
    n.i = o.i;
    n.text = searchText(n);
  }
  return true;
}

export const CLASS_ORDER = ["Warrior", "Mercenary", "Duelist", "Ranger", "Huntress", "Sorceress", "Witch", "Monk", "Shadow", "Druid"];

/**
 * Ascendancies live on islands far off-map in the data. Like the game (and other planners), the chosen
 * one is drawn in the empty hub at the centre of the tree, and every other one sits on a ring around
 * the outside of the tree, next to its class's start. Each disc knows both places; `placeAscendancies`
 * moves the nodes to match the chosen ascendancy.
 * Returns one disc per ascendancy ({ name, cls, x, y, r, art, start, hub, ring }).
 */
function layoutAscendancies(nodes, edges, ascendancies, art, frames) {
  const byAsc = new Map();
  for (const n of nodes) {
    if (!n.a || n.u) continue;
    if (!byAsc.has(n.a)) byAsc.set(n.a, []);
    byAsc.get(n.a).push(n);
  }
  // the hub ends just inside the ring of class starts; the outer ring starts past the main tree
  let hubR = Infinity, mainR = 0;
  const startAngle = new Map();
  for (const n of nodes) {
    if (n.a || n.u) continue;
    const d = Math.hypot(n.x, n.y);
    if (n.k === "start") {
      hubR = Math.min(hubR, d - STYLE.start.r * 1.6);
      for (const c of n.c || []) startAngle.set(c, Math.atan2(n.y, n.x));
    } else if (n.k !== "mastery") mainR = Math.max(mainR, d);
  }
  if (!isFinite(hubR)) hubR = 1300;

  const list = ascendancies
    .filter((a) => byAsc.has(a.a))
    .map((a) => ({ start: a, name: a.a, cls: a.c?.[0] || "", nodes: byAsc.get(a.a), preview: !!a.pv }))
    .sort((a, b) => rankClass(a.cls) - rankClass(b.cls) || a.name.localeCompare(b.name));
  let extent = 0;
  for (const d of list) {
    // previews are measured off a picture of their circle: fit that circle to the disc exactly
    const fr = frames[d.name];
    if (fr) {
      d.cx = fr.cx;
      d.cy = fr.cy;
      d.unit = fr.r * 0.86; // placed offset = (x - cx) / unit * R * 0.86, so the picture's circle lands on the disc
      continue;
    }
    const xs = d.nodes.map((n) => n.x), ys = d.nodes.map((n) => n.y);
    d.cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    d.cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    for (const n of d.nodes) extent = Math.max(extent, Math.hypot(n.x - d.cx, n.y - d.cy));
  }
  const unit = extent + STYLE.notable.r * 2; // offsets below are in units of this
  const map = new Map();
  for (const d of list) {
    d.unit ||= unit;
    d.art = art[d.name];
    d.hub = { x: 0, y: 0, r: hubR, s: hubR * 0.86 };
    map.set(d.name, d);
    for (const n of d.nodes) {
      n.ox = (n.x - d.cx) / d.unit;
      n.oy = (n.y - d.cy) / d.unit;
    }
  }
  for (const e of edges) {
    const d = e.a.a && map.get(e.a.a);
    if (d && e.arc) e.oarc = [(e.arc[0] - d.cx) / d.unit, (e.arc[1] - d.cy) / d.unit, e.arc[2] / d.unit];
  }

  // outer ring: classes sharing a start (e.g. Witch and Sorceress) sit together around its angle
  const ringR = 950;
  const R = mainR + 900 + ringR;
  const step = (ringR * 2.25) / R, classGap = (ringR * 0.6) / R;
  const groups = new Map();
  for (const d of list) {
    const a = startAngle.get(d.cls) ?? 0;
    const key = a.toFixed(2);
    if (!groups.has(key)) groups.set(key, { a, items: [] });
    groups.get(key).items.push(d);
  }
  for (const { a, items } of groups.values()) {
    let span = 0;
    items.forEach((d, i) => (span += (i ? step : 0) + (i && d.cls !== items[i - 1].cls ? classGap : 0)));
    let ang = a - span / 2;
    items.forEach((d, i) => {
      if (i) ang += step + (d.cls !== items[i - 1].cls ? classGap : 0);
      d.ring = { x: Math.cos(ang) * R, y: Math.sin(ang) * R, r: ringR, s: ringR * 0.86 };
    });
  }
  return list;
}

/** Put the chosen ascendancy in the hub and the rest on the outer ring. */
function placeAscendancies(tree, chosen) {
  if (tree.placed === chosen) return;
  tree.placed = chosen;
  for (const d of tree.discs) {
    const p = d.name === chosen ? d.hub : d.ring;
    d.x = p.x;
    d.y = p.y;
    d.r = p.r;
    for (const n of d.nodes) {
      n.x = p.x + n.ox * p.s;
      n.y = p.y + n.oy * p.s;
    }
  }
  for (const e of tree.edges) {
    if (!e.oarc) continue;
    const d = tree.discByName.get(e.a.a);
    const p = d.name === chosen ? d.hub : d.ring;
    e.arc = [p.x + e.oarc[0] * p.s, p.y + e.oarc[1] * p.s, e.oarc[2] * p.s];
  }
}
const rankClass = (c) => {
  const i = CLASS_ORDER.indexOf(c);
  return i < 0 ? 99 : i;
};

const LABEL_SERIF ='"Alegreya SC", Georgia, serif';
const LABEL_SANS = '"Manrope Variable", system-ui, sans-serif';

const GOLD = "#e9c46a";
/** Connection width in tree units (the game's line texture at its own scale) */
const LINE_W = 15;


/**
 * opts:
 *  interactive=false  still picture, no input
 *  pan=false          clicks and hover work, but no dragging or zooming (ascendancy panel)
 *  frame(W, H)        returns { scale, ox, oy } on every resize instead of fitting
 *  show(n)            which nodes to draw (default: main tree per `filter`)
 *  filter             { asc, unused } when no `show`
 *  transparent        don't paint a background (something sits behind the canvas)
 */
export function createTreeView(
  canvas,
  tree,
  atlasUrl,
  { onHover = () => {}, onPick = () => {}, interactive = true, pan = true, frame, show, filter: initialFilter, transparent = false, fitPad = 600, onPickDisc = () => {}, discUrl, insetLeft = 0, onHoverDisc = () => {} } = {},
) {
  const { nodes, edges } = tree;
  const ATLAS = tree.atlas;
  const ctx = canvas.getContext("2d");
  const atlasImg = new Image();
  atlasImg.onload = () => (dirty = true);
  atlasImg.src = atlasUrl;
  const art = loadArt(tree.art, () => (dirty = true));
  // each node's frame, and its radius from that frame's size (ascendancy frames are bigger)
  for (const n of nodes) {
    n.fr = frameOf(n);
    const sz = n.k === "start" || n.k === "mastery" ? null : art.size(`${n.fr}-n`) || art.size(n.fr);
    n.r0 = sz ? sz.w * 0.5 * 0.76 : STYLE[n.k].r;
  }
  if (!transparent) {
    const bg = tree.art?.sprites?.bg;
    canvas.style.backgroundColor = "#0a0b0e";
    canvas.style.backgroundImage = `radial-gradient(ellipse at 50% 50%, rgba(16,19,26,0.35) 0%, rgba(10,11,15,0.55) 60%, rgba(8,9,12,0.85) 100%)${bg ? `, url("${dataUrl(bg.src)}")` : ""}`;
    canvas.style.backgroundSize = "100% 100%, 360px 360px";
  }

  let W = 0, H = 0, dpr = 1, scale = 0, ox = 0, oy = 0;
  let hover = null, marked = null, matchSet = null, dirty = true, raf = 0, alive = true;
  let filter = initialFilter || { asc: false, unused: false };
  let pending = null;
  // planner state
  let alloc = null; // Set of allocated nodes, or null when not planning
  let canAlloc = null; // unallocated nodes next to the build: they wear the "can allocate" frame
  let picks = null; // node -> chosen option (attribute nodes, "select one" notables)
  let preview = null; // nodes a click would add
  let removing = null; // nodes a click would remove
  let activeStart = null;
  let activeClass = null, activeAsc = null;
  const discs = show ? [] : tree.discs || [];
  const discImg = new Map();
  const imgFor = (d) => {
    if (!d.art || !discUrl) return null;
    if (!discImg.has(d.name)) {
      const im = new Image();
      im.onload = () => (dirty = true);
      im.src = discUrl(d.art);
      discImg.set(d.name, im);
    }
    const im = discImg.get(d.name);
    return im.complete && im.naturalWidth ? im : null;
  };

  // main view: the chosen ascendancy sits in the hub, the others on the ring around the tree
  const visible = show || ((n) => (filter.asc || !n.a) && (filter.unused || !n.u));
  const ringDiscs = () => (filter.asc ? discs.filter((d) => d.name !== activeAsc) : []);
  // the disc in the hub: the chosen ascendancy, or the class portrait before one is chosen
  const hubDisc = () => {
    if (!filter.asc || !discs.length) return null;
    const d = activeAsc && discs.find((x) => x.name === activeAsc);
    if (d) return d;
    if (activeClass && tree.classArt?.[activeClass]) return { name: activeClass, x: 0, y: 0, r: discs[0].hub.r, art: tree.classArt[activeClass], portrait: true };
    return null;
  };
  const sx = (x) => x * scale + ox;
  const sy = (y) => y * scale + oy;
  const radius = (n) => Math.max(n.r0 || STYLE[n.k].r, STYLE[n.k].min / scale);

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return;
    dpr = window.devicePixelRatio || 1;
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    if (frame) ({ scale, ox, oy } = frame(W, H));
    else if (!(scale > 0) || !pan) fit();
    if (pending) {
      const [n, z] = pending;
      pending = null;
      api.centerOn(n, z);
    }
    dirty = true;
  }

  function fit() {
    if (!(W > 0 && H > 0)) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const n of nodes) {
      // the main view frames the main tree; ascendancy islands sit far outside it
      if (!visible(n) || (!show && n.a && !filter.asc)) continue;
      x0 = Math.min(x0, n.x); y0 = Math.min(y0, n.y); x1 = Math.max(x1, n.x); y1 = Math.max(y1, n.y);
    }
    if (!isFinite(x0)) return;
    if (!show) for (const d of ringDiscs()) {
      x0 = Math.min(x0, d.x - d.r); y0 = Math.min(y0, d.y - d.r - 300); x1 = Math.max(x1, d.x + d.r); y1 = Math.max(y1, d.y + d.r + 600);
    }
    const pad = show ? fitPad : 900;
    const inset = W > 900 ? insetLeft : 0;
    scale = Math.min((W - inset) / (x1 - x0 + pad), H / (y1 - y0 + pad));
    ox = inset + (W - inset) / 2 - (scale * (x0 + x1)) / 2;
    oy = H / 2 - (scale * (y0 + y1)) / 2;
    dirty = true;
  }

  // horizontal middle of the area not covered by the side panel
  const midX = () => (W > 900 ? insetLeft + (W - insetLeft) / 2 : W / 2);

  function zoomAt(f, cx = W / 2, cy = H / 2) {
    const ns = Math.min(2.5, Math.max(0.005, scale * f));
    ox = cx - ((cx - ox) * ns) / scale;
    oy = cy - ((cy - oy) * ns) / scale;
    scale = ns;
    dirty = true;
  }

  function edgePathTo(p, e) {
    if (e.arc) {
      const [cx, cy, r] = e.arc;
      const a1 = Math.atan2(e.a.y - cy, e.a.x - cx), a2 = Math.atan2(e.b.y - cy, e.b.x - cx);
      let d = a2 - a1;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      p.moveTo(e.a.x, e.a.y);
      p.arc(cx, cy, r, a1, a1 + d, d < 0);
    } else {
      p.moveTo(e.a.x, e.a.y);
      p.lineTo(e.b.x, e.b.y);
    }
  }

  const has = (set, n) => !!set && set.has(n);
  const isAlloc = (n) => has(alloc, n);

  /**
   * Stroke a path with a line texture's cross-section, widest band first. When the line is only a few
   * pixels wide the bands can't be told apart, so fewer are drawn.
   */
  function strokeLine(path, sprite, width, alpha) {
    const b = art.bands(sprite);
    const devicePx = width * scale * dpr;
    if (!b || devicePx < 2.5) {
      const flat = { "line-n": "rgba(150,140,118,0.6)", "line-c": "#b78e4f", "line-a": "#ffe6a6" }[sprite];
      if (devicePx >= 2.5) strokePath(path, width * 1.6, "#050608", alpha * 0.9);
      strokePath(path, width * (devicePx < 2.5 ? 0.9 : 0.7), flat, alpha);
      return;
    }
    let bands = b.bands;
    if (devicePx < 7 && bands.length > 3) bands = [bands[0], bands[Math.floor(bands.length / 2)], bands[bands.length - 1]];
    ctx.globalAlpha = alpha;
    for (const band of bands) {
      ctx.lineWidth = width * band.f;
      ctx.strokeStyle = band.c;
      ctx.stroke(path);
    }
    ctx.globalAlpha = 1;
  }

  function strokePath(path, width, colour, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke(path);
    ctx.globalAlpha = 1;
  }

  function pathOf(list) {
    const p = new Path2D();
    for (const e of list) edgePathTo(p, e);
    return p;
  }

  // ---- caches: rebuilt only when the build, search or filter changes (stateVer), not per frame ----
  let stateVer = 0;
  const touch = () => {
    stateVer++;
    dirty = true;
  };

  let edgeCache = null;
  const CELL = 3000;
  /** Connections sorted into map cells, with one Path2D per kind (plain, search match, allocated). */
  function edgeCells() {
    if (edgeCache?.ver === stateVer) return edgeCache;
    const map = new Map(), list = [];
    const all = { base: [], hot: [], done: [] };
    for (const e of edges) {
      if (e.hidden || !visible(e.a) || !visible(e.b)) continue;
      list.push(e);
      const kind = isAlloc(e.a) && isAlloc(e.b) ? "done" : matchSet && matchSet.has(e.a) && matchSet.has(e.b) ? "hot" : "base";
      const key = `${Math.floor((e.a.x + e.b.x) / 2 / CELL)},${Math.floor((e.a.y + e.b.y) / 2 / CELL)}`;
      let c = map.get(key);
      if (!c) map.set(key, (c = { base: [], hot: [], done: [], x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }));
      c[kind].push(e);
      all[kind].push(e);
      // arcs can bow out past their ends: pad by the radius they bend on (capped)
      const pad = e.arc ? Math.min(e.arc[2], 1500) : 0;
      c.x0 = Math.min(c.x0, e.a.x - pad, e.b.x - pad);
      c.y0 = Math.min(c.y0, e.a.y - pad, e.b.y - pad);
      c.x1 = Math.max(c.x1, e.a.x + pad, e.b.x + pad);
      c.y1 = Math.max(c.y1, e.a.y + pad, e.b.y + pad);
    }
    const paths = (c) => {
      for (const k of ["base", "hot", "done"]) c[k] = c[k].length ? pathOf(c[k]) : null;
      return c;
    };
    edgeCache = { ver: stateVer, list, cells: [...map.values()].map(paths), all: paths(all) };
    return edgeCache;
  }

  let labelCache = null;
  /** Nodes that may carry a label, most important first. */
  function labelOrder() {
    if (labelCache?.ver === stateVer) return labelCache.order;
    const rank = (n) => (n.k === "start" ? 0 : n.k === "keystone" ? 1 : isAlloc(n) ? 2 : n.k === "notable" ? 3 : 4);
    const order = nodes.filter((n) => visible(n) && n.k !== "mastery").sort((a, b) => rank(a) - rank(b));
    labelCache = { ver: stateVer, order };
    return order;
  }
  const widths = new Map();
  /** measureText for the current font, remembered */
  function textWidth(t) {
    const key = ctx.font + "|" + t;
    let w = widths.get(key);
    if (w === undefined) widths.set(key, (w = ctx.measureText(t).width));
    return w;
  }

  // Each node drawn once into a small canvas (icon, darkening, frame) at a power-of-two size and
  // reused: one drawImage per node per frame instead of a clip, an icon, an overlay and a frame.
  const sprites = new Map();
  function nodeSprite(n, state, icon, dark, devicePx) {
    const frame = art.get(`${n.fr}-${state}`) || art.get(n.fr);
    if (!frame) return null;
    const wanted = icon !== undefined;
    const iconReady = wanted && atlasImg.complete && atlasImg.naturalWidth;
    if (wanted && !iconReady) icon = undefined; // drawn plain until the icons load, and not kept
    const size = Math.min(512, Math.max(16, 2 ** Math.ceil(Math.log2(Math.max(1, devicePx)))));
    const key = `${n.fr}|${state}|${icon ?? "-"}|${dark ? 1 : 0}|${size}`;
    let c = sprites.get(key);
    if (c) return c;
    const w = size, h = Math.ceil((size * frame.h) / frame.w);
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    const fill = ICON_FILL[n.fr] ?? 0.6;
    if (fill > 0) {
      const ir = (w * fill) / 2;
      g.beginPath();
      g.arc(w / 2, h / 2, ir, 0, 7);
      g.fillStyle = "#0b0c0f";
      g.fill();
      if (icon !== undefined) {
        g.save();
        g.clip();
        const cell = ATLAS.cell, ix = (icon % ATLAS.cols) * cell, iy = Math.floor(icon / ATLAS.cols) * cell;
        g.drawImage(atlasImg, ix + 1, iy + 1, cell - 2, cell - 2, w / 2 - ir, h / 2 - ir, ir * 2, ir * 2);
        if (dark) {
          g.fillStyle = "rgba(6,7,9,0.55)";
          g.fillRect(0, 0, w, h);
        }
        g.restore();
      }
    }
    g.drawImage(frame.img, 0, 0, w, h);
    if (sprites.size > 6000) sprites.clear();
    if (!wanted || iconReady) keep(sprites, key, c);
    return c;
  }

  /**
   * Cache a pre-rendered canvas, then swap in an ImageBitmap of it: drawing a bitmap is the
   * browser's fast path, a canvas source can cost a copy every frame (it was most of the frame time).
   */
  function keep(cache, key, c) {
    cache.set(key, c);
    if (typeof createImageBitmap === "function")
      createImageBitmap(c).then((b) => {
        if (cache.get(key) === c) {
          cache.set(key, b);
          dirty = true;
        } else b.close?.();
      }, () => {});
  }

  const discSprites = new Map();
  function discSprite(d, artAlpha, devicePx) {
    const size = Math.min(1024, Math.max(32, 2 ** Math.ceil(Math.log2(Math.max(1, devicePx)))));
    const im = imgFor(d);
    const key = `${d.name}|${d.portrait ? 1 : 0}|${artAlpha}|${size}|${im ? 1 : 0}`;
    let c = discSprites.get(key);
    if (c) return c;
    c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d"), r = size / 2;
    g.beginPath();
    g.arc(r, r, r, 0, 7);
    g.fillStyle = "#07080b";
    g.fill();
    g.clip();
    if (im) {
      g.globalAlpha = artAlpha;
      g.drawImage(im, 0, 0, size, size);
      g.globalAlpha = 1;
    }
    const grad = g.createRadialGradient(r, r, r * 0.35, r, r, r);
    grad.addColorStop(0, "rgba(8,9,12,0.15)");
    grad.addColorStop(1, "rgba(8,9,12,0.85)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    if (discSprites.size > 300) discSprites.clear();
    keep(discSprites, key, c);
    return c;
  }

  // far out every node is a dot: the dot paths are kept while only panning
  let dotCache = null;
  function dotPaths() {
    const key = `${stateVer}|${scale}|${W}|${H}`;
    if (dotCache?.key === key && dotCache.preview === preview && dotCache.removing === removing) return dotCache.dots;
    const dots = new Map();
    for (const n of nodes) {
      if (!visible(n) || n.k === "start" || n.k === "mastery") continue;
      const r = radius(n);
      if (r * scale >= 2.2) continue;
      const on = isAlloc(n), pre = has(preview, n);
      const alpha = matchSet && !matchSet.has(n) ? 0.14 : alloc && n.a && !show && n.a !== activeAsc ? 0.45 : 1;
      const k = `${on ? GOLD : pre ? "#e9d6a0" : n.ring}|${alpha}`;
      let d = dots.get(k);
      if (!d) dots.set(k, (d = new Path2D()));
      d.moveTo(n.x + r, n.y);
      d.arc(n.x, n.y, r, 0, 7);
    }
    dotCache = { key, preview, removing, dots };
    return dots;
  }

  function draw() {
    dirty = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the backdrop (game texture + vignette) is CSS behind the canvas, so the compositor draws it
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ox, dpr * oy);
    ctx.lineCap = "round";

    // ---- the hub: chosen ascendancy on its backdrop, or the class portrait ----
    {
      const hd = hubDisc();
      for (const d of hd ? [hd, ...ringDiscs()] : ringDiscs()) {
        const px = d.r * scale;
        if (sx(d.x) < -px || sx(d.x) > W + px || sy(d.y) < -px || sy(d.y) > H + px) continue;
        const inHub = d === hd;
        const mine = !activeClass || d.cls === activeClass;
        const chosen = inHub && !d.portrait;
        const fade = inHub || mine ? 1 : 0.4;
        ctx.globalAlpha = fade;
        // the painting, darkened towards the rim, drawn once per size and reused
        const sp = discSprite(d, chosen ? 0.8 : inHub ? 0.55 : 0.6, d.r * 2 * scale * dpr);
        if (sp) ctx.drawImage(sp, d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, 7);
        ctx.lineWidth = Math.max(2 / scale, Math.min(d.r * 0.03, 6 / scale));
        ctx.strokeStyle = chosen ? "#8f74c9" : inHub ? "#3e6b4c" : mine && activeClass ? "#5a4c80" : "#2e3440";
        ctx.stroke();
        if (chosen) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r + Math.min(d.r * 0.045, 10 / scale), 0, 7);
          ctx.lineWidth = Math.max(1 / scale, Math.min(d.r * 0.012, 2.5 / scale));
          ctx.strokeStyle = "rgba(196,160,255,0.45)";
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // ---- connections: the game's line textures, as nested strokes (see art.js) ----
    // Only connections between allocated nodes light up; the rest stay plain. The paths are built
    // once per build change (in map cells, so off-screen parts are skipped) and reused while panning.
    const ec = edgeCells();
    const dim = !!matchSet;
    const lineW = Math.max(1.4 / scale, LINE_W);
    const vx0 = -ox / scale, vy0 = -oy / scale, vx1 = (W - ox) / scale, vy1 = (H - oy) / scale;
    const cells = ec.cells.filter((c) => c.x1 >= vx0 && c.x0 <= vx1 && c.y1 >= vy0 && c.y0 <= vy1);
    // with most of the map in view, one path per kind is cheaper than many cells
    const use = cells.length > 40 ? [ec.all] : cells;
    for (const c of use) if (c.base) strokeLine(c.base, "line-n", lineW, dim ? 0.35 : alloc ? 0.8 : 1);
    for (const c of use) if (c.hot) strokeLine(c.hot, "line-c", lineW * 1.1, 1);
    for (const c of use) if (c.done) strokeLine(c.done, "line-a", lineW, 1);
    // what a click would add or remove (a handful of edges, built per frame)
    const prev = [], rem = [];
    if (preview || removing) {
      for (const e of ec.list) {
        const aA = isAlloc(e.a), bA = isAlloc(e.b);
        if (aA && bA && (has(removing, e.a) || has(removing, e.b))) rem.push(e);
        else if (preview && (aA || has(preview, e.a)) && (bA || has(preview, e.b)) && (has(preview, e.a) || has(preview, e.b))) prev.push(e);
      }
    }
    if (prev.length) {
      const p = pathOf(prev);
      strokeLine(p, "line-c", lineW, 1); // the game's "intermediate" line: what a click would take
    }
    if (rem.length) {
      const p = pathOf(rem);
      strokePath(p, lineW * 0.9, "#0c0505");
      strokePath(p, lineW * 0.45, "#e5604a");
    }

    // ---- class start plates: the chosen class's lit plate, the others dark ----
    for (const n of nodes) {
      if (n.k !== "start" || !visible(n)) continue;
      const mine = activeClass && n.c?.includes(activeClass);
      const key = mine ? art.classStart[activeClass] : "start";
      const sp = art.get(key) || art.get("start");
      const r = STYLE.start.r;
      if (sx(n.x) < -r * scale * 2 || sx(n.x) > W + r * scale * 2 || sy(n.y) < -r * scale * 2 || sy(n.y) > H + r * scale * 2) continue;
      ctx.globalAlpha = alloc && !mine ? 0.55 : 1;
      if (sp) {
        // fit the round part of the texture to the start node's ring
        const isPlate = sp === art.get("start");
        const k = isPlate ? (r * 1.2) / (sp.w * 0.5) : (r * 1.2) / (sp.w * START_CENTRE.r);
        const w = sp.w * k, h = sp.h * k;
        const cx = isPlate ? 0.5 : START_CENTRE.x, cy = isPlate ? 0.5 : START_CENTRE.y;
        ctx.drawImage(sp.img, n.x - w * cx, n.y - h * cy, w, h);
      } else {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, 7);
        ctx.fillStyle = "#121418";
        ctx.fill();
        ctx.lineWidth = r * 0.1;
        ctx.strokeStyle = STYLE.start.c;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // ---- nodes: one pre-rendered sprite each (icon + frame in its state), see nodeSprite ----
    const dots = dotPaths(); // far out, nodes are dots: one path per colour
    const rings = [];
    for (const n of nodes) {
      if (!visible(n) || n.k === "start" || n.k === "mastery") continue; // cluster pictures: the game shows them only once allocated
      const r = radius(n), px = r * scale;
      const sxn = n.x * scale + ox, syn = n.y * scale + oy;
      if (sxn < -px * 2 - 20 || sxn > W + px * 2 + 20 || syn < -px * 2 - 20 || syn > H + px * 2 + 20) continue;
      const dimmed = matchSet && !matchSet.has(n);
      const on = isAlloc(n), pre = has(preview, n), del = has(removing, n);
      const otherAsc = alloc && n.a && !show && n.a !== activeAsc;
      const alpha = dimmed ? 0.14 : otherAsc ? 0.45 : 1;
      if (px < 2.2) continue; // in dotPaths()
      const state = on && !del ? "a" : pre || has(canAlloc, n) ? "c" : "n";
      const frame = art.size(`${n.fr}-${state}`) || art.size(n.fr);
      const fw = frame ? frame.w * (r / n.r0) : r * 2.6;
      ctx.globalAlpha = alpha;
      if (on && !dimmed && !del) {
        const glow = art.get("glow-a");
        if (glow) {
          const gw = fw * 1.35;
          ctx.globalAlpha = alpha * 0.7;
          ctx.drawImage(glow.img, n.x - gw / 2, n.y - gw / 2, gw, gw);
          ctx.globalAlpha = alpha;
        }
      }
      const icon = (n.ch && picks?.has(n) && n.ch[picks.get(n)]?.i) ?? n.i;
      const sprite = nodeSprite(n, state, px >= 3 ? icon : undefined, alloc && !on && !pre, fw * scale * dpr);
      if (sprite) {
        const fh = (fw * sprite.height) / sprite.width;
        ctx.drawImage(sprite, n.x - fw / 2, n.y - fh / 2, fw, fh);
      } else {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, 7);
        ctx.fillStyle = "#0b0c0f";
        ctx.fill();
        ctx.lineWidth = r * 0.2;
        ctx.strokeStyle = on ? GOLD : pre ? "#e9d6a0" : n.ring;
        ctx.stroke();
      }
      if (del) rings.push([n, r * 1.05, Math.max(2 / scale, r * 0.18), "rgba(229,96,74,0.9)"]);
      if (!dimmed && (n === marked || n === hover || (matchSet && matchSet.has(n))))
        rings.push([n, r * 1.15 + Math.max(4 / scale, r * 0.2), Math.max(2 / scale, 5), n === marked ? "#ffffff" : n === hover ? "rgba(255,255,255,0.6)" : "#f0d48a"]);
    }
    for (const [key, d] of dots) {
      const [colour, alpha] = key.split("|");
      ctx.globalAlpha = Number(alpha);
      ctx.fillStyle = colour;
      ctx.fill(d);
    }
    ctx.globalAlpha = 1;
    for (const [n, rr, lw, colour] of rings) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, rr, 0, 7);
      ctx.lineWidth = lw;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }

    // ---- labels, in screen space so they stay crisp at any zoom ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    // labels go in order of importance, and one that would overlap an earlier label is left out
    const taken = [];
    const free = (x0, y0, x1, y1) => !taken.some((r) => x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]);
    for (const n of labelOrder()) {
      if (n.k === "ascstart") continue; // discs carry the ascendancy names
      // preview masteries sit packed in a grid, and unrevealed nodes have no real name: hover shows them
      if (n.free || n.nl || (n.pv && n.n.startsWith("Unrevealed"))) continue;
      const big = n.k === "start" || n.k === "ascstart";
      const showLabel = big
        ? scale > 0.03
        : n.k === "keystone"
          ? scale > 0.045
          : n.k === "notable"
            ? scale > (show ? 0.15 : 0.14) || (show && isAlloc(n))
            : scale > 0.38;
      if (!showLabel || (matchSet && !matchSet.has(n) && !big)) continue;
      if (alloc && n.k === "start" && n !== activeStart) continue;
      if (n.a && !show && scale < 0.05) continue;
      const x = sx(n.x), y = sy(n.y) + radius(n) * scale + (big ? 17 : 14);
      if (x < -150 || x > W + 150 || y < -30 || y > H + 30) continue;
      ctx.font = big ? `600 14px ${LABEL_SERIF}` : n.k === "keystone" ? `600 13px ${LABEL_SERIF}` : `600 11.5px ${LABEL_SANS}`;
      // a start shared by two classes is labelled with the one being played
      const t = n.k === "start" && activeClass && n.c?.includes(activeClass) ? activeClass : title(n);
      const tw = textWidth(t) / 2 + 2;
      if (!free(x - tw, y - 12, x + tw, y + 4)) continue;
      taken.push([x - tw, y - 12, x + tw, y + 4]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(6,7,10,0.92)";
      ctx.strokeText(t, x, y);
      ctx.fillStyle =
        n.k === "start"
          ? "#a6e6b6"
          : n.k === "ascstart"
            ? "#d2bcff"
            : n.k === "keystone"
              ? "#f0a67c"
              : n.k === "notable"
                ? isAlloc(n) ? "#ffe08a" : "#ead29c"
                : "#cdc6b8";
      ctx.fillText(t, x, y);
    }
  }

  function discLabels() {
    ctx.textAlign = "center";
    const placed = [];
    for (const d of ringDiscs()) {
      const x = sx(d.x);
      let y = sy(d.y + d.r) + 18;
      ctx.font = `600 ${scale > 0.05 ? 16 : 12}px ${LABEL_SERIF}`;
      const hw = ctx.measureText(d.name).width / 2 + 3, lh = scale > 0.05 ? 18 : 14;
      for (let i = 0; i < 4 && placed.some((r) => x - hw < r[2] && x + hw > r[0] && Math.abs(y - r[1]) < lh); i++) y += lh;
      placed.push([x - hw, y, x + hw]);
      if (x < -150 || x > W + 150 || y < -30 || y > H + 30) continue;
      const mine = !activeClass || d.cls === activeClass;
      ctx.globalAlpha = mine ? 1 : 0.45;
      ctx.font = `600 ${scale > 0.05 ? 16 : 12}px ${LABEL_SERIF}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(6,7,10,0.92)";
      ctx.strokeText(d.name, x, y);
      ctx.fillStyle = d.name === activeAsc ? "#e2d4ff" : "#c9b6ee";
      ctx.fillText(d.name, x, y);
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    if (!alive) return;
    if (dirty && W > 0) {
      draw();
      discLabels();
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  function nodeAt(mx, my) {
    let best = null, bd = Infinity;
    for (const n of nodes) {
      if (!visible(n) || n.k === "mastery") continue;
      const dx = sx(n.x) - mx, dy = sy(n.y) - my, d = dx * dx + dy * dy, r = radius(n) * scale + 5;
      if (d < r * r && d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function discAt(mx, my) {
    const hd = hubDisc();
    return [hd, ...ringDiscs()].find((d) => d && Math.hypot(sx(d.x) - mx, sy(d.y) - my) < d.r * scale) || null;
  }

  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  // ---- input ----
  let drag = null;
  let hoverDisc = null;
  const onDown = (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, ox, oy, moved: false };
    if (pan) canvas.classList.add("dragging");
  };
  const onUp = (e) => {
    canvas.classList.remove("dragging");
    if (drag && !drag.moved && e.target === canvas) {
      const n = nodeAt(...local(e));
      if (n) onPick(n);
      else {
        const d = discAt(...local(e));
        if (d) onPickDisc(d);
        else onPick(null);
      }
    }
    drag = null;
  };
  const onMove = (e) => {
    if (drag && pan) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) {
        ox = drag.ox + dx;
        oy = drag.oy + dy;
        dirty = true;
        if (hover) { hover = null; canvas.classList.remove("over"); }
        onHover(null);
        return;
      }
    }
    const n = e.target === canvas ? nodeAt(...local(e)) : null;
    if (n !== hover) {
      hover = n;
      dirty = true;
    }
    const d = !n && !drag && e.target === canvas ? discAt(...local(e)) : null;
    canvas.classList.toggle("over", !!n || !!d);
    if (d !== hoverDisc) {
      hoverDisc = d;
      onHoverDisc(d, e.clientX, e.clientY);
    } else if (d) onHoverDisc(d, e.clientX, e.clientY);
    onHover(n, e.clientX, e.clientY);
  };
  const onLeave = () => {
    if (drag) return;
    hover = null;
    if (hoverDisc) {
      hoverDisc = null;
      onHoverDisc(null);
    }
    dirty = true;
    onHover(null);
  };
  const onWheel = (e) => {
    e.preventDefault();
    zoomAt(Math.exp(-e.deltaY * 0.0015), ...local(e));
  };
  if (interactive) {
    canvas.addEventListener("mousedown", onDown);
    canvas.addEventListener("mouseleave", onLeave);
    if (pan) canvas.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("mousemove", onMove);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize(); // size straight away: the observer only reports once the page renders
  document.fonts?.ready.then(() => (dirty = true));

  // dev only: cache sizes, for checking memory use over a long session
  if (import.meta.env.DEV && !show)
    window.__treeStats = () => {
      const px = (m) => [...m.values()].reduce((a, c) => a + c.width * c.height * 4, 0);
      return { sprites: sprites.size, spriteMB: px(sprites) / 1e6, discs: discSprites.size, discMB: px(discSprites) / 1e6, widths: widths.size };
    };

  const api = {
    fit,
    zoom: (f) => zoomAt(f),
    setFilter(f) {
      filter = f;
      touch();
      fit();
    },
    setMatches(set) {
      matchSet = set;
      touch();
    },
    setMarked(n) {
      marked = n;
      dirty = true;
    },
    /** planner state: allocated set, the class start in use, and hover previews */
    setBuild({ allocated, start, add, remove, className, ascendancy, pick }) {
      picks = pick || null;
      // hovering only changes the preview; the cached paths and labels follow the build itself
      const changed = allocated !== alloc || (ascendancy || null) !== activeAsc || (className || null) !== activeClass;
      alloc = allocated;
      if (changed) canAlloc = null;
      if (changed && alloc) {
        canAlloc = new Set();
        for (const n of alloc) {
          for (const m of tree.neighbours(n)) {
            if (alloc.has(m) || m.k === "mastery" || m.k === "start" || m.u || m.a !== n.a) continue;
            canAlloc.add(m);
          }
        }
      }
      activeStart = start;
      activeClass = className || null;
      activeAsc = ascendancy || null;
      if (applyOverrides(tree, activeClass, activeAsc)) touch();
      if (!show) placeAscendancies(tree, activeAsc);
      preview = add;
      removing = remove;
      if (changed) touch();
      dirty = true;
    },
    /** centre on a point in tree units */
    look(x, y, zoom) {
      if (!(W > 0)) return;
      scale = zoom ?? scale;
      ox = midX() - x * scale;
      oy = H / 2 - y * scale;
      dirty = true;
    },
    centerOn(n, zoom = 0.3) {
      if (!(W > 0)) {
        pending = [n, zoom];
        return;
      }
      scale = Math.max(scale, zoom);
      ox = midX() - n.x * scale;
      oy = H / 2 - n.y * scale;
      marked = n;
      dirty = true;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("mousedown", onDown);
      canvas.removeEventListener("mouseleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("mousemove", onMove);
    },
  };
  return api;
}


/** a ring colour pushed toward the background, for unallocated nodes while planning */
function shade(hex) {
  const v = parseInt(hex.slice(1), 16);
  const f = (s) => Math.round(((v >> s) & 255) * 0.6 + 14 * 0.4);
  return `rgb(${f(16)},${f(8)},${f(0)})`;
}

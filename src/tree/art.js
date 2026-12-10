// The passive screen's own art, exported from the game by `poe2dm web` into data/tree-art/:
// node frames in three states, class start plates, connection textures and the backdrop.
// Sizes in tree.json are the textures' sizes in the game; the tree draws them at SPRITE_SCALE
// tree units per pixel, the same proportions as in game.

import { dataUrl } from "../data.js";

export const SPRITE_SCALE = 0.5;

/** Which frame a node wears: the sprite name without its state suffix. */
export function frameOf(n) {
  if (n.k === "ascstart") return "ascmiddle";
  if (n.a) return n.k === "notable" || n.k === "keystone" ? "asclarge" : "ascsmall";
  if (n.k === "keystone") return "keystone";
  if (n.k === "notable") return "notable";
  if (n.k === "jewel") return "jewel";
  return n.at ? "plus" : "normal";
}

/** Share of the frame's width the icon fills (the frames have an open centre). */
export const ICON_FILL = { normal: 0.6, plus: 0.58, notable: 0.6, keystone: 0.56, jewel: 0, ascsmall: 0.56, asclarge: 0.6, ascmiddle: 0 };

/** Where the round part of a class start plate sits in its texture (the art has ornaments below). */
export const START_CENTRE = { x: 0.5, y: 0.462, r: 0.4 };

/**
 * Load every sprite listed in tree.art. Returns { get(name) -> { img, w, h } | null, size(name) }.
 * `onLoad` fires whenever another image is ready, so the view can redraw.
 */
export function loadArt(art, onLoad) {
  const sprites = new Map();
  for (const [name, s] of Object.entries(art?.sprites || {})) {
    const img = new Image();
    img.onload = () => {
      if (name.startsWith("line-")) bands.set(name, lineBands(img));
      onLoad();
    };
    img.src = dataUrl(s.src);
    sprites.set(name, { img, w: s.w * SPRITE_SCALE, h: s.h * SPRITE_SCALE });
  }
  const bands = new Map();
  return {
    has: (name) => sprites.has(name),
    get(name) {
      const s = sprites.get(name);
      return s && s.img.complete && s.img.naturalWidth ? s : null;
    },
    /** drawn size in tree units, known before the image loads */
    size: (name) => sprites.get(name) || null,
    /** cross-section of a connection texture: [{ f: width share, c: colour }], widest first */
    bands: (name) => bands.get(name) || null,
    classStart: art?.classStart || {},
  };
}

/**
 * The connection textures are a straight strip: reading one column across it gives the line's profile
 * (dark casing, coloured body, bright core). Drawn as nested strokes, widest first, it follows straight
 * lines and orbit arcs alike.
 */
function lineBands(img) {
  try {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const x = Math.floor(c.width / 2);
    const px = g.getImageData(x, 0, 1, c.height).data;
    const rows = [];
    for (let y = 0; y < c.height; y++) rows.push([px[y * 4], px[y * 4 + 1], px[y * 4 + 2], px[y * 4 + 3] / 255]);
    // keep the rows that show anything
    let top = 0, bot = rows.length - 1;
    while (top < bot && rows[top][3] < 0.04) top++;
    while (bot > top && rows[bot][3] < 0.04) bot--;
    const h = bot - top + 1;
    const half = Math.ceil(h / 2);
    // pair rows from the outside in, and merge neighbours into at most 7 bands
    const steps = Math.min(7, half);
    const out = [];
    for (let s = 0; s < steps; s++) {
      const i0 = Math.floor((s * half) / steps), i1 = Math.floor(((s + 1) * half) / steps);
      let r = 0, gg = 0, b = 0, a = 0, n = 0;
      for (let i = i0; i < i1; i++) {
        for (const row of [rows[top + i], rows[bot - i]]) {
          r += row[0] * row[3]; gg += row[1] * row[3]; b += row[2] * row[3]; a += row[3]; n++;
        }
      }
      if (!n || a <= 0) continue;
      const alpha = a / n;
      out.push({ f: (h - 2 * i0) / h, c: `rgba(${Math.round(r / a)},${Math.round(gg / a)},${Math.round(b / a)},${alpha.toFixed(3)})` });
    }
    return { bands: out, rows: h };
  } catch {
    return null; // a tainted canvas (file:// pages): the view falls back to flat colours
  }
}

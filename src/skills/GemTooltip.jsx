import { Fragment } from "react";
import AtlasIcon from "../components/AtlasIcon.jsx";
import { qualityLine, rangeLine, rangeLines } from "./ranges.js";

import { GEM_COLOUR, sourceText } from "../lib/gems.js";

const ATTR = { Str: "Str", Dex: "Dex", Int: "Int" };

function Segs({ segs }) {
  return segs.map((s, i) => (s.n !== undefined ? <span key={i} className="n">{s.n}</span> : <Fragment key={i}>{s.t}</Fragment>));
}

/** A property row: grey label, white value(s). */
function Prop({ label, children }) {
  return (
    <div>
      {label}: <span className="v">{children}</span>
    </div>
  );
}

const range = (lo, hi) => (lo === hi ? `${lo}` : `(${lo}–${hi})`);

/** The gem as the game draws it when you hover it. */
export default function GemTooltip({ g, atlas, compact = false }) {
  const topLevel = Math.min(g.max, 20);
  const attrs = g.a.map((a) => ATTR[a.split(" ")[0]] || a.split(" ")[0]);
  // attribute requirements with their values when known: "(4–86) Dex"
  const attrReqs = g.ar?.length ? g.ar.map(([a, lo, hi]) => `${range(lo, hi)} ${a}`) : attrs;
  const reqs = [g.lr && `Level ${range(g.lr[0], g.lr[1])}`, ...attrReqs].filter(Boolean);
  const sections = g.sec?.length ? g.sec : [{ l: null, s1: g.s1, s20: g.s20 }];
  const isAttack = g.cat === "Attack";

  return (
    <div className={compact ? "poe-tip poe-tip-compact w-full" : "poe-tip w-full"} style={{ "--wash": GEM_COLOUR[g.col] }}>
      <div className="poe-tip-head">
        <AtlasIcon atlas={atlas} index={g.i} size={44} />
        <div className="min-w-0">
          <div className="poe-tip-name truncate">{g.n}</div>
          <div className="poe-tip-cat">{g.cat}</div>
        </div>
      </div>

      <div className="poe-tip-props">
        {g.t.some((t) => t !== g.cat) && <div className="tags">{g.t.filter((t) => t !== g.cat).join(", ")}</div>}
        {g.tier > 0 && <Prop label="Tier">{g.tier}</Prop>}
        {topLevel > (g.ml || 1) && <Prop label="Level">({g.ml || 1}–{topLevel})</Prop>}
        {g.cr && (
          <Prop label="Cost">
            <Segs segs={rangeLine(g.cr[0], g.cr[1])} />
          </Prop>
        )}
        {g.res && <Prop label="Reservation">{g.res}</Prop>}
        {g.ct && !isAttack && <Prop label="Cast Time">{g.ct.toFixed(2)} sec</Prop>}
        {g.crit && <Prop label="Critical Hit Chance">{g.crit.toFixed(2)}%</Prop>}
        {g.as && <Prop label="Attack Speed">{g.as}% of base</Prop>}
        {g.ad && <Prop label="Attack Damage">{range(g.ad[0], g.ad[1])}% of base</Prop>}
        {g.cd && (
          <Prop label="Cooldown Time">
            {g.cdr && g.cdr[0] !== g.cdr[1] ? `(${g.cdr[0].toFixed(2)}–${g.cdr[1].toFixed(2)})` : g.cd.toFixed(2)} sec
          </Prop>
        )}
        {g.u && <Prop label="Uses">{g.u}</Prop>}
        {reqs.length > 0 && <Prop label="Requires">{reqs.join(", ")}</Prop>}
        {g.w && <Prop label="Requires">{g.w}</Prop>}
        {/* skills that items or passives grant: where from (never found as a gem when g.gr) */}
        {g.gr ? (
          <Prop label="Granted by">{sourceText(g) || <span className="text-[#8a857b]">no known source in the game files</span>}</Prop>
        ) : (
          sourceText(g) && <Prop label="Also granted by">{sourceText(g)}</Prop>
        )}
      </div>

      {g.d && (
        <>
          <div className="poe-tip-sep" />
          <p className="poe-tip-desc pt-2">{g.d}</p>
        </>
      )}

      {sections.map((sec, i) => {
        const lines = rangeLines(sec.s1, sec.s20);
        if (!lines.length) return null;
        return (
          <div key={i}>
            {sec.l ? (
              <div className="poe-tip-section">
                <span>{sec.l}</span>
              </div>
            ) : (
              <div className="poe-tip-sep my-2" />
            )}
            <div className="poe-tip-sep" />
            {/* this part's own crit / attack damage when it differs from the gem's */}
            {((sec.crit && sec.crit !== g.crit) || (sec.ad && i > 0 && JSON.stringify(sec.ad) !== JSON.stringify(g.ad))) && (
              <div className="poe-tip-props pt-1">
                {sec.crit && sec.crit !== g.crit && <Prop label="Critical Hit Chance">{sec.crit.toFixed(2)}%</Prop>}
                {sec.ad && i > 0 && JSON.stringify(sec.ad) !== JSON.stringify(g.ad) && (
                  <Prop label="Attack Damage">{range(sec.ad[0], sec.ad[1])}%</Prop>
                )}
              </div>
            )}
            <div className="poe-tip-mods py-1">
              {lines.map((segs, j) => (
                <div key={j}>
                  <Segs segs={segs} />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {g.q?.length > 0 && (
        <>
          <div className="poe-tip-quality-title">Additional Effects From Quality:</div>
          <div className="poe-tip-mods pb-1">
            {g.q.map((l, j) => (
              <div key={j}>
                <Segs segs={qualityLine(l)} />
              </div>
            ))}
          </div>
        </>
      )}

      {g.q2?.length > 0 && (
        <>
          <div className="poe-tip-quality-title">Alternate Quality:</div>
          <div className="poe-tip-mods pb-1">
            {g.q2.map((l, j) => (
              <div key={j}>
                <Segs segs={qualityLine(l)} />
              </div>
            ))}
          </div>
        </>
      )}

      {g.k === "Support" ? <div className="h-3" /> : <div className="poe-tip-foot">Skills can be managed in the Skills Panel.</div>}
    </div>
  );
}

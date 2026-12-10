/**
 * Ascendancies revealed for 1.0 that are not in the game files yet, rebuilt by hand from GGG's reveal
 * screenshots: node positions are measured off the screenshots (in pixels from the centre of the
 * ascendancy circle), names and stats are copied from the tooltips shown there. Small passives and a
 * few notables were never shown, so they say so. Icons are stand-ins borrowed from other nodes, named
 * by node id (a node missing from the data just leaves the icon out).
 *
 * As soon as the real data has an ascendancy of the same name, its preview is dropped.
 */

const UNREVEALED = ["Not shown in the reveal yet"];
const SMALL = { n: "Unrevealed passive", s: UNREVEALED };
const NOTABLE = { n: "Unrevealed notable", s: UNREVEALED };

// node: [key, x, y, kind ("start" | "small" | "notable"), details?]
// edge: [a, b, bend?]  bend: pixels the line bows out by (sign picks the side), or [cx, cy] for a circle centre
export const PREVIEWS = [
  {
    name: "Master at Arms",
    cls: "Duelist",
    art: "preview/master-at-arms.jpg",
    radius: 240,
    origin: [-2, -42], // the circle's centre in the measured coordinates
    // Knight's icons for the passives; weapon notables' icons for the masteries, in mastery order
    icons: { small: 63271, notable: [63272, 63274, 63276, 63279, 63281, 63283, 63285], mastery: [60764, 2645, 9227, 56366, 9444, 17894, 27290] },
    nodes: [
      ["S", -2, 196, "start"],
      ["s1", -112, 156, "small"],
      ["s2", -2, 156, "small"],
      ["s3", 106, 156, "small"],
      ["core", -2, 112, "notable"],
      ["s4", -45, 81, "small"],
      ["s5", 40, 81, "small"],
      ["midL", -34, 39, "notable"],
      ["s6", -55, 50, "small"],
      ["s7", -13, 50, "small"],
      ["s8", -34, 12, "small"],
      ["midR", 29, 39, "notable"],
      [
        "lessons", -156, 62, "notable",
        {
          n: "Lessons in War",
          s: [
            "Select a Skill learned from your time with a Warband",
            "Enables a set of passives associated with the selected Skill",
            "Select one: Grants Skill: Forge of the Molten One",
            "Select one: Grants Skill: Tempest of the Snowy Peaks",
            "Select one: Grants Skill: Conduit of the Stormy Seas",
          ],
        },
      ],
      [
        "w1", -200, 9, "notable",
        {
          n: "Myriad Flurry or Deadly Current",
          nl: 1, // packed in a row: no label on the tree
          s: [
            "Tempest of the Snowy Peaks (Myriad Flurry): Create 3 Tempests with 40% less Durability",
            "Tempest of the Snowy Peaks (Myriad Flurry): Tempests no longer copy Projectiles",
            "Conduit of the Stormy Seas (Deadly Current): Brinerot Arcs Chain an additional time",
            "Conduit of the Stormy Seas (Deadly Current): Create an additional Conduit",
            "Forge of the Molten One: not shown in the reveal yet",
          ],
        },
      ],
      [
        "w2", -171, 9, "notable",
        {
          n: "Avalanche or Lightning Strikes",
          nl: 1, // packed in a row: no label on the tree
          s: [
            "Tempest of the Snowy Peaks (Avalanche): Tempests destroyed by Projectiles Trigger Icy Slam under enemies within their radius",
            "Conduit of the Stormy Seas (Lightning Strikes): Strike Skills you use within the Conduit's radius also cause it to Trigger Brinerot Arc",
            "Forge of the Molten One: not shown in the reveal yet",
          ],
        },
      ],
      [
        "w3", -142, 9, "notable",
        {
          n: "One with Winter or The Storm Lord",
          nl: 1, // packed in a row: no label on the tree
          s: [
            "Tempest of the Snowy Peaks (One with Winter): Freeze you inflict can be Consumed +1 times before being removed",
            "Conduit of the Stormy Seas (The Storm Lord): Lightning Damage from Hits does not contribute to Shock Chance",
            "Conduit of the Stormy Seas (The Storm Lord): Lightning damage from Hits Contributes to Electrocution Buildup",
            "Conduit of the Stormy Seas (The Storm Lord): Targets you Electrocute are Shocked",
            "Forge of the Molten One: not shown in the reveal yet",
          ],
        },
      ],
      [
        "w4", -111, 9, "notable",
        {
          n: "Mountain's Favour or Tsoatha's Blessing",
          nl: 1, // packed in a row: no label on the tree
          s: [
            "Tempest of the Snowy Peaks (Mountain's Favour): Gain added Cold Attack damage equal to 30% of thrown weapon's Cold damage",
            "Conduit of the Stormy Seas (Tsoatha's Blessing): Gain added Lightning Attack damage equal to 30% of thrown weapon's Lightning damage",
            "Forge of the Molten One: not shown in the reveal yet",
          ],
        },
      ],
      [
        "manifold", 165, 41, "notable",
        {
          n: "Manifold Master",
          s: [
            "Gain an additional Weapon Set",
            "Select 1 free Weapon Mastery for each Weapon Set",
            "Weapons have 20% reduced Attribute Requirements",
            "6 Passive Skill Points become Weapon Set Skill Points",
          ],
          f: "Even mundane objects are lethal in your hands.\nMaster a weapon, and you're unstoppable.",
        },
      ],
      ...[
        ["Pinpoint", 165, -80, ["20% more Ignite duration", "20% increased Cooldown Recovery Rate", "20% less Movement Speed Penalty from using Skills while moving"], "Expertise does not come from firing the weapon,\nbut from what you do after you fire."],
        ["Ruin", 128, -50, ["Strikes deal Splash Damage", "Generate 1 Glory when you kill an enemy", "Warcries Empower an additional Attack"], "Many weapons require honing your finesse.\nThis one requires brute strength."],
        ["Conviction", 165, -50, ["20% of Blood Loss on enemies Leeched as Life on Killing Blow", "Physical Damage with Hits is Lucky", "Final Strikes can be performed twice in succession"], "No thrust, however practised, could match\nthe certainty of one guided by the ancestors."],
        ["Malice", 202, -50, ["Hits with Empowered Attacks Impale", "Ambushing Hits inflict Corrupted Blood equal to 30% of Damage", "+5 to Maximum Darkness"], "There's an art to stabbing someone in the back.\nTheir suffering is your canvas."],
        ["Consideration", 128, -22, ["+15% to Block chance", "10% increased Spirit", "Fissures Branch an additional time"], "Mastery is more than practising the strike.\nYou must also hone your mind."],
        ["Bombardment", 165, -22, ["Repeatable Attacks have 20% chance to Repeat an additional time", "Projectiles have 50% additional chance to Chain", "Targets can be affected by +1 of your Poisons at the same time"], "Your calloused hands move seamlessly in time,\nas your sharp eyes mark each target."],
        ["Determination", 202, -22, ["Intimidate enemies in your Presence on kill", "Parried Debuff lasts for an additional +1 second", "Your Strikes are Vampirically Boosted once every 6 seconds"], "The best weapon in the arena is your own resolve.\nBecome the champion you were meant to be."],
      ].map(([name, x, y, s, f]) => [`m-${name}`, x, y, "mastery", { n: `Weapon Mastery: ${name}`, s: ["This Passive Skill is free to allocate", ...s], f }]),
    ],
    edges: [
      ["S", "s1", [-3, 25]],
      ["S", "s3", [-3, 25]],
      ["S", "s2"],
      ["s2", "core"],
      ["core", "s4", 6],
      ["core", "s5", -6],
      ["s4", "midL"],
      ["s5", "midR"],
      ["midL", "s6"],
      ["midL", "s7"],
      ["midL", "s8"],
      ["s1", "lessons", [-3, 25]],
      ["s3", "manifold", [-3, 25]],
      ["lessons", "w1"],
      ["lessons", "w2"],
      ["lessons", "w3"],
      ["lessons", "w4"],
      // the masteries hang off Manifold Master without a drawn line
      ...["Pinpoint", "Ruin", "Conviction", "Malice", "Consideration", "Bombardment", "Determination"].map((m) => ["manifold", `m-${m}`, "hidden"]),
    ],
  },
  {
    name: "Knight",
    cls: "Duelist",
    art: "preview/knight.jpg",
    radius: 250,
    origin: [0, 0],
    icons: { small: 63271, notable: [63272, 63274, 63276, 63279, 63281, 63283, 63285] },
    nodes: [
      ["S", 0, 252, "start"],
      ["a1", -199, 123, "small"],
      ["glorious", -199, 27, "notable", { n: "Glorious Entrance", s: ["Grants Skill: Liberator's Chariot"] }],
      ["a2", -199, -29, "small"],
      ["b1", -149, 123, "small"],
      ["bannerlord", -149, 27, "notable", {
        n: "Bannerlord",
        s: [
          "Select one: Grants Skill: Maraketh Standard",
          "Select one: Grants Skill: Karui Standard",
          "Select one: Grants Skill: Vaal Standard",
          "Select one: Grants Skill: Ezomyte Standard",
          "Select one: Grants Skill: Kalguuran Standard",
        ],
      }],
      ["b2", -149, -29, "small"],
      ["crusade", -174, -83, "notable", {
        n: "Lead the Crusade",
        s: [
          "Skills which require Glory generate 3 Glory every 2 seconds",
          "Select one: 15% more Damage while a single Rare or Unique enemy is in your Presence, 15% less Damage taken while Surrounded",
          "Select one: 15% more Damage while Surrounded, 15% less Damage taken while a single Rare or Unique enemy is in your Presence",
        ],
      }],
      ["c1", -102, 82, "small"],
      ["honourbound", -102, -112, "notable", {
        n: "Honourbound",
        s: [
          "Grants Skill: Honourbound Blade",
          "Gain 4 Valour every 2 seconds while a Rare or Unique monster is in your Presence",
          "Gain 4 Valour per 10 Glory consumed",
        ],
      }],
      ["c2", -30, -154, "small"],
      ["oathsworn", 40, -195, "notable", { n: "Oathsworn", s: ["When you become Honourbound, gain a random non-damaging Shrine buff for 20 seconds"] }],
      ["d1", -59, 104, "small"],
      ["mentor", -20, 83, "notable", { n: "Esteemed Mentor", s: ["Grants Skill: Summon Squire"] }],
      ["e1", 59, 104, "small"],
      ["bastion", 20, 83, "notable", { n: "Righteous Bastion", s: ["Gain Guard for 4 seconds equal to 25% of Damage Blocked"] }],
    ],
    edges: [
      ["S", "a1", -70],
      ["S", "b1", -58],
      ["S", "c1", -44],
      ["S", "d1", -26],
      ["S", "e1", 18],
      ["a1", "glorious"],
      ["glorious", "a2"],
      ["a2", "crusade"],
      ["b1", "bannerlord"],
      ["bannerlord", "b2"],
      ["b2", "crusade"],
      ["c1", "honourbound"],
      ["honourbound", "c2"],
      ["c2", "oathsworn"],
      ["d1", "mentor", 6],
      ["e1", "bastion", -6],
    ],
  },
  {
    name: "Assassin",
    cls: "Shadow",
    art: "preview/assassin.jpg",
    radius: 238,
    origin: [58, 5],
    icons: { small: 63311, notable: [63312, 63314, 63316, 63318, 63320, 63322, 63324, 63326] },
    nodes: [
      ["S", 264, -99, "start"],
      ["soul", -27, -200, "notable", { n: "Soul Collector", s: ["Gain 1 Killstreak per Power of slain enemies"], f: "The debt is not what drives you. A hunger for death fuels you now,\nfeeding some dark urge within..." }],
      ["a1", 79, -217, "small"],
      ["reaper", 67, -143, "notable", { n: "Reaper's Touch", s: ["Gain 1 Reaper's Touch per Power of slain Rare or Unique Enemies", "15% more Damage against Unique enemies"], f: "A worthy mark holds sway over its lessers.\nCut through that root, and watch the field wither as one." }],
      ["a2", 210, -135, "small"],
      ["venom", 132, -200, "notable", {
        n: "Lethal Venom",
        s: [
          "Poisons you inflict deal Damage 30% faster",
          "Cannot inflict non-Necrotic Poison on targets already inflicted with non-Necrotic Poison",
          "Non-Necrotic Poison you inflict has 20% chance to be re-inflicted as Necrotic Poison after expiring, with an unscalable duration of 20 seconds",
        ],
        f: "The viper need only strike once.",
      }],
      ["a3", 194, -176, "small"],
      ["a4", 174, -80, "small"],
      ["prospero", 97, -56, "notable", {
        n: "Prospero's Blade",
        s: ["Unlocks: Soul Contracts", "Unique Bosses drop Prospero's Coins when slain", "You can equip up to 2 Prospero's Coins"],
        f: "As I lay at death's door, I reached for the coin.\nProspero's deal bound my life to his will, for a price.",
      }],
      ["a5", 190, -32, "small"],
      ["firstblood", 138, 31, "notable", { n: "First Blood", s: ["Grants Skill: Bloodstalker"], f: "Prospero makes his choice. Their blood must be spilled.\nWho am I to deny his wish?" }],
      ["a6", 205, 2, "small"],
      ["marked", 160, 77, "notable", { n: "Marked for Death", s: ["Grants Skill: Assassin's Mark"], f: "The mark is a brand upon your very soul.\nOnce marked, there is no hope for escape." }],
      ["a7", 241, -2, "small"],
      ["veil", 214, 75, "notable", { n: "Veil of Night", s: ["Grants Skill: Into The Shadows", "Deflected Hits do not break Stealth"], f: "I will remain unseen under the veil of night." }],
      ["a8", 114, 115, "small"],
      ["a9", 152, 136, "small"],
      ["fortune", 101, 182, "notable", { n: "Dark Fortune", s: ["Regenerate 3 Darkness per second", "Darkness Remnants you create also grant 5 Shadowcloak"], f: "Prospero, lend me your power,\nand I will fill your Underworld with souls." }],
    ],
    edges: [
      ["S", "a2", 10],
      ["a2", "reaper", 14],
      ["reaper", "a1"],
      ["a1", "soul", 8],
      ["S", "a3", 12],
      ["a3", "venom", 8],
      ["S", "a4", -6],
      ["a4", "prospero", -6],
      ["S", "a5", -6],
      ["a5", "firstblood", -6],
      ["firstblood", "a8"],
      ["a8", "fortune"],
      ["S", "a6", -6],
      ["a6", "marked", -6],
      ["S", "a7", -4],
      ["a7", "veil", -4],
      ["veil", "a9", -8],
      ["a9", "fortune", -6],
    ],
  },
  {
    name: "Infiltrator",
    cls: "Shadow",
    art: "preview/infiltrator.jpg",
    radius: 240,
    origin: [0, -15],
    icons: { small: 63291, notable: [63292, 63294, 63296, 63298, 63300, 63303, 63306, 63308] },
    nodes: [
      ["S", 206, -111, "start"],
      ["i1", 135, -121, "small"],
      ["planning", 134, -74, "notable", { n: "Expert Planning", s: ["30% increased Cooldown Recovery Rate", "Non-Instant Skills have +1 Cooldown Use"], f: "A good thief improvises. A great thief never has to." }],
      ["i2", 49, -176, "small"],
      ["trace", -36, -176, "notable", { n: "Leave No Trace", s: ["Non-Persistent Area Fire Skills are Detonators", "Skills detonated by Detonators deal 20% more Damage"], f: "Let them search through the ashes. They'll find no answers there." }],
      ["i3", 86, -199, "small"],
      ["sight", 0, -222, "notable", { n: "Stolen Sight", s: ["Enemies Blinded by you have 30% reduced Critical Hit Chance", "You have Stolen Sight while a Blinded enemy is in your Presence"], f: "They cannot catch what they cannot see." }],
      ["i4", -81, -206, "small"],
      ["crime", -134, -176, "notable", { n: "Perfect Crime", s: ["Grants Skill: Scapegoat", "20% of Damage from Hits is taken from your nearest Shade's Life before you"], f: "When the blame falls, leave them chasing shadows." }],
      ["i5", 117, 107, "small"],
      ["workshop", 65, 157, "notable", {
        n: "Target: Maligaro's Workshop",
        s: [
          "You discovered Maligaro's Workshop and stole the Black Venom, granting:",
          "Impales inflicted are Spectral",
          "Chaos area damage dealt when Extracting Impales inflicts Neurotoxin",
        ],
        f: "Inquisitor Maligaro was among the most innovative thaumaturgists of the Eternal Empire.\nHis black venom was known to cripple with even the smallest of doses.",
      }],
      ["i6", 155, 130, "small"],
      ["labyrinth", 101, 175, "notable", {
        n: "Target: The Lord's Labyrinth",
        s: ["Grants Skill: Dart Traps", "You secretly entered the Lord's Labyrinth, taking its defences for your own:", "Trigger Dart Traps when one of your Hazards detonate"],
        f: "Izaro's imperial heart sought to build the ultimate trial.\nHis trap-laden garden must hold many forgotten tools of great challenge.",
      }],
      ["i7", 194, 152, "small"],
      ["forge", 139, 200, "notable", {
        n: "Target: Cadigan's Forge",
        s: [
          "You infiltrated the forges of Kalguur, and returned with the secrets of Runeforging:",
          "+1 to maximum Runic Ward per 5 Armour and Evasion on Equipped Body Armour",
          "+2 to maximum Runic Ward per 5 Energy Shield on Equipped Body Armour",
          "Chosen Skill has 100% increased Runic Ward Cost Efficiency and no Reservation",
          "Select one: Grants Skill: Leylines",
          "Select one: Grants Skill: Remnants of Kalguur",
          "Select one: Grants Skill: Conductive Runes",
          "Select one: Grants Skill: Fragments Of The Past",
        ],
        f: "The King of Kalguur's personal forge is tended by untold hammers.\nLegends of what they've wrought somehow have carried across the sea.",
      }],
      ["heist", -184, 111, "notable", {
        n: "The Grand Heist",
        s: [
          "Select one: Grants Item: Maligaro's Perfection",
          "Select one: Grants Skill: Izaro's Prototype",
          "Select one: Grants Skill: Cadigan's Masterwork",
        ],
        f: "Put your life on the line for the ultimate prize.",
      }],
      ["i8", -15, 195, "small"],
      ["i9", 23, 219, "small"],
      ["i10", 62, 241, "small"],
    ],
    edges: [
      ["S", "i1", 4],
      ["i1", "planning"],
      ["S", "i2", 6],
      ["i2", "trace"],
      ["S", "i3", [0, -15]],
      ["i3", "sight", [0, -15]],
      ["sight", "i4", [0, -15]],
      ["i4", "crime", [0, -15]],
      ["S", "i5", -26],
      ["i5", "workshop", -6],
      ["S", "i6", -33],
      ["i6", "labyrinth", -6],
      ["S", "i7", -40],
      ["i7", "forge", -6],
      ["heist", "i8", 30],
      ["i8", "workshop", 6],
      ["heist", "i9", 34],
      ["i9", "labyrinth", 6],
      ["heist", "i10", 38],
      ["i10", "forge", 6],
    ],
  },
];

// measured pixels become tree units at this scale; each preview sits far from everything else
const K = 5;

/** Circle through a and b that bows out by `s` pixels (positive: to the right of a→b on screen). */
function bowCircle(a, b, s) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  const nx = -dy / L, ny = dx / L;
  const r = (L * L) / 4 / (2 * Math.abs(s)) + Math.abs(s) / 2;
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const sign = Math.sign(s);
  // apex = mid + n*s; the centre lies r back from the apex, through the mid point
  return [mx + nx * s - nx * sign * r, my + ny * s - ny * sign * r, r];
}

/** tree.json plus the previews that the game data does not have yet. */
export function withPreviews(T) {
  const have = new Set(T.nodes.filter((n) => n.k === "ascstart").map((n) => n.a));
  const add = PREVIEWS.filter((p) => !have.has(p.name));
  if (!add.length) return T;
  const nodes = [...T.nodes], edges = [...T.edges];
  const byId = new Map(T.nodes.map((n) => [n.id, n]));
  const iconOf = (id) => byId.get(id)?.i;
  const ascArt = { ...(T.ascArt || {}) }, classArt = { ...(T.classArt || {}) }, ascFrames = { ...(T.ascFrames || {}) };
  let id = 9_000_000;
  add.forEach((p, pi) => {
    const baseX = 200_000 + pi * 10_000, baseY = 200_000;
    const at = (x, y) => [baseX + (x - p.origin[0]) * K, baseY + (y - p.origin[1]) * K];
    const ids = new Map();
    let notable = 0, mastery = 0;
    for (const [key, x, y, kind, info] of p.nodes) {
      const [tx, ty] = at(x, y);
      const n = { id: id++, x: tx, y: ty, a: p.name, pv: 1 };
      if (kind === "start") Object.assign(n, { n: p.name, k: "ascstart", s: [], c: [p.cls], i: 0 });
      else if (kind === "small") Object.assign(n, { ...SMALL, k: "normal", i: iconOf(p.icons.small) });
      else if (kind === "mastery") Object.assign(n, { ...info, k: "notable", free: 1, i: iconOf(p.icons.mastery[mastery++ % p.icons.mastery.length]) });
      else Object.assign(n, { ...NOTABLE, ...info, k: "notable", i: iconOf(p.icons.notable[notable++ % p.icons.notable.length]) });
      nodes.push(n);
      ids.set(key, n);
    }
    for (const [ka, kb, bend] of p.edges) {
      const a = ids.get(ka), b = ids.get(kb);
      if (!a || !b) throw new Error(`preview ${p.name}: bad edge ${ka}-${kb}`);
      if (bend === "hidden") edges.push([a.id, b.id, null, 1]);
      else if (Array.isArray(bend)) {
        const [cx, cy] = at(bend[0], bend[1]);
        const r = (Math.hypot(a.x - cx, a.y - cy) + Math.hypot(b.x - cx, b.y - cy)) / 2;
        edges.push([a.id, b.id, [cx, cy, r]]);
      } else if (bend) edges.push([a.id, b.id, bowCircle([a.x, a.y], [b.x, b.y], bend * K)]);
      else edges.push([a.id, b.id]);
    }
    ascArt[p.name] = p.art;
    ascFrames[p.name] = { cx: baseX, cy: baseY, r: p.radius * K };
    if (!classArt[p.cls]) classArt[p.cls] = `preview/${p.cls.toLowerCase()}.jpg`;
  });
  return { ...T, nodes, edges, ascArt, classArt, ascFrames };
}

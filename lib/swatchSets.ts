// Save this file as lib/swatchSets.ts
//
// [crea-bea-studio]
//
// NEW (2026-12-21, step 3 of the swatch-card redesign): the list of single
// marker sets that the website shows as tiles, plus the helper that combines
// several of them into ONE list of pens.
//
// Tiles are built from the set data that already exists (lib/guangna.ts and
// lib/languoSets.ts), so nothing is typed in twice:
//   - Guangna Brush: the sizes in GUANGNA_BRUSH_SIZES (the 408 set also gets the
//     48 Metallic pens, as before: 408 = 360 + 48 Metallic)
//   - Guangna High Gloss: 168 and 288
//   - Languo Paint / Gel / Plus / x Qimiart: every Languo set of those lines
//     that has at least MIN_TILE_COLORS pens
// To hide a tile, add its set key to HIDDEN_SET_KEYS.
//
// Only pens that exist in the master order (lib/masterOrderData.ts) are counted.
// Combining sets = union of the pens, every pen once, in master order.

import { GN_METALLIC_IDS, GUANGNA_SETS, SET_OPTIONS } from "@/lib/guangna";
import { LANGUO_SETS, LANGUO_SET_OPTIONS } from "@/lib/languoSets";
import { MASTER_FAMILIES, MASTER_ORDER } from "@/lib/masterOrderData";

export type SetVariant = "HG" | "GP" | "PLUS" | "QIMIART";

export interface SetTile {
  id: string; // stable id, e.g. "guangna:GN.8101-488 (488 colors)"
  brand: "guangna" | "languo";
  variant?: SetVariant;
  key: string; // key in GUANGNA_SETS / LANGUO_SETS
  label: string; // the set name as shown in the set lists, e.g. "Classic brush-488", "Paint 432 Set"
  count: number; // pens of this set that exist in the master order
  titleCount: number; // the number in the set name (432, 168, ...): what the customer knows the set by
  codes: string[]; // those pens (app codes), in the set's own order
}

export const GUANGNA_BRUSH_SIZES = [168, 240, 288, 360, 366, 408, 488];
export const GUANGNA_HG_SIZES = [168, 288];
export const MIN_TILE_COLORS = 100; // Languo sets smaller than this get no tile
export const HIDDEN_SET_KEYS: string[] = []; // set keys that should not get a tile

// "Paint 432 Set" -> 432, "Gel Pens 168/162 Set" -> 168, "High Gloss-288" -> 288. A set can have a few
// pens fewer in the master order than its name says (some pens are sold twice in the real set), so
// the tile shows the number in the name and the summary shows the real pen count.
function numberInLabel(label: string, fallback: number): number {
  const m = /\d+/.exec(label);
  return m ? Number(m[0]) : fallback;
}

const MASTER_CODE_SET: Set<string> = new Set(MASTER_FAMILIES.flatMap((f) => MASTER_ORDER[f.key]));

function inMaster(codes: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of codes) {
    if (MASTER_CODE_SET.has(c) && !seen.has(c)) {
      seen.add(c);
      out.push(c);
    }
  }
  return out;
}

export function buildSetTiles(): SetTile[] {
  const tiles: SetTile[] = [];

  // Guangna Brush, then High Gloss
  const gnBrush: SetTile[] = [];
  const gnHg: SetTile[] = [];
  for (const o of SET_OPTIONS) {
    if (HIDDEN_SET_KEYS.includes(o.key)) continue;
    const brush = /^Classic brush-(\d+)$/.exec(o.label);
    const hg = /^High Gloss-(\d+)$/.exec(o.label);
    if (brush && GUANGNA_BRUSH_SIZES.includes(Number(brush[1]))) {
      let codes = GUANGNA_SETS[o.key] ?? [];
      if (Number(brush[1]) === 408) codes = [...codes, ...GN_METALLIC_IDS]; // 408 = 360 + 48 Metallic
      const list = inMaster(codes);
      if (list.length) gnBrush.push({ id: `guangna:${o.key}`, brand: "guangna", key: o.key, label: o.label, count: list.length, titleCount: numberInLabel(o.label, list.length), codes: list });
    } else if (hg && GUANGNA_HG_SIZES.includes(Number(hg[1]))) {
      const list = inMaster(GUANGNA_SETS[o.key] ?? []);
      if (list.length) gnHg.push({ id: `guangna:${o.key}`, brand: "guangna", variant: "HG", key: o.key, label: o.label, count: list.length, titleCount: numberInLabel(o.label, list.length), codes: list });
    }
  }
  const bySize = (a: SetTile, b: SetTile) => a.titleCount - b.titleCount;
  tiles.push(...gnBrush.sort(bySize), ...gnHg.sort(bySize));

  // Languo Paint, Gel, Plus
  const languo: Record<string, SetTile[]> = { paint: [], gel: [], plus: [], qimiart: [] };
  for (const o of LANGUO_SET_OPTIONS) {
    if (HIDDEN_SET_KEYS.includes(o.key)) continue;
    const set = LANGUO_SETS[o.key];
    const line = String(set?.line ?? "");
    if (!(line in languo)) continue;
    const list = inMaster(set?.codes ?? []);
    if (list.length < MIN_TILE_COLORS) continue;
    languo[line].push({
      id: `languo:${o.key}`,
      brand: "languo",
      variant: line === "gel" ? "GP" : line === "plus" ? "PLUS" : line === "qimiart" ? "QIMIART" : undefined,
      key: o.key,
      label: o.label,
      count: list.length,
      titleCount: line === "qimiart" ? list.length : numberInLabel(o.label, list.length),
      codes: list,
    });
  }
  tiles.push(...languo.paint.sort(bySize), ...languo.gel.sort(bySize), ...languo.plus.sort(bySize), ...languo.qimiart.sort(bySize));
  return tiles;
}

// Union of the pens of the given tiles. Every pen once. The order does not matter
// here: lib/swatchGroups.ts puts them in master order.
export function codesOfTiles(tiles: SetTile[]): Set<string> {
  const s = new Set<string>();
  for (const t of tiles) for (const c of t.codes) s.add(c);
  return s;
}

// ALL other sets (everything that has no tile): the smaller sets, series, dual-tip sets, the
// Metallic sets and so on. Used by the "Add another set" lists. Only pens that exist in the
// master order are counted; sets without any such pen are left out.
export function buildOtherSets(tileKeys: Set<string>): SetTile[] {
  const out: SetTile[] = [];
  for (const o of SET_OPTIONS) {
    if (tileKeys.has(o.key) || HIDDEN_SET_KEYS.includes(o.key)) continue;
    const list = inMaster(GUANGNA_SETS[o.key] ?? []);
    if (list.length) out.push({ id: `guangna:${o.key}`, brand: "guangna", key: o.key, label: o.label, count: list.length, titleCount: list.length, codes: list });
  }
  for (const o of LANGUO_SET_OPTIONS) {
    if (tileKeys.has(o.key) || HIDDEN_SET_KEYS.includes(o.key)) continue;
    const list = inMaster(LANGUO_SETS[o.key]?.codes ?? []);
    if (list.length) out.push({ id: `languo:${o.key}`, brand: "languo", key: o.key, label: o.label, count: list.length, titleCount: list.length, codes: list });
  }
  return out;
}

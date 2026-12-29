// Save this file as lib/swatchCustom.ts
//
// [crea-bea-studio]
//
// NEW (2026-12-24, step 4 of the swatch-card redesign): the logic behind the
// "Custom Swatch Cards" builder. No React in here, so it is easy to test.
//
// STARTING POINT = THE MASTER ORDER. Every pen has ONE home family and a fixed
// place in it (lib/masterOrderData.ts). That removes the old duplicates: a pen
// can no longer sit in two families.
//
// The customer can
//   - add pens (they land in their home family, at their place in the master order),
//   - drag a pen into another family, or in front of another pen,
//   - send a moved pen back to its original place,
//   - remove pens.
//
// State = one ordered list of pen codes per family. Every pen is in exactly one list.

import { MASTER_FAMILIES, MASTER_ORDER } from "@/lib/masterOrderData";
import type { MasterFamilyKey } from "@/lib/masterOrderData";
import { resolveItem } from "@/lib/swatchPdf";
import type { SwatchGroup } from "@/lib/swatchDocument";

export type FamKey = MasterFamilyKey;
export type CustomLists = Record<FamKey, string[]>;
export interface CustomState {
  lists: CustomLists;
}

export const FAM_KEYS: FamKey[] = MASTER_FAMILIES.map((f) => f.key);

// code -> home family and index in that family's master list
const HOME = new Map<string, { fam: FamKey; idx: number }>();
for (const f of MASTER_FAMILIES) MASTER_ORDER[f.key].forEach((code, idx) => HOME.set(code, { fam: f.key, idx }));

export function isMasterCode(code: string): boolean {
  return HOME.has(code);
}
export function homeFamily(code: string): FamKey | null {
  return HOME.get(code)?.fam ?? null;
}

export function emptyState(): CustomState {
  const lists = {} as CustomLists;
  for (const k of FAM_KEYS) lists[k] = [];
  return { lists };
}

function cloneLists(s: CustomState): CustomLists {
  const lists = {} as CustomLists;
  for (const k of FAM_KEYS) lists[k] = [...s.lists[k]];
  return lists;
}

export function allCodes(s: CustomState): Set<string> {
  const out = new Set<string>();
  for (const k of FAM_KEYS) for (const c of s.lists[k]) out.add(c);
  return out;
}
export function countPens(s: CustomState): number {
  return FAM_KEYS.reduce((n, k) => n + s.lists[k].length, 0);
}
export function familyOf(s: CustomState, code: string): FamKey | null {
  for (const k of FAM_KEYS) if (s.lists[k].includes(code)) return k;
  return null;
}
// True when a pen sits in another family than its home family.
export function isMoved(s: CustomState, code: string): boolean {
  const fam = familyOf(s, code);
  return fam !== null && fam !== homeFamily(code);
}

// Where a pen goes in a list when it is (re)inserted at its natural place: in front of the
// first pen of the same home family that comes later in the master order, else at the end.
function naturalIndex(list: string[], code: string): number {
  const home = HOME.get(code);
  if (!home) return list.length;
  for (let i = 0; i < list.length; i++) {
    const other = HOME.get(list[i]);
    if (other && other.fam === home.fam && other.idx > home.idx) return i;
  }
  return list.length;
}

// Adds pens in their home family, at their master-order place. Pens that are already in the
// selection (in ANY family) are skipped, so nothing is ever listed twice. Codes that are not in
// the master order are ignored and returned in `skipped`.
export function addPens(s: CustomState, codes: Iterable<string>): { state: CustomState; added: number; skipped: string[] } {
  const lists = cloneLists(s);
  const have = allCodes(s);
  const skipped: string[] = [];
  let added = 0;
  const wanted = Array.from(new Set(codes));
  // add in master order so several pens of one family keep their order
  const known = wanted
    .filter((c) => HOME.has(c))
    .sort((a, b) => {
      const ha = HOME.get(a)!, hb = HOME.get(b)!;
      return FAM_KEYS.indexOf(ha.fam) - FAM_KEYS.indexOf(hb.fam) || ha.idx - hb.idx;
    });
  for (const c of wanted) if (!HOME.has(c)) skipped.push(c);
  for (const c of known) {
    if (have.has(c)) continue;
    const fam = HOME.get(c)!.fam;
    lists[fam].splice(naturalIndex(lists[fam], c), 0, c);
    have.add(c);
    added++;
  }
  return { state: { lists }, added, skipped };
}

export function removePen(s: CustomState, code: string): CustomState {
  const lists = cloneLists(s);
  for (const k of FAM_KEYS) lists[k] = lists[k].filter((c) => c !== code);
  return { lists };
}

// Moves a pen to family `to`. With `beforeCode` it lands in front of that pen, otherwise at the
// end of the family.
export function movePen(s: CustomState, code: string, to: FamKey, beforeCode: string | null = null): CustomState {
  if (!allCodes(s).has(code) || code === beforeCode) return s;
  const lists = cloneLists(s);
  for (const k of FAM_KEYS) lists[k] = lists[k].filter((c) => c !== code);
  const at = beforeCode ? lists[to].indexOf(beforeCode) : -1;
  if (at === -1) lists[to].push(code);
  else lists[to].splice(at, 0, code);
  return { lists };
}

// Back to the home family, at the natural place.
export function resetPen(s: CustomState, code: string): CustomState {
  const home = homeFamily(code);
  if (!home || !allCodes(s).has(code)) return s;
  const lists = cloneLists(s);
  for (const k of FAM_KEYS) lists[k] = lists[k].filter((c) => c !== code);
  lists[home].splice(naturalIndex(lists[home], code), 0, code);
  return { lists };
}

export function removeFamily(s: CustomState, fam: FamKey): CustomState {
  const lists = cloneLists(s);
  lists[fam] = [];
  return { lists };
}

// The groups lib/swatchDocument.ts prints. A group is only there when it has pens.
export function toGroups(s: CustomState): SwatchGroup[] {
  const out: SwatchGroup[] = [];
  for (const f of MASTER_FAMILIES) {
    const items = s.lists[f.key]
      .map((c) => resolveItem(c, ""))
      .filter((x): x is NonNullable<typeof x> => x !== null);
    if (items.length) out.push({ key: f.key, label: f.label, colorOrder: f.colorOrder, items });
  }
  return out;
}

// Save this file as lib/swatchGroups.ts
//
// [crea-bea-studio]
//
// Turns a list of pen codes into the groups that lib/swatchDocument.ts prints.
// The order follows the master order (lib/masterOrderData.ts): the nine color
// families first, then Guangna Metallic, Languo Metallic and Languo Glitter.
//
// Exceptions, only when the customer picks exactly ONE of these sets:
//   - Guangna Brush 168 and Languo Paint 192: fixed orders (lib/fixedSetOrders.ts)
//   - Guangna Brush 240: master order, but GN-656 comes right after GN-615
//
//   groupsFromCodes(null)                -> every pen in the master order
//   groupsFromCodes(["GN-605", "BR-702"]) -> only those pens
//
// Codes that don't exist in the color data are skipped (resolveItem warns in
// the console) and returned in `unknown`, so the website can show a message.

import { MASTER_FAMILIES, MASTER_ORDER, type MasterFamilyKey } from "@/lib/masterOrderData";
import { GUANGNA_168_ORDER, LANGUO_192_ORDER } from "@/lib/fixedSetOrders";
import { buildSetTiles, type SetTile } from "@/lib/swatchSets";
import { resolveItem } from "@/lib/swatchPdf";
import type { SwatchGroup } from "@/lib/swatchDocument";

type FamilyCodes = Partial<Record<MasterFamilyKey, string[]>>;

// Which single set is this selection? Null when it is not exactly one of the
// Guangna Brush or Languo Paint tiles (for example a combination of sets).
function singleSet(wanted: Set<string>): SetTile | null {
  return (
    buildSetTiles().find(
      (t) => !t.variant && t.codes.length === wanted.size && t.codes.every((c) => wanted.has(c))
    ) ?? null
  );
}

function moveAfter(codes: string[], code: string, after: string): string[] {
  if (!codes.includes(code) || !codes.includes(after)) return codes;
  const rest = codes.filter((c) => c !== code);
  rest.splice(rest.indexOf(after) + 1, 0, code);
  return rest;
}

function orderFor(wanted: Set<string> | null): FamilyCodes {
  const master: FamilyCodes = {};
  for (const fam of MASTER_FAMILIES) {
    master[fam.key] = MASTER_ORDER[fam.key].filter((c) => wanted === null || wanted.has(c));
  }
  if (wanted === null) return master;

  const set = singleSet(wanted);
  if (set?.brand === "guangna" && set.titleCount === 168) return GUANGNA_168_ORDER;
  if (set?.brand === "languo" && set.titleCount === 192) return LANGUO_192_ORDER;
  if (set?.brand === "guangna" && set.titleCount === 240) {
    for (const fam of MASTER_FAMILIES) {
      master[fam.key] = moveAfter(master[fam.key] ?? [], "GN-656", "GN-615");
    }
  }
  return master;
}

export function groupsFromCodes(codes: Iterable<string> | null): { groups: SwatchGroup[]; unknown: string[] } {
  const wanted = codes === null ? null : new Set(codes);
  const order = orderFor(wanted);
  const groups: SwatchGroup[] = [];
  const found = new Set<string>();

  for (const fam of MASTER_FAMILIES) {
    const items = (order[fam.key] ?? [])
      .map((c) => {
        found.add(c);
        return resolveItem(c, "");
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    if (items.length) groups.push({ key: fam.key, label: fam.label, colorOrder: fam.colorOrder, items });
  }

  const unknown = wanted === null ? [] : Array.from(wanted).filter((c) => !found.has(c));
  return { groups, unknown };
}

export function allMasterGroups(): SwatchGroup[] {
  return groupsFromCodes(null).groups;
}

// Keeps only the first `max` pens across all groups. Used for the free preview
// download (first page of cards = 4 cards x 12 = 48 pens).
export function takeFirstItems(groups: SwatchGroup[], max: number): SwatchGroup[] {
  const out: SwatchGroup[] = [];
  let left = max;
  for (const g of groups) {
    if (left <= 0) break;
    const items = g.items.slice(0, left);
    left -= items.length;
    if (items.length) out.push({ ...g, items });
  }
  return out;
}

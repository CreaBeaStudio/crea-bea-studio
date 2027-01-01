// Mystery Decoder -- "which markers does this person own?" logic, shared
// by the customer page (MysteryDecoderCustom.tsx) and the admin page
// (MysteryDecoderAdmin.tsx), so both always build the pool and match the
// book in exactly the same way. Marker COLORS are not stored here: they
// come from lib/guangna.ts and lib/languo.ts (via mysteryDecoderMatch.ts),
// so changing a marker there changes it for the customer page and the
// admin page at once.
//
// Moved here unchanged from MysteryDecoderCustom.tsx (v4): the Metallic
// filtering for the pickers, the Languo grouping, and the "extra codes
// become a synthetic set key" trick. See that file's old header notes and
// lib/mysteryDecoderMatch.ts's buildCombinedPool for why.
//
// NOT touched: app/[locale]/mystery-decoder-download/page.tsx still has
// its own copy of the pool-building steps. It keeps working as before; if
// you ever want it on this shared helper too, replace its pool-building
// lines with a call to matchesForSelection().
//
// Save as lib/mysteryDecoderSelection.ts (crea-bea-studio).

import { SET_OPTIONS, GUANGNA_SETS } from "@/lib/guangna";
import { LANGUO_SETS, LANGUO_PRETTY_LABELS } from "@/lib/languoSets";
import { sortGuangna, languoGroup, compareLanguo } from "@/lib/setOrder";
import {
  buildCombinedPool,
  matchBook,
  type BookData,
  type DecoderMatch,
} from "./mysteryDecoderMatch";
import { parseExtraCodesText } from "./mysteryDecoderExtraCodes";

export const EXTRA_GUANGNA_KEY = "__extra_guangna__";
export const EXTRA_LANGUO_KEY = "__extra_languo__";

// Guangna sets pickable for a decoder -- excludes "Metallic Colors"
// (GN.8301-Metallic): nobody owns "just the metallics" as a standalone
// product. The real (unconditional) exclusion from the matching pool is
// in buildCombinedPool; this just keeps the picker honest.
export const GUANGNA_SET_OPTIONS_FOR_DECODER = sortGuangna(
  SET_OPTIONS.filter((opt) => !opt.key.startsWith("GN.8301-Metallic"))
);

// Languo set keys: the big sets per product line first, then "other".
// "Metallic Set" excluded for the same reason as above.
export const LANGUO_GROUPS: Record<string, string[]> = (() => {
  const sets = Object.entries(LANGUO_SETS)
    .filter(([key]) => key !== "Metallic Set")
    .map(([key, set]) => ({ key, label: LANGUO_PRETTY_LABELS[key] ?? key, line: set.line, count: set.codes.length }))
    .sort(compareLanguo);
  const groups: Record<string, string[]> = {};
  for (const s of sets) {
    const group = languoGroup(s.label, s.line, s.count);
    (groups[group] = groups[group] || []).push(s.key);
  }
  return groups;
})();

export interface MarkerSelection {
  guangnaSetKeys: string[];
  languoSetKeys: string[];
  extraCodesText: string;
}

/** True when the person picked at least one set or typed at least one
 * recognized extra code. */
export function hasAnyMarkers(sel: MarkerSelection): boolean {
  const extra = parseExtraCodesText(sel.extraCodesText);
  return (
    sel.guangnaSetKeys.length > 0 ||
    sel.languoSetKeys.length > 0 ||
    extra.guangnaCodes.length > 0 ||
    extra.languoCodes.length > 0
  );
}

/** Builds the combined Guangna+Languo pool for this selection and matches
 * every code of the book against it (one best match per book code). */
export function matchesForSelection(book: BookData, sel: MarkerSelection): DecoderMatch[] {
  const { guangnaCodes, languoCodes } = parseExtraCodesText(sel.extraCodesText);

  const guangnaSetKeys = [...sel.guangnaSetKeys];
  const languoSetKeys = [...sel.languoSetKeys];
  const guangnaSetsForPool: Record<string, string[]> = { ...GUANGNA_SETS };
  const languoSetsForPool: Record<string, { line: string; codes: string[] }> = { ...LANGUO_SETS };

  if (guangnaCodes.length) {
    guangnaSetsForPool[EXTRA_GUANGNA_KEY] = guangnaCodes;
    guangnaSetKeys.push(EXTRA_GUANGNA_KEY);
  }
  if (languoCodes.length) {
    languoSetsForPool[EXTRA_LANGUO_KEY] = { line: "extra", codes: languoCodes };
    languoSetKeys.push(EXTRA_LANGUO_KEY);
  }

  const pool = buildCombinedPool(guangnaSetKeys, languoSetKeys, guangnaSetsForPool, languoSetsForPool);
  return matchBook(book, pool);
}

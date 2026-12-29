// Renders the compact color-key strip that goes below the outline image
// on numbered and outline-suggestions pages. Pure logic + jsPDF drawing
// calls only -- no dependency on which backend produced the numbers,
// so this works whether legend data came from a live pbn-webservice
// call (see the open architecture question on thumbnail accuracy) or
// a pre-generated legend.json.
//
// Save as lib/colorKeyStrip.ts

import { findClosest, GUANGNA_SETS } from "@/lib/guangna";
import type { BookMode } from "@/types/coloringBook";

export interface LegendEntry {
  number: number;
  rgb: [number, number, number];
}

export interface KeyStripEntry {
  number: number | null;   // null for outline-suggestions (no numbers printed)
  code: string;
  name: string;
}

// Given the true-color legend for one outline and the book's chosen
// Guangna set, returns the entries to print in the strip. For numbered
// mode this is a number->code mapping; for outline-suggestions it's
// just the flat set of codes used (no number association, since no
// numbers are printed on that mode's drawing).
export function buildKeyStripEntries(
  legend: LegendEntry[],
  guangnaSetKey: string,
  mode: Extract<BookMode, "numbered" | "outline-suggestions">
): KeyStripEntry[] {
  const setIds = GUANGNA_SETS[guangnaSetKey];
  if (!setIds) {
    throw new Error(`Unknown Guangna set key: "${guangnaSetKey}"`);
  }

  const matched = legend.map((entry) => {
    const { code, name } = findClosest(entry.rgb, setIds);
    return { number: entry.number, code, name };
  });

  if (mode === "numbered") {
    return matched.sort((a, b) => a.number - b.number).map((m) => ({
      number: m.number,
      code: m.code,
      name: m.name,
    }));
  }

  // outline-suggestions: dedupe by code (a color can span multiple
  // regions/numbers, but the suggestion list should only show it once),
  // no number attached.
  const seen = new Set<string>();
  const flat: KeyStripEntry[] = [];
  for (const m of matched) {
    if (seen.has(m.code)) continue;
    seen.add(m.code);
    flat.push({ number: null, code: m.code, name: m.name });
  }
  return flat;
}

// Draws the strip into an existing jsPDF doc, positioned below the
// outline image. x/y/width define the available strip area in mm.
// Caller (the page-assembly function) is responsible for laying out
// the outline image above this and passing the correct remaining space.
export function drawKeyStrip(
  doc: any, // jsPDF instance -- typed loosely here to avoid a hard jsPDF
            // import at the type level; callers already have it typed
  entries: KeyStripEntry[],
  mode: Extract<BookMode, "numbered" | "outline-suggestions">,
  x: number,
  y: number,
  width: number
) {
  const fontSize = 8;
  const lineHeight = 4.5;
  doc.setFontSize(fontSize);
  doc.setTextColor(50);

  if (mode === "outline-suggestions") {
    const header = `You can use these ${entries.length} colors:`;
    doc.text(header, x, y);
    const codeList = entries.map((e) => e.code).join("  ·  ");
    doc.text(codeList, x, y + lineHeight, { maxWidth: width });
    return;
  }

  // numbered: compact multi-column "N: CODE" list. At the 18-color cap
  // this comfortably fits 3 columns x 6 rows even on A5.
  const columns = 3;
  const colWidth = width / columns;
  entries.forEach((e, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const cx = x + col * colWidth;
    const cy = y + row * lineHeight;
    doc.text(`${e.number}: ${e.code}`, cx, cy);
  });
}
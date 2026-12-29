// Quick manual test for coloringBook.ts + colorKeyStrip.ts — no UI, no
// backend, just runs the logic and produces a real PDF you can open and
// look at. Not a permanent part of the app; delete once you're
// confident these work, or keep it around in a scripts/ folder for
// future debugging.
//
// SETUP (one-time):
//   npm install --save-dev tsx
//
// RUN:
//   npx tsx scripts/test-coloring-book.ts
//
// This writes test-output.pdf to your repo root — open it and you
// should see two pages: one showing the numbered-style key strip, one
// showing the outline-suggestions-style strip.

import { jsPDF } from "jspdf";
import {
  deriveTier,
  requiresTrueSetThumbnail,
  MAX_COLORS_PER_OUTLINE,
  type PageCount,
} from "../types/coloringBook";
import { buildKeyStripEntries, drawKeyStrip, type LegendEntry } from "../lib/colorKeyStrip";

// ── 1. Sanity-check the plain data-model helpers ──────────────────
console.log("=== coloringBook.ts checks ===");
console.log("deriveTier(8):", deriveTier(8 as PageCount));   // expect "free"
console.log("deriveTier(16):", deriveTier(16 as PageCount)); // expect "paid"
console.log("requiresTrueSetThumbnail('numbered'):", requiresTrueSetThumbnail("numbered")); // true
console.log("requiresTrueSetThumbnail('outline-only'):", requiresTrueSetThumbnail("outline-only")); // false
console.log("MAX_COLORS_PER_OUTLINE:", MAX_COLORS_PER_OUTLINE); // 18

// ── 2. Fake legend data, standing in for a real legend.json ───────
// 6 made-up regions with plausible true colors — enough to see the
// key strip actually produce different codes, without needing a real
// generated illustration yet.
const fakeLegend: LegendEntry[] = [
  { number: 1, rgb: [230, 60, 60] },   // reddish
  { number: 2, rgb: [40, 140, 90] },   // green
  { number: 3, rgb: [60, 100, 200] },  // blue
  { number: 4, rgb: [250, 210, 40] },  // yellow
  { number: 5, rgb: [200, 120, 180] }, // pink/purple
  { number: 6, rgb: [40, 40, 40] },    // near-black
];

// Pick any real key from GUANGNA_SETS — using a mid-size set here so
// the matches are meaningful (a tiny 12-color set would force everything
// toward a handful of codes and be less useful as a test).
const TEST_SET_KEY = "GN.8101-72 (72 colors)";

console.log("\n=== colorKeyStrip.ts checks ===");
const numberedEntries = buildKeyStripEntries(fakeLegend, TEST_SET_KEY, "numbered");
console.log("numbered mode entries:", numberedEntries);

const suggestionEntries = buildKeyStripEntries(fakeLegend, TEST_SET_KEY, "outline-suggestions");
console.log("outline-suggestions mode entries:", suggestionEntries);

// ── 3. Render both into an actual PDF so you can SEE it, not just logs ─
const doc = new jsPDF({ unit: "mm", format: "a5" });

doc.setFontSize(12);
doc.text("Numbered mode — key strip", 10, 15);
drawKeyStrip(doc, numberedEntries, "numbered", 10, 25, 120);

doc.addPage();
doc.setFontSize(12);
doc.text("Outline-suggestions mode — key strip", 10, 15);
drawKeyStrip(doc, suggestionEntries, "outline-suggestions", 10, 25, 120);

doc.save("test-output.pdf");
console.log("\nWrote test-output.pdf — open it to see both strips rendered.");
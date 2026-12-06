// Custom Mystery Decoder -- PDF rendering.
//
// v3 rebuild (2026-08-13): REPLACED the v2 mini-cell-grid layout with an
// exact port of her existing book_to_guangna_v2.py tool's write_pdf()
// layout, per her explicit request not to invent a new one. One BOOK ROW
// ("Line") = two full-width horizontal BANDS -- a band of original-color
// swatches (label drawn INSIDE each swatch, centered, contrast text color)
// directly above a band of matched-marker swatches (matched code drawn
// BELOW each swatch). Row number sits once in a left-margin gutter. Cell
// WIDTH shrinks to fit however many codes are in that row (content_w /
// n_cells, clamped 7-26pt); cell HEIGHT is always a fixed 20pt. Rows with
// more than 30 codes wrap onto AS MANY stacked half-rows as needed to keep
// every line at 30 codes or fewer.
//
// PAGE ORIENTATION: portrait, matching her real book_to_guangna_v2.py
// reference output.
//
// All geometry constants below (MARGIN, GAP, CELL_H, MIN_W, MAX_W,
// WRAP_THRESHOLD, page sizes) are copied 1:1 from book_to_guangna_v2.py's
// own constants, in the same unit (pt). Do not "simplify" these back to mm.
//
// FONT FIX: special symbol labels render through a font-fallback chain
// (DejaVu -> FreeSans -> unifont -> MDSymbols) that picks whichever font
// actually has the glyph for each label. See lib/mysteryDecoderFonts.ts.
// buildMysteryDecoderDoc() and its two wrappers are ASYNC.
//
// UPDATED 2026-12-04 (e): letters typed with separate combining marks are joined into
// one precomposed character before drawing (needed for e.g. o with tilde and acute).
//
// UPDATED 2026-12-04 (d): the second header line (setLabel, now with brand names)
// shrinks to fit the page width instead of running off the edge.
//
// UPDATED 2026-12-04 (b): added substitutions for the 4 symbols of the Tres Grands Vol 2
// book that no font covered (double-struck 2, bold script S, parenthesized S). The theta symbol U+03F4 is
// no longer substituted: it is now in the DejaVu subset and prints as itself.
//
// UPDATED 2026-12-04: drawCenteredText() can no longer crash the whole PDF.
// Uncovered symbols print as a box and are logged once to the browser console.
//
// UPDATED 2026-12-03 (Symbol_Overview check):
//   - U+1D4AE (script S) and U+1D730 (bold italic Upsilon) can't be drawn
//     by jsPDF (they are above U+FFFF), so they now map to hand-drawn
//     glyphs in the MDSymbols font (U+E002 / U+E003) that look like the
//     book's real symbols, instead of a plain S / Y look-alike.
//   - The invisible "emoji style" markers (U+FE0F / U+FE0E) that sit
//     inside the club and male-sign cells are now stripped, so those two
//     symbols print as plain text-style glyphs with correct centering.
//   - Leading/trailing spaces in a label are trimmed so the symbol is
//     centered in its cell.
//
// SIMPLIFICATION vs. the Python version: only the WIDTH-based shrink-to-fit
// is done (no ascender/descender-based shrink for visually-tall glyphs).
//
// NOT YET PORTED from the Python script: symbol_crops (cropped artwork
// images) and the EXT01/EXT02 placeholder-symbol system -- both are
// authoring-time concerns, not customer-facing generation concerns.
//
// Save as lib/mysteryDecoderPdf.ts (crea-bea-studio).

import jsPDF from "jspdf";
import type { DecoderMatch } from "./mysteryDecoderMatch";
import {
  registerDecoderFonts,
  pickFontForText,
  isCharCoveredBy,
  isCharCoveredByAnyFont,
  type FontAlias,
} from "./mysteryDecoderFonts";

export type PaperSize = "a4" | "letter" | "safe";

export interface BuildDecoderPdfOptions {
  bookTitle: string;
  setLabel?: string; // e.g. "Guangna GN.8101-168 Set" -- shown under the title, matches SET_META's pdf_title in the Python tool
  paperSize?: PaperSize; // default "safe" (fits both A4 and US Letter printers without cutoff), same default as book_to_guangna_v2.py
  previewFirstPageOnly?: boolean; // true = free preview (strips every page after the first, once real full pagination has happened); false/undefined = full (paid) output, every page
}

// --- Geometry constants, copied 1:1 from book_to_guangna_v2.py (in pt) ---
const PAGE_SIZES: Record<PaperSize, [number, number]> = {
  a4: [595, 842],
  letter: [612, 792],
  safe: [595, 792],
};
const MARGIN = 36;
const GAP = 3;
const ROW_GAP = 10;
const ROW_NUM_W = 18;
const CELL_H = 20;
const MIN_W = 7;
const MAX_W = 26;
const WRAP_THRESHOLD = 30;
const HEADER_H = 60;
const FOOTER_H = 70;
const LINE_H = CELL_H + GAP + CELL_H + 12; // one label+swatch line's total height
const LINE_STACK_GAP = 4; // gap between the two stacked half-lines of a wrapped row

const DEFAULT_DISCLAIMER_LINES = [
  "Created by CreaBeaStudio.com",
  "Independent fan-made color-matching reference. Not affiliated with, endorsed by, or licensed by any coloring book publisher, illustrator, or brand.",
  "Colors are approximate matches calculated by comparing the book's own printed shade codes to your marker colors; actual ink, screen, and paper colors may vary.",
  "This item is a digital download for personal use only. Resale, redistribution, or modification of this file for commercial or secondary sale is not permitted.",
  "The symbols were matched as closely as possible to the original; where exact reproduction was not possible, we mimicked them as best we could.",
];

function clamp(min: number, max: number, v: number): number {
  return Math.max(min, Math.min(max, v));
}

// SUBSTITUTIONS for Unicode SUPPLEMENTARY-PLANE characters (codepoint >
// U+FFFF, requiring a UTF-16 surrogate pair -- e.g. the Mathematical
// Alphanumeric Symbols block) that jsPDF cannot display AT ALL, even when
// the embedded font contains the glyph (they render as a totally blank
// cell -- a jsPDF limitation around surrogate pairs, not a font gap).
// Each one is mapped to something jsPDF CAN draw: either a plain
// look-alike, or a hand-drawn glyph from the MDSymbols font (private-use
// codepoints U+E000-U+E003, see mysteryDecoderFonts.ts). If a NEW
// supplementary-plane character is found blank in the future, add its
// substitution here.
const SUPPLEMENTARY_PLANE_SUBSTITUTIONS: Record<string, string> = {
  "\u{1D6BA}": "\u03A3", // MATHEMATICAL BOLD CAPITAL SIGMA -> Σ (plain Greek Sigma)
  "\u{1D6D7}": "\u03C6", // MATHEMATICAL BOLD SMALL PHI -> φ (plain Greek phi)
  "\u{1D54B}": "T",      // MATHEMATICAL DOUBLE-STRUCK CAPITAL T -> plain ASCII T
  "\u{1D767}": "\u03D1", // MATHEMATICAL SANS-SERIF BOLD CAPITAL THETA SYMBOL -> ϑ (plain Greek theta symbol)
  "\u{1D76D}": "\u03A8", // MATHEMATICAL SANS-SERIF BOLD CAPITAL PSI -> Ψ (plain Greek capital Psi)
  "\u{1D4AE}": "\uE002", // MATHEMATICAL SCRIPT CAPITAL S -> hand-drawn script S with bar (MDSymbols)
  "\u{1D730}": "\uE003", // MATHEMATICAL BOLD ITALIC CAPITAL UPSILON -> hand-drawn Y/T symbol (MDSymbols)
  // ADDED 2026-12-04 (Tres Grands Vol 2 book):
  "\u{1D7DA}": "\uE010", // MATHEMATICAL DOUBLE-STRUCK DIGIT TWO -> the real glyph, copied into the DejaVu subset
  "\u{1D4E2}": "\uE011", // MATHEMATICAL BOLD SCRIPT CAPITAL S -> the real glyph, copied into the DejaVu subset
  "\u{1F122}": "S",      // PARENTHESIZED LATIN CAPITAL LETTER S -> plain S (no look-alike glyph yet)
};

// Invisible "variation selector" characters that Numbers/Excel attach to
// some symbols (the club and male-sign cells) to pick emoji vs. text style.
// A PDF can only draw the plain text-style glyph, and the marker itself
// would show up as a box or throw off the centering, so it is removed.
const INVISIBLE_MARKERS = /[\uFE0E\uFE0F\u200B-\u200D\u2060\uFEFF]/g;

function normalizeLabelForRender(text: string): string {
  let out = "";
  // A letter typed as base letter + separate combining marks (e.g. o + ~ + acute)
  // is joined into the single precomposed character the font has a glyph for.
  const composed = text
    .replace(INVISIBLE_MARKERS, "")
    .replace(/\p{L}\p{M}+/gu, (m) => m.normalize("NFC"));
  for (const ch of Array.from(composed)) {
    out += SUPPLEMENTARY_PLANE_SUBSTITUTIONS[ch] ?? ch;
  }
  return out.trim();
}

function textColorForBg(rgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = rgb;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance < 140 ? [255, 255, 255] : [0, 0, 0];
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function cellWidthForRow(nCells: number, pageW: number): number {
  if (nCells === 0) return MAX_W;
  const contentW = pageW - 2 * MARGIN - ROW_NUM_W;
  const raw = contentW / nCells - GAP;
  return clamp(MIN_W, MAX_W, raw);
}

// Characters already reported to the console (so a book with 500 copies of
// the same missing symbol only logs it once).
const warnedUncovered = new Set<number>();

/** Replaces every character the chosen font has no glyph for with a visible
 * box (□), and logs it ONCE to the browser console so we can see exactly
 * which symbol needs adding to the font subsets. Without this, jsPDF can
 * crash ("Cannot read properties of undefined (reading 'widths')") instead
 * of printing a missing-glyph box. */
function makeRenderSafe(text: string, alias: FontAlias): string {
  let out = "";
  for (const ch of Array.from(text)) {
    if (isCharCoveredBy(alias, ch)) {
      out += ch;
      continue;
    }
    out += "\u25A1"; // □ (is in the DejaVu subset)
    const cp = ch.codePointAt(0)!;
    if (!warnedUncovered.has(cp)) {
      warnedUncovered.add(cp);
      const hex = "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
      const reason = isCharCoveredByAnyFont(ch)
        ? "is only in a different font than the rest of its label"
        : "is not in any of the 4 fonts";
      console.warn(`[MysteryDecoder] Symbol ${hex} "${ch}" (label "${text}") ${reason} -- printed as a box.`);
    }
  }
  return out;
}

/** Centers `text` in a cell, auto-shrinking to fit the cell width, using
 * whichever embedded font (DejaVu/FreeSans/unifont/MDSymbols) actually
 * covers every character -- mirrors book_to_guangna_v2.py's _center_text
 * + _font_for_text.
 *
 * HARDENED 2026-12-04: never throws. Uncovered characters become a box, and
 * if jsPDF still fails to measure the text, a plain-ASCII Helvetica fallback
 * is drawn instead of aborting the whole PDF. */
function drawCenteredText(
  doc: jsPDF,
  text: string,
  cellX: number,
  cellW: number,
  baselineY: number,
  fontSize: number,
  color: [number, number, number]
) {
  const raw = String(text ?? "").trim();
  if (!raw) return;

  const draw = (fontName: string, str: string) => {
    doc.setFont(fontName, "normal");
    let size = fontSize;
    // jsPDF's getTextWidth() uses the CURRENTLY SET font size -- set size
    // first, then measure, then rescale if needed (single-shot).
    doc.setFontSize(size);
    let w = doc.getTextWidth(str);
    const maxW = cellW - 1;
    if (w > maxW && maxW > 0) {
      size = size * (maxW / w);
      doc.setFontSize(size);
      w = doc.getTextWidth(str);
    }
    const x = cellX + (cellW - w) / 2;
    doc.setTextColor(...color);
    doc.text(str, x, baselineY);
  };

  const alias = pickFontForText(raw);
  try {
    draw(alias, makeRenderSafe(raw, alias));
  } catch (err) {
    console.warn(`[MysteryDecoder] Could not draw label "${raw}" with font ${alias}; using plain fallback.`, err);
    try {
      draw("helvetica", raw.replace(/[^\x20-\x7E]/g, "?"));
    } catch {
      /* give up on this one cell, but keep generating the rest of the PDF */
    }
  }
}

interface RowCell {
  label: string;
  originalRgb: [number, number, number];
  matchedCode: string;
  matchedRgb: [number, number, number];
}

interface BookRow {
  rowNum: string;
  cells: RowCell[];
}

function groupByLine(matches: DecoderMatch[]): BookRow[] {
  const rows: BookRow[] = [];
  const indexByLine = new Map<string, number>();
  for (const m of matches) {
    const lineKey = m.line ?? "";
    if (!indexByLine.has(lineKey)) {
      indexByLine.set(lineKey, rows.length);
      rows.push({ rowNum: lineKey, cells: [] });
    }
    rows[indexByLine.get(lineKey)!].cells.push({
      label: m.label,
      originalRgb: hexToRgbTuple(m.originalHex),
      matchedCode: m.matchedCode,
      matchedRgb: m.matchedRgb,
    });
  }
  return rows;
}

export async function buildMysteryDecoderDoc(
  matches: DecoderMatch[],
  opts: BuildDecoderPdfOptions
): Promise<jsPDF> {
  const paperSize = opts.paperSize ?? "safe";
  const [configW, configH] = PAGE_SIZES[paperSize];

  const doc = new jsPDF({ unit: "pt", format: [configW, configH], orientation: "portrait" });
  // Read the real post-construction size back from the doc itself (not
  // trusting PAGE_SIZES' own order) as defensive practice against jsPDF's
  // orientation-swap behavior.
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  await registerDecoderFonts(doc);

  let y = MARGIN;

  const drawHeader = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(0, 0, 0);
    doc.text(`Color Codes ${opts.bookTitle}`, MARGIN, MARGIN + 12);
    if (opts.setLabel) {
      doc.setFont("helvetica", "normal");
      // Shrink-to-fit: a long label (several sets + both brand names) must
      // not run off the page. 11pt normally, down to 6pt at the smallest.
      let labelSize = 11;
      doc.setFontSize(labelSize);
      const labelMaxW = pageW - 2 * MARGIN;
      const labelW = doc.getTextWidth(opts.setLabel);
      if (labelW > labelMaxW) {
        labelSize = Math.max(6, labelSize * (labelMaxW / labelW));
        doc.setFontSize(labelSize);
      }
      doc.setTextColor(51, 51, 51);
      doc.text(opts.setLabel, MARGIN, MARGIN + 28);
    }
  };

  const newPage = (isFirst: boolean) => {
    if (!isFirst) doc.addPage([pageW, pageH], "portrait");
    drawHeader();
    y = MARGIN + HEADER_H;
  };
  newPage(true);

  const ensureSpace = (neededH: number) => {
    if (y + neededH > pageH - FOOTER_H) {
      newPage(false);
    }
  };

  const rows = groupByLine(matches);

  const drawLine = (cells: RowCell[], topY: number, cellW: number) => {
    const labelFontSize = clamp(7, 11, cellW * 0.46);
    const codeFontSize = clamp(7, 10, cellW * 0.44) + 1.5;

    let x = MARGIN + ROW_NUM_W;
    for (const c of cells) {
      doc.setFillColor(...c.originalRgb);
      doc.rect(x, topY, cellW, CELL_H, "F");
      const textColor = textColorForBg(c.originalRgb);
      drawCenteredText(doc, normalizeLabelForRender(c.label), x, cellW, topY + CELL_H - 6, labelFontSize, textColor);
      x += cellW + GAP;
    }

    x = MARGIN + ROW_NUM_W;
    const sy = topY + CELL_H + GAP;
    for (const c of cells) {
      const shortCode = c.matchedCode.replace(/^GN-/, "").replace(/^HG-/, "");
      doc.setFillColor(...c.matchedRgb);
      doc.setDrawColor(204, 204, 204);
      doc.setLineWidth(0.5);
      doc.rect(x, sy, cellW, CELL_H, "FD");
      drawCenteredText(doc, shortCode, x, cellW, sy + CELL_H + 9, codeFontSize, [76, 76, 76]);
      x += cellW + GAP;
    }
  };

  for (const row of rows) {
    const nCells = row.cells.length;
    // Chunk an oversized row into as many lines as needed, each capped at
    // WRAP_THRESHOLD (real rows with up to 77 codes exist in her data).
    let lines: RowCell[][];
    if (nCells > WRAP_THRESHOLD) {
      const numLines = Math.ceil(nCells / WRAP_THRESHOLD);
      const perLine = Math.ceil(nCells / numLines); // even distribution, still each <= WRAP_THRESHOLD
      lines = [];
      for (let i = 0; i < nCells; i += perLine) {
        lines.push(row.cells.slice(i, i + perLine));
      }
    } else {
      lines = [row.cells];
    }
    const widestLine = Math.max(...lines.map((l) => l.length));
    const cellW = cellWidthForRow(widestLine, pageW);

    const neededH = LINE_H * lines.length + LINE_STACK_GAP * (lines.length - 1);
    ensureSpace(neededH);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(26, 140, 191);
    doc.text(String(row.rowNum), MARGIN, y + CELL_H - 6);

    let lineY = y;
    for (const lineCells of lines) {
      drawLine(lineCells, lineY, cellW);
      lineY += LINE_H + LINE_STACK_GAP;
    }
    y += neededH + ROW_GAP;
  }

  if (opts.previewFirstPageOnly) {
    // Free preview = the ENTIRE first page (however many rows actually fit,
    // following the real pagination above). Delete every page after the
    // first, from the end backwards (deleting from the front would shift
    // remaining page indices).
    const totalBuiltPages = doc.getNumberOfPages();
    for (let p = totalBuiltPages; p > 1; p--) {
      doc.deletePage(p);
    }
    doc.setPage(1);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text("Free preview -- unlock the full decoder to see every page.", MARGIN, MARGIN + 42);
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    let fy = pageH - FOOTER_H + 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(128, 128, 128);
    for (const line of DEFAULT_DISCLAIMER_LINES) {
      const w = doc.getTextWidth(line);
      doc.text(line, (pageW - w) / 2, fy);
      fy += 8;
    }
  }

  return doc;
}

export async function buildFreePreviewDoc(
  matches: DecoderMatch[],
  bookTitle: string,
  paperSize: PaperSize = "safe",
  setLabel?: string
): Promise<jsPDF> {
  return buildMysteryDecoderDoc(matches, { bookTitle, paperSize, previewFirstPageOnly: true, setLabel });
}

export async function buildFullDoc(
  matches: DecoderMatch[],
  bookTitle: string,
  paperSize: PaperSize = "safe",
  setLabel?: string
): Promise<jsPDF> {
  return buildMysteryDecoderDoc(matches, { bookTitle, paperSize, previewFirstPageOnly: false, setLabel });
}

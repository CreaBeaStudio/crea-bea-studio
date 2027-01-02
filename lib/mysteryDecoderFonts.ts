// Font-fallback registration for the Custom Mystery Decoder PDF.
//
// Mirrors book_to_guangna_v2.py's FALLBACK_FONT_CANDIDATES / _font_for_text
// approach: DejaVu Sans first, then FreeSans, then unifont, then a small
// custom symbol font. The FIRST font (in that order) that has a real glyph
// for every character in a label is used for that label.
//
// These are NOT the full font files (too heavy to ship to a browser). They
// are subset down to the glyphs that appear in the Mystery books.
//
// MDSymbols (MDSymbols.ttf) holds hand-drawn glyphs at private-use codepoints:
//   U+E000  loopy "2"
//   U+E001  slanted arch/crescent
//   U+E002  script S with a bar  (replaces U+1D4AE, which jsPDF can't draw)
//   U+E003  Y / T-shaped symbol  (replaces U+1D730, which jsPDF can't draw)
// U+E001 must be typed into the book data wherever used.
// U+14BF (Canadian syllabics letter) prints as the same loopy "2" as U+E000,
// so it can be pasted into Excel (added 2027-01-02).
//
// The unifont subset is converted to real TrueType (glyf), because jsPDF's
// font embedder crashes on a CFF-flavored OTF.
//
// Characters above U+FFFF can't be drawn by jsPDF, so
// SUPPLEMENTARY_PLANE_SUBSTITUTIONS in mysteryDecoderPdf.ts swaps them.
//
// If a future book introduces a character outside this set, it will print
// as a box -- the subsets then need to be regenerated.
//
// Fonts are served from public/fonts/ (see FONT_BASE below):
//   public/fonts/DejaVuSans-subset.ttf
//   public/fonts/FreeSans-subset.ttf
//   public/fonts/unifont-subset.ttf
//   public/fonts/MDSymbols.ttf
//
// The DejaVu subset also holds:
//   U+1E4D  o with tilde and acute
//   U+03F4  Greek capital theta symbol
//   U+E010  real double-struck 2, U+E011 real bold script S (copied glyphs)
//
// UPDATED 2027-01-02: DejaVu subset now also has
//   U+0263  loop-at-the-bottom gamma
//   U+0264  prints with the same shape as U+0263
//   U+0553  Armenian capital PIWR
//   U+0B6A  drawn UPSIDE DOWN in the font on purpose (loop on top), to match
//           the book symbol
//
// The font loader can be swapped. The browser fetches the files from /fonts;
// lib/mysteryDecoderServer.ts reads them from disk so the webhook can build
// the PDF for the order email.
//
// Save this file as lib/mysteryDecoderFonts.ts (crea-bea-studio).

import type jsPDF from "jspdf";

const FONT_BASE = "/fonts";

export type FontAlias = "MDDejaVu" | "MDFreeSans" | "MDUnifont" | "MDSymbols";

interface FontDef {
  alias: FontAlias;
  file: string; // filename under FONT_BASE
  vfsName: string; // internal jsPDF VFS filename
  // Coverage as [start, end] codepoint ranges (inclusive), taken from the
  // subset font's actual cmap -- regenerate alongside the font files if
  // the subset ever changes.
  ranges: [number, number][];
}

// Priority order matters: first font in this array that covers EVERY
// character in a label wins, same as the Python fallback chain.
const FONT_DEFS: FontDef[] = [
  {
    alias: "MDDejaVu",
    file: "DejaVuSans-subset.ttf",
    vfsName: "MDDejaVu.ttf",
    ranges: [
      [32, 126], [163, 163], [165, 165], [167, 167], [169, 169], [171, 171],
      [174, 174], [182, 182], [187, 187], [198, 198], [216, 216], [230, 230],
      [294, 294], [338, 339], [405, 405], [442, 442], [446, 446], [449, 449],
      [495, 495], [568, 568], [580, 580], [590, 590], [611, 612], [622, 622],
      [629, 631], [649, 649], [677, 677], [679, 679], [916, 916], [931, 931],
      [934, 934], [936, 937], [966, 966], [977, 977], [982, 982], [991, 991],
      [1002, 1002], [1012, 1012], [1034, 1035], [1046, 1046], [1060, 1060],
      [1076, 1076], [1091, 1091], [1126, 1126], [1130, 1130], [1137, 1137],
      [1193, 1193], [1300, 1300], [1337, 1337], [1363, 1363], [1411, 1412],
      [1513, 1513], [2922, 2922], [7466, 7466], [7757, 7757], [7838, 7838],
      [8361, 8362], [8364, 8364], [8366, 8366], [8372, 8372], [8471, 8471],
      [8486, 8486], [8710, 8710], [8734, 8734], [8776, 8776], [8800, 8801],
      [8804, 8805], [8810, 8811], [8911, 8911], [8960, 8960], [9580, 9580],
      [9633, 9634], [9647, 9647], [9674, 9674], [9786, 9786], [9788, 9788],
      [9792, 9792], [9794, 9794], [9824, 9825], [9827, 9827], [9829, 9830],
      [9834, 9835], [9889, 9889], [10050, 10050], [11363, 11363], [42793, 42793], [57360, 57361],
    ],
  },
  {
    alias: "MDFreeSans",
    file: "FreeSans-subset.ttf",
    vfsName: "MDFreeSans.ttf",
    ranges: [
      [32, 32], [1423, 1423], [2546, 2546], [8380, 8380], [10160, 10160],
      [10625, 10625], [10757, 10757], [11046, 11046],
    ],
  },
  {
    alias: "MDUnifont",
    file: "unifont-subset.ttf",
    vfsName: "MDUnifont.ttf",
    ranges: [
      [32, 32], [1421, 1421], [7461, 7461], [7545, 7545], [10664, 10665],
      [10727, 10727], [12385, 12385], [65284, 65284],
    ],
  },
  {
    alias: "MDSymbols",
    file: "MDSymbols.ttf",
    vfsName: "MDSymbols.ttf",
    ranges: [[32, 32], [5311, 5311], [57344, 57347]],
  },
];

function codepointInRanges(cp: number, ranges: [number, number][]): boolean {
  for (const [lo, hi] of ranges) {
    if (cp >= lo && cp <= hi) return true;
  }
  return false;
}

function fontCoversText(text: string, ranges: [number, number][]): boolean {
  for (const ch of Array.from(text)) {
    if (!codepointInRanges(ch.codePointAt(0)!, ranges)) return false;
  }
  return true;
}

/** Picks the first (highest-priority) registered font alias that has a
 * glyph for every character in `text`. Falls back to the primary font
 * (MDDejaVu) if nothing covers it fully -- matches Python's behavior of
 * rendering a visible missing-glyph box rather than silently dropping
 * the character. */
export function pickFontForText(text: string): FontAlias {
  for (const def of FONT_DEFS) {
    if (fontCoversText(text, def.ranges)) return def.alias;
  }
  return FONT_DEFS[0].alias;
}

/** True if the given registered font really has a glyph for this single
 * character. Used by the PDF code to swap uncovered characters for a
 * visible box instead of letting jsPDF crash on them. */
export function isCharCoveredBy(alias: FontAlias, ch: string): boolean {
  const def = FONT_DEFS.find((d) => d.alias === alias);
  return def ? fontCoversText(ch, def.ranges) : false;
}

/** True if at least one of the 4 fonts covers this single character. */
export function isCharCoveredByAnyFont(ch: string): boolean {
  return FONT_DEFS.some((d) => fontCoversText(ch, d.ranges));
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buf);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

// Keyed per jsPDF doc INSTANCE, not a module-level singleton -- each new
// buildMysteryDecoderDoc() call creates a fresh jsPDF doc, and fonts must
// be embedded into that specific doc's own VFS.
const registeredByDoc = new WeakMap<jsPDF, Promise<void>>();

const base64Cache = new Map<string, string>();

type FontLoader = (file: string) => Promise<ArrayBuffer>;

// Default: the browser downloads the font from public/fonts.
let loadFont: FontLoader = async (file) => {
  const res = await fetch(`${FONT_BASE}/${file}`);
  if (!res.ok) throw new Error(`Failed to fetch font ${file}: ${res.status}`);
  return res.arrayBuffer();
};

/** Used on the server, where a relative address like /fonts cannot be fetched. */
export function setFontLoader(loader: FontLoader): void {
  loadFont = loader;
}

async function fetchFontBase64(file: string): Promise<string> {
  const cached = base64Cache.get(file);
  if (cached) return cached;
  const base64 = arrayBufferToBase64(await loadFont(file));
  base64Cache.set(file, base64);
  return base64;
}

/** Fetches and embeds the 4 subset fonts into a jsPDF doc, once per doc
 * instance. Call this before drawing any label/code text, and await it. */
export async function registerDecoderFonts(doc: jsPDF): Promise<void> {
  const existing = registeredByDoc.get(doc);
  if (existing) return existing;
  const p = (async () => {
    for (const def of FONT_DEFS) {
      const base64 = await fetchFontBase64(def.file);
      doc.addFileToVFS(def.vfsName, base64);
      doc.addFont(def.vfsName, def.alias, "normal");
    }
  })();
  registeredByDoc.set(doc, p);
  return p;
}

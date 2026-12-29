// Data model for the custom coloring book feature.
// Branch: build entirely off a git branch in crea-bea-studio (not main)
// until ready to merge — same pattern as preview-flow/converter-release.

export type BookFormat = "A5" | "A4";

// Fixed page-count tiers. 8 is free (2 folded A4 sheets); 12/16/20/24 paid.
export type PageCount = 8 | 12 | 16 | 20 | 24;

export type BookMode =
  | "numbered"              // numbers on drawing + marker-code key strip
  | "outline-suggestions";  // no numbers, flat "use these N colors" strip
  // "outline-only" removed per her decision -- both remaining modes
  // need the true-set-accurate preview page regardless.

// Every mode gets a preview/answer-key page — see PreviewAccuracy below
// for why the accuracy requirement differs by mode.
export function modeIncludesPreviewPage(_mode: BookMode): true {
  return true;
}

// Both remaining modes (numbered, outline-suggestions) need a thumbnail
// that's accurate to the book's actual chosen Guangna set (same bar as
// the existing single Guangna-by-Number product) -- kept as a named
// function rather than inlined "true" everywhere, in case a future
// mode without this requirement gets added back.
export function requiresTrueSetThumbnail(_mode: BookMode): true {
  return true;
}

// Cap of 18 applies to BOTH numbered outlines (already true today via
// ILLUSTRATION_SETTINGS.colors=18 in pbn_ccp.py) and outline-only
// (same cap now, per her latest instruction) -- so this is really a
// property of the SOURCE OUTLINE, not something that varies by book
// mode. Kept here as a named constant so nothing hardcodes "18" in
// scattered places.
export const MAX_COLORS_PER_OUTLINE = 18;

export interface Book {
  bookId: string;
  format: BookFormat;
  pageCount: PageCount;
  tier: "free" | "paid";          // derived: pageCount === 8 -> "free"
  mode: BookMode;
  guangnaSetKey: string;          // key into GUANGNA_SETS, e.g. "GN.8101-72 (72 colors)"
  ownerName: string | null;
  font: string;
  coverId: string;
  pages: string[];                // ordered outline slugs, length === pageCount
  createdAt: string;
}

export function deriveTier(pageCount: PageCount): "free" | "paid" {
  return pageCount === 8 ? "free" : "paid";
}

// Extends the existing ColoringPage type (lib/coloringPages.ts) rather
// than replacing it -- same catalog is reused for the free pages
// browser AND this feature, per her decision that this replaces the
// free-coloring-pages catalog rather than duplicating it.
export interface BookEligibleOutline {
  slug: string;                        // matches an existing ColoringPage.id
  suitableFormats: BookFormat[];       // ["A5"], ["A4"], or both
  // A5 = singular/simple images, A4 = designs/compounded (multi-element
  // collections) -- her own judgment call when tagging, no automatic
  // rule needed now that both modes are capped at 18 colors regardless
  // of format.
}

export interface BookOrderRecord {
  orderId: string;
  book: Book;
  paid: boolean;
  deliveredPdfUrl: string | null;
  createdAt: string;
}
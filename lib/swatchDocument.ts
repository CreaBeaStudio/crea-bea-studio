// Save this file as lib/swatchDocument.ts
//
// [crea-bea-studio]
//
// The PAID download, built on demand:
//   1. a page with the printing instructions (English),
//   2. the REFERENCE OVERVIEW: every color with its code, grouped by color family,
//   3. the BLANK SWATCH CARDS: 12 swatches per card, 4 cards per page, in the chosen shape.
// (The free download is made by lib/swatchFreePreview.ts.)
//
// ONE PAGE SIZE FOR A4 AND US LETTER: US Letter landscape, with everything inside a
// 259.4 x 190 mm area that also fits A4.
//
// Card headers only show the color family. Metallic and glitter groups
// (colorOrder === false) are not in color order and get a note.

import type { HeaderHolePos, SwatchItem } from "@/lib/swatchPdf";
import { printLabel } from "@/lib/swatchPdf";
import { drawSwatchShape, type SwatchShape } from "@/lib/swatchShapes";

export interface SwatchGroup {
  key: string;
  label: string; // e.g. "Green", "Guangna Metallic"
  colorOrder: boolean; // false for metallic / glitter groups
  items: SwatchItem[];
}

export interface SwatchDocOptions {
  headerHolePos?: HeaderHolePos; // hole at the top of every card, default "left"
  includeInstructions?: boolean; // default true
  includeReference?: boolean; // default true
  includeCards?: boolean; // default true
  title?: string; // shown at the top of the reference overview
  shape?: SwatchShape; // swatch shape, default "rectangle"
}

export const NOT_IN_COLOR_ORDER_NOTE = "Metallic and glitter pens are not in color order.";

// ── Page geometry (mm) ────────────────────────────────────────────────
const PAGE_W = 279.4;
const PAGE_H = 215.9;
const AREA_W = 259.4;
const AREA_H = 190;
const OX = (PAGE_W - AREA_W) / 2; // 10
const OY = (PAGE_H - AREA_H) / 2; // 12.95

// Same line treatment as lib/swatchPdf.ts (jsPDF line widths are pre-divided by 72/25.4).
const CARD_LINE_GRAY = 70;
const CARD_LINE_WIDTH = 0.3175;
const SWATCH_LINE_WIDTH = 0.246944;
const HOLE_LINE_WIDTH = 0.3175;

const CARD_SLOTS = 12;
const CARDS_PER_ROW = 4;
const GAP_X = 6;
const CARD_W = (AREA_W - GAP_X * (CARDS_PER_ROW - 1)) / CARDS_PER_ROW; // 60.35
const CARD_H = AREA_H;

const SWATCH_HOLE_MM = 6; // diameter of the circle in every swatch (radius 3)
const HEADER_HOLE_MM = 4.5; // diameter of the optional hole at the top of a card (radius 2.25)

type Doc = InstanceType<typeof import("jspdf").jsPDF>;

// ── 1. Instructions page ──────────────────────────────────────────────
function drawInstructions(doc: Doc, hasSpecial: boolean, holePos: HeaderHolePos) {
  let y = OY + 6;
  const x = OX + 4;
  const w = AREA_W - 8;

  const heading = (text: string) => {
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(40);
    doc.text(text, x, y);
    y += 6;
  };
  const para = (text: string, indent = 0) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60);
    const lines = doc.splitTextToSize(text, w - indent) as string[];
    doc.text(lines, x + indent, y);
    y += lines.length * 4.6 + 1.6;
  };
  const bullet = (text: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(60);
    const lines = doc.splitTextToSize(text, w - 8) as string[];
    doc.text("-", x + 2, y);
    doc.text(lines, x + 8, y);
    y += lines.length * 4.6 + 1.6;
  };
  const step = (n: number, text: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(60);
    doc.text(`${n}.`, x + 2, y);
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(text, w - 8) as string[];
    doc.text(lines, x + 8, y);
    y += lines.length * 4.6 + 1.6;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30);
  doc.text("How to print your swatch cards", x, y);
  y += 8;

  para(
    "This PDF has three parts: these instructions, the reference overview (every color of your set with its code), " +
      "and the blank swatch cards (12 empty swatches per card, 4 cards per page, with the marker code printed under each swatch)."
  );

  heading("Printing");
  bullet("Print at 100% (Actual size). Do not choose Fit, Shrink or Scale to fit, or the cards will come out too small.");
  bullet(
    "One layout for both paper sizes: the pages print on A4 and on US Letter, landscape, without any changes. " +
      "The cards are the same size on both."
  );
  bullet("Reference overview: print in color on normal white paper. Printed colors are only a guide and never match the real ink exactly.");
  bullet("Swatch cards: print on white card stock or heavy paper (about 160 to 250 g/m2, or 60 to 90 lb). Black and white is fine.");
  bullet("Print one card page first as a test and check that nothing is cut off at the edges.");

  heading("Making the cards");
  let n = 1;
  step(n++, "Cut out every card along its outer line (4 cards per page).");
  step(n++, `Punch the circle in every swatch with a ${SWATCH_HOLE_MM} mm (1/4 inch) hole punch.`);
  if (holePos !== "none") {
    step(n++, `Optional: punch the small hole at the top of the card (about ${HEADER_HOLE_MM} mm, 3/16 inch) so you can keep your cards together on a ring.`);
  }
  step(n++, "Color every swatch with the marker whose code is printed under it. Let the ink dry completely.");
  step(n++, "To compare colors, lay a card on your colored page. The round hole shows your work right next to the marker swatch.");

  heading("Good to know");
  bullet("Test your colors on the same paper you color on. Ink looks different on different paper.");
  bullet("The cards only show the color family at the top. They are not numbered, so you can print and cut any part of the set you need.");
  if (hasSpecial) bullet(`${NOT_IN_COLOR_ORDER_NOTE} They are listed at the end, per brand.`);

  y += 2;
  para("Questions? Write to hello@creabeastudio.com");
}

// ── 2. Reference overview ─────────────────────────────────────────────
function drawReference(doc: Doc, groups: SwatchGroup[], title: string, newPage: () => void) {
  const total = groups.reduce((s, g) => s + g.items.length, 0);
  const cols = 14;
  const cw = AREA_W / cols;
  const chipH = 8.5;
  const rowH = 15.5;
  const headH = 8;
  const top = OY + 13;
  const bottom = OY + AREA_H - 6;

  type Row = { kind: "head"; group: SwatchGroup } | { kind: "cells"; items: SwatchItem[] };
  const rows: Row[] = [];
  for (const g of groups) {
    if (!g.items.length) continue;
    rows.push({ kind: "head", group: g });
    for (let i = 0; i < g.items.length; i += cols) rows.push({ kind: "cells", items: g.items.slice(i, i + cols) });
  }

  // paginate (never leave a heading alone at the bottom of a page)
  const pages: Row[][] = [[]];
  let y = top;
  const hOf = (r: Row) => (r.kind === "head" ? headH : rowH);
  for (const r of rows) {
    const need = hOf(r) + (r.kind === "head" ? rowH : 0);
    if (y + need > bottom && pages[pages.length - 1].length) {
      pages.push([]);
      y = top;
    }
    pages[pages.length - 1].push(r);
    y += hOf(r);
  }

  pages.forEach((pg, pi) => {
    newPage();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(35);
    doc.text(title, OX, OY + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(110);
    doc.text(`${total} colors`, OX + AREA_W, OY + 5, { align: "right" });
    doc.setDrawColor(190);
    doc.setLineWidth(0.2);
    doc.line(OX, OY + 8, OX + AREA_W, OY + 8);

    let yy = top;
    for (const r of pg) {
      if (r.kind === "head") {
        doc.setFillColor(230, 230, 230);
        doc.rect(OX, yy - 0.5, AREA_W, headH - 1.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(35);
        const base = `${r.group.label}  (${r.group.items.length})`;
        doc.text(base, OX + 2, yy + 4.2);
        if (!r.group.colorOrder) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(8);
          doc.setTextColor(100);
          doc.text(NOT_IN_COLOR_ORDER_NOTE, OX + AREA_W - 2, yy + 4.2, { align: "right" });
        }
        yy += headH;
      } else {
        r.items.forEach((it, j) => {
          const x = OX + j * cw;
          doc.setFillColor(it.rgb[0], it.rgb[1], it.rgb[2]);
          doc.setDrawColor(150);
          doc.setLineWidth(0.15);
          doc.rect(x + 1, yy + 0.5, cw - 2, chipH, "FD");
          doc.setFont("helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(20);
          doc.text(printLabel(it), x + cw / 2, yy + chipH + 4, { align: "center" });
        });
        yy += rowH;
      }
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(130);
    doc.text("Printed colors are a guide only. creabeastudio.com", OX, OY + AREA_H);
    doc.text(`Reference overview, page ${pi + 1} of ${pages.length}`, OX + AREA_W, OY + AREA_H, { align: "right" });
  });
}

// ── 3. Blank swatch cards ─────────────────────────────────────────────
interface CardData {
  label: string;
  items: (SwatchItem | null)[]; // always CARD_SLOTS long
}

function cardsFromGroups(groups: SwatchGroup[]): CardData[] {
  const cards: CardData[] = [];
  for (const g of groups) {
    for (let i = 0; i < g.items.length; i += CARD_SLOTS) {
      const chunk: (SwatchItem | null)[] = g.items.slice(i, i + CARD_SLOTS);
      while (chunk.length < CARD_SLOTS) chunk.push(null);
      cards.push({ label: g.label, items: chunk });
    }
  }
  return cards;
}

function drawCards(doc: Doc, cards: CardData[], holePos: HeaderHolePos, newPage: () => void, shape: SwatchShape) {
  // fill the last page with empty cards so every page shows 4 cards
  const filled: CardData[] = [...cards];
  while (filled.length % CARDS_PER_ROW !== 0) filled.push({ label: "", items: new Array(CARD_SLOTS).fill(null) });

  filled.forEach((card, idx) => {
    const pos = idx % CARDS_PER_ROW;
    if (pos === 0) newPage();
    const x0 = OX + pos * (CARD_W + GAP_X);
    const y0 = OY;

    doc.setDrawColor(CARD_LINE_GRAY);
    doc.setLineWidth(CARD_LINE_WIDTH);
    doc.rect(x0, y0, CARD_W, CARD_H);

    // header: family name (no card number, no position)
    let headerY: number;
    if (holePos === "left" || holePos === "right") {
      const holeCX = holePos === "left" ? x0 + CARD_W * 0.15 : x0 + CARD_W * 0.85;
      doc.setDrawColor(160);
      doc.setFillColor(255, 255, 255);
      doc.circle(holeCX, y0 + 8, HEADER_HOLE_MM / 2, "FD");
      const align = holePos === "left" ? "right" : "left";
      const tx = holePos === "left" ? x0 + CARD_W - 4 : x0 + 4;
      if (card.label) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(50);
        doc.text(card.label, tx, y0 + 7, { align, maxWidth: CARD_W - 4 - 10 });
      }
      headerY = y0 + 16;
    } else {
      let headerH = 4;
      if (holePos === "center") {
        doc.setDrawColor(160);
        doc.setFillColor(255, 255, 255);
        doc.circle(x0 + CARD_W / 2, y0 + 6, HEADER_HOLE_MM / 2, "FD");
        headerH = 12;
      }
      headerY = y0 + headerH + 2;
      if (card.label) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(50);
        doc.text(card.label, x0 + 4, headerY, { maxWidth: CARD_W - 8 });
      }
    }

    const gridTop = headerY + 4;
    const gridH = CARD_H - (headerY - y0) - 8;
    const cellW = CARD_W / 2;
    const cellH = gridH / 6;

    card.items.forEach((item, s) => {
      const col = s % 2;
      const row = Math.floor(s / 2);
      const cx = x0 + col * cellW + 3;
      const cy = gridTop + row * cellH + 2;
      const swW = cellW - 6;
      const swH = cellH - 8;
      doc.setDrawColor(CARD_LINE_GRAY);
      doc.setLineWidth(SWATCH_LINE_WIDTH);
      drawSwatchShape(doc, shape, cx, cy, swW, swH);
      doc.setLineWidth(HOLE_LINE_WIDTH);
      doc.circle(cx + swW / 2, cy + swH / 2, SWATCH_HOLE_MM / 2);
      if (item) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(30);
        doc.text(printLabel(item), cx + swW / 2, cy + swH + 4, { align: "center" });
      }
    });
  });
}

// ── Public API ────────────────────────────────────────────────────────
export async function buildSwatchDocument(groups: SwatchGroup[], options: SwatchDocOptions = {}): Promise<Doc> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: [PAGE_W, PAGE_H], orientation: "landscape" });
  const holePos: HeaderHolePos = options.headerHolePos ?? "left";
  const usable = groups.filter((g) => g.items.length > 0);
  const hasSpecial = usable.some((g) => !g.colorOrder);

  doc.setProperties({ title: options.title ?? "Swatch cards", creator: "CreaBeaStudio" });

  // jsPDF starts with one empty page. newPage() uses that first page, then adds more.
  let firstPage = true;
  const newPage = () => {
    if (firstPage) firstPage = false;
    else doc.addPage([PAGE_W, PAGE_H], "landscape");
  };

  if (options.includeInstructions !== false) {
    newPage();
    drawInstructions(doc, hasSpecial, holePos);
  }
  if (options.includeReference !== false) drawReference(doc, usable, options.title ?? "Color reference overview", newPage);
  if (options.includeCards !== false) drawCards(doc, cardsFromGroups(usable), holePos, newPage, options.shape ?? "rectangle");

  return doc;
}

export async function renderSwatchDocument(groups: SwatchGroup[], options: SwatchDocOptions, filename: string): Promise<void> {
  const doc = await buildSwatchDocument(groups, options);
  doc.save(filename);
}

export async function renderSwatchDocumentBuffer(groups: SwatchGroup[], options: SwatchDocOptions = {}): Promise<Buffer> {
  const doc = await buildSwatchDocument(groups, options);
  return Buffer.from(doc.output("arraybuffer"));
}

export function countSwatchCards(groups: SwatchGroup[]): number {
  return groups.reduce((s, g) => s + Math.ceil(g.items.length / CARD_SLOTS), 0);
}

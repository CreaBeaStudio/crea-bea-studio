// Save this file as lib/swatchFreePreview.ts
//
// [crea-bea-studio]
//
// The FREE download: its own printing instructions + rectangle swatch cards,
// filled continuously (no color families, no reference overview).

import { printLabel, type HeaderHolePos, type SwatchItem } from "@/lib/swatchPdf";
import type { SwatchGroup } from "@/lib/swatchDocument";

const PAGE_W = 279.4; // US Letter; the 259.4 x 190 mm area also fits A4
const PAGE_H = 215.9;
const OX = 10;
const OY = 12.95;
const CARD_W = 60.35;
const CARD_H = 190;
const GAP = 6;

export async function renderFreePreview(groups: SwatchGroup[], holePos: HeaderHolePos, limit: number): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: [PAGE_W, PAGE_H], orientation: "landscape" });
  const items: SwatchItem[] = groups.flatMap((g) => g.items).slice(0, limit);

  // ── instructions ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("How to print your free swatch cards", OX + 4, OY + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  let y = OY + 20;
  const lines = [
    "Print at 100% (Actual size) on A4 or US Letter, landscape. Do not choose Fit or Shrink.",
    "Use white card stock or heavy paper (about 160 to 250 g/m2). Black and white is fine.",
    "Cut out every card along its outer line.",
    "Punch the circle in every swatch with a 6 mm (1/4 inch) hole punch.",
    ...(holePos === "none" ? [] : ["Optional: punch the small hole at the top to keep your cards on a ring."]),
    "Color every swatch with the marker whose code is printed under it, and let the ink dry.",
    `Enjoy up to ${limit} colors in this free download!. Want the full collection?`,
    "Head to creabeastudio.com for the complete swatch card set,", 
    "organized by color family, plus a quick-reference overview with every code.",
  ];
  for (const line of lines) {
    doc.text(line, OX + 4, y);
    y += 8;
  }

  // ── cards ──
  for (let c = 0; c * 12 < items.length; c++) {
    const pos = c % 4;
    if (pos === 0) doc.addPage([PAGE_W, PAGE_H], "landscape");
    const x0 = OX + pos * (CARD_W + GAP);
    doc.setDrawColor(70);
    doc.setLineWidth(0.3175);
    doc.rect(x0, OY, CARD_W, CARD_H);

    let headerY = OY + 16;
    if (holePos === "left" || holePos === "right") {
      doc.circle(x0 + CARD_W * (holePos === "left" ? 0.15 : 0.85), OY + 8, 2.25);
    } else if (holePos === "center") {
      doc.circle(x0 + CARD_W / 2, OY + 6, 2.25);
      headerY = OY + 14;
    } else {
      headerY = OY + 6;
    }

    const gridTop = headerY + 4;
    const cellW = CARD_W / 2;
    const cellH = (CARD_H - (headerY - OY) - 8) / 6;
    items.slice(c * 12, c * 12 + 12).forEach((item, s) => {
      const x = x0 + (s % 2) * cellW + 3;
      const top = gridTop + Math.floor(s / 2) * cellH + 2;
      const w = cellW - 6;
      const h = cellH - 8;
      doc.setDrawColor(70);
      doc.setLineWidth(0.246944);
      doc.rect(x, top, w, h);
      doc.circle(x + w / 2, top + h / 2, 3);
      doc.setFontSize(8);
      doc.text(printLabel(item), x + w / 2, top + h + 4, { align: "center" });
    });
  }
  doc.save("creabeastudio-swatch-cards-free.pdf");
}

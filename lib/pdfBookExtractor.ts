// Reads a Mystery color-legend PDF (the book author's "colors for the
// mystery coloring book" file) IN THE BROWSER and turns it into a book:
// [{ line, label, hex }, ...] -- the PDF -> data step that
// book_to_guangna_v2.py does for you today. Used by the admin page.
//
// TWO WAYS OF READING A PAGE (picked automatically, page by page):
//
//  1. PAGES WITH REAL TEXT (the original method)
//     - every colored rectangle that looks like a swatch is collected, with
//       its position on the page;
//     - rectangles that sit at the same height form one ROW of the book;
//     - the number printed to the left of the first swatch is the row's
//       line number; the character printed on top of each swatch is its label.
//
//  2. PAGES WITH NO TEXT (new, v2) -- e.g. PDFs saved with "Microsoft: Print
//     To PDF", where every letter, digit and symbol has been turned into a
//     little drawing and there is no text left to read.
//     - swatches are found by SHAPE (a plain filled rectangle, 8-40 pt in
//       both directions -- any size, because every book row can use a
//       different swatch size);
//     - the framed box around each book row (a stroked or filled rectangle)
//       tells which swatches belong to the same row, even when a row wraps
//       onto 2 or 3 lines. Rows are numbered 1, 2, 3, ... in reading order
//       (change the start with options.startRow);
//     - a picture cannot be read as a letter, so labels are given by POSITION
//       in the row using the book's label order (options.alphabet: 1st
//       swatch = "1", ..., 10th = "0", 11th = "a", ...). If a book's own row
//       leaves a code out, the labels after it are shifted -- compare with
//       the PDF. Swatches beyond the end of the label order (Greek letters,
//       hearts, ...) get a placeholder such as "S01"; the little drawings
//       are compared with each other so the same drawing gets the same
//       placeholder, and the warnings say where to look so you can fix them
//       in Excel (Find & Replace "S01" -> the real symbol).
//
// The swatch COLOR is read from the rendered page (not computed from the
// PDF's CMYK numbers), because that is what PyMuPDF/MuPDF shows and what
// your corrected Excel files contain. A plain CMYK formula would be far
// off (this PDF would be ~66/765 off per color; MuPDF rendering is ~1).
//
// The PDF engine is MuPDF (WebAssembly). It is passed in as `mupdf` so this
// file has no bundler magic and can be tested outside the browser. In the
// browser it is loaded by loadMupdf() from /mupdf/mupdf.js -- see the notes
// in that function (licence: MuPDF is AGPL).
//
// Not handled (reported as warnings, never guessed):
//   - a swatch whose label is a drawn picture instead of text, on a page
//     WITH text (you get the placeholder label "?" so you can fix it in the
//     Excel);
//   - pages with no swatch rows (cover/intro pages) are simply skipped.
//
// Save as lib/pdfBookExtractor.ts (crea-bea-studio).

import type { BookEntry } from "./xlsxBookParser";

// ---- the small slice of the MuPDF API this file uses ----
type Matrix = [number, number, number, number, number, number];
type Rect = [number, number, number, number];
interface MupdfPath {
  getBounds(stroke: unknown, transform: Matrix): Rect;
  walk(walker: {
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    curveTo(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
    closePath(): void;
  }): void;
}
interface MupdfPixmap {
  getWidth(): number; getHeight(): number; getStride(): number;
  getNumberOfComponents(): number; getPixels(): Uint8ClampedArray; destroy?(): void;
}
interface MupdfPage {
  run(device: unknown, matrix: Matrix): void;
  toPixmap(matrix: Matrix, cs: unknown, alpha?: boolean): MupdfPixmap;
  toStructuredText(options: string): { walk(w: unknown): void };
  destroy?(): void;
}
interface MupdfDocument { countPages(): number; loadPage(i: number): MupdfPage; destroy?(): void }
export interface MupdfModule {
  Document: { openDocument(data: Uint8Array, magic: string): MupdfDocument };
  Device: new (callbacks: Record<string, unknown>) => { close?(): void; destroy?(): void };
  ColorSpace: { DeviceRGB: unknown };
  Matrix: { identity: Matrix; scale(sx: number, sy: number): Matrix };
}

export interface PdfExtractOptions {
  /** Label order of the book, e.g. "1234567890abcdefhkmnpqrstuvxyz". Only used
   * for PDFs without text. Defaults to DEFAULT_LABEL_ORDER. */
  alphabet?: string;
  /** Row number of the first framed row found in a PDF without text. Default 1. */
  startRow?: number;
}

export interface PdfExtractResult {
  entries: BookEntry[];
  warnings: string[];
  pagesUsed: number;
  rowsFound: number;
  /** Label order used for a PDF without text (undefined when the PDF has text). */
  alphabetUsed?: string;
}

/** Loads MuPDF in the browser. The three files from the `mupdf` npm package's
 * dist folder (mupdf.js, mupdf-wasm.js, mupdf-wasm.wasm) must be copied to
 * public/mupdf/. Loaded with a plain URL import so the Next.js build never
 * tries to bundle the WebAssembly.
 * LICENCE NOTE: MuPDF is AGPL-3.0. Putting it in a public folder that gets
 * deployed means serving it to everyone. If you only want PDF reading on
 * your own computer, add `public/mupdf` to a .vercelignore file so it is not
 * deployed; this function then reports a friendly error on the live site. */
export async function loadMupdf(): Promise<MupdfModule> {
  try {
    const url = "/mupdf/mupdf.js"; // a variable, so the build leaves it alone
    const mod = await import(/* webpackIgnore: true */ url);
    return mod as unknown as MupdfModule;
  } catch (err) {
    console.error("MuPDF could not be loaded:", err);
    throw new Error(
      "PDF reading isn't available here (the MuPDF files were not found in public/mupdf/). " +
        "It works on your own computer after the one-time setup."
    );
  }
}

interface RawSwatch { x0: number; y0: number; x1: number; y1: number }
interface RawChar { c: string; x: number; y: number }

const MIN_SWATCH_W = 4, MAX_SWATCH_W = 60, MIN_SWATCH_H = 8, MAX_SWATCH_H = 60;
const ROW_TOLERANCE = 2; // pt: swatches whose tops differ by less belong to one row
const MIN_SWATCHES_PER_ROW = 3;
const RENDER_SCALE = 2;

function transformRect(b: Rect, m: Matrix): Rect {
  const xs: number[] = [], ys: number[] = [];
  for (const [x, y] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]] as [number, number][]) {
    xs.push(m[0] * x + m[2] * y + m[4]);
    ys.push(m[1] * x + m[3] * y + m[5]);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function hex2(n: number): string {
  return n.toString(16).toUpperCase().padStart(2, "0");
}

function collectSwatches(mupdf: MupdfModule, page: MupdfPage): RawSwatch[] {
  const out: RawSwatch[] = [];
  const device = new mupdf.Device({
    fillPath(path: MupdfPath, _evenOdd: boolean, ctm: Matrix) {
      const b = transformRect(path.getBounds(null, [1, 0, 0, 1, 0, 0]), ctm);
      const w = b[2] - b[0], h = b[3] - b[1];
      if (w >= MIN_SWATCH_W && w <= MAX_SWATCH_W && h >= MIN_SWATCH_H && h <= MAX_SWATCH_H) {
        out.push({ x0: b[0], y0: b[1], x1: b[2], y1: b[3] });
      }
    },
  });
  page.run(device, mupdf.Matrix.identity);
  device.close?.();
  return out;
}

function collectChars(page: MupdfPage): RawChar[] {
  const out: RawChar[] = [];
  const stext = page.toStructuredText("preserve-whitespace");
  stext.walk({
    onChar(c: string, origin: [number, number], _font: unknown, size: number, quad: number[]) {
      // quad = ul, ur, ll, lr corners (x,y pairs); use the glyph box centre.
      const xs = [quad[0], quad[2], quad[4], quad[6]], ys = [quad[1], quad[3], quad[5], quad[7]];
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      out.push({ c, x: Number.isFinite(cx) ? cx : origin[0], y: Number.isFinite(cy) ? cy : origin[1] - size / 3 });
    },
  });
  return out;
}

function sampleColor(pix: MupdfPixmap, s: RawSwatch): string {
  const px = pix.getPixels(), stride = pix.getStride(), n = pix.getNumberOfComponents();
  const inset = 2;
  const pts: [number, number][] = [
    [s.x0 + inset, s.y0 + inset], [s.x1 - inset, s.y0 + inset],
    [s.x0 + inset, s.y1 - inset], [s.x1 - inset, s.y1 - inset],
  ];
  const counts = new Map<string, number>();
  for (const [x, y] of pts) {
    const ix = Math.min(pix.getWidth() - 1, Math.max(0, Math.floor(x * RENDER_SCALE)));
    const iy = Math.min(pix.getHeight() - 1, Math.max(0, Math.floor(y * RENDER_SCALE)));
    const o = iy * stride + ix * n;
    const key = `${hex2(px[o])}${hex2(px[o + 1])}${hex2(px[o + 2])}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best = "", bestN = -1;
  for (const [k, v] of counts) if (v > bestN) { best = k; bestN = v; }
  return `#${best}`;
}

// =====================================================================
// PAGES WITHOUT TEXT: shape-based reading
// =====================================================================

/** One drawn shape on the page, in page points. */
interface Shape {
  x0: number; y0: number; x1: number; y1: number;
  cmds: string;               // path commands: m=move l=line c=curve z=close
  pts: [number, number][];    // every point (curve control points included)
  polys: [number, number][][]; // the outline(s) with curves flattened into short lines
}

interface StrokeRect { x0: number; y0: number; x1: number; y1: number }

// Swatches in the books seen so far are 10-21 pt tall and 13-26 pt wide;
// the range is deliberately wide because every row can use another size.
const SHAPE_MIN = 8, SHAPE_MAX = 40;
const FRAME_MIN_W = 250, FRAME_MIN_H = 25, FRAME_MAX_H = 260;
const MIN_SWATCHES_PER_PAGE = 8;
const GLYPH_MATCH = 0.85; // how much two drawings must overlap (1 = identical) to count as the same symbol

function collectShapes(mupdf: MupdfModule, page: MupdfPage): { shapes: Shape[]; strokes: StrokeRect[] } {
  const shapes: Shape[] = [];
  const strokes: StrokeRect[] = [];
  const read = (path: MupdfPath, ctm: Matrix): Shape => {
    const pts: [number, number][] = [];
    const polys: [number, number][][] = [];
    let cmds = "";
    let cur: [number, number] = [0, 0];
    const map = (x: number, y: number): [number, number] =>
      [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]];
    path.walk({
      moveTo(x, y) {
        cmds += "m"; cur = map(x, y); pts.push(cur); polys.push([cur]);
      },
      lineTo(x, y) {
        cmds += "l"; cur = map(x, y); pts.push(cur);
        (polys[polys.length - 1] ?? polys[polys.push([cur]) - 1]).push(cur);
      },
      curveTo(a, b, c, d, e, f) {
        cmds += "c";
        const p1 = map(a, b), p2 = map(c, d), p3 = map(e, f);
        pts.push(p1, p2, p3);
        const poly = polys[polys.length - 1] ?? polys[polys.push([cur]) - 1];
        const steps = 8;
        for (let i = 1; i <= steps; i++) {
          const t = i / steps, u = 1 - t;
          poly.push([
            u * u * u * cur[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * cur[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
          ]);
        }
        cur = p3;
      },
      closePath() { cmds += "z"; },
    });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return {
      x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys), cmds, pts, polys,
    };
  };
  const device = new mupdf.Device({
    fillPath(path: MupdfPath, _evenOdd: boolean, ctm: Matrix) {
      const s = read(path, ctm);
      if (Number.isFinite(s.x0) && Number.isFinite(s.y1)) shapes.push(s);
    },
    strokePath(path: MupdfPath, _stroke: unknown, ctm: Matrix) {
      const s = read(path, ctm);
      if (Number.isFinite(s.x0) && Number.isFinite(s.y1)) strokes.push({ x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 });
    },
  });
  page.run(device, mupdf.Matrix.identity);
  device.close?.();
  return { shapes, strokes };
}

/** A plain filled rectangle (4 corners, axis-aligned). */
function isPlainRect(s: Shape): boolean {
  if (!/^ml{3,4}z$/.test(s.cmds)) return false;
  const eps = 0.05;
  return s.pts.every(
    (p) => (Math.abs(p[0] - s.x0) < eps || Math.abs(p[0] - s.x1) < eps) &&
           (Math.abs(p[1] - s.y0) < eps || Math.abs(p[1] - s.y1) < eps)
  );
}

function median(nums: number[]): number {
  const a = [...nums].sort((x, y) => x - y);
  return a.length ? a[Math.floor(a.length / 2)] : 0;
}

/** The drawing on one swatch, reduced to a small black/white picture so the
 * same symbol on a bigger or smaller swatch (or stored with a different path
 * structure, which the PDF printer does per row) still looks the same. */
const GRID_W = 12, GRID_H = 16;
interface Glyph {
  aspect: number;      // width / height of the drawing
  rel: number;         // height of the drawing / height of its swatch
  relW: number;        // width of the drawing / width of its swatch
  bits: Uint8Array;    // GRID_W x GRID_H, 1 = ink
  ink: number;
}

function insideEvenOdd(polys: [number, number][][], x: number, y: number): boolean {
  let inside = false;
  for (const poly of polys) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

function glyphOf(parts: Shape[], sw: Shape): Glyph | null {
  if (parts.length === 0) return null;
  const x0 = Math.min(...parts.map((p) => p.x0)), x1 = Math.max(...parts.map((p) => p.x1));
  const y0 = Math.min(...parts.map((p) => p.y0)), y1 = Math.max(...parts.map((p) => p.y1));
  const w = Math.max(x1 - x0, 0.01), h = Math.max(y1 - y0, 0.01);
  const bits = new Uint8Array(GRID_W * GRID_H);
  let ink = 0;
  for (let j = 0; j < GRID_H; j++) {
    for (let i = 0; i < GRID_W; i++) {
      const x = x0 + ((i + 0.5) / GRID_W) * w, y = y0 + ((j + 0.5) / GRID_H) * h;
      if (parts.some((p) => insideEvenOdd(p.polys, x, y))) { bits[j * GRID_W + i] = 1; ink += 1; }
    }
  }
  return {
    aspect: w / h,
    rel: h / Math.max(sw.y1 - sw.y0, 0.01),
    relW: w / Math.max(sw.x1 - sw.x0, 0.01),
    bits,
    ink,
  };
}

function glyphsAlike(a: Glyph, b: Glyph): boolean {
  if (Math.abs(a.rel - b.rel) > 0.12 * Math.max(a.rel, b.rel) + 0.03) return false;
  if (Math.abs(a.aspect - b.aspect) > 0.18 * Math.max(a.aspect, b.aspect) + 0.04) return false;
  let both = 0, either = 0;
  for (let i = 0; i < a.bits.length; i++) {
    if (a.bits[i] || b.bits[i]) either += 1;
    if (a.bits[i] && b.bits[i]) both += 1;
  }
  return either === 0 || both / either >= GLYPH_MATCH;
}

interface ShapeCell { hex: string; cluster: number; page: number; lineNo: number }
interface ShapeRow { page: number; cells: ShapeCell[] }

/** Reads one page that has no text. Returns its rows (frames), or [] if the
 * page has no swatches (cover / intro page). */
function readShapePage(
  mupdf: MupdfModule,
  page: MupdfPage,
  pageNo: number,
  clusters: Glyph[],
  warnings: string[]
): ShapeRow[] {
  const { shapes, strokes } = collectShapes(mupdf, page);

  // 1) swatches = plain filled rectangles of swatch size. When two are drawn
  // at exactly the same place, only the last one (the one on top) counts.
  const byRect = new Map<string, Shape>();
  for (const s of shapes) {
    const w = s.x1 - s.x0, h = s.y1 - s.y0;
    if (w < SHAPE_MIN || w > SHAPE_MAX || h < SHAPE_MIN || h > SHAPE_MAX || !isPlainRect(s)) continue;
    byRect.set(`${s.x0.toFixed(1)},${s.y0.toFixed(1)},${s.x1.toFixed(1)},${s.y1.toFixed(1)}`, s);
  }
  const swatches = [...byRect.values()];
  if (swatches.length < MIN_SWATCHES_PER_PAGE) return [];
  const swatchSet = new Set(swatches);

  // 2) the framed box of each book row: a big stroked rectangle, or a big
  // filled one (the page background is excluded).
  const frames: StrokeRect[] = [];
  const pageArea = Math.max(...shapes.map((s) => (s.x1 - s.x0) * (s.y1 - s.y0)), 1);
  const bigBox = (b: StrokeRect) =>
    b.x1 - b.x0 >= FRAME_MIN_W && b.y1 - b.y0 >= FRAME_MIN_H && b.y1 - b.y0 <= FRAME_MAX_H;
  for (const b of strokes) if (bigBox(b)) frames.push(b);
  for (const s of shapes) {
    if (swatchSet.has(s)) continue;
    const b = { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 };
    if (bigBox(b) && (b.x1 - b.x0) * (b.y1 - b.y0) < pageArea * 0.5) frames.push(b);
  }
  // drop duplicates / boxes sitting inside another box
  frames.sort((a, b) => a.y0 - b.y0 || (b.y1 - b.y0) - (a.y1 - a.y0));
  const rowBoxes: StrokeRect[] = [];
  for (const f of frames) {
    const dup = rowBoxes.some(
      (r) => f.x0 >= r.x0 - 2 && f.x1 <= r.x1 + 2 && f.y0 >= r.y0 - 2 && f.y1 <= r.y1 + 2
    );
    if (!dup) rowBoxes.push(f);
  }

  // 3) the drawings sitting on the swatches
  const glyphShapes = shapes.filter(
    (s) => !swatchSet.has(s) && s.x1 - s.x0 <= SHAPE_MAX && s.y1 - s.y0 <= SHAPE_MAX
  );
  const partsOf = new Map<Shape, Shape[]>();
  for (const g of glyphShapes) {
    const cx = (g.x0 + g.x1) / 2, cy = (g.y0 + g.y1) / 2;
    for (const s of swatches) {
      if (cx >= s.x0 && cx <= s.x1 && cy >= s.y0 && cy <= s.y1) {
        const list = partsOf.get(s) ?? [];
        list.push(g);
        partsOf.set(s, list);
        break;
      }
    }
  }

  const pix = page.toPixmap(mupdf.Matrix.scale(RENDER_SCALE, RENDER_SCALE), mupdf.ColorSpace.DeviceRGB, false);
  const clusterOf = (s: Shape): number => {
    const g = glyphOf(partsOf.get(s) ?? [], s);
    if (!g) return -1;
    for (let i = 0; i < clusters.length; i++) if (glyphsAlike(g, clusters[i])) return i;
    clusters.push(g);
    return clusters.length - 1;
  };

  // 4) swatches -> rows. With frames: a swatch belongs to the frame that
  // contains its centre. Without frames: rows are guessed from the gaps
  // between lines of swatches.
  const medH = median(swatches.map((s) => s.y1 - s.y0));
  const lineTol = Math.max(2, medH * 0.4);
  const linesOf = (list: Shape[]): Shape[][] => {
    const sorted = [...list].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1));
    const lines: Shape[][] = [];
    let ref = -Infinity;
    for (const s of sorted) {
      const yc = (s.y0 + s.y1) / 2;
      if (lines.length === 0 || yc - ref > lineTol) { lines.push([s]); ref = yc; }
      else lines[lines.length - 1].push(s);
    }
    for (const l of lines) l.sort((a, b) => a.x0 - b.x0);
    return lines;
  };

  let groups: Shape[][][] = []; // rows -> lines -> swatches
  if (rowBoxes.length >= 1) {
    const perBox: Shape[][] = rowBoxes.map(() => []);
    let outside = 0;
    for (const s of swatches) {
      const cx = (s.x0 + s.x1) / 2, cy = (s.y0 + s.y1) / 2;
      const i = rowBoxes.findIndex((b) => cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1);
      if (i >= 0) perBox[i].push(s); else outside += 1;
    }
    if (outside > 0) warnings.push(`page ${pageNo}: ${outside} swatch(es) outside any row box were ignored`);
    groups = perBox.filter((l) => l.length > 0).map((l) => linesOf(l));
  } else {
    const lines = linesOf(swatches);
    const centres = lines.map((l) => (l[0].y0 + l[0].y1) / 2);
    const gaps = centres.slice(1).map((c, i) => c - centres[i]);
    const distinct = [...new Set(gaps.map((g) => Math.round(g)))].sort((a, b) => a - b);
    let threshold = Infinity, bestRatio = 1.25;
    for (let i = 0; i + 1 < distinct.length; i++) {
      const ratio = distinct[i + 1] / Math.max(distinct[i], 1);
      if (ratio > bestRatio) { bestRatio = ratio; threshold = (distinct[i] + distinct[i + 1]) / 2; }
    }
    lines.forEach((l, i) => {
      if (i === 0 || gaps[i - 1] > threshold) groups.push([l]);
      else groups[groups.length - 1].push(l);
    });
    warnings.push(`page ${pageNo}: no row boxes found, rows were guessed from the spacing -- check the line numbers`);
  }

  const rows: ShapeRow[] = [];
  for (const lineList of groups) {
    const cells: ShapeCell[] = [];
    lineList.forEach((line, li) => {
      for (const s of line) {
        cells.push({
          hex: sampleColor(pix, { x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 }),
          cluster: clusterOf(s),
          page: pageNo,
          lineNo: li + 1,
        });
      }
    });
    rows.push({ page: pageNo, cells });
  }
  pix.destroy?.();
  return rows;
}

/** Label orders seen so far in the Mystery books. Every book starts 1-9, 0
 * and then uses letters in A-Z order, leaving out the look-alike ones; the
 * exact letters differ per book, so the admin page lets you choose or type
 * the one that matches the first row of the PDF. */
export const LABEL_ORDER_PRESETS: { label: string; value: string }[] = [
  { label: "1-9, 0, a-i, k m n p r s t u v w (e.g. Les Grands Classiques tome 2)", value: "1234567890abcdefghikmnprstuvw" },
  { label: "1-9, 0, a-f, h k m n p q r s t u v x y z (e.g. Très Grands Classiques tome 2)", value: "1234567890abcdefhkmnpqrstuvxyz" },
];
export const DEFAULT_LABEL_ORDER = LABEL_ORDER_PRESETS[0].value;

const CONFIDENT_MIN_COUNT = 6;   // a drawing must be seen this often ...
const CONFIDENT_MIN_SHARE = 0.9; // ... and almost always at the same position in its row

/** For each distinct drawing that is seen often and nearly always at the same
 * position, the label-order character of that position ("" for the others).
 * This is what catches a row that leaves a code out: its swatches keep their
 * drawing, so they get the right letter even though their position moved. */
function confidentNames(rows: ShapeRow[], clusterCount: number, letters: string[]): string[] {
  const votes: Map<string, number>[] = Array.from({ length: clusterCount }, () => new Map());
  const total = new Array<number>(clusterCount).fill(0);
  for (const row of rows) {
    row.cells.forEach((cell, idx) => {
      if (cell.cluster < 0) return;
      total[cell.cluster] += 1;
      const ch = idx < letters.length ? letters[idx] : "";
      votes[cell.cluster].set(ch, (votes[cell.cluster].get(ch) ?? 0) + 1);
    });
  }
  const out: string[] = new Array(clusterCount).fill("");
  for (let c = 0; c < clusterCount; c++) {
    let best = "", bestN = 0;
    for (const [ch, n] of votes[c]) if (ch !== "" && n > bestN) { best = ch; bestN = n; }
    if (best !== "" && total[c] >= CONFIDENT_MIN_COUNT && bestN >= total[c] * CONFIDENT_MIN_SHARE) out[c] = best;
  }
  return out;
}

function readTextlessBook(
  pages: { rows: ShapeRow[] }[],
  clusterCount: number,
  options: PdfExtractOptions,
  result: PdfExtractResult
) {
  const startRow = options.startRow ?? 1;
  const allRows = pages.flatMap((p) => p.rows);
  if (allRows.length === 0) return;

  const alphabet = (options.alphabet ?? "").trim() || DEFAULT_LABEL_ORDER;
  const letters = Array.from(alphabet);
  result.alphabetUsed = alphabet;
  result.warnings.push(
    `This PDF has no text, so the labels come from each swatch's position in its row and its drawing, using the label order ${alphabet}. ` +
      `If the order is wrong, choose or type the right one and read the PDF again.`
  );
  const byShape = confidentNames(allRows, clusterCount, letters);
  const overrides: string[] = [];

  // Label of every swatch: the label order's character for its position in
  // the row; beyond the end of the label order (the Greek letters, hearts and
  // other symbols) it is a placeholder S01, S02, ... -- the same drawing always
  // gets the same placeholder.
  const placeholderOf = new Map<number, string>();
  const placeholderInfo = new Map<string, { count: number; first: string }>();
  let nextPlaceholder = 0;
  let rowNo = startRow;
  for (const row of allRows) {
    result.rowsFound += 1;
    row.cells.forEach((cell, idx) => {
      let label: string;
      const shapeName = cell.cluster >= 0 ? byShape[cell.cluster] : "";
      if (shapeName !== "") {
        label = shapeName;
        if (idx < letters.length && letters[idx] !== shapeName) {
          overrides.push(`row ${rowNo}, swatch ${idx + 1} = "${shapeName}"`);
        }
      } else if (idx < letters.length) {
        label = letters[idx];
      } else if (cell.cluster >= 0) {
        let ph = placeholderOf.get(cell.cluster);
        if (!ph) {
          nextPlaceholder += 1;
          ph = `S${String(nextPlaceholder).padStart(2, "0")}`;
          placeholderOf.set(cell.cluster, ph);
        }
        const rec = placeholderInfo.get(ph) ?? { count: 0, first: `row ${rowNo}, swatch ${idx + 1}` };
        rec.count += 1;
        placeholderInfo.set(ph, rec);
        label = ph;
      } else {
        label = "?";
        result.warnings.push(`page ${cell.page}, row ${rowNo}, swatch ${idx + 1}: no symbol drawn on it -- added as "?"`);
      }
      result.entries.push({ line: String(rowNo), label, hex: cell.hex });
    });
    rowNo += 1;
  }

  if (overrides.length > 0) {
    result.warnings.push(
      `${overrides.length} swatch(es) got their letter from their drawing, not their position (the row in the book leaves a code out) -- worth a quick look: ` +
        overrides.slice(0, 20).join("; ") + (overrides.length > 20 ? `; ...and ${overrides.length - 20} more` : "")
    );
  }
  if (placeholderInfo.size > 0) {
    const list = [...placeholderInfo.entries()];
    result.warnings.push(
      `${list.length} symbol(s) beyond the letters could not be named from the picture and got a placeholder. ` +
        `The same symbol can get more than one placeholder (when it is drawn a little differently in different rows). ` +
        `Fix them with Find & Replace in the Excel file: ` +
        list.slice(0, 40).map(([ph, r]) => `${ph} (${r.count}x, first at ${r.first})`).join("; ") +
        (list.length > 40 ? `; ...and ${list.length - 40} more` : "")
    );
  }
}

export function extractBookFromPdf(
  mupdf: MupdfModule,
  data: ArrayBuffer,
  options: PdfExtractOptions = {}
): PdfExtractResult {
  const doc = mupdf.Document.openDocument(new Uint8Array(data), "application/pdf");
  const result: PdfExtractResult = { entries: [], warnings: [], pagesUsed: 0, rowsFound: 0 };

  const textlessPages: { rows: ShapeRow[] }[] = [];
  const clusters: Glyph[] = [];

  for (let p = 0; p < doc.countPages(); p++) {
    const page = doc.loadPage(p);

    // A page with no text at all (letters turned into drawings): read by shape.
    if (collectChars(page).length === 0) {
      const rows = readShapePage(mupdf, page, p + 1, clusters, result.warnings);
      if (rows.length > 0) {
        result.pagesUsed += 1;
        textlessPages.push({ rows });
      }
      page.destroy?.();
      continue;
    }

    const swatches = collectSwatches(mupdf, page);
    if (swatches.length < MIN_SWATCHES_PER_ROW) continue;

    // Group swatches into rows by their top edge.
    swatches.sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0);
    const rows: RawSwatch[][] = [];
    for (const s of swatches) {
      const last = rows[rows.length - 1];
      if (last && Math.abs(last[0].y0 - s.y0) <= ROW_TOLERANCE) last.push(s);
      else rows.push([s]);
    }
    const goodRows = rows.filter((r) => r.length >= MIN_SWATCHES_PER_ROW);
    if (goodRows.length === 0) continue;

    const chars = collectChars(page);
    const pix = page.toPixmap(mupdf.Matrix.scale(RENDER_SCALE, RENDER_SCALE), mupdf.ColorSpace.DeviceRGB, false);
    result.pagesUsed += 1;

    for (const row of goodRows) {
      row.sort((a, b) => a.x0 - b.x0);
      const top = Math.min(...row.map((s) => s.y0)), bottom = Math.max(...row.map((s) => s.y1));
      const firstX = row[0].x0;
      const inBand = chars.filter((ch) => ch.y >= top - 3 && ch.y <= bottom + 3);

      // Line number: digits printed left of the first swatch.
      const numChars = inBand.filter((ch) => ch.x < firstX - 1).sort((a, b) => a.x - b.x);
      const lineNo = numChars.map((ch) => ch.c).join("").trim();
      if (!/^\d+$/.test(lineNo)) {
        result.warnings.push(
          `page ${p + 1}: a row of ${row.length} swatches at height ${Math.round(top)} has no readable line number (found "${lineNo}") -- skipped`
        );
        continue;
      }
      result.rowsFound += 1;

      for (const s of row) {
        const label = inBand
          .filter((ch) => ch.x >= s.x0 - 1 && ch.x <= s.x1 + 1)
          .sort((a, b) => a.x - b.x)
          .map((ch) => ch.c)
          .join("")
          .trim();
        if (label === "") {
          result.warnings.push(
            `page ${p + 1}, line ${lineNo}: a swatch has no text label (maybe a picture symbol) -- added as "?", fix it in the Excel`
          );
        }
        result.entries.push({ line: lineNo, label: label === "" ? "?" : label, hex: sampleColor(pix, s) });
      }
    }
    pix.destroy?.();
    page.destroy?.();
  }

  if (textlessPages.length > 0) readTextlessBook(textlessPages, clusters.length, options, result);
  doc.destroy?.();
  return result;
}

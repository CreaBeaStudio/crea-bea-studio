// Reads a Mystery book Excel file (.xlsx, e.g. All_Matches.xlsx) IN THE
// BROWSER and turns every sheet into a book: [{ line, label, hex }, ...]
// -- the same thing xlsx_to_book_json.py produces, so you no longer need
// that script. Used by the admin page (MysteryDecoderAdmin.tsx).
//
// The swatch colors are the tricky part: they are cell FILL colors, which
// a normal spreadsheet reader doesn't hand over. So this reads the .xlsx
// file directly (an .xlsx is a zip of XML files) and resolves each fill
// the same careful way the Python converter ended up doing:
//   - direct RGB fills                      -> used as-is
//   - "indexed" fills (Excel's legacy palette) -> looked up in THIS
//     workbook's own custom palette if it has one (styles.xml), else
//     Excel's default palette. (The bug that made Princess Vol 1 come out
//     with wrong colors was using the default palette for a file that
//     has its own -- handled here.)
//   - theme-color fills -> NOT resolved; the row is skipped and listed
//     in the warnings, never silently dropped or guessed.
//
// Expected sheet layout (first rows contain a header row):
//   - a "Line" column + a "Label" column, OR a single "Original code"
//     column holding both, like "5-7" (line 5, label 7), split at the
//     FIRST dash, spaces around the dash ignored ("2 -x" == "2-x");
//   - a column whose header contains "swatch" (e.g. "Original swatch")
//     whose cells are filled with the book's original color.
// Other columns are ignored. Rows with no swatch color and text that
// doesn't look like a code (footers, legal text) are skipped quietly;
// rows that look like data but can't be used (bad line number, no color,
// unsupported color type) are skipped WITH a warning naming the row.
//
// Save as lib/xlsxBookParser.ts (crea-bea-studio). Needs: npm install jszip

import JSZip from "jszip";

export interface BookEntry {
  line: string;
  label: string;
  hex: string; // "#RRGGBB"
}

export interface ParsedSheet {
  sheetName: string;
  slug: string;
  title: string;
  entries: BookEntry[];
  warnings: string[];
  headersFound: string[];
  layout: "line-label" | "combined-code" | "unrecognized";
}

// Excel's default indexed palette (indexes 0-63).
const DEFAULT_INDEXED: string[] = [
  "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
  "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
  "800000", "008000", "000080", "808000", "800080", "008080", "C0C0C0", "808080",
  "9999FF", "993366", "FFFFCC", "CCFFFF", "660066", "FF8080", "0066CC", "CCCCFF",
  "000080", "FF00FF", "FFFF00", "00FFFF", "800080", "800000", "008080", "0000FF",
  "00CCFF", "CCFFFF", "CCFFCC", "FFFF99", "99CCFF", "FF99CC", "CC99FF", "FFCC99",
  "3366FF", "33CCCC", "99CC00", "FFCC00", "FF9900", "FF6600", "666699", "969696",
  "003366", "339966", "003300", "333300", "993300", "993366", "333399", "333333",
];

// ---------- small XML helpers (only look at direct children, by local name) ----------

function parseXml(text: string): Element {
  return new DOMParser().parseFromString(text, "application/xml").documentElement;
}

function localName(n: Node): string {
  const el = n as Element;
  return el.localName ?? el.nodeName.replace(/^.*:/, "");
}

function kids(el: Element, name?: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < el.childNodes.length; i++) {
    const n = el.childNodes[i];
    if (n.nodeType === 1 && (name === undefined || localName(n) === name)) out.push(n as Element);
  }
  return out;
}

function firstKid(el: Element, name: string): Element | null {
  return kids(el, name)[0] ?? null;
}

// Text of a shared-string item: <t> and <r><t> parts, ignoring phonetic <rPh>.
function stringItemText(si: Element): string {
  let s = "";
  for (const k of kids(si)) {
    const n = localName(k);
    if (n === "t") s += k.textContent ?? "";
    else if (n === "r") for (const t of kids(k, "t")) s += t.textContent ?? "";
  }
  return s;
}

function colLettersToIndex(letters: string): number {
  let n = 0;
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

// ---------- workbook pieces ----------

interface FillInfo {
  hex: string | null; // "RRGGBB" when the cell has a usable solid fill
  problem: string | null; // set when there IS a fill we can't resolve
}

const NO_FILL: FillInfo = { hex: null, problem: null };

function lastSix(rgb: string): string {
  return rgb.slice(-6).toUpperCase();
}

function readStyles(xml: string): (styleIdx: number) => FillInfo {
  const root = parseXml(xml);

  // This workbook's own indexed palette, if it defines one.
  let palette = DEFAULT_INDEXED;
  const colors = firstKid(root, "colors");
  const indexed = colors ? firstKid(colors, "indexedColors") : null;
  if (indexed) {
    const custom = kids(indexed, "rgbColor").map((c) => lastSix(c.getAttribute("rgb") ?? "000000"));
    if (custom.length > 0) palette = custom;
  }

  const fillsEl = firstKid(root, "fills");
  const fills: FillInfo[] = (fillsEl ? kids(fillsEl, "fill") : []).map((fill) => {
    const pf = firstKid(fill, "patternFill");
    if (!pf || pf.getAttribute("patternType") !== "solid") return NO_FILL;
    const fg = firstKid(pf, "fgColor");
    // A solid fill with no color stored is black (that is how Excel shows it).
    if (!fg) return { hex: "000000", problem: null };
    const rgb = fg.getAttribute("rgb");
    if (rgb) return { hex: lastSix(rgb), problem: null };
    const idx = fg.getAttribute("indexed");
    if (idx !== null) {
      const i = parseInt(idx, 10);
      if (i >= 0 && i < palette.length) return { hex: palette[i], problem: null };
      return { hex: null, problem: `system color (indexed ${idx})` };
    }
    if (fg.getAttribute("theme") !== null) {
      return { hex: null, problem: "theme color (not supported)" };
    }
    return { hex: null, problem: "automatic color" };
  });

  const xfsEl = firstKid(root, "cellXfs");
  const xfFill: FillInfo[] = (xfsEl ? kids(xfsEl, "xf") : []).map((xf) => {
    const id = parseInt(xf.getAttribute("fillId") ?? "0", 10);
    return fills[id] ?? NO_FILL;
  });

  return (styleIdx: number) => xfFill[styleIdx] ?? NO_FILL;
}

function readSharedStrings(xml: string | null): string[] {
  if (!xml) return [];
  return kids(parseXml(xml), "si").map(stringItemText);
}

interface CellData {
  text: string;
  style: number;
}

/** rows[rowNumber] = { colIndex: cell } */
function readSheetCells(xml: string, sharedStrings: string[]): Map<number, Map<number, CellData>> {
  const root = parseXml(xml);
  const sheetData = firstKid(root, "sheetData");
  const rows = new Map<number, Map<number, CellData>>();
  if (!sheetData) return rows;

  let autoRow = 0;
  for (const row of kids(sheetData, "row")) {
    autoRow += 1;
    const rowNum = parseInt(row.getAttribute("r") ?? String(autoRow), 10);
    autoRow = rowNum;
    const cells = new Map<number, CellData>();
    let autoCol = -1;
    for (const c of kids(row, "c")) {
      const ref = c.getAttribute("r");
      let col = autoCol + 1;
      if (ref) {
        const m = /^([A-Za-z]+)/.exec(ref);
        if (m) col = colLettersToIndex(m[1]);
      }
      autoCol = col;
      const type = c.getAttribute("t");
      const v = firstKid(c, "v");
      let text = "";
      if (type === "s") {
        text = sharedStrings[parseInt(v?.textContent ?? "-1", 10)] ?? "";
      } else if (type === "inlineStr") {
        const is = firstKid(c, "is");
        text = is ? stringItemText(is) : "";
      } else {
        text = v?.textContent ?? "";
      }
      cells.set(col, { text, style: parseInt(c.getAttribute("s") ?? "0", 10) });
    }
    rows.set(rowNum, cells);
  }
  return rows;
}

// ---------- names ----------

export function slugFromSheetName(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function titleFromSheetName(name: string): string {
  return name
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/([A-Za-z])(\d+)$/, "$1 $2")
    .split(" ")
    .map((w) => (w.toLowerCase() === "vs" ? "vs" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

// ---------- one sheet -> one book ----------

function parseSheet(
  sheetName: string,
  rows: Map<number, Map<number, CellData>>,
  fillFor: (styleIdx: number) => FillInfo
): ParsedSheet {
  const result: ParsedSheet = {
    sheetName,
    slug: slugFromSheetName(sheetName),
    title: titleFromSheetName(sheetName),
    entries: [],
    warnings: [],
    headersFound: [],
    layout: "unrecognized",
  };

  const rowNums = Array.from(rows.keys()).sort((a, b) => a - b);

  // Header row = the first of the first 10 rows that has a recognizable header.
  let headerRow = -1;
  let lineCol = -1, labelCol = -1, codeCol = -1, swatchCol = -1;
  for (const rn of rowNums.slice(0, 10)) {
    const cells = rows.get(rn)!;
    let l = -1, lb = -1, cd = -1, sw = -1, swOriginal = -1;
    for (const [ci, cell] of cells) {
      const h = cell.text.trim().toLowerCase();
      if (!h) continue;
      if (h.includes("swatch")) {
        // Matches files have MANY swatch columns (one per marker set); the
        // book's own colors are in the one headed "Original swatch".
        if (h.startsWith("original")) swOriginal = ci;
        else if (sw < 0 || ci < sw) sw = ci;
      }
      else if (h === "line") l = ci;
      else if (h === "label") lb = ci;
      else if (h === "original code" || h === "code" || h === "original") cd = ci;
    }
    if (swOriginal >= 0) sw = swOriginal;
    if (sw >= 0 && ((l >= 0 && lb >= 0) || cd >= 0)) {
      headerRow = rn; lineCol = l; labelCol = lb; codeCol = cd; swatchCol = sw;
      break;
    }
  }

  if (headerRow < 0) {
    const first = rows.get(rowNums[0]);
    result.headersFound = first ? Array.from(first.values()).map((c) => c.text.trim()).filter(Boolean) : [];
    result.warnings.push(
      'No header row found. The sheet needs a "Line" + "Label" column (or one "Original code" column) and a column with "swatch" in its name.'
    );
    return result;
  }

  result.headersFound = Array.from(rows.get(headerRow)!.values()).map((c) => c.text.trim()).filter(Boolean);
  const useLineLabel = lineCol >= 0 && labelCol >= 0;
  result.layout = useLineLabel ? "line-label" : "combined-code";

  for (const rn of rowNums) {
    if (rn <= headerRow) continue;
    const cells = rows.get(rn)!;
    const swatchCell = cells.get(swatchCol);
    const fill = swatchCell ? fillFor(swatchCell.style) : NO_FILL;

    let line: string;
    let label: string;
    let codeText: string;
    if (useLineLabel) {
      line = (cells.get(lineCol)?.text ?? "").trim().replace(/\.0+$/, "");
      label = (cells.get(labelCol)?.text ?? "").trim();
      codeText = `${line}-${label}`;
    } else {
      codeText = (cells.get(codeCol)?.text ?? "").trim();
      const m = /^(\d*)\s*-\s*(.+)$/.exec(codeText);
      line = m ? m[1] : "";
      label = m ? m[2].trim() : "";
    }

    const looksLikeCode = useLineLabel ? line !== "" || label !== "" : /^\d*\s*-/.test(codeText);

    if (fill.problem) {
      if (looksLikeCode || codeText !== "") {
        result.warnings.push(`row ${rn}: '${codeText}' skipped -- swatch has a ${fill.problem}`);
      }
      continue;
    }
    if (!fill.hex) {
      // No swatch color: footer/legal text is skipped quietly; something that
      // looks like a real code is reported.
      if (looksLikeCode) result.warnings.push(`row ${rn}: '${codeText}' skipped -- swatch cell has no fill color`);
      continue;
    }
    if (!/^\d+$/.test(line)) {
      result.warnings.push(
        `row ${rn}: '${codeText}' skipped -- line number is missing or not a number (check this row in your Excel file)`
      );
      continue;
    }
    if (label === "") {
      result.warnings.push(`row ${rn}: '${codeText}' skipped -- label is empty`);
      continue;
    }
    result.entries.push({ line, label, hex: `#${fill.hex}` });
  }

  return result;
}

// ---------- whole workbook ----------

export async function parseBooksFromXlsx(data: ArrayBuffer): Promise<ParsedSheet[]> {
  const zip = await JSZip.loadAsync(data);

  const read = async (path: string): Promise<string | null> => {
    const f = zip.file(path);
    return f ? f.async("string") : null;
  };

  const workbookXml = await read("xl/workbook.xml");
  const relsXml = await read("xl/_rels/workbook.xml.rels");
  const stylesXml = await read("xl/styles.xml");
  if (!workbookXml || !relsXml || !stylesXml) {
    throw new Error("This doesn't look like an .xlsx Excel file.");
  }

  const fillFor = readStyles(stylesXml);
  const sharedStrings = readSharedStrings(await read("xl/sharedStrings.xml"));

  const relTargets = new Map<string, string>();
  for (const rel of kids(parseXml(relsXml), "Relationship")) {
    const id = rel.getAttribute("Id");
    const target = rel.getAttribute("Target");
    if (id && target) relTargets.set(id, target);
  }

  const sheetsEl = firstKid(parseXml(workbookXml), "sheets");
  const out: ParsedSheet[] = [];
  for (const sheet of sheetsEl ? kids(sheetsEl, "sheet") : []) {
    const name = sheet.getAttribute("name") ?? "Sheet";
    const rid = sheet.getAttribute("r:id") ?? sheet.getAttributeNS?.("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ?? "";
    const target = relTargets.get(rid);
    if (!target) continue;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const sheetXml = await read(path);
    if (!sheetXml) continue;
    const rows = readSheetCells(sheetXml, sharedStrings);
    out.push(parseSheet(name, rows, fillFor));
  }
  return out;
}

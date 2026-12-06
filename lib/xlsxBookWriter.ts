// Writes a book as an .xlsx Excel file IN THE BROWSER, in the same layout as
// your Matches files' first two columns:
//     Original code | Original swatch
//     1-1           | (cell filled with the color)
// so you can open it in Excel/Numbers, fix labels or colors by hand, and
// upload it again on the admin page (xlsxBookParser.ts reads this layout).
//
// An .xlsx is a zip of small XML files; this writes the minimum needed, with
// one cell style (fill) per distinct color. Needs: npm install jszip
//
// Save as lib/xlsxBookWriter.ts (crea-bea-studio).

import JSZip from "jszip";
import type { BookEntry } from "./xlsxBookParser";

function xmlEscape(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c] as string));
}

// XML 1.0 cannot contain most control characters; drop them rather than
// producing a file Excel refuses to open.
function cleanText(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
}

function safeSheetName(name: string): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31);
  return cleaned || "Matches";
}

export async function buildBookXlsx(entries: BookEntry[], sheetName = "Matches"): Promise<Blob> {
  // Distinct colors -> fill ids (0 and 1 are Excel's required defaults).
  const colorIndex = new Map<string, number>();
  for (const e of entries) {
    const hex = e.hex.replace("#", "").toUpperCase();
    if (!colorIndex.has(hex)) colorIndex.set(hex, colorIndex.size);
  }
  const colors = Array.from(colorIndex.keys());

  const fillsXml =
    `<fills count="${colors.length + 2}">` +
    `<fill><patternFill patternType="none"/></fill>` +
    `<fill><patternFill patternType="gray125"/></fill>` +
    colors.map((h) => `<fill><patternFill patternType="solid"><fgColor rgb="FF${h}"/><bgColor indexed="64"/></patternFill></fill>`).join("") +
    `</fills>`;

  // cellXfs: style 0 = default; style 1+i = fill of color i.
  const xfsXml =
    `<cellXfs count="${colors.length + 1}">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    colors.map((_, i) => `<xf numFmtId="0" fontId="0" fillId="${i + 2}" borderId="0" xfId="0" applyFill="1"/>`).join("") +
    `</cellXfs>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts>` +
    fillsXml +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    xfsXml +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
    `</styleSheet>`;

  const rows: string[] = [];
  rows.push(
    `<row r="1"><c r="A1" t="inlineStr"><is><t>Original code</t></is></c>` +
      `<c r="B1" t="inlineStr"><is><t>Original swatch</t></is></c></row>`
  );
  entries.forEach((e, i) => {
    const r = i + 2;
    const hex = e.hex.replace("#", "").toUpperCase();
    const style = (colorIndex.get(hex) ?? 0) + 1;
    const code = cleanText(`${e.line}-${e.label}`);
    rows.push(
      `<row r="${r}"><c r="A${r}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(code)}</t></is></c>` +
        `<c r="B${r}" s="${style}"/></row>`
    );
  });

  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<cols><col min="1" max="1" width="16" customWidth="1"/><col min="2" max="2" width="16" customWidth="1"/></cols>` +
    `<sheetData>${rows.join("")}</sheetData></worksheet>`;

  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      `</Types>`
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`
  );
  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${xmlEscape(safeSheetName(sheetName))}" sheetId="1" r:id="rId1"/></sheets></workbook>`
  );
  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `</Relationships>`
  );
  zip.file("xl/styles.xml", stylesXml);
  zip.file("xl/worksheets/sheet1.xml", sheetXml);

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

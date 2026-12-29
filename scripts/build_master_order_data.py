#!/usr/bin/env python3
"""
[crea-bea-studio]  scripts/build_master_order_data.py   (version 2, 2026-12-20)

Turns the master order Excel (sheet "Swatch Card") into lib/masterOrderData.ts.

Usage (run from the crea-bea-studio repo root):
    python3 scripts/build_master_order_data.py ~/Downloads/Combined_Swatch_Card_v5.xlsx

Optional:
    --sheet "Swatch Card"     sheet to read (default: "Swatch Card", else the first sheet with the right columns)
    --out lib/masterOrderData.ts
    --lib lib                 folder with guangna.ts + languo.ts: every code is checked against them

What it needs in the sheet (header names, any column order):
    Code      as written in the sheet: Guangna Brush/Metallic = 605, Guangna High Gloss = F01,
              Languo = BR-702. Glitter codes without the trailing G (SG-420) are fine.
    Brand     Guangna or Languo
    Variety   Brush, High Gloss, Metallic, Paint, Gel, Plus or Glitter
    Family    position label, e.g. W1, E254, G293. Only the first LETTER is used (W/E/P/R/O/Y/G/B/V).
              Metallic and glitter rows are grouped by Brand + Variety, so their Family cell may be empty.

THE ORDER OF THE ROWS in the sheet is the master order. Inside each group the order of the rows is kept.
The colour families come first, in this order: W E P R O Y G B V. Then, per brand, the pens that are NOT
in colour order: MG = Guangna Metallic, ML = Languo Metallic, LG = Languo Glitter.
"""
import argparse
import datetime
import os
import re
import sys

import openpyxl

FAMILIES = [
    ("W", "White / Grey / Black", True),
    ("E", "Brown / Earth", True),
    ("P", "Pink", True),
    ("R", "Red", True),
    ("O", "Orange", True),
    ("Y", "Yellow", True),
    ("G", "Green", True),
    ("B", "Blue", True),
    ("V", "Purple / Violet", True),
    # not in colour order: shown at the end, per brand
    ("MG", "Guangna Metallic", False),
    ("ML", "Languo Metallic", False),
    ("LG", "Languo Glitter", False),
]
COLOR_LETTERS = {k for k, _, c in FAMILIES if c}


def app_code(brand, variety, code):
    """Sheet code -> app code (GN-605, HG-F01, BR-702, SG-420G)."""
    code = str(code).strip().upper()
    if code.endswith(".0"):
        code = code[:-2]
    if brand == "Guangna":
        if variety == "High Gloss":
            return "HG-" + code
        return "GN-" + code
    if variety == "Glitter":
        m = re.fullmatch(r"SG-(\d{3})", code)
        if m and 420 <= int(m.group(1)) <= 467:
            return code + "G"  # the app stores the 48 acrylic glitter codes as SG-420G .. SG-467G
    return code


def group_of(brand, variety, family_label):
    if variety == "Metallic":
        return "MG" if brand == "Guangna" else "ML"
    if variety == "Glitter":
        return "LG"
    letter = str(family_label or "").strip()[:1].upper()
    if letter not in COLOR_LETTERS:
        sys.exit("Row without a valid colour family label (%r) for %s %s" % (family_label, brand, variety))
    return letter


def find_table(wb, sheet_name):
    names = [sheet_name] if sheet_name in wb.sheetnames else wb.sheetnames
    for name in names:
        ws = wb[name]
        for r in range(1, 6):
            header = [str(c.value).strip().lower() if c.value is not None else "" for c in ws[r]]
            if all(h in header for h in ("code", "brand", "variety", "family")):
                return ws, r, {h: header.index(h) for h in ("code", "brand", "variety", "family")}
    sys.exit("Could not find a sheet with the columns Code, Brand, Variety and Family.")


def known_codes(lib_dir):
    gn = open(os.path.join(lib_dir, "guangna.ts"), encoding="utf-8").read()
    ln = open(os.path.join(lib_dir, "languo.ts"), encoding="utf-8").read()
    gn_codes = set(re.findall(r'"((?:GN-\d{3})|(?:HG-[A-Z]\d{2}))"\s*:\s*\[', gn))
    ln_codes = set(re.findall(r'"([A-Z]{2}-[0-9A-Za-z-]+)"\s*:\s*\[', ln))
    return gn_codes | ln_codes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("--sheet", default="Swatch Card")
    ap.add_argument("--out", default="lib/masterOrderData.ts")
    ap.add_argument("--lib", default=None)
    a = ap.parse_args()

    wb = openpyxl.load_workbook(a.xlsx, data_only=True)
    ws, hdr_row, col = find_table(wb, a.sheet)

    order = {k: [] for k, _, _ in FAMILIES}
    seen = {}
    for r in ws.iter_rows(min_row=hdr_row + 1, values_only=True):
        code, brand, variety, fam = r[col["code"]], r[col["brand"]], r[col["variety"]], r[col["family"]]
        if not code or not brand or not variety:
            continue
        key = group_of(str(brand).strip(), str(variety).strip(), fam)
        code = app_code(str(brand).strip(), str(variety).strip(), code)
        if code in seen:
            sys.exit("Duplicate pen code %s (groups %s and %s). Every pen may appear only once." % (code, seen[code], key))
        seen[code] = key
        order[key].append(code)

    total = sum(len(v) for v in order.values())
    if a.lib:
        known = known_codes(a.lib)
        missing = [c for c in seen if c not in known]
        if missing:
            print("WARNING: %d codes have no colour data in %s: %s%s" % (
                len(missing), a.lib, ", ".join(missing[:30]), " ..." if len(missing) > 30 else ""))
        else:
            print("All codes found in guangna.ts / languo.ts.")

    lines = [
        "// GENERATED FILE - do not edit by hand.",
        "// Built by scripts/build_master_order_data.py from %s." % os.path.basename(a.xlsx),
        "// To change the master order: edit the Excel, then run the script again.",
        "//",
        "// Each group lists its pens in master order. A pen's place is its index in the list:",
        "// card = floor(index / 12) + 1, slot = index % 12 + 1. Codes are app codes",
        "// (GN-xxx = Guangna Brush/Metallic, HG-xxx = Guangna High Gloss, XX-nnn = Languo).",
        "//",
        "// The first nine groups (W..V) are in colour order. The last three (MG, ML, LG) are Metallic and",
        "// Glitter pens, shown at the end per brand. They are NOT in colour order (colorOrder: false).",
        "",
        'export const MASTER_ORDER_VERSION = "%s";' % datetime.date.today().isoformat(),
        "",
        "export type MasterFamilyKey = " + " | ".join('"%s"' % k for k, _, _ in FAMILIES) + ";",
        "",
        "export const MASTER_FAMILIES: { key: MasterFamilyKey; label: string; colorOrder: boolean }[] = [",
    ]
    lines += ['  { key: "%s", label: "%s", colorOrder: %s },' % (k, lbl, "true" if c else "false") for k, lbl, c in FAMILIES]
    lines += ["];", "", "export const MASTER_ORDER: Record<MasterFamilyKey, string[]> = {"]
    for k, _, _ in FAMILIES:
        lines.append("  %s: [" % k)
        codes = order[k]
        for i in range(0, len(codes), 12):  # one line per card of 12
            lines.append("    " + ", ".join('"%s"' % c for c in codes[i:i + 12]) + ",")
        lines.append("  ],")
    lines += ["};", ""]
    out_dir = os.path.dirname(os.path.abspath(a.out))
    os.makedirs(out_dir, exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))
    print("Wrote %s: %d pens  %s" % (a.out, total, "  ".join("%s=%d" % (k, len(order[k])) for k, _, _ in FAMILIES)))


if __name__ == "__main__":
    main()

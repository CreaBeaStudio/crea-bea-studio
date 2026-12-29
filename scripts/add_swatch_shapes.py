# [crea-bea-studio]  Run from the repo root: python3 scripts/add_swatch_shapes.py
# Adds the swatch shape option to lib/swatchDocument.ts (paid PDF).
import sys
p = "lib/swatchDocument.ts"
s = open(p, encoding="utf-8").read()
if "drawSwatchShape" in s:
    sys.exit("Shapes are already added. Nothing changed.")
changes = [
    ('import { printLabel } from "@/lib/swatchPdf";',
     'import { printLabel } from "@/lib/swatchPdf";\nimport { drawSwatchShape, type SwatchShape } from "@/lib/swatchShapes";'),
    ('  title?: string; // shown at the top of the reference overview\n',
     '  title?: string; // shown at the top of the reference overview\n  shape?: SwatchShape; // swatch shape, default "rectangle"\n'),
    ('holePos: HeaderHolePos, newPage: () => void) {\n  // fill',
     'holePos: HeaderHolePos, newPage: () => void, shape: SwatchShape) {\n  // fill'),
    ('      doc.rect(cx, cy, swW, swH);\n', '      drawSwatchShape(doc, shape, cx, cy, swW, swH);\n'),
    ('drawCards(doc, cardsFromGroups(usable), holePos, newPage);',
     'drawCards(doc, cardsFromGroups(usable), holePos, newPage, options.shape ?? "rectangle");'),
]
for old, new in changes:
    if s.count(old) != 1:
        sys.exit("Could not find the expected line, nothing changed: " + old.strip())
    s = s.replace(old, new)
open(p, "w", encoding="utf-8").write(s)
print("Shapes added to", p)

# [crea-bea-studio]  Run from the repo root: python3 scripts/add_shape_texts.py
import json
p = "messages/en.json"
with open(p, encoding="utf-8") as f:
    data = json.load(f)
data["swatchSets"].update({
    "shapeLabel": "Swatch shape (full set)",
    "shapeNote": "The free download always uses rectangles.",
    "shapes": {"rectangle": "Rectangle", "heart": "Heart", "star": "Star", "cloud": "Cloud",
               "flower": "Flower", "butterfly": "Butterfly", "cat": "Cat"},
})
with open(p, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("Texts added to", p)

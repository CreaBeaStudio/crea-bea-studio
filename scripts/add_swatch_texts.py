# [crea-bea-studio]  Run from the repo root: python3 scripts/add_swatch_texts.py
import json
p = "messages/en.json"
with open(p, encoding="utf-8") as f:
    data = json.load(f)
data["swatchSets"].update({
    "reset": "Reset",
    "codesLabel": "Add single pens by code",
    "codesAdd": "Add",
    "codesUnknown": "Not recognised: {codes}",
    "previewNote": "The free download has printing instructions and up to {limit} colors on continuous cards. The full set has cards per color family and a reference overview.",
})
data["swatchCustom"]["emptySelection"] = "Nothing here yet. Go back and pick sets or add codes."
with open(p, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("Texts added to", p)

#!/usr/bin/env python3
"""
[crea-bea-studio]  scripts/merge_messages_block.py

Adds (or replaces) one or more TOP-LEVEL blocks in a locale file, e.g. the new
"swatchSets" block, so you never have to paste JSON by hand.

Run from the crea-bea-studio repo root:
    python3 scripts/merge_messages_block.py en swatch_sets_messages.en.json

Arguments: <locale code: en, de, nl, es, fr, it> <fragment file>.
The locale file is messages/<locale>.json. A backup is saved as
messages/<locale>.json.bak-before-merge. Check the result afterwards with
`git diff messages/<locale>.json` -- only the new block should show.
"""
import json
import os
import re
import shutil
import sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
locale, fragment_path = sys.argv[1], sys.argv[2]
path = os.path.join("messages", locale + ".json")
if not os.path.exists(path):
    sys.exit("Not found: %s  (run this from the crea-bea-studio repo root)" % path)

raw = open(path, encoding="utf-8").read()
data = json.loads(raw)
fragment = json.load(open(fragment_path, encoding="utf-8"))
if not isinstance(fragment, dict) or not fragment:
    sys.exit("The fragment file must be a JSON object with at least one top-level key.")

m = re.search(r'^( +)"', raw, re.M)  # keep the file's own indentation
indent = len(m.group(1)) if m else 2

shutil.copyfile(path, path + ".bak-before-merge")
for key, value in fragment.items():
    replaced = key in data
    data[key] = value
    print("%s block \"%s\" in %s" % ("Replaced" if replaced else "Added", key, path))
with open(path, "w", encoding="utf-8") as fh:
    fh.write(json.dumps(data, ensure_ascii=False, indent=indent) + ("\n" if raw.endswith("\n") else ""))
print("Backup: %s.bak-before-merge" % path)

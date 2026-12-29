#!/usr/bin/env python3
"""
[crea-bea-studio]  scripts/fix_languo_sets.py

Two small data fixes in lib/languoSets.ts, found when the sets were cross-checked
(2026-12-24):

  1. "Gel 234 Set": was all gel pens EXCEPT ZS-801..809 (it contained GH-161..169).
     It should be all gel pens EXCEPT GH-161..169, so it contains ZS-801..809.
     (Same rule as the sheet's "234 Set" column: 243 gel pens minus the 9 GH pens.)
  2. "Gel 72 Set": has JY-142, a code that does not exist. The gel pens are JY-141 and
     JY-143, so JY-142 becomes JY-143.

Run from the crea-bea-studio repo root:
    python3 scripts/fix_languo_sets.py

Safe to run twice (it says so and does nothing). A backup is saved as
lib/languoSets.ts.bak-before-fix. If the file doesn't look as expected it stops
WITHOUT changing anything.
"""
import os
import re
import shutil
import sys

PATH = os.path.join("lib", "languoSets.ts")
if not os.path.exists(PATH):
    sys.exit("Not found: %s  (run this from the crea-bea-studio repo root)" % PATH)
src = open(PATH, encoding="utf-8").read()


def block(name):
    """(start, end) of the '"<name>": { ... }' block."""
    m = re.search(r'"%s":\s*\{' % re.escape(name), src)
    if not m:
        sys.exit('Could not find the set "%s". Nothing was changed.' % name)
    depth, i = 0, m.end() - 1
    while True:
        if src[i] == "{":
            depth += 1
        elif src[i] == "}":
            depth -= 1
            if depth == 0:
                return m.start(), i + 1
        i += 1


changed = []

# 1. Gel 234 Set
s, e = block("Gel 234 Set")
b = src[s:e]
has_zs = '"ZS-801"' in b
has_gh = '"GH-161"' in b
if has_gh and not has_zs:
    b = re.sub(r'\n\s*"GH-16\d",?', "", b)
    zs = ",\n".join('      "ZS-80%d"' % n for n in range(1, 10))
    if '"ZG-269"\n' not in b:
        sys.exit('"Gel 234 Set" does not end with "ZG-269" as expected. Nothing was changed.')
    b = b.replace('"ZG-269"\n', '"ZG-269",\n' + zs + "\n", 1)
    src = src[:s] + b + src[e:]
    changed.append("Gel 234 Set: removed GH-161..169, added ZS-801..809")

# 2. Gel 72 Set
s, e = block("Gel 72 Set")
b = src[s:e]
if '"JY-142"' in b:
    b = b.replace('"JY-142"', '"JY-143"')
    src = src[:s] + b + src[e:]
    changed.append("Gel 72 Set: JY-142 -> JY-143")

if not changed:
    sys.exit("Already fixed - nothing to do.")
shutil.copyfile(PATH, PATH + ".bak-before-fix")
open(PATH, "w", encoding="utf-8").write(src)
for c in changed:
    print(c)
print("Saved %s (backup: %s.bak-before-fix)" % (PATH, PATH))

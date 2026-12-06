// One-time setup for reading PDFs on the Mystery Decoder admin page.
// Copies the three MuPDF files from node_modules into public/mupdf/.
// Run once after `npm install --save-dev mupdf`:
//     node scripts/copy-mupdf.mjs
// (Also run it again after a fresh clone or if you ever upgrade mupdf.)
// Save as scripts/copy-mupdf.mjs (crea-bea-studio).

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const from = join("node_modules", "mupdf", "dist");
const to = join("public", "mupdf");
const files = ["mupdf.js", "mupdf-wasm.js", "mupdf-wasm.wasm"];

if (!existsSync(from)) {
  console.error("Could not find node_modules/mupdf/dist -- run: npm install --save-dev mupdf");
  process.exit(1);
}
mkdirSync(to, { recursive: true });
for (const f of files) {
  copyFileSync(join(from, f), join(to, f));
  console.log("copied", f);
}
console.log("Done. Now make sure .gitignore contains the line: public/mupdf");

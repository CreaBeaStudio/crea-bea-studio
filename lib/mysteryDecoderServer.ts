// Save this file as lib/mysteryDecoderServer.ts  (NEW file)
//
// [crea-bea-studio]
//
// SERVER ONLY: builds the full Custom Mystery Decoder PDF for the order
// email. Never import this from a "use client" file.
//
// The marker matching is the same as in
// app/[locale]/mystery-decoder-download/page.tsx. If you change it there,
// change it here too, or the email and the download will differ.

import { readFile } from "fs/promises";
import path from "path";
import { GUANGNA_SETS } from "@/lib/guangna";
import { LANGUO_SETS } from "@/lib/languoSets";
import { buildCombinedPool, matchBook, type BookData } from "@/lib/mysteryDecoderMatch";
import { buildFullDoc } from "@/lib/mysteryDecoderPdf";
import { setFontLoader } from "@/lib/mysteryDecoderFonts";
import { parseExtraCodesText } from "@/lib/mysteryDecoderExtraCodes";
import type { MysteryDecoderSelectionJson } from "@/lib/mysteryOrder";

const EXTRA_GUANGNA_KEY = "__extra_guangna__";
const EXTRA_LANGUO_KEY = "__extra_languo__";

setFontLoader(async (file) => {
  const data = await readFile(path.join(process.cwd(), "public", "fonts", file));
  return new Uint8Array(data).buffer;
});

async function readBook(slug: string): Promise<BookData> {
  if (!/^[A-Za-z0-9_-]+$/.test(slug)) throw new Error(`Invalid book name: ${slug}`);
  const file = path.join(process.cwd(), "public", "mystery-decoder", `${slug}.json`);
  const entries = JSON.parse(await readFile(file, "utf-8")) as BookData["entries"];
  return { book: slug, count: entries.length, entries };
}

export async function renderMysteryDecoderBuffer(selection: MysteryDecoderSelectionJson): Promise<Buffer> {
  const { guangnaCodes, languoCodes } = parseExtraCodesText(selection.extraCodesText || "");

  const guangnaSetKeys = [...selection.guangnaSetKeys];
  const languoSetKeys = [...selection.languoSetKeys];
  const guangnaSets: Record<string, string[]> = { ...GUANGNA_SETS };
  const languoSets: Record<string, { line: string; codes: string[] }> = { ...LANGUO_SETS };

  if (guangnaCodes.length) {
    guangnaSets[EXTRA_GUANGNA_KEY] = guangnaCodes;
    guangnaSetKeys.push(EXTRA_GUANGNA_KEY);
  }
  if (languoCodes.length) {
    languoSets[EXTRA_LANGUO_KEY] = { line: "extra", codes: languoCodes };
    languoSetKeys.push(EXTRA_LANGUO_KEY);
  }

  const book = await readBook(selection.book);
  const pool = buildCombinedPool(guangnaSetKeys, languoSetKeys, guangnaSets, languoSets);
  const matches = matchBook(book, pool);
  if (matches.length === 0) throw new Error("No matching colors found");

  const doc = await buildFullDoc(matches, selection.bookTitle, "safe", selection.setLabel);
  return Buffer.from(doc.output("arraybuffer"));
}

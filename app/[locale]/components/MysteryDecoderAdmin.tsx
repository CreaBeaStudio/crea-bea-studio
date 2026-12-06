"use client";

// Mystery Decoder ADMIN page -- for you only. Does what the customer page
// does (pick a book, pick marker sets, extra codes) but with no payment:
// you download BOTH the free-preview PDF and the full PDF directly. This
// replaces book_to_guangna_v2.py. Marker colors come from lib/guangna.ts
// and lib/languo.ts (via lib/mysteryDecoderSelection.ts), so there is no
// second copy of the color data to keep in sync.
//
// It also lets you add NEW books, from either of two starting points:
//   - the book's color-legend PDF (read here in your browser; you can
//     download the result as an Excel file to correct by hand), or
//   - an Excel file (the one you made/corrected yourself).
// Check what was found, try the books right here, then download one zip with
// the book json files + the updated books.json and drop them into
// public/mystery-decoder/ -- see the "Add new books" section below.
//
// v2 (PDFs without text): some legend PDFs (e.g. saved with "Microsoft: Print
// To PDF") have no text at all -- the letters are drawings. lib/pdfBookExtractor.ts
// now reads those by shape. Because a drawing can't be read as a letter, the
// labels come from the book's LABEL ORDER (1-9, 0, a, b, c ...). This page has a
// "Label order" picker for that, and a "Read the PDF again" button so you can
// change the order without choosing the file again.
//
// v3 (2026-12-04):
//   - TITLE: an Excel file with ONE book in it now takes its title and file
//     name from the EXCEL FILE NAME (Tres_Grands_Vol2.xlsx -> "Tres Grands
//     Vol2" / tres-grands-vol2) instead of the sheet (tab) name inside it.
//     An Excel file with several books still uses each sheet's name. The
//     Title box under each uploaded book can always be edited by hand.
//   - HEADER: the second header line of the PDF now names the brands, e.g.
//     "Guangna GN.8101-168 (168 colors) + Languo Art 288 Acrylic".
//
// Protection: the page asks for the ADMIN_SECRET (checked by
// /api/admin/verify-key) and keeps the buttons locked until it's right.
// This is a simple lock, not strong security -- fine for this purpose.
// English only on purpose (admin, not customer-facing).
//
// Save as components/MysteryDecoderAdmin.tsx (crea-bea-studio), in the
// same folder as MysteryDecoderCustom.tsx.

import { useCallback, useEffect, useMemo, useState } from "react";
import JSZip from "jszip";
import { LANGUO_PRETTY_LABELS } from "@/lib/languoSets";
import {
  GUANGNA_SET_OPTIONS_FOR_DECODER,
  LANGUO_GROUPS,
  hasAnyMarkers,
  matchesForSelection,
} from "@/lib/mysteryDecoderSelection";
import { fetchBook, fetchBookList, registerBook, type BookOption } from "@/lib/mysteryDecoderBooks";
import { buildFreePreviewDoc, buildFullDoc, type PaperSize } from "@/lib/mysteryDecoderPdf";
import {
  parseBooksFromXlsx,
  slugFromSheetName,
  titleFromSheetName,
  type ParsedSheet,
} from "@/lib/xlsxBookParser";
import { buildBookXlsx } from "@/lib/xlsxBookWriter";
import {
  extractBookFromPdf,
  loadMupdf,
  LABEL_ORDER_PRESETS,
  DEFAULT_LABEL_ORDER,
} from "@/lib/pdfBookExtractor";

const KEY_STORAGE = "mdAdminKey";
const CUSTOM_ORDER = "custom";

const LANGUO_LINE_LABELS: Record<string, string> = {
  paint: "Paint",
  gel: "Gel Pens",
  plus: "Plus",
  qimiart: "Languo x Qimiart",
};

interface UploadRow extends ParsedSheet {
  include: boolean;
  from: "pdf" | "xlsx";
}

function selectedOptionValues(e: React.ChangeEvent<HTMLSelectElement>): string[] {
  return Array.from(e.target.selectedOptions).map((o) => o.value);
}

function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

function fileSafe(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Puts the brand name in front of the picked marker sets for the PDF's
// second header line. If a set's own name already starts with the brand
// ("Guangna ...", "Languo ..."), the brand is not repeated.
function brandedSetLabel(guangnaKeys: string[], languoKeys: string[], hasExtraCodes: boolean): string {
  const parts: string[] = [];
  if (guangnaKeys.length) {
    const text = guangnaKeys.join(" + ");
    parts.push(/^guangna\b/i.test(text) ? text : `Guangna ${text}`);
  }
  if (languoKeys.length) {
    const text = languoKeys.map((k) => LANGUO_PRETTY_LABELS[k] ?? k).join(" + ");
    parts.push(/^languo\b/i.test(text) ? text : `Languo ${text}`);
  }
  if (hasExtraCodes) parts.push("extra codes");
  return parts.length ? parts.join(" + ") : "Your markers";
}

export default function MysteryDecoderAdmin() {
  // ---------- key gate ----------
  const [keyInput, setKeyInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [checkingKey, setCheckingKey] = useState(false);

  const checkKey = useCallback(async (key: string): Promise<boolean> => {
    setCheckingKey(true);
    setKeyError(null);
    try {
      const res = await fetch("/api/admin/verify-key", { method: "POST", headers: { "x-admin-key": key } });
      if (res.ok) {
        try { sessionStorage.setItem(KEY_STORAGE, key); } catch { /* storage can be blocked */ }
        setUnlocked(true);
        return true;
      }
      setKeyError(
        res.status === 401
          ? "That key isn't right."
          : "Admin access isn't set up on the server (ADMIN_SECRET is missing)."
      );
      return false;
    } catch {
      setKeyError("Couldn't reach the server. Try again.");
      return false;
    } finally {
      setCheckingKey(false);
    }
  }, []);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(KEY_STORAGE); } catch { /* ignore */ }
    if (saved) {
      checkKey(saved).then((ok) => {
        if (!ok) { try { sessionStorage.removeItem(KEY_STORAGE); } catch { /* ignore */ } }
      });
    }
  }, [checkKey]);

  const lock = () => {
    try { sessionStorage.removeItem(KEY_STORAGE); } catch { /* ignore */ }
    setUnlocked(false);
    setKeyInput("");
  };

  // ---------- books ----------
  const [siteBooks, setSiteBooks] = useState<BookOption[]>([]);
  const [uploadedBooks, setUploadedBooks] = useState<BookOption[]>([]);
  const [booksLoaded, setBooksLoaded] = useState(false);
  const [fromManifest, setFromManifest] = useState(true);
  const [selectedBookSlug, setSelectedBookSlug] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetchBookList().then(({ books, fromManifest: ok }) => {
      if (cancelled) return;
      setSiteBooks(books);
      setFromManifest(ok);
      setBooksLoaded(true);
      setSelectedBookSlug((cur) => cur || books[0]?.slug || "");
    });
    return () => { cancelled = true; };
  }, []);

  const dropdownBooks = useMemo(() => {
    const out = siteBooks.map((b) => {
      const u = uploadedBooks.find((x) => x.slug === b.slug);
      return u ? { ...u, tag: "new version, not on the site yet" } : { ...b, tag: "" };
    });
    for (const u of uploadedBooks) {
      if (!siteBooks.some((b) => b.slug === u.slug)) out.push({ ...u, tag: "new, not on the site yet" });
    }
    return out;
  }, [siteBooks, uploadedBooks]);

  const titleFor = (slug: string) => dropdownBooks.find((b) => b.slug === slug)?.title ?? slug;

  // ---------- marker selection + PDF downloads ----------
  const [selectedGuangnaSets, setSelectedGuangnaSets] = useState<string[]>([]);
  const [selectedLanguoSets, setSelectedLanguoSets] = useState<string[]>([]);
  const [extraCodesText, setExtraCodesText] = useState("");
  const [paperSize, setPaperSize] = useState<PaperSize>("safe");
  const [busy, setBusy] = useState<"preview" | "full" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const resetSelection = () => {
    setSelectedGuangnaSets([]);
    setSelectedLanguoSets([]);
    setExtraCodesText("");
    setError(null);
    setStatus(null);
  };

  const generate = async (kind: "preview" | "full") => {
    setError(null);
    setStatus(null);
    const sel = { guangnaSetKeys: selectedGuangnaSets, languoSetKeys: selectedLanguoSets, extraCodesText };
    if (!hasAnyMarkers(sel)) {
      setError("Pick at least one marker set, or type in some codes.");
      return;
    }
    setBusy(kind);
    try {
      const book = await fetchBook(selectedBookSlug);
      const matches = matchesForSelection(book, sel);
      if (matches.length === 0) {
        setError("No codes could be matched for this book with these markers.");
        return;
      }
      const setLabel = brandedSetLabel(selectedGuangnaSets, selectedLanguoSets, extraCodesText.trim() !== "");
      const bookTitle = titleFor(selectedBookSlug);
      const doc =
        kind === "preview"
          ? await buildFreePreviewDoc(matches, bookTitle, paperSize, setLabel)
          : await buildFullDoc(matches, bookTitle, paperSize, setLabel);
      const filename = `${selectedBookSlug}_${fileSafe(setLabel) || "markers"}_${kind}.pdf`;
      doc.save(filename);
      setStatus(`Downloaded ${filename} -- ${matches.length} codes matched, ${doc.getNumberOfPages()} page(s).`);
    } catch (err) {
      console.error("Admin decoder generation failed:", err);
      setError(err instanceof Error ? `Something went wrong: ${err.message}` : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };

  // ---------- add new books ----------
  const [parsing, setParsing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadRows, setUploadRows] = useState<UploadRow[]>([]);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  // Label order for PDFs that have no text (see lib/pdfBookExtractor.ts).
  const [orderChoice, setOrderChoice] = useState<string>(LABEL_ORDER_PRESETS[0].value);
  const [customOrder, setCustomOrder] = useState("");
  const [lastPdf, setLastPdf] = useState<{ name: string; data: ArrayBuffer } | null>(null);

  const chosenOrder = (): string =>
    orderChoice === CUSTOM_ORDER ? customOrder.replace(/\s+/g, "") : orderChoice;

  const readPdf = async (name: string, data: ArrayBuffer) => {
    const mupdf = await loadMupdf();
    const order = chosenOrder() || DEFAULT_LABEL_ORDER;
    const result = extractBookFromPdf(mupdf, data, { alphabet: order });
    const baseName = name.replace(/\.pdf$/i, "");
    const warnings = [...result.warnings];
    if (result.entries.length === 0) {
      warnings.push("No rows of color swatches were found in this PDF.");
    }
    setUploadRows([
      {
        sheetName: baseName,
        slug: slugFromSheetName(baseName),
        title: titleFromSheetName(baseName),
        entries: result.entries,
        warnings,
        headersFound: [],
        layout: "combined-code",
        include: result.entries.length > 0,
        from: "pdf",
      },
    ]);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadNotice(null);
    setUploadRows([]);
    setParsing(true);
    try {
      const isPdf = /\.pdf$/i.test(file.name) || file.type === "application/pdf";
      if (isPdf) {
        const data = await file.arrayBuffer();
        setLastPdf({ name: file.name, data });
        await readPdf(file.name, data);
      } else {
        setLastPdf(null);
        const sheets = await parseBooksFromXlsx(await file.arrayBuffer());
        if (sheets.length === 0) {
          setUploadError("No sheets found in that file.");
        } else {
          // One book in the file -> name it after the FILE (Tres_Grands_Vol2.xlsx),
          // not after the sheet (tab) name inside it. Several books -> keep
          // each sheet's own name, since the file name can't tell them apart.
          const fileBase = file.name.replace(/\.[^.]+$/, "");
          const usableCount = sheets.filter((s) => s.entries.length > 0).length;
          setUploadRows(
            sheets.map((s) => {
              const usable = s.entries.length > 0;
              const nameFromFile = usable && usableCount === 1;
              return {
                ...s,
                ...(nameFromFile
                  ? { slug: slugFromSheetName(fileBase), title: titleFromSheetName(fileBase) }
                  : {}),
                include: usable,
                from: "xlsx" as const,
              };
            })
          );
        }
      }
    } catch (err) {
      console.error("Reading the uploaded file failed:", err);
      setUploadError(err instanceof Error ? err.message : "Couldn't read that file.");
    } finally {
      setParsing(false);
      input.value = "";
    }
  };

  const readAgain = async () => {
    if (!lastPdf) return;
    setUploadError(null);
    setUploadNotice(null);
    setParsing(true);
    try {
      await readPdf(lastPdf.name, lastPdf.data);
    } catch (err) {
      console.error("Reading the PDF again failed:", err);
      setUploadError(err instanceof Error ? err.message : "Couldn't read that file.");
    } finally {
      setParsing(false);
    }
  };

  const downloadExcel = async (r: UploadRow) => {
    const blob = await buildBookXlsx(r.entries, r.title || r.sheetName);
    downloadBlob(blob, `${r.slug || "book"}.xlsx`);
    setUploadNotice(
      `Downloaded ${r.slug || "book"}.xlsx. Fix anything you like in Excel, then upload that file here instead of the PDF.`
    );
  };

  const updateRow = (i: number, patch: Partial<UploadRow>) =>
    setUploadRows((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const included = uploadRows.filter((r) => r.include && r.entries.length > 0);
  const slugCounts = new Map<string, number>();
  for (const r of included) slugCounts.set(r.slug, (slugCounts.get(r.slug) ?? 0) + 1);
  const rowProblem = (r: UploadRow): string | null => {
    if (!r.include) return null;
    if (!isValidSlug(r.slug)) return "Use only lowercase letters, numbers and dashes.";
    if ((slugCounts.get(r.slug) ?? 0) > 1) return "Two books have the same name.";
    if (r.title.trim() === "") return "Needs a title.";
    return null;
  };
  const canUseUploads = included.length > 0 && included.every((r) => rowProblem(r) === null);

  const useUploadedBooks = () => {
    for (const r of included) registerBook(r.slug, r.entries);
    setUploadedBooks((prev) => {
      const next = [...prev];
      for (const r of included) {
        const item = { slug: r.slug, title: r.title.trim() };
        const i = next.findIndex((b) => b.slug === r.slug);
        if (i >= 0) next[i] = item; else next.push(item);
      }
      return next;
    });
    setSelectedBookSlug(included[0].slug);
    setStatus(null);
    setUploadNotice(`${included.length} book(s) are ready in the book list above. They are NOT on the website until you add the zip files to your project.`);
  };

  const downloadZip = async () => {
    const zip = new JSZip();
    for (const r of included) zip.file(`${r.slug}.json`, JSON.stringify(r.entries));
    const manifest: BookOption[] = [
      ...siteBooks.map((b) => {
        const r = included.find((x) => x.slug === b.slug);
        return r ? { slug: b.slug, title: r.title.trim() } : b;
      }),
      ...included
        .filter((r) => !siteBooks.some((b) => b.slug === r.slug))
        .map((r) => ({ slug: r.slug, title: r.title.trim() })),
    ];
    zip.file("books.json", JSON.stringify(manifest, null, 2));
    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, "mystery-decoder-books.zip");
    setUploadNotice("Downloaded mystery-decoder-books.zip -- see the steps below to put it on the website.");
  };

  // ---------- render ----------
  const css = `
    .mda { max-width: 760px; margin: 0 auto; padding: 8px 0 40px; }
    .mda h1 { font-size: 22px; margin: 0 0 6px; color: var(--ink); }
    .mda h2 { font-size: 16px; margin: 0 0 10px; color: var(--ink); }
    .mda-section { margin-top: 28px; padding-top: 22px; border-top: 1px solid var(--border); }
    .mda-label { font-size: 13px; font-weight: 700; color: var(--muted); margin: 18px 0 6px; }
    .mda-select, .mda-multi, .mda-input {
      width: 100%; max-width: 440px; padding: 10px 12px; border-radius: 10px;
      border: 1px solid var(--border); background: white; font-size: 14px; color: var(--ink);
    }
    .mda-multi { padding: 6px; font-size: 13px; }
    .mda-multi optgroup { font-weight: 700; }
    .mda-hint { font-size: 12px; color: var(--muted); margin-top: 4px; }
    .mda-row { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 20px; }
    .mda-btn {
      padding: 10px 20px; font-size: 14px; font-weight: 700; border-radius: 8px; cursor: pointer;
      border: 1px solid var(--pink); background: white; color: var(--pink);
    }
    .mda-btn.primary { background: var(--pink); color: white; }
    .mda-btn:disabled { opacity: 0.6; cursor: default; }
    .mda-btn.plain { border: 2px solid var(--border); color: #555; }
    .mda-error { color: #c0392b; font-size: 13px; margin-top: 10px; }
    .mda-ok { color: #1e7e46; font-size: 13px; margin-top: 10px; }
    .mda-warn { background: #fff7e6; border: 1px solid #f0d9a8; border-radius: 8px; padding: 10px 12px; font-size: 13px; margin: 12px 0; }
    .mda-sheet { border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-top: 12px; background: white; }
    .mda-sheet-head { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .mda-sheet input[type=text] { padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; }
    .mda-sheet details { margin-top: 8px; font-size: 12.5px; color: #555; }
    .mda-steps { font-size: 13.5px; line-height: 1.6; color: var(--ink); padding-left: 20px; margin: 8px 0 0; }
    .mda-code { font-family: monospace; background: #f3f3f3; padding: 1px 5px; border-radius: 4px; }
  `;

  if (!unlocked) {
    return (
      <div className="mda">
        <style>{css}</style>
        <h1>Mystery Decoder admin</h1>
        <div className="mda-label">Admin key</div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (keyInput.trim()) checkKey(keyInput.trim());
          }}
        >
          <input
            type="password"
            className="mda-input"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            autoComplete="off"
          />
          <div className="mda-row">
            <button type="submit" className="mda-btn primary" disabled={checkingKey || !keyInput.trim()}>
              {checkingKey ? "Checking..." : "Unlock"}
            </button>
          </div>
        </form>
        {keyError && <div className="mda-error">{keyError}</div>}
      </div>
    );
  }

  return (
    <div className="mda">
      <style>{css}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12 }}>
        <h1>Mystery Decoder admin</h1>
        <button type="button" className="mda-btn plain" onClick={lock} style={{ padding: "6px 14px" }}>
          Lock
        </button>
      </div>

      {booksLoaded && !fromManifest && (
        <div className="mda-warn">
          The book list file (<span className="mda-code">public/mystery-decoder/books.json</span>) wasn&apos;t found, so the
          built-in list is shown. Add that file to your project (it&apos;s part of the delivery).
        </div>
      )}

      <div className="mda-label">Book</div>
      <select
        className="mda-select"
        value={selectedBookSlug}
        onChange={(e) => { setSelectedBookSlug(e.target.value); setStatus(null); setError(null); }}
      >
        {dropdownBooks.map((b) => (
          <option key={b.slug} value={b.slug}>
            {b.title}{b.tag ? ` (${b.tag})` : ""}
          </option>
        ))}
      </select>

      <div className="mda-label">Guangna marker sets</div>
      <select
        className="mda-multi"
        multiple
        size={8}
        value={selectedGuangnaSets}
        onChange={(e) => setSelectedGuangnaSets(selectedOptionValues(e))}
      >
        {GUANGNA_SET_OPTIONS_FOR_DECODER.map((opt) => (
          <option key={opt.key} value={opt.key}>{opt.label}</option>
        ))}
      </select>
      <div className="mda-hint">Hold Ctrl (Windows) or Cmd (Mac) to select more than one.</div>

      <div className="mda-label">Languo marker sets</div>
      <select
        className="mda-multi"
        multiple
        size={10}
        value={selectedLanguoSets}
        onChange={(e) => setSelectedLanguoSets(selectedOptionValues(e))}
      >
        {Object.entries(LANGUO_GROUPS).map(([line, keys]) => (
          <optgroup key={line} label={LANGUO_LINE_LABELS[line] ?? line}>
            {keys.map((key) => (
              <option key={key} value={key}>{LANGUO_PRETTY_LABELS[key] ?? key}</option>
            ))}
          </optgroup>
        ))}
      </select>

      <div className="mda-label">Extra individual codes (optional)</div>
      <input
        type="text"
        className="mda-input"
        placeholder="e.g. GN-605, HG-F01, BR-702"
        value={extraCodesText}
        onChange={(e) => setExtraCodesText(e.target.value)}
      />

      <div className="mda-label">Paper size</div>
      <select className="mda-select" value={paperSize} onChange={(e) => setPaperSize(e.target.value as PaperSize)}>
        <option value="safe">Safe (fits both A4 and US Letter)</option>
        <option value="a4">A4</option>
        <option value="letter">US Letter</option>
      </select>

      <div className="mda-row">
        <button type="button" className="mda-btn" disabled={busy !== null || !selectedBookSlug} onClick={() => generate("preview")}>
          {busy === "preview" ? "Generating..." : "Download free preview PDF"}
        </button>
        <button type="button" className="mda-btn primary" disabled={busy !== null || !selectedBookSlug} onClick={() => generate("full")}>
          {busy === "full" ? "Generating..." : "Download full PDF"}
        </button>
        <button type="button" className="mda-btn plain" disabled={busy !== null} onClick={resetSelection}>
          Reset
        </button>
      </div>
      {error && <div className="mda-error">{error}</div>}
      {status && <div className="mda-ok">{status}</div>}

      <div className="mda-section">
        <h2>Add new books</h2>
        <div className="mda-hint" style={{ marginTop: 0 }}>
          Start from the book&apos;s PDF or from an Excel file. Nothing is uploaded to a server: the file is read right
          here in your browser.
        </div>
        <ol className="mda-steps">
          <li>
            If the PDF has no text (the letters are drawings), look at the first row of the PDF and pick the
            matching <strong>label order</strong> below. Skip this for PDFs with normal text.
          </li>
          <li>Upload the book&apos;s <strong>PDF</strong>. The page reads the colors and symbols.</li>
          <li>
            Click <strong>Download Excel to edit</strong> if you want to correct anything by hand, or go straight to
            the buttons at the bottom if it looks right.
          </li>
          <li>
            After editing, upload your <strong>Excel file</strong> (.xlsx) here. An Excel file with one book is named
            after the <strong>file name</strong>; with several books, every sheet becomes one book named after its
            sheet. You can change the <strong>Title</strong> of each book before using it.
          </li>
        </ol>

        <div className="mda-label">Label order (only for PDFs with no text)</div>
        <select
          className="mda-select"
          style={{ maxWidth: 640 }}
          value={orderChoice}
          onChange={(e) => setOrderChoice(e.target.value)}
        >
          {LABEL_ORDER_PRESETS.map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
          <option value={CUSTOM_ORDER}>Another order (type it below)</option>
        </select>
        {orderChoice === CUSTOM_ORDER && (
          <input
            type="text"
            className="mda-input"
            style={{ marginTop: 8 }}
            placeholder="e.g. 1234567890abcdefhkmnpqrstuvxyz"
            value={customOrder}
            onChange={(e) => setCustomOrder(e.target.value)}
          />
        )}
        <div className="mda-hint">
          Type the characters exactly as they appear in the PDF&apos;s fullest row, from left to right (digits first).
        </div>

        <div className="mda-label">PDF or Excel file</div>
        <input type="file" accept=".pdf,.xlsx" onChange={handleFile} disabled={parsing} />
        {lastPdf && (
          <div className="mda-row" style={{ marginTop: 10 }}>
            <button type="button" className="mda-btn plain" style={{ padding: "6px 14px", fontSize: 13 }} disabled={parsing} onClick={readAgain}>
              Read &quot;{lastPdf.name}&quot; again with this label order
            </button>
          </div>
        )}
        {parsing && <div className="mda-hint">Reading the file... (a PDF can take a few seconds the first time)</div>}
        {uploadError && <div className="mda-error">{uploadError}</div>}

        {uploadRows.map((r, i) => {
          const problem = rowProblem(r);
          const usable = r.entries.length > 0;
          const lines = new Set(r.entries.map((e) => e.line)).size;
          return (
            <div className="mda-sheet" key={`${r.sheetName}-${i}`}>
              <div className="mda-sheet-head">
                <input
                  type="checkbox"
                  checked={r.include && usable}
                  disabled={!usable}
                  onChange={(e) => updateRow(i, { include: e.target.checked })}
                  aria-label={`Include ${r.sheetName}`}
                />
                <strong style={{ fontSize: 13 }}>
                  {r.from === "pdf" ? "PDF" : "Sheet"} &quot;{r.sheetName}&quot;
                </strong>
                {usable ? (
                  <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                    {r.entries.length} codes in {lines} lines
                  </span>
                ) : (
                  <span style={{ fontSize: 12.5, color: "#c0392b" }}>not a book -- skipped</span>
                )}
              </div>
              {usable && (
                <div className="mda-sheet-head" style={{ marginTop: 8 }}>
                  <label style={{ fontSize: 12.5 }}>
                    Title{" "}
                    <input type="text" value={r.title} onChange={(e) => updateRow(i, { title: e.target.value })} />
                  </label>
                  <label style={{ fontSize: 12.5 }}>
                    File name{" "}
                    <input type="text" value={r.slug} onChange={(e) => updateRow(i, { slug: e.target.value.trim() })} />
                  </label>
                  {siteBooks.some((b) => b.slug === r.slug) && (
                    <span style={{ fontSize: 12, color: "#b36b00" }}>replaces the book already on the site</span>
                  )}
                </div>
              )}
              {problem && <div className="mda-error" style={{ marginTop: 6 }}>{problem}</div>}
              {usable && (
                <div style={{ marginTop: 8 }}>
                  <button type="button" className="mda-btn" style={{ padding: "6px 14px", fontSize: 13 }} onClick={() => downloadExcel(r)}>
                    Download Excel to edit
                  </button>
                </div>
              )}
              {usable && (
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 8 }}>
                  First codes found:{" "}
                  {r.entries.slice(0, 4).map((e, k) => (
                    <span key={k} style={{ marginRight: 10 }}>
                      <span
                        style={{
                          display: "inline-block", width: 10, height: 10, background: e.hex,
                          border: "1px solid #ccc", marginRight: 4, verticalAlign: "middle",
                        }}
                      />
                      {e.line}-{e.label}
                    </span>
                  ))}
                </div>
              )}
              {r.warnings.length > 0 && (
                <details open={!usable}>
                  <summary>{r.warnings.length} note(s) -- please read</summary>
                  <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                    {r.warnings.slice(0, 50).map((w, k) => <li key={k}>{w}</li>)}
                    {r.warnings.length > 50 && <li>...and {r.warnings.length - 50} more</li>}
                  </ul>
                  {!usable && r.headersFound.length > 0 && (
                    <div style={{ marginTop: 6 }}>Column headings found: {r.headersFound.join(", ")}</div>
                  )}
                </details>
              )}
            </div>
          );
        })}

        {uploadRows.length > 0 && (
          <div className="mda-row">
            <button type="button" className="mda-btn" disabled={!canUseUploads} onClick={useUploadedBooks}>
              Try these books here first
            </button>
            <button type="button" className="mda-btn primary" disabled={!canUseUploads || !booksLoaded} onClick={downloadZip}>
              Download zip for the website
            </button>
          </div>
        )}
        {uploadNotice && <div className="mda-ok">{uploadNotice}</div>}

        {uploadRows.length > 0 && (
          <>
            <div className="mda-label">To put the new books on the website</div>
            <ol className="mda-steps">
              <li>Unzip <span className="mda-code">mystery-decoder-books.zip</span>.</li>
              <li>
                Copy everything inside into <span className="mda-code">public/mystery-decoder/</span> in your project
                (say yes to replace <span className="mda-code">books.json</span>).
              </li>
              <li>Commit and push as usual. After the deploy, the new books show up in the customer dropdown.</li>
            </ol>
          </>
        )}
      </div>
    </div>
  );
}

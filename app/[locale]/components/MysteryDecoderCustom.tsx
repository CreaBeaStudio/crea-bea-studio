"use client";

// Custom Mystery Decoder -- lets a customer pick their OWN mix of
// Guangna + Languo marker sets (not a fixed size/code like the
// pre-generated MysteryDecoderPacks.tsx tiles) and get a decoder
// matched to exactly what they own, combining both brands into one
// best-match-per-code pool. See lib/mysteryDecoderMatch.ts (pooling +
// matching) and lib/mysteryDecoderPdf.ts (PDF rendering, matches
// book_to_guangna_v2.py's row/band layout -- see that file's own
// header comment for the full v3 rebuild history).
//
// v2 (2026-08-15), per her direct feedback on v1:
//   1. Guangna/Languo set pickers changed from a checkbox-chip grid to
//      real native <select multiple> listboxes, matching the
//      dropdown-based multi-select pattern used on Swatch Creator and
//      the main Create page.
//   2. ALL user-facing text now goes through next-intl's t() under a
//      "mysteryDecoderCustom" namespace -- nothing is hardcoded
//      English anymore in the UI layer. (This does NOT extend to the
//      generated PDF's own internal text -- the disclaimer/free-preview
//      note baked into the PDF itself via lib/mysteryDecoderPdf.ts stays
//      English for now.) Per her requirement, this feature only needs
//      EN+FR -- see messages/mysteryDecoderCustom-en.json / -fr.json.
//   3. Free preview = the whole first page (previewFirstPageOnly flag in
//      lib/mysteryDecoderPdf.ts).
//   4/5. PDF-layout fixes (portrait, 30-code cap) live entirely in
//      lib/mysteryDecoderPdf.ts.
//
// v3 (2026-08-17) -- the paid unlock is wired up for real:
//   - Extra-codes parsing lives in lib/mysteryDecoderExtraCodes.ts's
//     parseExtraCodesText(), so the paid download page re-runs the EXACT
//     same parsing against the raw text saved at order time.
//   - handleUnlock() does the real submit-mystery-order ->
//     create-mystery-checkout -> LemonSqueezy redirect flow, mirroring
//     Swatch Creator's paywall. Locale comes from the route (useParams).
//
// v4 (2026-09) -- Metallic/Glitter exclusion: neither brand sells a
// standalone "Metallic" or "Glitter" pack, so "Metallic Colors"
// (Guangna) / "Metallic Set" (Languo) are not offered as pickable sets.
// The real matching-pool exclusion lives in lib/mysteryDecoderMatch.ts's
// buildCombinedPool.
//
// v5 (2026-11-30) -- shared code, nothing visible changes for customers:
//   - The book list is no longer typed into this file. It is loaded from
//     public/mystery-decoder/books.json (see lib/mysteryDecoderBooks.ts),
//     so a new book needs NO code change here. If books.json can't be
//     loaded, a built-in fallback list is shown instead.
//   - Book loading moved to lib/mysteryDecoderBooks.ts, and the "which
//     markers does she own -> pool -> match" steps (plus the Metallic
//     picker filtering and Languo grouping) moved to
//     lib/mysteryDecoderSelection.ts, so this page and the new admin page
//     (MysteryDecoderAdmin.tsx) can never drift apart. Behavior is the
//     same as v4.
//
// EXTRA OWNED CODES: free-typed extra codes are injected as a SYNTHETIC
// set key ("__extra_guangna__"/"__extra_languo__") -- see
// lib/mysteryDecoderSelection.ts. Those two key names are reserved/magic.
// A Metallic/Glitter code typed into the extra-codes box is accepted but
// silently excluded at matching time by buildCombinedPool.
//
// Translation keys under the "mysteryDecoderCustom" namespace are
// unchanged from v4 (no new keys in v5):
//   selectBookLabel, selectGuangnaSetsLabel, selectLanguoSetsLabel,
//   multiSelectHint, extraCodesLabel, extraCodesPlaceholder,
//   generatePreviewButton, generatingButton, unlockFullDecoderButton,
//   unlockingButton, noSetsSelectedError, noMatchError,
//   generationFailedError, unlockFailedError, freePreviewCaption,
//   viewPreviewButton, resetButton, languoLinePaint, languoLineGel,
//   languoLinePlus, languoLineQimiart, defaultSetLabel
//
// Save as components/MysteryDecoderCustom.tsx (crea-bea-studio).

import { useState, useCallback, useEffect } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import WithdrawalConsent from "./WithdrawalConsent";
import { parseExtraCodesText } from "@/lib/mysteryDecoderExtraCodes";
import { LANGUO_PRETTY_LABELS } from "@/lib/languoSets";
import { MYSTERY_DECODER_VARIANT } from "@/lib/mysteryDecoderPricing";
import { buildFreePreviewDoc } from "@/lib/mysteryDecoderPdf";
import { fetchBook, fetchBookList, FALLBACK_BOOKS, type BookOption } from "@/lib/mysteryDecoderBooks";
import {
  GUANGNA_SET_OPTIONS_FOR_DECODER,
  LANGUO_GROUPS,
  hasAnyMarkers,
  matchesForSelection,
} from "@/lib/mysteryDecoderSelection";

const SUPPORTED_LOCALES = new Set(["en", "fr"]);

function selectedOptionValues(e: React.ChangeEvent<HTMLSelectElement>): string[] {
  return Array.from(e.target.selectedOptions).map((o) => o.value);
}

export default function MysteryDecoderCustom() {
  const t = useTranslations("mysteryDecoderCustom");
  const routeParams = useParams();
  const locale = SUPPORTED_LOCALES.has(String(routeParams?.locale)) ? String(routeParams.locale) : "en";

  const [books, setBooks] = useState<BookOption[]>(FALLBACK_BOOKS);
  const [selectedBookSlug, setSelectedBookSlug] = useState<string>(FALLBACK_BOOKS[0].slug);
  const [selectedGuangnaSets, setSelectedGuangnaSets] = useState<string[]>([]);
  const [selectedLanguoSets, setSelectedLanguoSets] = useState<string[]>([]);
  const [extraCodesText, setExtraCodesText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);

  // Load the book list from public/mystery-decoder/books.json.
  useEffect(() => {
    let cancelled = false;
    fetchBookList().then(({ books: list }) => {
      if (cancelled) return;
      setBooks(list);
      setSelectedBookSlug((cur) => (list.some((b) => b.slug === cur) ? cur : list[0].slug));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const languoLineLabel = (line: string): string => {
    switch (line) {
      case "paint": return t("languoLinePaint");
      case "gel": return t("languoLineGel");
      case "plus": return t("languoLinePlus");
      case "qimiart": return t("languoLineQimiart");
      default: return line;
    }
  };

  const bookTitleFor = (slug: string): string => books.find((b) => b.slug === slug)?.title ?? slug;

  // Lets the customer try a different marker combo (or just redo the
  // search) without reloading the page -- clears set selections, typed
  // extra codes, and any preview/error state. Deliberately leaves the
  // chosen book alone: a "redo" here is much more likely to mean
  // "different markers for the same book" than "start over from
  // scratch", and switching books already has its own selector.
  const resetSelection = () => {
    setSelectedGuangnaSets([]);
    setSelectedLanguoSets([]);
    setExtraCodesText("");
    setErrorMsg(null);
    setPreviewUrl(null);
    setUnlockError(null);
  };

  // Second header line of the PDF, with the brand name before each set.
  const setLabelFor = (guangnaKeys: string[], languoKeys: string[]): string => {
    const withBrand = (brand: string, key: string) => (key.startsWith(brand) ? key : `${brand} ${key}`);
    const pickedLabels = [
      ...guangnaKeys.map((key) => withBrand("Guangna", key)),
      ...languoKeys.map((key) => withBrand("Languo", key)),
    ];
    const extra = parseExtraCodesText(extraCodesText);
    if (extra.guangnaCodes.length) pickedLabels.push("Guangna extra markers");
    if (extra.languoCodes.length) pickedLabels.push("Languo extra markers");
    return pickedLabels.length ? pickedLabels.join(" + ") : t("defaultSetLabel");
  };

  const handleGeneratePreview = useCallback(async () => {
    setErrorMsg(null);
    setPreviewUrl(null);

    const selection = {
      guangnaSetKeys: selectedGuangnaSets,
      languoSetKeys: selectedLanguoSets,
      extraCodesText,
    };
    if (!hasAnyMarkers(selection)) {
      setErrorMsg(t("noSetsSelectedError"));
      return;
    }

    setIsGenerating(true);
    try {
      const book = await fetchBook(selectedBookSlug);
      const matches = matchesForSelection(book, selection);
      if (matches.length === 0) {
        setErrorMsg(t("noMatchError"));
        return;
      }
      const bookTitle = bookTitleFor(selectedBookSlug);
      const setLabel = setLabelFor(selectedGuangnaSets, selectedLanguoSets);
      const doc = await buildFreePreviewDoc(matches, bookTitle, "safe", setLabel);
      const blobUrl = doc.output("bloburl") as unknown as string;
      setPreviewUrl(blobUrl);
    } catch (err) {
      console.error("Custom Mystery Decoder preview generation failed:", err);
      setErrorMsg(t("generationFailedError"));
    } finally {
      setIsGenerating(false);
    }
  }, [selectedBookSlug, selectedGuangnaSets, selectedLanguoSets, extraCodesText, books, t]);

  // Real paid-unlock flow: save the selection (submit-mystery-order),
  // create a LemonSqueezy checkout for the flat-price Mystery Decoder
  // variant (create-mystery-checkout), then redirect the customer there.
  // Payment confirmation itself happens asynchronously via the webhook;
  // the customer lands back on /{locale}/mystery-decoder-download once
  // it's done, where the full PDF is generated the same way the free
  // preview is here (see that page for the mirrored pool-building
  // logic).
  const handleUnlock = useCallback(async () => {
    setUnlockError(null);
    setIsUnlocking(true);

    const checkoutTab = window.open("", "_blank");

    try {
      const bookTitle = bookTitleFor(selectedBookSlug);
      const setLabel = setLabelFor(selectedGuangnaSets, selectedLanguoSets);

      const submitRes = await fetch("/api/submit-mystery-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          book: selectedBookSlug,
          bookTitle,
          guangnaSetKeys: selectedGuangnaSets,
          languoSetKeys: selectedLanguoSets,
          extraCodesText,
          setLabel,
        }),
      });
      const submitData = await submitRes.json();
      if (!submitRes.ok || !submitData.orderId) {
        throw new Error(submitData.error ?? "SUBMIT_FAILED");
      }

      const checkoutRes = await fetch("/api/create-mystery-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: submitData.orderId, locale, withdrawalConsent: agreed }),
      });
      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok || !checkoutData.url) {
        throw new Error(checkoutData.error ?? "CHECKOUT_FAILED");
      }

      if (checkoutTab) {
        checkoutTab.location.href = checkoutData.url;
      } else {
        window.location.href = checkoutData.url;
      }
    } catch (err) {
      if (checkoutTab) checkoutTab.close();
      console.error("Custom Mystery Decoder unlock failed:", err);
      setUnlockError(t("unlockFailedError"));
    } finally {
      setIsUnlocking(false);
    }
  }, [selectedBookSlug, selectedGuangnaSets, selectedLanguoSets, extraCodesText, locale, books, t, agreed]);

  return (
    <div>
      <style>{`
        .mdc-section-label {
          font-size: 12.5px;
          font-weight: 700;
          color: var(--muted);
          margin-bottom: 8px;
          margin-top: 20px;
          text-transform: uppercase;
        }
        .mdc-select {
          width: 100%;
          max-width: 420px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: white;
          font-size: 14px;
          font-weight: 600;
          color: var(--ink);
        }
        .mdc-multiselect {
          width: 100%;
          max-width: 420px;
          padding: 6px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: white;
          font-size: 13px;
          color: var(--ink);
        }
        .mdc-multiselect optgroup {
          font-weight: 700;
          color: var(--ink);
        }
        .mdc-multiselect option {
          padding: 4px 6px;
        }
        .mdc-hint {
          font-size: 11.5px;
          color: var(--muted);
          margin-top: 4px;
        }
        .mdc-extra-input {
          width: 100%;
          max-width: 420px;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid var(--border);
          background: white;
          font-size: 14px;
          color: var(--ink);
        }
        .mdc-error {
          color: #c0392b;
          font-size: 13px;
          margin-top: 10px;
        }
      `}</style>

      <div className="mdc-section-label">{t("selectBookLabel")}</div>
      <select
        className="mdc-select"
        value={selectedBookSlug}
        onChange={(e) => {
          setSelectedBookSlug(e.target.value);
          setPreviewUrl(null);
          setErrorMsg(null);
        }}
      >
        {books.map((b) => (
          <option key={b.slug} value={b.slug}>
            {b.title}
          </option>
        ))}
      </select>

      <div className="mdc-section-label">{t("selectGuangnaSetsLabel")}</div>
      <select
        className="mdc-multiselect"
        multiple
        size={8}
        value={selectedGuangnaSets}
        onChange={(e) => setSelectedGuangnaSets(selectedOptionValues(e))}
      >
        {GUANGNA_SET_OPTIONS_FOR_DECODER.map((opt) => (
          <option key={opt.key} value={opt.key}>
            {opt.label}
          </option>
        ))}
      </select>
      <div className="mdc-hint">{t("multiSelectHint")}</div>

      <div className="mdc-section-label">{t("selectLanguoSetsLabel")}</div>
      <select
        className="mdc-multiselect"
        multiple
        size={10}
        value={selectedLanguoSets}
        onChange={(e) => setSelectedLanguoSets(selectedOptionValues(e))}
      >
        {Object.entries(LANGUO_GROUPS).map(([line, keys]) => (
          <optgroup key={line} label={languoLineLabel(line)}>
            {keys.map((key) => (
              <option key={key} value={key}>
                {LANGUO_PRETTY_LABELS[key] ?? key}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <div className="mdc-hint">{t("multiSelectHint")}</div>

      <div className="mdc-section-label">{t("extraCodesLabel")}</div>
      <input
        type="text"
        className="mdc-extra-input"
        placeholder={t("extraCodesPlaceholder")}
        value={extraCodesText}
        onChange={(e) => setExtraCodesText(e.target.value)}
      />

      <div style={{ marginTop: 22, display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn-primary"
          disabled={isGenerating}
          onClick={handleGeneratePreview}
          style={{ padding: "10px 20px", fontSize: 14 }}
        >
          {isGenerating ? t("generatingButton") : t("generatePreviewButton")}
        </button>

        <WithdrawalConsent checked={agreed} onChange={setAgreed} />

        <button
          type="button"
          disabled={isUnlocking || !agreed}
          onClick={handleUnlock}
          style={{
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 700,
            borderRadius: 8,
            border: "1px solid var(--pink)",
            background: "white",
            color: "var(--pink)",
            cursor: isUnlocking ? "default" : "pointer",
            opacity: !agreed ? 0.5 : isUnlocking ? 0.7 : 1,
          }}
        >
          {isUnlocking ? t("unlockingButton") : t("unlockFullDecoderButton", { price: MYSTERY_DECODER_VARIANT.price })}
        </button>

        {(selectedGuangnaSets.length > 0 || selectedLanguoSets.length > 0 || extraCodesText.trim() !== "" || previewUrl) && (
          <button
            type="button"
            onClick={resetSelection}
            disabled={isGenerating || isUnlocking}
            style={{
              padding: "10px 20px",
              fontSize: 14,
              fontWeight: 700,
              borderRadius: 8,
              border: "2px solid var(--border)",
              background: "white",
              color: "#555",
              cursor: (isGenerating || isUnlocking) ? "default" : "pointer",
              opacity: (isGenerating || isUnlocking) ? 0.6 : 1,
            }}
          >
            {t("resetButton")}
          </button>
        )}
      </div>

      {errorMsg && <div className="mdc-error">{errorMsg}</div>}
      {unlockError && <div className="mdc-error">{unlockError}</div>}

      {previewUrl && (
        <div style={{ marginTop: 18 }}>
          <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>
            {t("freePreviewCaption")}
          </div>
          <a
            href={previewUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 13, color: "var(--pink)", fontWeight: 700, textDecoration: "none",
              border: "1px solid var(--pink)", borderRadius: 8, padding: "8px 14px",
            }}
          >
            {t("viewPreviewButton")}
          </a>
        </div>
      )}
    </div>
  );
}

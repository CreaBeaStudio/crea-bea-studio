"use client";

// Custom Coloring Book builder — drag-and-drop page assembly against the
// real coloringPages catalog.
//
// Save as: app/[locale]/create-book/page.tsx
// Branch: feature/coloring-books

import { useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import {
  coloringPages,
  CATEGORIES,
  coloringPageThumbUrl,
  type ColoringPage,
  type CategoryId,
} from "@/lib/coloringPages";
import { SET_OPTIONS } from "@/lib/guangna";
import {
  deriveTier,
  MAX_COLORS_PER_OUTLINE,
  type Book,
  type BookFormat,
  type BookMode,
  type PageCount,
} from "@/types/coloringBook";

const RESERVED_SLOTS = 3; // cover front + cover back + preview page
const PAGE_COUNT_OPTIONS: PageCount[] = [8, 12, 16, 20, 24];

// "Outline only" removed per her decision -- both remaining modes need
// the true-set-accurate preview page, so that logic is unaffected.
const MODE_OPTIONS: { value: BookMode; label: string }[] = [
  { value: "numbered", label: "Numbered" },
  { value: "outline-suggestions", label: "Outline + color suggestions" },
];

const FONT_OPTIONS = ["Bungee Outline", "DynaPuff", "Quicksand"];

// Covers are for A5 booklets (folded from a larger sheet), not A4 --
// corrected from the earlier assumption. "A4" here means "folded from
// an A4 sheet"; "USLetter" means "folded from a US Letter sheet" --
// same 2-panels-per-sheet relationship as US Half Letter folding into
// US Letter. TODO: these images need mirroring for booklet imposition
// (exact handling TBD -- likely a PDF-binder-stage concern, not a
// picker-stage one) and A4-format (full single-page) books don't have
// cover art yet.
type FoldedFrom = "A4" | "USLetter";

const A4_FOLDED_COVERS = [
  { id: "a4-cover-1", label: "Cover 1", src: "/Covers/A4-Covers.001.jpeg" },
  { id: "a4-cover-2", label: "Cover 2", src: "/Covers/A4-Covers.002.jpeg" },
  { id: "a4-cover-3", label: "Cover 3", src: "/Covers/A4-Covers.003.jpeg" },
];
const USLETTER_FOLDED_COVERS = [
  { id: "us-cover-1", label: "Cover 1", src: "/Covers/US-Covers.001.jpeg" },
  { id: "us-cover-2", label: "Cover 2", src: "/Covers/US-Covers.002.jpeg" },
  { id: "us-cover-3", label: "Cover 3", src: "/Covers/US-Covers.003.jpeg" },
];

function coversFor(foldedFrom: FoldedFrom) {
  return foldedFrom === "A4" ? A4_FOLDED_COVERS : USLETTER_FOLDED_COVERS;
}

function pageMatchesFormat(page: ColoringPage & { suitableFormats?: BookFormat[] }, format: BookFormat): boolean {
  if (!page.suitableFormats || page.suitableFormats.length === 0) return true;
  return page.suitableFormats.includes(format);
}

function pageMatchesSearch(page: ColoringPage, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  return (
    page.title.toLowerCase().includes(q) ||
    (page.description?.toLowerCase().includes(q) ?? false) ||
    (page.tags?.some((t) => t.toLowerCase().includes(q)) ?? false)
  );
}

export default function CreateBookPage() {
  const [format, setFormat] = useState<BookFormat>("A5");
  const [foldedFrom, setFoldedFrom] = useState<FoldedFrom>("A4"); // only used when format === "A5"
  const [pageCount, setPageCount] = useState<PageCount>(8);
  const [mode, setMode] = useState<BookMode>("numbered");
  const [guangnaSetKey, setGuangnaSetKey] = useState<string>(SET_OPTIONS[0].key);
  const [ownerName, setOwnerName] = useState("");
  const [font, setFont] = useState(FONT_OPTIONS[0]);
  const [coverId, setCoverId] = useState(A4_FOLDED_COVERS[0].id);
  const [category, setCategory] = useState<CategoryId | "">("");
  const [search, setSearch] = useState("");

  const contentPageCount = pageCount - RESERVED_SLOTS;
  const [pages, setPages] = useState<(ColoringPage | null)[]>(
    Array(contentPageCount).fill(null)
  );

  const availableCovers = format === "A5" ? coversFor(foldedFrom) : [];
  const selectedCover = availableCovers.find((c) => c.id === coverId) ?? null;

  function handlePageCountChange(next: PageCount) {
    setPageCount(next);
    const nextContentCount = next - RESERVED_SLOTS;
    setPages((prev) => {
      const resized = prev.slice(0, nextContentCount);
      while (resized.length < nextContentCount) resized.push(null);
      return resized;
    });
  }

  function handleFormatChange(next: BookFormat) {
    setFormat(next);
    setPages(Array(contentPageCount).fill(null));
    if (next === "A5") setCoverId(coversFor(foldedFrom)[0].id);
  }

  function handleFoldedFromChange(next: FoldedFrom) {
    setFoldedFrom(next);
    setCoverId(coversFor(next)[0].id);
  }

  const eligibleOutlines = useMemo(
    () =>
      coloringPages.filter(
        (p) =>
          pageMatchesFormat(p, format) &&
          pageMatchesSearch(p, search) &&
          (!category || p.categories?.includes(category))
      ),
    [format, search, category]
  );

  const filledCount = pages.filter(Boolean).length;
  const isComplete = filledCount === contentPageCount;
  const tier = deriveTier(pageCount);

  // Duplicate detection -- which outline ids appear more than once,
  // and which slot indices they occupy (for highlighting).
  const duplicateSlotIndices = useMemo(() => {
    const counts = new Map<string, number[]>();
    pages.forEach((p, i) => {
      if (!p) return;
      const list = counts.get(p.id) ?? [];
      list.push(i);
      counts.set(p.id, list);
    });
    const dupes = new Set<number>();
    for (const indices of counts.values()) {
      if (indices.length > 1) indices.forEach((i) => dupes.add(i));
    }
    return dupes;
  }, [pages]);

  function handleDrop(slotIndex: number, outlineId: string) {
    const outline = coloringPages.find((p) => p.id === outlineId);
    if (!outline) return;
    setPages((prev) => {
      const next = [...prev];
      next[slotIndex] = outline;
      return next;
    });
  }

  function buildBookObject(): Book & { foldedFrom?: FoldedFrom } {
    return {
      bookId: crypto.randomUUID(),
      format,
      ...(format === "A5" ? { foldedFrom } : {}),
      pageCount,
      tier,
      mode,
      guangnaSetKey,
      ownerName: ownerName.trim() || null,
      font,
      coverId,
      pages: pages.filter((p): p is ColoringPage => p !== null).map((p) => p.id),
      createdAt: new Date().toISOString(),
    };
  }

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 24px" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--ink)", marginBottom: 6 }}>
          Build your custom coloring book
        </h1>
        <p style={{ color: "var(--muted)", fontSize: 15, marginBottom: 32 }}>
          Pick your images, choose your options, and we&apos;ll put together a
          printable coloring book matched to your Guangna markers.
        </p>

        {/* Format toggle */}
        <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          {(["A5", "A4"] as BookFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => handleFormatChange(f)}
              className={format === f ? "btn-primary" : "btn-outline"}
              style={{ flex: 1 }}
            >
              {f} book {f === "A5" ? "— simple images" : "— designs & collections"}
            </button>
          ))}
        </div>

        {/* Which sheet size the A5 booklet folds from */}
        {format === "A5" && (
          <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
            {(["A4", "USLetter"] as FoldedFrom[]).map((f) => (
              <button
                key={f}
                onClick={() => handleFoldedFromChange(f)}
                className={foldedFrom === f ? "btn-primary" : "btn-outline"}
                style={{ flex: 1, fontSize: 14, padding: "10px 20px" }}
              >
                Folded from {f === "A4" ? "A4 sheets" : "US Letter sheets"}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "240px 1fr 260px", gap: 24 }}>
          {/* Left: search/browse library — colored thumbnails, not outlines */}
          <div>
            <input
              type="text"
              placeholder="Search outlines"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 10 }}
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId | "")}
              style={{ marginBottom: 14 }}
            >
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 480, overflowY: "auto" }}>
              {eligibleOutlines.map((outline) => (
                <div
                  key={outline.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", outline.id)}
                  className="card"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: 8,
                    cursor: "grab",
                    fontSize: 13,
                    boxShadow: "none",
                    border: "1px solid var(--border)",
                  }}
                >
                  {outline.exampleImage && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coloringPageThumbUrl(outline.exampleImage)}
                      alt=""
                      style={{ width: 32, height: 32, objectFit: "cover", borderRadius: 8 }}
                    />
                  )}
                  <span>{outline.title}</span>
                </div>
              ))}
              {eligibleOutlines.length === 0 && (
                <p style={{ fontSize: 12, color: "var(--muted)" }}>
                  No outlines match this format/search yet.
                </p>
              )}
            </div>
          </div>

          {/* Center: book assembly */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <select
                value={pageCount}
                onChange={(e) => handlePageCountChange(Number(e.target.value) as PageCount)}
                style={{ width: "auto" }}
              >
                {PAGE_COUNT_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n} pages ({n - RESERVED_SLOTS} images)
                  </option>
                ))}
              </select>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "5px 14px",
                  borderRadius: 999,
                  color: tier === "free" ? "#2E7D5B" : "var(--pink-dark)",
                  background: tier === "free" ? "#E7F5EE" : "var(--cream-dark)",
                }}
              >
                {tier === "free" ? "Free" : "Paid"}
              </span>
            </div>

            {/* Reserved slots — filled with the correct half of the
                full-sheet cover spread: right half = front cover,
                left half = back cover (standard book/booklet layout,
                spine in the middle of the source image). */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 8 }}>
              {([
                { label: "Cover (front)", cropSide: "right" as const },
                { label: "Cover (back)", cropSide: "left" as const },
              ]).map(({ label, cropSide }) => (
                <div
                  key={label}
                  style={{
                    aspectRatio: "1",
                    borderRadius: 12,
                    border: "2px solid var(--border)",
                    background: "var(--cream)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    color: "var(--muted)",
                    textAlign: "center",
                    padding: 0,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  {selectedCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCover.src}
                      alt={`${selectedCover.label} — ${label}`}
                      style={{
                        position: "absolute",
                        top: 0,
                        height: "100%",
                        width: "200%", // full spread is 2x this slot's width
                        left: cropSide === "right" ? "-100%" : "0%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    label
                  )}
                </div>
              ))}
              <div
                style={{
                  aspectRatio: "1",
                  borderRadius: 12,
                  border: "2px dashed var(--border)",
                  background: "var(--cream)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 11,
                  color: "var(--muted)",
                  textAlign: "center",
                  padding: 4,
                }}
              >
                Preview (auto)
              </div>
            </div>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 16 }}>
              Cover and preview are generated automatically — pick your images below.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
              {pages.map((page, i) => {
                const isDupe = duplicateSlotIndices.has(i);
                return (
                  <div
                    key={i}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDrop(i, e.dataTransfer.getData("text/plain"));
                    }}
                    className={page ? "card" : undefined}
                    style={{
                      aspectRatio: "1",
                      borderRadius: 12,
                      border: page
                        ? isDupe
                          ? "2px solid #E0A020"
                          : undefined
                        : "2px dashed var(--border)",
                      padding: page ? 8 : 4,
                      boxShadow: page ? "0 2px 10px rgba(0,0,0,0.05)" : "none",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      color: page ? "var(--ink)" : "var(--muted)",
                      textAlign: "center",
                    }}
                  >
                    {page ? (
                      <>
                        {page.exampleImage && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={coloringPageThumbUrl(page.exampleImage)}
                            alt=""
                            style={{ width: 32, height: 32, objectFit: "cover", borderRadius: 8, marginBottom: 4 }}
                          />
                        )}
                        <span>{page.title}</span>
                        {isDupe && (
                          <span style={{ color: "#B8891F", fontSize: 10, marginTop: 2 }}>
                            Already used
                          </span>
                        )}
                      </>
                    ) : (
                      `Image ${i + 1}`
                    )}
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: 14, color: "var(--muted)", marginTop: 14 }}>
              {filledCount} of {contentPageCount} images chosen ({format}
              {format === "A5" ? `, folded from ${foldedFrom === "A4" ? "A4" : "US Letter"}` : ""}, {pageCount}-page book)
            </p>
            {duplicateSlotIndices.size > 0 && (
              <p style={{ fontSize: 13, color: "#B8891F", marginTop: 6, fontWeight: 600 }}>
                Some images are used more than once in this book.
              </p>
            )}
          </div>

          {/* Right: options panel */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>
                Mode
              </label>
              <select value={mode} onChange={(e) => setMode(e.target.value as BookMode)}>
                {MODE_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 4 }}>
                Capped at {MAX_COLORS_PER_OUTLINE} colors per image.
              </p>
            </div>

            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>
                Guangna set
              </label>
              <select value={guangnaSetKey} onChange={(e) => setGuangnaSetKey(e.target.value)}>
                {SET_OPTIONS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>
                This book belongs to
              </label>
              <input
                type="text"
                placeholder="Name"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>
                Font
              </label>
              <select value={font} onChange={(e) => setFont(e.target.value)}>
                {FONT_OPTIONS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600, display: "block", marginBottom: 4 }}>
                Cover
              </label>
              {format === "A4" ? (
                <p style={{ fontSize: 12, color: "var(--muted)" }}>A4-format covers coming soon.</p>
              ) : (
                <div style={{ display: "flex", gap: 8 }}>
                  {availableCovers.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCoverId(c.id)}
                      style={{
                        flex: 1,
                        padding: 0,
                        border: coverId === c.id ? "3px solid var(--pink)" : "2px solid var(--border)",
                        borderRadius: 10,
                        overflow: "hidden",
                        cursor: "pointer",
                        background: "none",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={c.src} alt={c.label} style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover", display: "block" }} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              disabled={!isComplete}
              onClick={() => {
                const book = buildBookObject();
                // TODO: replace with the real generation-trigger call.
                console.log("Book ready to submit:", book);
              }}
              className="btn-primary"
              style={{ marginTop: 4 }}
            >
              {isComplete
                ? "Continue"
                : `Choose ${contentPageCount - filledCount} more image${contentPageCount - filledCount === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
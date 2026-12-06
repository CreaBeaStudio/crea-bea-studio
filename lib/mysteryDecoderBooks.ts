// Mystery Decoder -- book list + book data loading, shared by the
// customer page (MysteryDecoderCustom.tsx) and the admin page
// (MysteryDecoderAdmin.tsx).
//
// WHY THIS FILE EXISTS: the list of available books used to be typed
// into MysteryDecoderCustom.tsx by hand, so adding a book meant editing
// code. Now the list lives in ONE data file, public/mystery-decoder/books.json:
//
//   [ { "slug": "princess-vol1", "title": "Princess Vol 1" }, ... ]
//
// and each book's data sits next to it as public/mystery-decoder/<slug>.json
// (an array of { line, label, hex }). Adding a book = adding two things
// to that folder (the book's json + one line in books.json). The admin
// page produces both for you from your Excel file.
//
// FALLBACK_BOOKS below is only a safety net, used if books.json can't be
// loaded (for example it was forgotten in a deploy). It is NOT the
// source of truth -- books.json is.
//
// Save as lib/mysteryDecoderBooks.ts (crea-bea-studio).

import type { BookData } from "./mysteryDecoderMatch";

export interface BookOption {
  slug: string;
  title: string;
}

export interface RawBookEntry {
  line: string;
  label: string;
  hex: string;
}

export const BOOK_DATA_BASE = "/mystery-decoder";

export const FALLBACK_BOOKS: BookOption[] = [
  { slug: "princess-vol1", title: "Princess Vol 1" },
  { slug: "princess-vol2", title: "Princess Vol 2" },
  { slug: "great-classics-vol1", title: "Great Classics Vol 1" },
  { slug: "great-classics-vol2", title: "Great Classics Vol 2" },
  { slug: "great-classics-vol3", title: "Great Classics Vol 3" },
  { slug: "great-classics-vol4", title: "Great Classics Vol 4" },
  { slug: "great-classics-vol11", title: "Great Classics Vol 11" },
  { slug: "great-classics-vol13", title: "Great Classics Vol 13" },
  { slug: "tres-grands-classiques", title: "Tres Grands Classiques" },
  { slug: "fantastiques", title: "Fantastiques" },
  { slug: "mondes-fantastiques", title: "Mondes Fantastiques" },
  { slug: "heros-vs-villains", title: "Heros vs Villains" },
  { slug: "special-portraits", title: "Special Portraits" },
  { slug: "pokemon", title: "Pokemon" },
];

function isBookOption(x: unknown): x is BookOption {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.slug === "string" && o.slug !== "" && typeof o.title === "string";
}

/** Loads the list of books published on the site. `fromManifest` is false
 * when books.json could not be read and the built-in fallback list was
 * used instead (the admin page warns about that). */
export async function fetchBookList(): Promise<{ books: BookOption[]; fromManifest: boolean }> {
  try {
    const res = await fetch(`${BOOK_DATA_BASE}/books.json`, { cache: "no-store" });
    if (!res.ok) throw new Error(`books.json: ${res.status}`);
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) throw new Error("books.json is not a list");
    const books = raw.filter(isBookOption);
    if (books.length === 0) throw new Error("books.json is empty");
    return { books, fromManifest: true };
  } catch (err) {
    console.error("Could not load the Mystery Decoder book list, using fallback:", err);
    return { books: FALLBACK_BOOKS, fromManifest: false };
  }
}

const bookCache = new Map<string, BookData>();

function toBookData(slug: string, entries: RawBookEntry[]): BookData {
  return { book: slug, count: entries.length, entries };
}

/** Puts a book into the in-page cache so fetchBook() returns it without
 * touching the server. The admin page uses this to try a freshly uploaded
 * book before it is published on the site. Replaces any cached version. */
export function registerBook(slug: string, entries: RawBookEntry[]): void {
  bookCache.set(slug, toBookData(slug, entries));
}

export async function fetchBook(slug: string): Promise<BookData> {
  const cached = bookCache.get(slug);
  if (cached) return cached;
  const res = await fetch(`${BOOK_DATA_BASE}/${slug}.json`);
  if (!res.ok) throw new Error(`Failed to fetch book data for ${slug}: ${res.status}`);
  const raw: RawBookEntry[] = await res.json();
  const book = toBookData(slug, raw);
  bookCache.set(slug, book);
  return book;
}

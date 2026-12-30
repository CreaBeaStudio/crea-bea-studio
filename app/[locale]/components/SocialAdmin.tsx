"use client";
// Save as app/[locale]/components/SocialAdmin.tsx (crea-bea-studio)
// Editable PowerPoint/Keynote slides: Pinterest and TikTok (1 per set), Instagram (3 per set).
// Codes come from the decoder books. Needs: npm install pptxgenjs@4.0.1

import { useEffect, useState } from "react";
import PptxGenJS from "pptxgenjs";
import { fetchBook, fetchBookList, type BookOption } from "@/lib/mysteryDecoderBooks";
import { GUANGNA_SET_OPTIONS_FOR_DECODER, LANGUO_GROUPS, matchesForSelection } from "@/lib/mysteryDecoderSelection";
import { LANGUO_PRETTY_LABELS } from "@/lib/languoSets";

type Match = ReturnType<typeof matchesForSelection>[number];
type SetPick = { brand: "gn" | "lg"; key: string };

const PINK = "F4607A", CREAM = "FBF6F0", INK = "1A1A1A";
const DOTS = ["6B9BCB", "B497C4", "CC5A80", "DD7F6A", "F4C96A", "97C275"];

const setLabelFor = ({ brand, key }: SetPick) => {
  if (brand === "lg") return "Languo " + (LANGUO_PRETTY_LABELS[key] ?? key).replace(/^Paint (\d+) Set$/, "$1 Paint");
  const label = GUANGNA_SET_OPTIONS_FOR_DECODER.find((o) => o.key === key)?.label ?? key;
  return "Guangna " + label.replace("Classic brush-", "Brush ");
};

type Platform = "pinterest" | "instagram" | "tiktok";
const SIZES: Record<Platform, [number, number]> = { pinterest: [1000, 1500], instagram: [1080, 1350], tiktok: [1080, 1920] };
const FONT = "Poppins";
type Slide = "pin" | "cover" | "picture" | "codes";
type Pic = { data: string; w: number; h: number };
type Art = { picture: Pic; cover: Pic | null; cat: Pic };
type Text = { book: string; page: string; name: string; heading: string; hook: string };

// Reads an image, shrinks large ones, and returns it ready to place on a slide.
const loadPic = (src: string, type = "image/jpeg") =>
  new Promise<Pic>((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * s);
      canvas.height = Math.round(img.height * s);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      ok({ data: canvas.toDataURL(type, 0.92), w: canvas.width, h: canvas.height });
    };
    img.onerror = () => fail(new Error("Could not load an image"));
    img.src = src;
  });

// 1 pixel = 1 point, so Keynote shows the same slide and font sizes as the image.
const inch = (px: number) => px / 72;
const hex = (value: string) => value.replace("#", "").toUpperCase();
const rgbHex = (rgb: number[]) => rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("").toUpperCase();

function addSlide(pptx: PptxGenJS, platform: Platform, kind: Slide, art: Art, text: Text, set: string, codes: Match[]) {
  const [W, H] = SIZES[platform];
  const pin = platform === "pinterest";
  // Instagram and TikTok cover the top and bottom of a post, so their bars sit further in.
  const top = pin ? 70 : 230;
  const footer = pin ? 1400 : platform === "instagram" ? 1080 : 1500;
  const slide = pptx.addSlide();
  slide.background = { color: CREAM };

  const box = (x: number, y: number, w: number, h: number, color: string, round = 0, shape: "rect" | "roundRect" | "ellipse" = round ? "roundRect" : "rect") =>
    slide.addShape(shape, { x: inch(x), y: inch(y), w: inch(w), h: inch(h), fill: { color }, rectRadius: round || undefined });
  // A text box centred on (cx, cy). Font size is given in pixels.
  const write = (t: string, cy: number, size: number, color = INK, cx = W / 2, w = W - 80, h = size * 2) => {
    if (t) slide.addText(t, { x: inch(cx - w / 2), y: inch(cy - h / 2), w: inch(w), h: inch(h), fontFace: FONT, fontSize: size, bold: true, color, align: "center", valign: "middle", margin: 0 });
  };
  // A pink rounded box with white text in it.
  const pill = (t: string, x: number, y: number, w: number, h: number, size: number, round = 0.5) => {
    box(x, y, w, h, PINK, round);
    write(t, y + h / 2, size, "FFFFFF", x + w / 2, w - 10, h);
  };
  const place = (pic: Pic, x: number, y: number, w: number, h: number) =>
    slide.addImage({ data: pic.data, x: inch(x), y: inch(y), w: inch(w), h: inch(h) });
  const picture = (pic: Pic, from: number, to: number, maxW = W - 160) => {
    const s = Math.min(maxW / pic.w, (to - from) / pic.h);
    place(pic, (W - pic.w * s) / 2, from + (to - from - pic.h * s) / 2, pic.w * s, pic.h * s);
  };
  // Draws the code rows ending at "bottom" and returns where they start.
  const strip = (bottom: number, perRow: number, maxW: number) => {
    const rows = Math.max(1, Math.ceil(codes.length / perRow));
    const n = Math.ceil(codes.length / rows);
    const cw = Math.min(64, maxW / n);
    const ch = Math.min(cw * 1.1, 42);
    const rowH = ch * 2 + 28;
    const start = bottom - rows * rowH;
    codes.forEach((m, i) => {
      const x = (W - n * cw) / 2 + (i % n) * cw;
      const y = start + Math.floor(i / n) * rowH;
      const original = hex(m.originalHex);
      const [r, g, b] = [0, 2, 4].map((p) => parseInt(original.slice(p, p + 2), 16));
      box(x + 1, y, cw - 2, ch, original);
      write(m.label, y + ch / 2, cw * 0.38, r * 0.3 + g * 0.59 + b * 0.11 < 140 ? "FFFFFF" : "000000", x + cw / 2, cw);
      box(x + 1, y + ch + 3, cw - 2, ch, rgbHex(m.matchedRgb));
      write(m.matchedCode.replace(/^(GN|HG)-/, ""), y + ch * 2 + 14, Math.min(16, cw * (m.matchedCode.startsWith("GN-") ? 0.36 : 0.23)), "444444", x + cw / 2, cw);
    });
    return start;
  };

  pill("FIRST PAGES FREE", W / 2 - 185, top, 370, 56, 26);
  DOTS.forEach((d, i) => box(W / 2 + (i < 3 ? -305 + i * 37 : 205 + (i - 3) * 37), top + 16, 24, 24, d, 0, "ellipse"));

  box(0, footer, W, pin ? H - footer : 76, PINK);
  write("creabeastudio.com", footer + (pin ? 46 : 36), pin ? 34 : 28, "FFFFFF");
  const catW = pin ? 115 : 90;
  const catH = (catW * art.cat.h) / art.cat.w;
  place(art.cat, pin ? 20 : 100, footer - catH + 14, catW, catH);

  if (kind === "cover") {
    write(text.heading, top + 95, 50);
    picture(art.cover!, top + 150, footer - 110);
    pill(text.hook, 220, footer - 320, W - 440, 145, 40, 0.25);
  } else if (kind === "picture") {
    picture(art.picture, top + 75, footer - 125);
    box(355, footer - 290, W - 710, 100, CREAM, 0.5);
    write(`Color codes for\n${set}`, footer - 240, 30, INK, W / 2, W - 720, 100);
    pill("Swipe for Color Codes 👉", 570, footer - 87, 435, 62, 24);
  } else if (pin) {
    write("Mystery Decoder", 180, 60);
    write(`${text.book} -`, 250, 44);
    write(set, 300, 44);
    const codesTop = strip(1140, 30, 850);
    picture(art.picture, 345, codesTop - 30, 470);
    pill(`Original &\n${set} Codes\n👇`, 745, 660, 235, 180, 22, 0.15);
    write(`Page ${text.page} ${text.name}`.trim(), 1215, 40, INK, W / 2, W - 300, 130);
    pill("Color Codes 👇", 310, 1316, 375, 56, 28);
  } else {
    write("Mystery Decoder", top + 110, 60);
    write(`${text.book} - ${set}`, top + 165, 34);
    write(`Page ${text.page} ${text.name}`.trim(), footer - 40, 30, INK, W / 2, W - 200);
    const codesTop = strip(footer - 70, 15, 650);
    picture(art.picture, top + 200, codesTop - 20);
  }
}

const field: React.CSSProperties = { display: "block", width: "100%", maxWidth: 440, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8, marginBottom: 10 };
const picked = (e: React.ChangeEvent<HTMLSelectElement>) => Array.from(e.target.selectedOptions, (o) => o.value);

export default function SocialAdmin() {
  const [books, setBooks] = useState<BookOption[]>([]);
  const [slug, setSlug] = useState("");
  const [pages, setPages] = useState<string[]>([]);
  const [page, setPage] = useState("");
  const [gn, setGn] = useState<string[]>([]);
  const [lg, setLg] = useState<string[]>([]);
  const [picture, setPicture] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [heading, setHeading] = useState("Mystery Nuanciers");
  const [hook, setHook] = useState("Love Mystery Coloring hate guessing colors?");
  const [platform, setPlatform] = useState<Platform>("pinterest");
  const [message, setMessage] = useState("");

  useEffect(() => { fetchBookList().then((r) => { setBooks(r.books); setSlug(r.books[0]?.slug ?? ""); }); }, []);
  useEffect(() => {
    if (!slug) return;
    fetchBook(slug).then((b) => {
      const lines = Array.from(new Set(b.entries.map((e) => String(e.line))));
      setPages(lines);
      setPage(lines[0] ?? "");
    }).catch(() => setMessage("Could not load that book."));
  }, [slug]);

  const sets: SetPick[] = [...gn.map((key) => ({ brand: "gn" as const, key })), ...lg.map((key) => ({ brand: "lg" as const, key }))];

  const download = async () => {
    setMessage("Making slides...");
    try {
      const art: Art = {
        picture: await loadPic(URL.createObjectURL(picture!)),
        cover: platform === "instagram" && cover ? await loadPic(URL.createObjectURL(cover)) : null,
        cat: await loadPic("/marketing/cat-logo.png", "image/png"),
      };
      const book = await fetchBook(slug);
      const text: Text = { book: books.find((b) => b.slug === slug)?.title ?? slug, page, name, heading, hook };
      const pptx = new PptxGenJS();
      pptx.defineLayout({ name: "SOCIAL", width: inch(SIZES[platform][0]), height: inch(SIZES[platform][1]) });
      pptx.layout = "SOCIAL";
      for (const s of sets) {
        const codes = matchesForSelection(book, {
          guangnaSetKeys: s.brand === "gn" ? [s.key] : [],
          languoSetKeys: s.brand === "lg" ? [s.key] : [],
          extraCodesText: "",
        }).filter((m) => String(m.line) === page);
        const kinds: Slide[] = platform === "instagram" ? ["cover", "picture", "codes"] : ["pin"];
        kinds.forEach((kind) => addSlide(pptx, platform, kind, art, text, setLabelFor(s), codes));
      }
      await pptx.writeFile({ fileName: `${slug}-page-${page}-${platform}.pptx` });
      setMessage("Downloaded. Open it in Keynote or PowerPoint.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  const ready = picture && page && sets.length > 0 && (platform !== "instagram" || cover);

  return (
    <div>
      <h1>Social images</h1>
      <select aria-label="Platform" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} style={field}>
        <option value="pinterest">Pinterest (1000 x 1500, 1 image)</option>
        <option value="tiktok">TikTok (9:16, 1 image)</option>
        <option value="instagram">Instagram (1080 x 1350, 3 images)</option>
      </select>
      <select aria-label="Book" value={slug} onChange={(e) => setSlug(e.target.value)} style={field}>
        {books.map((b) => <option key={b.slug} value={b.slug}>{b.title}</option>)}
      </select>
      <label>Page
        <select value={page} onChange={(e) => setPage(e.target.value)} style={field}>
          {pages.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <input aria-label="Picture name" placeholder="Name under the codes (optional)" value={name} onChange={(e) => setName(e.target.value)} style={field} />
      <label>Page picture<input type="file" accept="image/*" onChange={(e) => setPicture(e.target.files?.[0] ?? null)} style={field} /></label>
      <label>Cover for slide 1 (Instagram only)<input type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} style={field} /></label>
      <input aria-label="Cover title" value={heading} onChange={(e) => setHeading(e.target.value)} style={field} />
      <input aria-label="Cover text" value={hook} onChange={(e) => setHook(e.target.value)} style={field} />
      <label>Guangna sets (Cmd-click for more than one)
        <select multiple size={8} value={gn} onChange={(e) => setGn(picked(e))} style={field}>
          {GUANGNA_SET_OPTIONS_FOR_DECODER.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </label>
      <label>Languo sets
        <select multiple size={8} value={lg} onChange={(e) => setLg(picked(e))} style={field}>
          {Object.values(LANGUO_GROUPS).flat().map((k) => <option key={k} value={k}>{LANGUO_PRETTY_LABELS[k] ?? k}</option>)}
        </select>
      </label>
      <button className="btn-primary" disabled={!ready} onClick={download} style={{ padding: "8px 18px" }}>Download slides</button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}

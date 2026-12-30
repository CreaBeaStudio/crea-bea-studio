"use client";
import Image from "next/image";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SetAutocomplete from "../components/SetAutocomplete";
import { useState, useMemo, useRef, useId } from "react";
import { useTranslations, useLocale } from "next-intl";
import { GN_COLORS, GN_METALLIC_IDS, GUANGNA_SETS, SET_OPTIONS, rgbToHex } from "../../../lib/guangna";
import {
  LANGUO_COLORS,
  LANGUO_IDS,
  LANGUO_METALLIC_IDS,
  LANGUO_GLITTER_IDS,
  normalizeLanguoExtraCode,
} from "../../../lib/languo";
import { LANGUO_SETS, LANGUO_SET_OPTIONS } from "../../../lib/languoSets";
// This file must be saved as app/[locale]/guangna-reference/page.tsx --
// Next.js only turns it into a route at that exact path/filename. The
// route (and folder name) stays "guangna-reference" on purpose so
// existing links and SEO keep working, even though the page itself is
// now called "Reference Guide" and covers Guangna AND Languo.
// lib/ lives at the project root, so that's 3 levels up from here.
//
// What this page does (three cards):
//   1. Find a code: type a Guangna OR Languo code, see its color and
//      which sets contain it. The brand is detected automatically.
//   2. Browse a set: pick a brand, then a set, see all its colors.
//   3. Compare two sets: pick a brand, then two sets of that brand, see
//      which colors are only in one of them and which are in both.
//      Sets are only compared within one brand, because a Guangna code
//      and a Languo code are never the same thing -- for matching
//      colors ACROSS brands, the Brand Converter is the right tool.
//
// Translations live in the "ReferenceGuide" namespace (messages/<locale>.json).
//
// Languo sets come from lib/languoSets.ts (LANGUO_SETS / LANGUO_SET_OPTIONS),
// the FULL list including Gel / PLUS / LanguoxQimiart -- not the filtered
// Swatch Creator list.

type Rgb = [number, number, number];
type Brand = "guangna" | "languo";
type SetOption = { key: string; label: string };

// Loose casts so this page doesn't depend on the exact declared types
// of the set tables; both are "set key -> list of codes".
const GN_SETS = GUANGNA_SETS as unknown as Record<string, string[]>;
const LG_SETS: Record<string, string[]> = Object.fromEntries(Object.entries(LANGUO_SETS).map(([k, v]) => [k, v.codes]));
const LG_RAW_OPTIONS = LANGUO_SET_OPTIONS as unknown as { key: string; label?: string }[];

const naturalSort = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

// Guangna codes + Languo codes, each list already sorted ascending.
const ALL_CODES: string[] = [
  ...Object.keys(GN_COLORS).sort(naturalSort),
  ...LANGUO_IDS,
];
const MAX_SUGGESTIONS = 8;

// Prefixes a Guangna set's label with its base key -- e.g. "GN.8101-288
// (288 colors)" + "Classic brush-288" becomes "GN.8101 - Classic brush-288".
// Strips the "(NNN colors)" parenthetical first, then any trailing
// "-NNN" count suffix, but keeps letter suffixes intact (so
// "GN.8109A-12 (12 colors)" becomes "GN.8109A", not "GN.8109").
function setDisplayLabel(s: { label: string; key: string }): string {
  const basePrefix = s.key.split(" (")[0].replace(/-\d+$/, "");
  return `${basePrefix} - ${s.label}`;
}

const GN_OPTIONS: SetOption[] = SET_OPTIONS.map(s => ({ key: s.key, label: setDisplayLabel(s) }));
const LG_OPTIONS: SetOption[] = LG_RAW_OPTIONS.map(s => ({ key: s.key, label: s.label ?? s.key }));

const optionsFor = (brand: Brand): SetOption[] => (brand === "guangna" ? GN_OPTIONS : LG_OPTIONS);
const setsFor = (brand: Brand): Record<string, string[]> => (brand === "guangna" ? GN_SETS : LG_SETS);

// One lookup for any code, either brand. A Guangna code (GN-..., HG-...)
// and a Languo code (BR-702, SG-420G, ...) never collide, so a code on
// its own is enough to know which brand it belongs to.
type ColorInfo = { brand: Brand; rgb: Rgb; name: string };
function getColor(code: string): ColorInfo | null {
  const gn = GN_COLORS[code];
  if (gn) return { brand: "guangna", rgb: [gn[0], gn[1], gn[2]], name: String(gn[3]) };
  const lg = LANGUO_COLORS[code];
  if (lg) return { brand: "languo", rgb: lg, name: "" };
  return null;
}

// Short label under a swatch: Guangna drops its "GN-" prefix (as before),
// Languo codes are shown in full.
function shortCode(code: string): string {
  return GN_COLORS[code] ? code.replace(/^GN-?/i, "") : code;
}

// Turns whatever the person typed into a real code (or null).
// Guangna: "330", "GN-330", "HG-A01", "A01".  Languo: "BR-702", "br702",
// "SG-420" (auto-corrected to SG-420G), "BG-201-L".
function resolveCode(typed: string): string | null {
  const withoutGN = typed.replace(/^GN-?/i, "");
  const withoutHG = typed.replace(/^HG-?/i, "");
  if (/^\d+$/.test(withoutGN) && GN_COLORS[`GN-${withoutGN}`]) return `GN-${withoutGN}`;
  if (/^[A-Z]\d{2}$/.test(withoutHG) && GN_COLORS[`HG-${withoutHG}`]) return `HG-${withoutHG}`;
  if (LANGUO_COLORS[typed]) return typed;
  return normalizeLanguoExtraCode(typed);
}

// Noise-overlay protection, same technique as Color/Legend/Languo
// converters, so a browser eyedropper/color-picker samples noisy
// pixels instead of the exact marker color. Each instance gets its
// own filter id via useId() -- reusing a static id across multiple
// <svg> elements on the same page is invalid HTML.
function Swatch({ rgb, size = 40 }: { rgb: Rgb; size?: number }) {
  const filterId = useId();
  const hex = rgbToHex(rgb);
  return (
    <div style={{ position: "relative", width: size, height: size, borderRadius: 8, overflow: "hidden", flexShrink: 0, border: "2px solid rgba(0,0,0,0.1)" }}>
      <div style={{ position: "absolute", inset: 0, background: hex }} />
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.18, pointerEvents: "none", userSelect: "none" }} xmlns="http://www.w3.org/2000/svg">
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="4" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,rgba(255,255,255,0.25) 0%,transparent 60%)", pointerEvents: "none" }} />
    </div>
  );
}

// A grid of swatches with the code underneath each one. Works for
// Guangna and Languo codes alike.
function SwatchGrid({ codes }: { codes: string[] }) {
  return (
    <div className="ref-swatch-grid">
      {codes.map(code => {
        const info = getColor(code);
        if (!info) return null;
        return (
          <div key={code} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }} title={info.name || code}>
            <Swatch rgb={info.rgb} size={40} />
            <span style={{ fontSize: 10, color: "var(--muted)", fontWeight: 600 }}>{shortCode(code)}</span>
          </div>
        );
      })}
    </div>
  );
}

// Guangna / Languo switch used by the "Browse a set" and "Compare two
// sets" cards.
function BrandToggle({ value, onChange }: { value: Brand; onChange: (b: Brand) => void }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
      {(["guangna", "languo"] as Brand[]).map(b => {
        const active = value === b;
        return (
          <button
            key={b}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(b)}
            style={{
              flex: 1, padding: "8px 12px", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: "pointer",
              border: "2px solid var(--pink)",
              background: active ? "var(--pink)" : "white",
              color: active ? "white" : "var(--pink)",
            }}
          >
            {b === "guangna" ? "Guangna" : "Languo"}
          </button>
        );
      })}
    </div>
  );
}

type CodeResult = {
  code: string;
  brand: Brand;
  name: string;
  rgb: Rgb;
  sets: string[];
  isMetallic: boolean;
  isGlitter: boolean;
};

export default function ReferenceGuide() {
  const t = useTranslations("ReferenceGuide");
  const locale = useLocale();

  // ── Find a code ───────────────────────────────────────────────────
  const [codeInput, setCodeInput] = useState("");
  const [showCodeSuggestions, setShowCodeSuggestions] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeResult, setCodeResult] = useState<CodeResult | null>(null);
  const codeBlurTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Custom autocomplete instead of a native <datalist> -- only shows a
  // short filtered slice, and only once the person has typed something.
  const codeSuggestions = useMemo(() => {
    const q = codeInput.trim().toUpperCase();
    if (!q) return [];
    return ALL_CODES.filter(code => code.includes(q)).slice(0, MAX_SUGGESTIONS);
  }, [codeInput]);

  const lookupCode = (raw?: string) => {
    const typed = (raw ?? codeInput).trim().toUpperCase();
    if (!typed) return;
    setCodeError(null);

    const code = resolveCode(typed);
    const info = code ? getColor(code) : null;
    if (code && info) {
      const options = optionsFor(info.brand);
      const sets = setsFor(info.brand);
      setCodeResult({
        code,
        brand: info.brand,
        name: info.name,
        rgb: info.rgb,
        sets: options.filter(s => sets[s.key]?.includes(code)).map(s => s.label),
        isMetallic: info.brand === "guangna" ? GN_METALLIC_IDS.includes(code) : LANGUO_METALLIC_IDS.includes(code),
        isGlitter: info.brand === "languo" && LANGUO_GLITTER_IDS.includes(code),
      });
      return;
    }

    setCodeError(t("errors.codeNotFound", { code: typed }));
    setCodeResult(null);
  };

  const selectCodeSuggestion = (code: string) => {
    // Guangna codes are shown without their GN-/HG- prefix in the box
    // (lookup accepts both); Languo codes are shown in full.
    setCodeInput(GN_COLORS[code] ? code.replace(/^(GN|HG)-?/i, "") : code);
    setShowCodeSuggestions(false);
    lookupCode(code);
  };

  // ── Browse a set ──────────────────────────────────────────────────
  const [browseBrand, setBrowseBrand] = useState<Brand>("guangna");
  const [selectedSet, setSelectedSet] = useState("");
  const setCodes = useMemo(() => {
    const list = setsFor(browseBrand)[selectedSet];
    if (!selectedSet || !list) return [];
    return [...list].sort(naturalSort);
  }, [browseBrand, selectedSet]);

  const changeBrowseBrand = (b: Brand) => {
    setBrowseBrand(b);
    setSelectedSet("");
  };

  // ── Compare two sets ──────────────────────────────────────────────
  const [compareBrand, setCompareBrand] = useState<Brand>("guangna");
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");

  const changeCompareBrand = (b: Brand) => {
    setCompareBrand(b);
    setCompareA("");
    setCompareB("");
  };

  const compareOptions = optionsFor(compareBrand);
  const labelFor = (key: string) => compareOptions.find(o => o.key === key)?.label ?? key;
  const nameA = compareA ? labelFor(compareA) : "";
  const nameB = compareB ? labelFor(compareB) : "";

  const comparison = useMemo(() => {
    if (!compareA || !compareB) return null;
    if (compareA === compareB) return { sameSet: true as const };
    const sets = setsFor(compareBrand);
    const listA = sets[compareA];
    const listB = sets[compareB];
    if (!listA || !listB) return null;
    const setA = new Set(listA);
    const setB = new Set(listB);
    return {
      sameSet: false as const,
      totalA: setA.size,
      totalB: setB.size,
      onlyA: [...setA].filter(c => !setB.has(c)).sort(naturalSort),
      onlyB: [...setB].filter(c => !setA.has(c)).sort(naturalSort),
      both: [...setA].filter(c => setB.has(c)).sort(naturalSort),
    };
  }, [compareBrand, compareA, compareB]);

  // One short sentence that sums up the relationship between the sets.
  let compareSummary: string | null = null;
  if (comparison && !comparison.sameSet) {
    const { onlyA, onlyB, both } = comparison;
    if (onlyA.length === 0 && onlyB.length === 0) {
      compareSummary = t("compare.identical");
    } else if (onlyA.length === 0) {
      compareSummary = t("compare.subset", { small: nameA, big: nameB });
    } else if (onlyB.length === 0) {
      compareSummary = t("compare.subset", { small: nameB, big: nameA });
    } else if (both.length === 0) {
      compareSummary = t("compare.noOverlap");
    }
  }

  const sectionHeadingStyle = { fontWeight: 800, fontSize: 13, marginTop: 20, marginBottom: 2 } as const;
  const noteStyle = { fontSize: 11, color: "var(--muted)", marginBottom: 8, fontStyle: "italic" } as const;

  return (
    <>
      <style>{`
        .ref-grid { display: flex; flex-direction: column; gap: 24px; }
        .ref-swatch-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 10px; margin-top: 14px; }
      `}</style>
      <Navbar />
      <main style={{ padding: "40px 24px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ marginBottom: 12 }}>
          <Image src="/marketing/Guangna_brush.png" alt="Guangna brush" width={120} height={84} style={{ objectFit: "contain", height: "auto" }} />
        </div>
        <h1 style={{ fontFamily: "Nunito, sans-serif", color: "var(--pink)", fontWeight: 900, fontSize: "clamp(26px,4vw,40px)", marginBottom: 8 }}>
          {t("title")}
        </h1>
        <p style={{ color: "#666", marginBottom: 12 }}>
          {t("subtitle")}
        </p>

        <div className="ref-grid">
          {/* Find a code */}
          <div className="card">
            <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{t("byCode.heading")}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>{t("byCode.description")}</p>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                value={codeInput}
                onChange={e => { setCodeInput(e.target.value); setShowCodeSuggestions(true); setCodeError(null); }}
                onFocus={() => setShowCodeSuggestions(true)}
                onBlur={() => { codeBlurTimeout.current = setTimeout(() => setShowCodeSuggestions(false), 120); }}
                onKeyDown={e => { if (e.key === "Enter") lookupCode(); }}
                placeholder={t("byCode.placeholder")}
                style={{ width: "100%" }}
                autoComplete="off"
              />
              {showCodeSuggestions && codeSuggestions.length > 0 && (
                <div style={{
                  position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 10,
                  background: "white", border: "2px solid var(--border)", borderRadius: 10,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.1)", overflow: "hidden", maxHeight: 260, overflowY: "auto",
                }}>
                  {codeSuggestions.map(code => (
                    <button
                      key={code}
                      // onMouseDown fires before the input's onBlur, so the
                      // click registers before the suggestion list closes.
                      onMouseDown={() => { if (codeBlurTimeout.current) clearTimeout(codeBlurTimeout.current); selectCodeSuggestion(code); }}
                      style={{
                        display: "block", width: "100%", textAlign: "left", padding: "9px 14px",
                        border: "none", background: "white", cursor: "pointer", fontSize: 13, fontWeight: 600,
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = "var(--cream)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "white")}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="btn-primary" onClick={() => lookupCode()} disabled={!codeInput.trim()}
              style={{ width: "100%", marginTop: 10, opacity: !codeInput.trim() ? 0.6 : 1 }}>
              {t("byCode.button")}
            </button>
            {codeError && <p style={{ fontSize: 12, color: "var(--pink)", marginTop: 8, fontWeight: 600 }}>{codeError}</p>}

            {codeResult && (
              <div style={{ marginTop: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: 12, borderRadius: 10, background: "var(--cream)", marginBottom: 14 }}>
                  <Swatch rgb={codeResult.rgb} size={44} />
                  <div>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>{codeResult.code}</div>
                    <div style={{ color: "#555", fontSize: 12 }}>
                      {codeResult.brand === "guangna" ? `Guangna · ${codeResult.name}` : "Languo"}
                    </div>
                  </div>
                </div>
                {codeResult.isMetallic && <p style={noteStyle}>{t("byCode.metallicNote")}</p>}
                {codeResult.isGlitter && <p style={noteStyle}>{t("byCode.glitterNote")}</p>}
                {codeResult.code.startsWith("HG-") && <p style={noteStyle}>{t("byCode.hgNote")}</p>}
                {codeResult.sets.length > 0 ? (
                  <>
                    <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8, fontWeight: 600 }}>
                      {t("byCode.foundIn", { count: codeResult.sets.length })}
                    </p>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "#444", lineHeight: 1.8 }}>
                      {codeResult.sets.map(label => <li key={label}>{label}</li>)}
                    </ul>
                  </>
                ) : (
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>{t("byCode.notInAnySet")}</p>
                )}
              </div>
            )}
          </div>

          {/* Browse a set */}
          <div className="card">
            <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{t("bySet.heading")}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>{t("bySet.description")}</p>
            <BrandToggle value={browseBrand} onChange={changeBrowseBrand} />
            <SetAutocomplete
              key={`browse-${browseBrand}`}
              value={selectedSet}
              onChange={setSelectedSet}
              options={optionsFor(browseBrand)}
              noneLabel={t("bySet.noneSelected")}
            />

            {selectedSet && (
              <>
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 14, marginBottom: 4, fontWeight: 600 }}>
                  {t("bySet.codeCount", { count: setCodes.length })}
                </p>
                <SwatchGrid codes={setCodes} />
              </>
            )}
          </div>

          {/* Compare two sets */}
          <div className="card">
            <h3 style={{ fontWeight: 800, fontSize: 15, marginBottom: 8 }}>{t("compare.heading")}</h3>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>{t("compare.description")}</p>
            <BrandToggle value={compareBrand} onChange={changeCompareBrand} />

            <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>{t("compare.setA")}</p>
            <SetAutocomplete
              key={`compare-a-${compareBrand}`}
              value={compareA}
              onChange={setCompareA}
              options={compareOptions}
              noneLabel={t("compare.noneSelected")}
            />
            <p style={{ fontSize: 12, fontWeight: 700, marginTop: 14, marginBottom: 6 }}>{t("compare.setB")}</p>
            <SetAutocomplete
              key={`compare-b-${compareBrand}`}
              value={compareB}
              onChange={setCompareB}
              options={compareOptions}
              noneLabel={t("compare.noneSelected")}
            />

            {comparison?.sameSet && (
              <p style={{ fontSize: 12, color: "var(--pink)", marginTop: 12, fontWeight: 600 }}>
                {t("compare.sameSetWarning")}
              </p>
            )}

            {comparison && !comparison.sameSet && (
              <div style={{ marginTop: 18 }}>
                <div style={{ padding: 12, borderRadius: 10, background: "var(--cream)", fontSize: 13, lineHeight: 1.7 }}>
                  <div><strong>{nameA}:</strong> {t("compare.totalColors", { count: comparison.totalA })}</div>
                  <div><strong>{nameB}:</strong> {t("compare.totalColors", { count: comparison.totalB })}</div>
                  <div><strong>{t("compare.inBoth", { count: comparison.both.length })}</strong></div>
                </div>

                {compareSummary && (
                  <p style={{ fontSize: 13, fontWeight: 700, marginTop: 12 }}>{compareSummary}</p>
                )}

                <h4 style={sectionHeadingStyle}>{t("compare.onlyIn", { set: nameA, count: comparison.onlyA.length })}</h4>
                {comparison.onlyA.length > 0
                  ? <SwatchGrid codes={comparison.onlyA} />
                  : <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{t("compare.nothingHere")}</p>}

                <h4 style={sectionHeadingStyle}>{t("compare.onlyIn", { set: nameB, count: comparison.onlyB.length })}</h4>
                {comparison.onlyB.length > 0
                  ? <SwatchGrid codes={comparison.onlyB} />
                  : <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{t("compare.nothingHere")}</p>}

                <h4 style={sectionHeadingStyle}>{t("compare.bothHeading", { count: comparison.both.length })}</h4>
                {comparison.both.length > 0
                  ? <SwatchGrid codes={comparison.both} />
                  : <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>{t("compare.nothingHere")}</p>}
              </div>
            )}
          </div>
        </div>

        <p style={{ fontSize: 13, marginTop: 24, marginBottom: 8 }}>
          {t("crossLink.swatchText")}{" "}
          <a href={`/${locale}/swatch-creator`} style={{ color: "var(--pink)", fontWeight: 700 }}>
            {t("crossLink.swatchLink")}
          </a>
        </p>
        <p style={{ fontSize: 13, marginBottom: 36 }}>
          {t("crossLink.brandText")}{" "}
          <a href={`/${locale}/languo-converter`} style={{ color: "var(--pink)", fontWeight: 700 }}>
            {t("crossLink.brandLink")}
          </a>
        </p>
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid var(--border)", textAlign: "center" }}>
          <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 10 }}>{t("donate.text")}</p>
          <a href="https://ko-fi.com/creabeastudio" target="_blank" rel="noopener noreferrer"
            style={{
              display: "inline-block", padding: "10px 22px", borderRadius: 20,
              background: "var(--pink)", color: "white", fontWeight: 700, fontSize: 13, textDecoration: "none",
            }}>
            {t("donate.button")}
          </a>
        </div>
      </main>
      <Footer />
    </>
  );
}

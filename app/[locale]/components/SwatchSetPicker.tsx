"use client";

// Save this file as app/[locale]/components/SwatchSetPicker.tsx
//
// [crea-bea-studio]
//
// NEW (2026-12-28): the "pick your sets" part of SwatchBuilder.tsx.
//   - Tiles for the predefined sets. Several can be ticked (that is the default,
//     there is no switch any more): the result is ONE set of swatch cards and a pen
//     that is in more than one set is listed once.
//   - "Not in the list?": two lists with every other set (smaller sets, series, ...).
//     Picking one adds it as a chip that can be removed again.

import { useTranslations } from "next-intl";
import type { SetTile, SetVariant } from "@/lib/swatchSets";

const BRAND_LABEL = { guangna: "Guangna", languo: "Languo" } as const;
// Product names, so hardcoded (same reasoning as in ReadyMadePacks.tsx).
const VARIANT_LABEL: Record<SetVariant, string> = { HG: "High Gloss", GP: "Gel Pens", PLUS: "Plus", QIMIART: "x Qimiart" };

const tileBase: React.CSSProperties = {
  display: "flex", flexDirection: "column", gap: 4, padding: "12px 14px", borderRadius: 12,
  border: "1px solid var(--border)", background: "white", cursor: "pointer", textAlign: "left",
  fontFamily: "inherit", color: "var(--ink)",
};
const tileSelected: React.CSSProperties = { border: "2px solid var(--pink)", background: "var(--cream-dark)", padding: "11px 13px" };

export default function SwatchSetPicker({
  tiles, others, selectedIds, onToggle,
}: {
  tiles: SetTile[];
  others: SetTile[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const t = useTranslations("swatchSets");
  const tPacks = useTranslations("readyMadePacks");

  const tileTitle = (x: SetTile) => {
    const base = `${BRAND_LABEL[x.brand]} ${tPacks("colorCount", { count: x.titleCount })}`;
    return x.variant ? `${base} · ${VARIANT_LABEL[x.variant]}` : base;
  };
  // "Classic brush-36" -> "Guangna Classic brush-36"; "Paint 96 Set" -> "Languo Paint 96 Set"
  const otherName = (x: SetTile) => (x.label.toLowerCase().startsWith(x.brand) ? x.label : `${BRAND_LABEL[x.brand]} ${x.label}`);

  const tileIds = new Set(tiles.map((x) => x.id));
  const extraSelected = others.filter((x) => selectedIds.includes(x.id) && !tileIds.has(x.id));
  const otherGuangna = others.filter((x) => x.brand === "guangna" && !selectedIds.includes(x.id));
  const otherLanguo = others.filter((x) => x.brand === "languo" && !selectedIds.includes(x.id));

  return (
    <>
      <style>{`
        .swatch-sets-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        @media (max-width: 700px) { .swatch-sets-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 480px) { .swatch-sets-grid { grid-template-columns: 1fr; } }
      `}</style>

      <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 10px" }}>{t("tilesHint")}</p>
      <div className="swatch-sets-grid">
        {tiles.map((x) => {
          const selected = selectedIds.includes(x.id);
          return (
            <button key={x.id} type="button" aria-pressed={selected} onClick={() => onToggle(x.id)} style={{ ...tileBase, ...(selected ? tileSelected : {}) }}>
              <span style={{ fontSize: 13.5, fontWeight: 800 }}>
                {selected ? "☑ " : "☐ "}
                {tileTitle(x)}
              </span>
            </button>
          );
        })}
      </div>

      <p style={{ fontSize: 13.5, fontWeight: 700, margin: "18px 0 2px" }}>{t("otherSetsTitle")}</p>
      <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 8px" }}>{t("otherSetsHint")}</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <select
          aria-label={t("guangnaOther")}
          value=""
          onChange={(e) => { if (e.target.value) onToggle(e.target.value); }}
          style={{ flex: "1 1 220px" }}
        >
          <option value="">{t("guangnaOther")}: {t("addAnotherSet")}</option>
          {otherGuangna.map((x) => <option key={x.id} value={x.id}>{otherName(x)} ({x.count})</option>)}
        </select>
        <select
          aria-label={t("languoOther")}
          value=""
          onChange={(e) => { if (e.target.value) onToggle(e.target.value); }}
          style={{ flex: "1 1 220px" }}
        >
          <option value="">{t("languoOther")}: {t("addAnotherSet")}</option>
          {otherLanguo.map((x) => <option key={x.id} value={x.id}>{otherName(x)} ({x.count})</option>)}
        </select>
      </div>

      {extraSelected.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {extraSelected.map((x) => (
            <span key={x.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--cream-dark)", border: "2px solid var(--pink)", borderRadius: 50, padding: "4px 6px 4px 12px", fontSize: 12.5, fontWeight: 600 }}>
              {otherName(x)} ({x.count})
              <button type="button" onClick={() => onToggle(x.id)} aria-label={t("removeSet", { name: otherName(x) })} style={{ border: "none", background: "white", borderRadius: "50%", width: 18, height: 18, cursor: "pointer", fontSize: 12, lineHeight: "18px", padding: 0 }}>×</button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}

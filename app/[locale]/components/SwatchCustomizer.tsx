"use client";

// Save this file as app/[locale]/components/SwatchCustomizer.tsx
//
// [crea-bea-studio]
//
// The arrange panel: drag & drop (or tap + "Move here") and remove pens.
// Pens are picked on the selection page, so there is no add panel here, and
// no codes are shown under the colors.

import { useState } from "react";
import { useTranslations } from "next-intl";
import { MASTER_FAMILIES } from "@/lib/masterOrderData";
import { printLabel, resolveItem } from "@/lib/swatchPdf";
import { FAM_KEYS, countPens, movePen, removeFamily, removePen } from "@/lib/swatchCustom";
import type { CustomState, FamKey } from "@/lib/swatchCustom";

const link: React.CSSProperties = { border: "none", background: "none", cursor: "pointer", color: "var(--pink)", fontSize: 13, fontWeight: 600 };
const corner: React.CSSProperties = { position: "absolute", top: 2, width: 16, height: 16, borderRadius: "50%", background: "rgba(255,255,255,0.85)", border: "none", cursor: "pointer", fontSize: 11, lineHeight: "16px", padding: 0 };

export default function SwatchCustomizer({ cust, start, onChange }: { cust: CustomState; start: CustomState; onChange: (next: CustomState) => void }) {
  const t = useTranslations("swatchCustom");
  const [history, setHistory] = useState<CustomState[]>([]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const arrange = (t.raw("howTo.steps") as { text: string; subSteps?: string[] }[])[1];
  const total = countPens(cust);

  const apply = (next: CustomState) => {
    setHistory((h) => [...h.slice(-9), cust]);
    onChange(next);
  };
  const undo = () => {
    onChange(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setPicked(null);
  };
  const move = (code: string, to: FamKey, before: string | null) => {
    const next = movePen(cust, code, to, before);
    if (next !== cust) apply(next);
    setDragging(null);
    setPicked(null);
  };

  // The family a pen started in (fixed or master order), before the customer moved it.
  const startFamily = (code: string) => FAM_KEYS.find((k) => start.lists[k].includes(code));
  const sendBack = (code: string, fam: FamKey) => {
    const original = start.lists[fam];
    const after = original.slice(original.indexOf(code) + 1);
    move(code, fam, after.find((c) => cust.lists[fam].includes(c)) ?? null);
  };

  return (
    <div>
      <ul style={{ paddingLeft: 18, marginBottom: 14, fontSize: 14, lineHeight: 1.6 }}>
        {(arrange?.subSteps ?? []).map((s, i) => <li key={i}>{s}</li>)}
      </ul>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 14, marginBottom: 8 }}>
        {history.length > 0 && <button style={link} onClick={undo}>{t("undo")}</button>}
      </div>
      {total === 0 && <p style={{ color: "var(--muted)", fontSize: 13 }}>{t("emptySelection")}</p>}
      {FAM_KEYS.map((fam) => {
        const codes = cust.lists[fam];
        if (!codes.length && dragging === null && picked === null) return null;
        const info = MASTER_FAMILIES.find((f) => f.key === fam)!;
        return (
          <div key={fam} style={{ border: "1px solid var(--border)", borderRadius: 16, marginBottom: 10, background: "white" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                {info.label} ({codes.length}){!info.colorOrder && <em style={{ fontSize: 11, color: "var(--muted)" }}> {t("notInColorOrderShort")}</em>}
              </span>
              <span style={{ display: "flex", gap: 6 }}>
                {picked && !codes.includes(picked) && (
                  <button className="btn-outline" style={{ padding: "4px 12px", fontSize: 12 }} onClick={() => move(picked, fam, null)}>{t("moveHere")}</button>
                )}
                {codes.length > 0 && (
                  <button style={link} title={t("removeFamily")} aria-label={t("removeFamily")} onClick={() => apply(removeFamily(cust, fam))}>🗑</button>
                )}
              </span>
            </div>
            <div
              style={{ padding: "0 14px 14px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(56px, 1fr))", gap: 8, minHeight: 20 }}
              onDragOver={(e) => { if (dragging) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); if (dragging) move(dragging, fam, null); }}
            >
              {codes.map((c) => {
                const it = resolveItem(c, "");
                if (!it) return null;
                const home = startFamily(c);
                return (
                  <div
                    key={c}
                    draggable
                    style={{ position: "relative", height: 44, borderRadius: 10, border: "1px solid var(--border)", background: `rgb(${it.rgb.join(",")})`, cursor: "grab", opacity: dragging === c ? 0.4 : 1, outline: picked === c ? "2px solid var(--pink)" : "none" }}
                    onClick={() => setPicked((p) => (p === c ? null : c))}
                    onDragStart={(e) => { e.dataTransfer.setData("text/plain", c); setDragging(c); }}
                    onDragEnd={() => setDragging(null)}
                    onDragOver={(e) => { if (dragging) e.preventDefault(); }}
                    onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragging) move(dragging, fam, c); }}
                  >
                    <button style={{ ...corner, right: 2 }} aria-label={t("a11y.remove", { code: printLabel(it) })} onClick={(e) => { e.stopPropagation(); apply(removePen(cust, c)); }}>×</button>
                    {home && home !== fam && (
                      <button style={{ ...corner, left: 2 }} aria-label={t("a11y.moveBack", { code: printLabel(it) })} title={t("a11y.moveBack", { code: printLabel(it) })} onClick={(e) => { e.stopPropagation(); sendBack(c, home); }}>⇱</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

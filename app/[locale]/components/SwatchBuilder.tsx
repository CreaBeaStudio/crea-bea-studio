"use client";

// Save this file as app/[locale]/components/SwatchBuilder.tsx  (REPLACES the old file)
//
// [crea-bea-studio]
//
// UPDATED (step 5, checkout): the "Download full set" button now works.
//
//   - A set of FREE_COLOR_LIMIT swatches or fewer is free: the full PDF is
//     built in the browser straight away, no payment.
//   - A bigger set is paid: the selection is saved on the server
//     (/api/submit-swatch-order), a Stripe checkout is created
//     (/api/create-swatch-checkout) and opens in a new tab. After payment
//     the customer lands on /swatch-download, which builds the PDF.
//   - The price shown under the buttons comes from lib/swatchPricing.ts,
//     the same function the server uses to charge, so they always match.
//
// SWITCH: the paid button only works when
//   NEXT_PUBLIC_ENABLE_SWATCH_PURCHASE=true
// is set. Put it in .env.local and in Vercel's PREVIEW environment while
// testing, and leave it OFF in Production until the Stripe go-live.
//
// New translation keys needed in the "swatchSets" namespace (see the
// chat message for the English text): fullSetPrice, openingCheckout,
// checkoutError.
//
// ONE flow for all swatch cards:
//   1. PICK    Tick the sets you own (several is the default). Sets that are not in the
//              tiles can be added from the "Add another set" lists. Click Start.
//   2. OVERVIEW  The swatch order, grouped by color family, colors only (no codes).
//              Buttons: Download free preview | Download full set | Customize / change order.
//   3. CUSTOMIZE  The editor (SwatchCustomizer.tsx): add single markers, drag & drop
//              between families, reorder. Same download buttons, plus "Back to overview".
//
// Every PDF is built on demand in the browser by lib/swatchDocument.ts.

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { buildOtherSets, buildSetTiles, codesOfTiles } from "@/lib/swatchSets";
import { FAM_KEYS, addPens, allCodes, countPens, emptyState, toGroups } from "@/lib/swatchCustom";
import type { CustomState, FamKey } from "@/lib/swatchCustom";
import { countSwatchCards, renderSwatchDocument } from "@/lib/swatchDocument";
import { renderFreePreview } from "@/lib/swatchFreePreview";
import { SHAPE_SURCHARGE_EUR, SWATCH_SHAPES, type SwatchShape } from "@/lib/swatchShapes";
import { normalizeExtraCode } from "@/lib/guangna";
import { normalizeLanguoExtraCode } from "@/lib/languo";
import { groupsFromCodes } from "@/lib/swatchGroups";
import type { HeaderHolePos } from "@/lib/swatchPdf";
import { FREE_COLOR_LIMIT } from "@/lib/lemonSqueezyPricing";
import { calculateSwatchPriceCents } from "@/lib/swatchPricing";
import SwatchSetPicker from "./SwatchSetPicker";
import WithdrawalConsent from "./WithdrawalConsent";
import SwatchCustomizer from "./SwatchCustomizer";

const ENABLE_PURCHASE = process.env.NEXT_PUBLIC_ENABLE_SWATCH_PURCHASE === "true";

// Same anti-color-picker noise as the rest of the page.
const NOISE_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>`
  );

function Chip({ rgb }: { rgb: [number, number, number] }) {
  return (
    <div style={{ position: "relative", height: 34, borderRadius: 6, overflow: "hidden", border: "1px solid var(--border)" }}>
      <div style={{ position: "absolute", inset: 0, background: `rgb(${rgb[0]},${rgb[1]},${rgb[2]})` }} />
      <div
        style={{
          position: "absolute", inset: 0, backgroundImage: `url("${NOISE_SVG}")`, backgroundSize: "48px 48px",
          mixBlendMode: "overlay", opacity: 0.4, pointerEvents: "none",
        }}
      />
    </div>
  );
}

type Phase = "pick" | "overview" | "customize";

const linkBtn: React.CSSProperties = { border: "none", background: "none", cursor: "pointer", color: "var(--pink)", fontSize: 13, fontWeight: 600, padding: 0 };

export default function SwatchBuilder() {
  const t = useTranslations("swatchSets");
  const tOpt = useTranslations("swatchCreator");
  const locale = useLocale();

  const { tiles, others, byId } = useMemo(() => {
    const tl = buildSetTiles();
    const ot = buildOtherSets(new Set(tl.map((x) => x.key)));
    return { tiles: tl, others: ot, byId: new Map([...tl, ...ot].map((x) => [x.id, x])) };
  }, []);

  const [open, setOpen] = useState(true);
  const [phase, setPhase] = useState<Phase>("pick");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [cust, setCust] = useState<CustomState>(emptyState);
  const [extra, setExtra] = useState<string[]>([]);
  const [codeText, setCodeText] = useState("");
  const [unknown, setUnknown] = useState("");
  const [holePos, setHolePos] = useState<HeaderHolePos>("left");
  const [shape, setShape] = useState<SwatchShape>("rectangle");
  const [generating, setGenerating] = useState(false);
  const [buying, setBuying] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  const toggle = (id: string) => setSelectedIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));

  // The pens of the ticked sets (duplicates removed), in the order given by
  // lib/swatchGroups.ts: the master order, or a fixed order for some single sets.
  const pickState = useMemo(() => {
    const chosen = selectedIds.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
    const base = addPens(emptyState(), [...Array.from(codesOfTiles(chosen)), ...extra]).state;
    const lists = { ...base.lists };
    for (const k of FAM_KEYS) lists[k] = [];
    for (const g of groupsFromCodes(allCodes(base)).groups) lists[g.key as FamKey] = g.items.map((it) => it.code);
    return { ...base, lists };
  }, [selectedIds, byId, extra]);
  const pickGroups = useMemo(() => toGroups(pickState), [pickState]);

  // On the first screen the buttons act on the ticked sets; after "Preview"
  // they act on the (possibly customised) selection.
  const activeState = phase === "pick" ? pickState : cust;
  const groups = useMemo(() => toGroups(activeState), [activeState]);
  const penCount = countPens(activeState);
  const cardCount = countSwatchCards(groups);
  const hasSpecial = groups.some((g) => !g.colorOrder);

  // Price and free/paid decision. Counted from the groups, the same way
  // the server counts the saved order.
  const swatchCount = groups.reduce((sum, g) => sum + g.items.length, 0);
  const isFreeSet = swatchCount <= FREE_COLOR_LIMIT;
  const priceCents = calculateSwatchPriceCents(swatchCount, shape !== "rectangle");

  const start = () => {
    setCust(pickState);
    setPhase("overview");
  };
  const addCodes = () => {
    const found: string[] = [];
    const bad: string[] = [];
    for (const tok of codeText.split(/[\s,;]+/).filter(Boolean)) {
      const id = normalizeExtraCode(tok) ?? normalizeLanguoExtraCode(tok);
      if (id && countPens(addPens(emptyState(), [id]).state) > 0) found.push(id);
      else bad.push(tok);
    }
    setExtra((prev) => Array.from(new Set([...prev, ...found])));
    setUnknown(bad.join(", "));
    setCodeText(bad.join(", "));
  };
  const reset = () => {
    setSelectedIds([]);
    setExtra([]);
    setCodeText("");
    setUnknown("");
  };

  const downloadPreview = async () => {
    if (!groups.length) return;
    setGenerating(true);
    setError("");
    try {
      await renderFreePreview(groups, holePos, FREE_COLOR_LIMIT);
    } catch {
      setError(t("downloadError"));
    } finally {
      setGenerating(false);
    }
  };

  // A set within the free limit: the full PDF, no payment.
  const downloadFreeSet = async () => {
    if (!groups.length) return;
    setGenerating(true);
    setError("");
    try {
      await renderSwatchDocument(groups, { headerHolePos: holePos, shape }, "creabeastudio-swatch-cards.pdf");
    } catch {
      setError(t("downloadError"));
    } finally {
      setGenerating(false);
    }
  };

  // A bigger set: save the order, open the Stripe checkout in a new tab.
  // The blank tab is opened FIRST, inside the click, so popup blockers allow
  // it; it is pointed at the checkout once the server has answered. If the
  // browser still blocks it, the current tab is used instead (the order is
  // already saved, so nothing is lost).
  const buyFullSet = async () => {
    if (!groups.length) return;
    setBuying(true);
    setError("");
    const tab = window.open("", "_blank");
    try {
      const saved = await fetch("/api/submit-swatch-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groups, options: { headerHolePos: holePos, shape } }),
      });
      const savedData = await saved.json();
      if (!saved.ok || !savedData.orderId) throw new Error(savedData.error || "SAVE_FAILED");

      const checkout = await fetch("/api/create-swatch-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: savedData.orderId, locale, withdrawalConsent: agreed }),
      });
      const checkoutData = await checkout.json();
      if (!checkout.ok || !checkoutData.url) throw new Error(checkoutData.error || "CHECKOUT_FAILED");

      if (tab) tab.location.href = checkoutData.url;
      else window.location.href = checkoutData.url;
    } catch {
      if (tab) tab.close();
      setError(t("checkoutError"));
    } finally {
      setBuying(false);
    }
  };

  // Only on your own computer (npm run dev): test the full PDF without paying.
  const testFullSet = () =>
    renderSwatchDocument(groups, { headerHolePos: holePos, shape }, "test-full-set.pdf");

  const summary = (
    <>
      <p style={{ fontSize: 14, fontWeight: 700, margin: "0 0 4px" }}>{t("summary", { pens: penCount, cards: cardCount })}</p>
      {hasSpecial && <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 10px", fontStyle: "italic" }}>{t("notInColorOrder")}</p>}
    </>
  );

  const options = (
    <>
      <label style={{ display: "inline-flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
        {tOpt("options.bundleHole")}
        <select value={holePos} onChange={(e) => setHolePos(e.target.value as HeaderHolePos)}>
          <option value="none">{tOpt("options.holeNone")}</option>
          <option value="left">{tOpt("options.holeLeft")}</option>
          <option value="center">{tOpt("options.holeCenter")}</option>
          <option value="right">{tOpt("options.holeRight")}</option>
        </select>
      </label>
      <label style={{ display: "inline-flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 600, marginBottom: 12, marginLeft: 16 }}>
        {t("shapeLabel")}
        <select value={shape} onChange={(e) => setShape(e.target.value as SwatchShape)}>
          {SWATCH_SHAPES.map((s) => (
            <option key={s} value={s}>
              {t(`shapes.${s}`)}{s === "rectangle" ? "" : ` (+ €${SHAPE_SURCHARGE_EUR.toFixed(2)})`}
            </option>
          ))}
        </select>
      </label>
      {shape !== "rectangle" && <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 8px" }}>{t("shapeNote")}</p>}
    </>
  );

  // Consent, buttons and price. "first" is the button that differs per screen.
  const purchase = (first: React.ReactNode, last?: React.ReactNode) => (
    <>
      {error && <div style={{ background: "#FFF0F0", border: "1.5px solid var(--pink)", borderRadius: 12, padding: 10, color: "#c62828", fontSize: 13, marginBottom: 10 }}>⚠️ {error}</div>}
      {!isFreeSet && ENABLE_PURCHASE && <WithdrawalConsent checked={agreed} onChange={setAgreed} />}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {first}
        <button className="btn-outline" onClick={downloadPreview} disabled={generating || penCount === 0} style={{ padding: "8px 18px", fontSize: 13 }}>
          {generating ? t("generating") : t("downloadPreview")}
        </button>
        {isFreeSet ? (
          <button className="btn-primary" onClick={downloadFreeSet} disabled={generating || penCount === 0} style={{ padding: "8px 18px", fontSize: 13 }}>
            {t("downloadFull")}
          </button>
        ) : (
          <button
            className="btn-primary"
            onClick={buyFullSet}
            disabled={!ENABLE_PURCHASE || buying || penCount === 0 || !agreed}
            title={ENABLE_PURCHASE ? undefined : t("comingSoon")}
            style={{ padding: "8px 18px", fontSize: 13, opacity: agreed ? 1 : 0.5 }}
          >
            {buying ? t("openingCheckout") : t("buy")}
          </button>
        )}
        {last}
      </div>
      {!isFreeSet && ENABLE_PURCHASE && penCount > 0 && (
        <p style={{ fontSize: 13, fontWeight: 600, margin: "10px 0 0" }}>{t("fullSetPrice", { price: (priceCents / 100).toFixed(2) })}</p>
      )}
      {process.env.NODE_ENV === "development" && (
        <button type="button" onClick={testFullSet} disabled={penCount === 0} style={{ ...linkBtn, marginTop: 8 }}>Test: download full set (local only)</button>
      )}
      <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8, fontStyle: "italic" }}>{t("previewNote", { limit: FREE_COLOR_LIMIT })}</p>
      {!isFreeSet && !ENABLE_PURCHASE && <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "4px 0 0", fontStyle: "italic" }}>{t("comingSoon")}</p>}
    </>
  );

  const actions = (
    <div style={{ marginTop: 16, background: "white", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px" }}>
      {options}
      {purchase(
        null,
        phase === "overview" ? (
          <button className="btn-outline" onClick={() => setPhase("customize")} style={{ padding: "8px 18px", fontSize: 13 }}>{t("customize")}</button>
        ) : (
          <button className="btn-outline" onClick={() => setPhase("overview")} style={{ padding: "8px 18px", fontSize: 13 }}>{t("backToOverview")}</button>
        ),
      )}
    </div>
  );

  return (
    <div style={{ background: "var(--cream)", border: "1px solid var(--border)", borderRadius: 16, padding: "20px 24px", marginBottom: 24 }}>
      <style>{`.swatch-colors-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(44px, 1fr)); gap: 6px; }`}</style>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", background: "none", border: "none", cursor: "pointer", padding: 0, textAlign: "left", marginBottom: open ? 6 : 0 }}
        aria-expanded={open}
      >
        <span style={{ fontSize: 15, color: "var(--pink)", transform: open ? "rotate(0deg)" : "rotate(-90deg)", transition: "transform 0.15s", flexShrink: 0 }}>▾</span>
        <h3 style={{ fontFamily: "Nunito, sans-serif", fontWeight: 800, fontSize: 17, color: "var(--pink)", margin: 0 }}>{t("heading")}</h3>
      </button>

      {open && phase === "pick" && (
        <>
          <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 14, lineHeight: 1.5 }}>{t("description")}</p>
          <SwatchSetPicker tiles={tiles} others={others} selectedIds={selectedIds} onToggle={toggle} />
          <div style={{ marginTop: 14 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t("codesLabel")}</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input type="text" value={codeText} placeholder="GN-605, F01, BR-702" onChange={(e) => setCodeText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addCodes(); }} />
              <button className="btn-outline" onClick={addCodes} disabled={!codeText.trim()} style={{ padding: "6px 16px", fontSize: 13 }}>{t("codesAdd")}</button>
            </div>
            {unknown && <p role="status" style={{ fontSize: 12.5, color: "#c62828" }}>{t("codesUnknown", { codes: unknown })}</p>}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
              {extra.map((c) => (
                <button key={c} className="btn-outline" style={{ padding: "3px 10px", fontSize: 12 }} onClick={() => setExtra((p) => p.filter((x) => x !== c))}>{c} ×</button>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 13, color: "var(--muted)", margin: "16px 0 0" }}>
            {penCount === 0 ? t("pickSetsHint") : t("summary", { pens: penCount, cards: countSwatchCards(pickGroups) })}
          </p>
          <div style={{ marginTop: 10, background: "white", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 16px" }}>
            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div>{options}</div>
              <button className="btn-outline" onClick={reset} disabled={selectedIds.length === 0 && extra.length === 0} style={{ padding: "8px 20px", fontSize: 13, marginBottom: 12 }}>
                {t("reset")}
              </button>
            </div>
            {purchase(
              <button className="btn-outline" onClick={start} disabled={penCount === 0} style={{ padding: "8px 18px", fontSize: 13 }}>
                {t("start")}
              </button>,
            )}
          </div>
        </>
      )}

      {open && phase === "overview" && (
        <div style={{ marginTop: 8 }}>
          <button type="button" onClick={() => setPhase("pick")} style={{ ...linkBtn, fontFamily: "Nunito, sans-serif", fontSize: 17, fontWeight: 800 }}>{t("backToSets")}</button>
          <div style={{ marginTop: 12 }}>
            <p style={{ fontSize: 16, fontWeight: 800, margin: "0 0 4px" }}>{t("overviewTitle")}</p>
            {summary}
            <p style={{ fontSize: 12.5, color: "var(--muted)", margin: "0 0 12px" }}>{t("overviewHint")}</p>
            {groups.map((g) => (
              <div key={g.key} style={{ marginBottom: 14 }}>
                <div style={{ background: "var(--cream-dark)", borderRadius: 8, padding: "5px 10px", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                  {g.label} ({g.items.length})
                </div>
                <div className="swatch-colors-grid">
                  {g.items.map((it) => <Chip key={it.id} rgb={it.rgb} />)}
                </div>
              </div>
            ))}
            <p style={{ fontSize: 11, color: "var(--muted)", fontStyle: "italic" }}>{t("colorsGuide")}</p>
          </div>
          {actions}
        </div>
      )}

      {open && phase === "customize" && (
        <div style={{ marginTop: 8 }}>
          <button type="button" onClick={() => setPhase("overview")} style={linkBtn}>{t("backToOverview")}</button>
          <div style={{ marginTop: 12 }}>
            <SwatchCustomizer cust={cust} start={pickState} onChange={setCust} />
          </div>
          {penCount > 0 && (
            <>
              <div style={{ marginTop: 16 }}>{summary}</div>
              {actions}
            </>
          )}
        </div>
      )}
    </div>
  );
}

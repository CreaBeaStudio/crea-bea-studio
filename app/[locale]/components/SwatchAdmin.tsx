"use client";
// Save as app/[locale]/components/SwatchAdmin.tsx (crea-bea-studio)
// Admin only, English only. Look up a customer order or build any set, no payment.

import { useEffect, useMemo, useState } from "react";
import { buildOtherSets, buildSetTiles, codesOfTiles } from "@/lib/swatchSets";
import { FAM_KEYS, addPens, allCodes, countPens, emptyState, toGroups } from "@/lib/swatchCustom";
import type { CustomState, FamKey } from "@/lib/swatchCustom";
import { renderSwatchDocument } from "@/lib/swatchDocument";
import { SWATCH_SHAPES, type SwatchShape } from "@/lib/swatchShapes";
import { normalizeExtraCode } from "@/lib/guangna";
import { normalizeLanguoExtraCode } from "@/lib/languo";
import { groupsFromCodes } from "@/lib/swatchGroups";
import { guangnaItem, languoItem, buildCards, renderCards, type HeaderHolePos, type SwatchItem } from "@/lib/swatchPdf";
import type { SwatchOrderJson, SwatchSelectionJson } from "@/lib/swatchOrder";
import SwatchSetPicker from "./SwatchSetPicker";
import SwatchCustomizer from "./SwatchCustomizer";

const KEY_STORAGE = "mdAdminKey"; // shared with the Mystery Decoder admin
const box: React.CSSProperties = { marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border)" };
const field: React.CSSProperties = { padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8, marginRight: 8 };
const btn: React.CSSProperties = { padding: "8px 18px", fontSize: 13, marginRight: 8 };

export default function SwatchAdmin() {
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const unlock = async (k: string) => {
    const res = await fetch("/api/admin/verify-key", { method: "POST", headers: { "x-admin-key": k } });
    if (!res.ok) return setMessage("That key didn't work.");
    try { sessionStorage.setItem(KEY_STORAGE, k); } catch {}
    setKey(k);
    setMessage("");
    setUnlocked(true);
  };
  useEffect(() => {
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(KEY_STORAGE); } catch {}
    if (saved) unlock(saved);
  }, []);

  // ---- customer order ----
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState<{ id: string; paid: boolean; selection: SwatchOrderJson | SwatchSelectionJson } | null>(null);

  const lookUp = async () => {
    setOrder(null);
    setMessage("");
    const id = orderId.trim();
    const res = await fetch(`/api/admin/swatch-order?order=${encodeURIComponent(id)}`, { headers: { "x-admin-key": key } });
    const data = await res.json();
    if (!res.ok) return setMessage(res.status === 404 ? "No order with that number." : `Lookup failed: ${data.error}`);
    setOrder({ id, paid: data.paid, selection: data.selection });
  };

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try { await job(); }
    catch (e) { setMessage(e instanceof Error ? e.message : "The PDF could not be made."); }
    finally { setBusy(false); }
  };

  const downloadOrder = () => run(async () => {
    if (!order) return;
    const s = order.selection;
    const name = `creabeastudio-swatch-cards-${order.id}.pdf`;
    if ("groups" in s) return renderSwatchDocument(s.groups, s.options, name);
    const items = s.items
      .map((i) => (i.source === "guangna" ? guangnaItem(i.code, i.origin) : languoItem(i.code, i.origin)))
      .filter((x): x is SwatchItem => x !== null);
    await renderCards(buildCards(items, s.options.cardPacking, new Set(s.excluded || [])), s.options, name);
  });

  // ---- build any set ----
  const { tiles, others, byId } = useMemo(() => {
    const tl = buildSetTiles();
    const ot = buildOtherSets(new Set(tl.map((x) => x.key)));
    return { tiles: tl, others: ot, byId: new Map([...tl, ...ot].map((x) => [x.id, x])) };
  }, []);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [codeText, setCodeText] = useState("");
  const [cust, setCust] = useState<CustomState | null>(null);
  const [customizing, setCustomizing] = useState(false);
  const [holePos, setHolePos] = useState<HeaderHolePos>("left");
  const [shape, setShape] = useState<SwatchShape>("rectangle");

  const { pickState, unknown } = useMemo(() => {
    const extra: string[] = [];
    const bad: string[] = [];
    for (const tok of codeText.split(/[\s,;]+/).filter(Boolean)) {
      const id = normalizeExtraCode(tok) ?? normalizeLanguoExtraCode(tok);
      if (id && countPens(addPens(emptyState(), [id]).state) > 0) extra.push(id);
      else bad.push(tok);
    }
    const chosen = selectedIds.map((id) => byId.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x));
    const base = addPens(emptyState(), [...Array.from(codesOfTiles(chosen)), ...extra]).state;
    const lists = { ...base.lists };
    for (const k of FAM_KEYS) lists[k] = [];
    for (const g of groupsFromCodes(allCodes(base)).groups) lists[g.key as FamKey] = g.items.map((it) => it.code);
    return { pickState: { ...base, lists }, unknown: bad.join(", ") };
  }, [selectedIds, byId, codeText]);

  // A changed selection starts customizing again from scratch.
  useEffect(() => setCust(null), [pickState]);

  const active = cust ?? pickState;
  const count = countPens(active);

  if (!unlocked) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); unlock(key.trim()); }}>
        <h1>Swatch card admin</h1>
        <input type="password" aria-label="Admin key" placeholder="Admin key" value={key} onChange={(e) => setKey(e.target.value)} style={field} />
        <button className="btn-primary" style={btn}>Unlock</button>
        {message && <p role="alert">{message}</p>}
      </form>
    );
  }

  return (
    <div>
      <h1>Swatch card admin</h1>
      {message && <p role="alert" style={{ color: "#c62828" }}>{message}</p>}

      <div style={box}>
        <h2>Customer order</h2>
        <input aria-label="Order number" placeholder="SWATCH-..." value={orderId} onChange={(e) => setOrderId(e.target.value)} style={{ ...field, width: 320, maxWidth: "100%" }} />
        <button className="btn-outline" style={btn} onClick={lookUp} disabled={!orderId.trim()}>Look up</button>
        {order && (
          <div>
            <p>{order.selection.colorCount} colors. {order.paid ? "Marked as paid." : "NOT marked as paid: check Stripe first."}</p>
            <button className="btn-primary" style={btn} onClick={downloadOrder} disabled={busy}>Download this order</button>
            {order.paid && <p style={{ fontSize: 13 }}>Customer link: https://creabeastudio.com/en/swatch-download?order={order.id}</p>}
          </div>
        )}
      </div>

      <div style={box}>
        <h2>Build any set</h2>
        <SwatchSetPicker tiles={tiles} others={others} selectedIds={selectedIds}
          onToggle={(id) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))} />
        <p>
          <input aria-label="Extra codes" placeholder="Extra codes, e.g. GN-605, BR-702" value={codeText} onChange={(e) => setCodeText(e.target.value)} style={{ ...field, width: 320, maxWidth: "100%" }} />
          {unknown && <span style={{ color: "#c62828" }}>Not recognised: {unknown}</span>}
        </p>
        <p>
          <label>Bundle hole{" "}
            <select value={holePos} onChange={(e) => setHolePos(e.target.value as HeaderHolePos)} style={field}>
              {["none", "left", "center", "right"].map((h) => <option key={h}>{h}</option>)}
            </select>
          </label>
          <label>Shape{" "}
            <select value={shape} onChange={(e) => setShape(e.target.value as SwatchShape)} style={field}>
              {SWATCH_SHAPES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </p>
        <p>{count} colors</p>
        <button className="btn-primary" style={btn} disabled={busy || count === 0}
          onClick={() => run(() => renderSwatchDocument(toGroups(active), { headerHolePos: holePos, shape }, "creabeastudio-swatch-cards.pdf"))}>
          Download full set
        </button>
        <button className="btn-outline" style={btn} onClick={() => setCustomizing((c) => !c)}>
          {customizing ? "Close customize" : "Customize / change order"}
        </button>
        {customizing && <SwatchCustomizer cust={active} start={pickState} onChange={setCust} />}
      </div>
    </div>
  );
}

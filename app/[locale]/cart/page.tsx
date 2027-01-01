"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WithdrawalConsent from "../components/WithdrawalConsent";
import { CartItem, cartText, getCart, setCart } from "@/lib/cart";

const pill = { display: "inline-block", background: "var(--pink)", color: "white", borderRadius: 999, padding: "12px 22px", fontSize: 17, fontWeight: 800, textDecoration: "none" };

function AddLinks({ locale, text }: { locale: string; text: ReturnType<typeof cartText> }) {
  return (
    <span style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
      <Link href="/create" style={pill}>+ {text.cbn}</Link>
      <Link href="/mystery-decoder" style={pill}>+ {text.mystery}</Link>
      <Link href="/swatch-creator" style={pill}>+ {text.swatch}</Link>
    </span>
  );
}

const euro = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const box = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, background: "white", border: "1px solid var(--border)", borderRadius: 14, padding: 16, marginBottom: 10 };

export default function CartPage() {
  const locale = useLocale();
  const tx = cartText(locale);
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [prices, setPrices] = useState({ mysteryCents: 0, a4Cents: 0, letterCents: 0 });
  const [agreed, setAgreed] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const paid = (new URLSearchParams(window.location.search).get("done") || "").split(",").filter(Boolean);
    if (paid.length) {
      setDone(paid);
      setCart(getCart().filter(i => !paid.some(p => p.slice(2) === i.orderId)));
    }
    setItems(getCart());
    fetch("/api/create-cart-checkout")
      .then(r => r.json())
      .then(d => setPrices(d))
      .catch(() => {});
  }, []);

  const priceOf = (i: CartItem) => {
    if (i.type === "mystery") return prices.mysteryCents || 0;
    if (i.type === "cbn") return (i.paper === "letter" ? prices.letterCents : prices.a4Cents) || 0;
    return i.priceCents || 0;
  };
  const nameOf = (type: string) => (type === "mystery" || type === "m" ? tx.mystery : type === "cbn" || type === "c" ? tx.cbn : tx.swatch);

  const remove = (orderId: string) => {
    const next = (items || []).filter(i => i.orderId !== orderId);
    setCart(next);
    setItems(next);
  };

  const pay = async () => {
    setPaying(true);
    setError("");
    try {
      const res = await fetch("/api/create-cart-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items!.map(i => ({ type: i.type, orderId: i.orderId })), locale, withdrawalConsent: agreed }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error);
      window.location.href = data.url;
    } catch {
      setError(tx.error);
      setPaying(false);
    }
  };

  const downloadUrl = (entry: string) => {
    const id = encodeURIComponent(entry.slice(2));
    return entry.startsWith("m:")
      ? `/${locale === "fr" ? "fr" : "en"}/mystery-decoder-download?order=${id}`
      : `/${locale}/swatch-download?order=${id}`;
  };

  return (
    <>
      <Navbar />
      <main style={{ maxWidth: 640, margin: "0 auto", padding: "48px 20px", minHeight: "60vh" }}>
        {done.length > 0 && (
          <section style={{ marginBottom: 40 }}>
            <h1 style={{ marginBottom: 8 }}>{tx.thanks}</h1>
            <p style={{ marginBottom: 16 }}>{tx.ready}</p>
            {done.map(entry => (
              <div key={entry} style={box}>
                <span>
                  <strong>{nameOf(entry.slice(0, 1))}</strong><br />
                  <small>{entry.slice(2)}</small>
                  {entry.startsWith("c:") && <><br /><small>{tx.emailed}</small></>}
                </span>
                {!entry.startsWith("c:") && (
                  <a className="btn-primary" href={downloadUrl(entry)} target="_blank" rel="noreferrer">{tx.download}</a>
                )}
              </div>
            ))}
          </section>
        )}

        <h2 style={{ marginBottom: 16 }}>{tx.cart}</h2>
        {items && items.length === 0 && (
          <div>
            <p style={{ fontSize: 19, fontWeight: 700 }}>{tx.empty}</p>
            <AddLinks locale={locale} text={tx} />
          </div>
        )}
        {items && items.length > 0 && (
          <>
            {items.map(i => (
              <div key={i.orderId} style={box}>
                <span>
                  <strong>{nameOf(i.type)}</strong><br />
                  <small>{i.detail}</small>
                </span>
                <span style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {priceOf(i) ? euro(priceOf(i)) : "…"}<br />
                  <button type="button" onClick={() => remove(i.orderId)} style={{ background: "none", border: "none", color: "var(--pink)", cursor: "pointer", padding: 0 }}>{tx.remove}</button>
                </span>
              </div>
            ))}
            <div style={{ margin: "20px 0" }}>
              <p style={{ fontSize: 19, fontWeight: 700 }}>{tx.more}</p>
              <AddLinks locale={locale} text={tx} />
            </div>
            <p style={{ textAlign: "right", fontWeight: 800, fontSize: 18, margin: "16px 0" }}>
              {tx.total}: {euro(items.reduce((sum, i) => sum + priceOf(i), 0))}
            </p>
            <WithdrawalConsent checked={agreed} onChange={setAgreed} />
            <button type="button" className="btn-primary" onClick={pay} disabled={!agreed || paying} style={{ marginTop: 14, opacity: agreed ? 1 : 0.5 }}>
              {paying ? tx.paying : tx.pay}
            </button>
          </>
        )}
        {error && <p style={{ color: "#c62828", marginTop: 12 }}>⚠️ {error}</p>}
      </main>
      <Footer />
    </>
  );
}

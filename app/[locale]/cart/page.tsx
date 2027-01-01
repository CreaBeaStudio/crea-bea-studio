"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import WithdrawalConsent from "../components/WithdrawalConsent";
import { CartItem, cartText, getCart, setCart } from "@/lib/cart";

const euro = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const box = { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, background: "white", border: "1px solid var(--border)", borderRadius: 14, padding: 16, marginBottom: 10 };

export default function CartPage() {
  const locale = useLocale();
  const tx = cartText(locale);
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [mysteryCents, setMysteryCents] = useState(0);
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
      .then(d => setMysteryCents(d.mysteryCents || 0))
      .catch(() => {});
  }, []);

  const priceOf = (i: CartItem) => (i.type === "mystery" ? mysteryCents : i.priceCents || 0);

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
                  <strong>{entry.startsWith("m:") ? tx.mystery : tx.swatch}</strong><br />
                  <small>{entry.slice(2)}</small>
                </span>
                <a className="btn-primary" href={downloadUrl(entry)} target="_blank" rel="noreferrer">{tx.download}</a>
              </div>
            ))}
          </section>
        )}

        <h2 style={{ marginBottom: 16 }}>{tx.cart}</h2>
        {items && items.length === 0 && (
          <p>
            {tx.empty}{" "}
            <Link href="/mystery-decoder">{tx.mystery}</Link> · <Link href="/swatch-creator">{tx.swatch}</Link>
          </p>
        )}
        {items && items.length > 0 && (
          <>
            {items.map(i => (
              <div key={i.orderId} style={box}>
                <span>
                  <strong>{i.type === "mystery" ? tx.mystery : tx.swatch}</strong><br />
                  <small>{i.detail}</small>
                </span>
                <span style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {priceOf(i) ? euro(priceOf(i)) : "…"}<br />
                  <button type="button" onClick={() => remove(i.orderId)} style={{ background: "none", border: "none", color: "var(--pink)", cursor: "pointer", padding: 0 }}>{tx.remove}</button>
                </span>
              </div>
            ))}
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

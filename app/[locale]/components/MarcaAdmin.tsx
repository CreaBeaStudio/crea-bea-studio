"use client";
// Save as app/[locale]/components/MarcaAdmin.tsx (crea-bea-studio)
// One unlock, four tabs. The swatch and decoder parts pick up the saved key themselves.

import { useEffect, useState } from "react";
import SwatchAdmin from "./SwatchAdmin";
import CbnAdmin from "./CbnAdmin";
import MysteryDecoderAdmin from "./MysteryDecoderAdmin";
import SocialAdmin from "./SocialAdmin";

const KEY_STORAGE = "mdAdminKey";
const TABS = ["Swatch cards", "Color by Number", "Mystery Decoder", "Social images"];

export default function MarcaAdmin() {
  const [input, setInput] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState(0);

  const unlock = async (k: string) => {
    const res = await fetch("/api/admin/verify-key", { method: "POST", headers: { "x-admin-key": k } });
    if (!res.ok) return setError("That key didn't work.");
    try { sessionStorage.setItem(KEY_STORAGE, k); } catch {}
    setError("");
    setKey(k);
  };
  useEffect(() => {
    let saved: string | null = null;
    try { saved = sessionStorage.getItem(KEY_STORAGE); } catch {}
    if (saved) unlock(saved);
  }, []);

  if (!key) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); unlock(input.trim()); }}>
        <input type="password" aria-label="Key" placeholder="Key" value={input} onChange={(e) => setInput(e.target.value)}
          style={{ padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8, marginRight: 8 }} />
        <button className="btn-primary" style={{ padding: "8px 18px" }}>Unlock</button>
        {error && <p role="alert">{error}</p>}
      </form>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
        {TABS.map((name, i) => (
          <button key={name} className={tab === i ? "btn-primary" : "btn-outline"} onClick={() => setTab(i)} style={{ padding: "8px 18px", fontSize: 13 }}>
            {name}
          </button>
        ))}
      </div>
      {/* All stay loaded, so switching tabs keeps what you filled in. */}
      <div hidden={tab !== 0}><SwatchAdmin /></div>
      <div hidden={tab !== 1}><CbnAdmin adminKey={key} /></div>
      <div hidden={tab !== 2}><MysteryDecoderAdmin /></div>
      <div hidden={tab !== 3}><SocialAdmin /></div>
    </div>
  );
}

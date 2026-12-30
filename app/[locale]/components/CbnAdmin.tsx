"use client";
// Save as app/[locale]/components/CbnAdmin.tsx (crea-bea-studio)

import { useState } from "react";
import { SET_OPTIONS } from "@/lib/guangna";
import { LANGUO_SETS, LANGUO_PRETTY_LABELS } from "@/lib/languoSets";

type Order = {
  order: { orderId: string; customerEmail: string; sets: string; indPens: string; level: string };
  files: { name: string; url: string }[];
};

const box: React.CSSProperties = { marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border)" };
const field: React.CSSProperties = { display: "block", width: "100%", maxWidth: 440, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 8, marginBottom: 10 };
const btn: React.CSSProperties = { padding: "8px 18px", fontSize: 13, marginRight: 8 };
const picked = (e: React.ChangeEvent<HTMLSelectElement>) => Array.from(e.target.selectedOptions, (o) => o.value);

export default function CbnAdmin({ adminKey }: { adminKey: string }) {
  const [id, setId] = useState("");
  const [found, setFound] = useState<Order | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [photo, setPhoto] = useState<File | null>(null);
  const [email, setEmail] = useState("");
  const [level, setLevel] = useState("24");
  const [paper, setPaper] = useState("a4");
  const [guangna, setGuangna] = useState<string[]>([]);
  const [languo, setLanguo] = useState<string[]>([]);
  const [codes, setCodes] = useState("");
  const [fullGuide, setFullGuide] = useState(false);

  const run = async (status: string, job: () => Promise<string>) => {
    setBusy(true);
    setMessage(status);
    try { setMessage(await job()); }
    catch (e) { setMessage(`Failed: ${e instanceof Error ? e.message : "unknown error"}`); }
    finally { setBusy(false); }
  };

  const read = async (res: Response) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `error ${res.status}`);
    return data;
  };

  const load = async (orderId: string) => {
    setFound(null);
    const res = await fetch(`/api/admin/cbn-order?order=${encodeURIComponent(orderId)}`, { headers: { "x-admin-key": adminKey } });
    setFound(await read(res));
  };

  const call = async (route: "resend-links" | "fulfill-order", orderId: string) =>
    read(await fetch(`/api/admin/${route}`, {
      method: "POST",
      headers: { "x-admin-key": adminKey, "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    }));

  const resend = () => run("Sending...", async () => {
    await call("resend-links", found!.order.orderId);
    return "Email sent again.";
  });

  const generate = () => {
    if (!found || !confirm(`Generate without checking payment and email ${found.order.customerEmail}?`)) return;
    const orderId = found.order.orderId;
    run("Generating, this can take a minute...", async () => {
      await call("fulfill-order", orderId);
      await load(orderId);
      return "Generated and emailed.";
    });
  };

  const create = () => run("Uploading and generating, this can take a minute...", async () => {
    const form = new FormData();
    form.append("image", photo!);
    form.append("email", email.trim());
    form.append("level", level);
    form.append("paperSize", paper);
    form.append("sets", [...guangna, ...languo].join(", "));
    form.append("indPens", codes);
    form.append("wantsFullGuide", String(fullGuide));
    form.append("locale", "en");
    const { orderId } = await read(await fetch("/api/submit-order", { method: "POST", body: form }));
    setId(orderId); // shown even if generating fails, so it can be retried
    await call("fulfill-order", orderId);
    await load(orderId);
    return `Done: ${orderId}, emailed to ${email.trim()}.`;
  });

  return (
    <div>
      <h1>Color by Number</h1>
      {message && <p role="status" style={{ fontWeight: 700 }}>{message}</p>}

      <div style={box}>
        <h2>Customer order</h2>
        <input aria-label="Order number" placeholder="PBN-..." value={id} onChange={(e) => setId(e.target.value)} style={field} />
        <button className="btn-outline" style={btn} disabled={busy || !id.trim()} onClick={() => run("Looking up...", async () => { await load(id.trim()); return ""; })}>Look up</button>
        {found && (
          <div>
            <p>{found.order.customerEmail}<br />Level {found.order.level}. Sets: {found.order.sets || "none"}. Extra codes: {found.order.indPens || "none"}.</p>
            {found.files.length === 0 && <p>Not generated yet. Check the payment in Stripe first.</p>}
            {found.files.map((f) => <p key={f.name}><a href={f.url} target="_blank" rel="noreferrer">Download {f.name}</a></p>)}
            {found.files.length > 0 && <button className="btn-primary" style={btn} disabled={busy} onClick={resend}>Resend email</button>}
            <button className="btn-outline" style={btn} disabled={busy} onClick={generate}>{found.files.length ? "Generate again" : "Generate and email"}</button>
          </div>
        )}
      </div>

      <div style={box}>
        <h2>New order without payment</h2>
        <input type="file" accept="image/*" aria-label="Photo" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} style={field} />
        <input type="email" aria-label="Email" placeholder="Send the files to (email)" value={email} onChange={(e) => setEmail(e.target.value)} style={field} />
        <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value)} style={field}>
          <option value="15">Beginner</option><option value="24">Intermediate</option><option value="36">Advanced</option>
        </select>
        <select aria-label="Paper size" value={paper} onChange={(e) => setPaper(e.target.value)} style={field}>
          <option value="a4">A4</option><option value="letter">US Letter</option>
        </select>
        <label>Guangna sets (Cmd-click for more than one)
          <select multiple size={8} value={guangna} onChange={(e) => setGuangna(picked(e))} style={field}>
            {SET_OPTIONS.filter((s) => !s.key.startsWith("GN.8301-Metallic")).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </label>
        <label>Languo sets
          <select multiple size={8} value={languo} onChange={(e) => setLanguo(picked(e))} style={field}>
            {Object.keys(LANGUO_SETS).map((k) => <option key={k} value={k}>{LANGUO_PRETTY_LABELS[k] ?? k}</option>)}
          </select>
        </label>
        <input aria-label="Extra codes" placeholder="Extra codes, e.g. GN-605, BR-702" value={codes} onChange={(e) => setCodes(e.target.value)} style={field} />
        <label style={{ display: "block", marginBottom: 12 }}><input type="checkbox" checked={fullGuide} onChange={(e) => setFullGuide(e.target.checked)} /> Include full guide</label>
        <button className="btn-primary" style={btn} disabled={busy || !photo || !email.trim()} onClick={create}>Generate and email</button>
      </div>
    </div>
  );
}

"use client";

import { useTranslations } from "next-intl";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MysteryDecoderCustom from "../components/MysteryDecoderCustom";

// Save this file as app/[locale]/mystery-decoder/page.tsx
//
// [crea-bea-studio]
//
// UPDATED (Stripe migration): the ready-made packs (MysteryDecoderPacks,
// fixed Lemon Squeezy links) and the mode toggle are gone. The page now
// shows the intro and the custom decoder only.

export default function MysteryDecoderPage() {
  const t = useTranslations("mysteryDecoder");

  return (
    <div>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px 48px" }}>
        <h1 style={{ fontFamily: "Nunito, sans-serif", fontWeight: 800, fontSize: 26, color: "var(--pink)", marginBottom: 10 }}>
          {t("pageTitle")}
        </h1>
        <p style={{ fontSize: 15.5, lineHeight: 1.7, color: "var(--ink)", marginBottom: 28 }}>
          {t("intro")}
        </p>

        <MysteryDecoderCustom />

        <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 20, fontStyle: "italic" }}>
          {t("disclaimer")}
        </p>
      </main>
      <Footer />
    </div>
  );
}

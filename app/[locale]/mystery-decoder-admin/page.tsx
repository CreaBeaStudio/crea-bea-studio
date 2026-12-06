import type { Metadata } from "next";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MysteryDecoderAdmin from "../components/MysteryDecoderAdmin";

// Save as app/[locale]/mystery-decoder-admin/page.tsx (crea-bea-studio).
// Same folder level as mystery-decoder/page.tsx, so the three relative
// imports above are the same as that page's. The page is told not to be
// listed by search engines. Open it at /en/mystery-decoder-admin.

export const metadata: Metadata = {
  title: "Mystery Decoder admin",
  robots: { index: false, follow: false },
};

export default function MysteryDecoderAdminPage() {
  return (
    <div>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px 48px" }}>
        <MysteryDecoderAdmin />
      </main>
      <Footer />
    </div>
  );
}

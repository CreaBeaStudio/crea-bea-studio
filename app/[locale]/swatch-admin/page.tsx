// Save as app/[locale]/swatch-admin/page.tsx (crea-bea-studio)
import type { Metadata } from "next";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SwatchAdmin from "../components/SwatchAdmin";

export const metadata: Metadata = { title: "Swatch card admin", robots: { index: false, follow: false } };

export default function SwatchAdminPage() {
  return (
    <div>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px 48px" }}>
        <SwatchAdmin />
      </main>
      <Footer />
    </div>
  );
}

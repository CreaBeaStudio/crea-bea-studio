// Save as app/[locale]/marca/page.tsx (crea-bea-studio)
import type { Metadata } from "next";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MarcaAdmin from "../components/MarcaAdmin";

export const metadata: Metadata = { title: "Marca", robots: { index: false, follow: false } };

export default function MarcaPage() {
  return (
    <div>
      <Navbar />
      <main style={{ maxWidth: 900, margin: "0 auto", padding: "32px 20px 48px" }}>
        <MarcaAdmin />
      </main>
      <Footer />
    </div>
  );
}

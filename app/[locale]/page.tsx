import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import HomeSlider from "./components/HomeSlider";

// grey, brown, pink, red, orange, yellow, green, blue, violet
const SWATCHES = ["#9e9e9e", "#8d5b3e", "#f48fb1", "#e53935", "#fb8c00", "#fdd835", "#43a047", "#1e88e5", "#8e44ad"];

const TOOLS = [
  { href: "/color-converter", nav: "colorConverter", desc: "toolColorText" },
  { href: "/legend-converter", nav: "legendConverter", desc: "toolLegendText" },
  { href: "/languo-converter", nav: "languoConverter", desc: "toolBrandText" },
  { href: "/guangna-reference", nav: "guangnaReference", desc: "toolReferenceText" },
  { href: "/free-coloring-pages", nav: "freeColoringPages", desc: "toolPagesText" },
];

export default function Home() {
  const t = useTranslations("home");
  const tNav = useTranslations("nav");

  return (
    <>
      <style>{`
        .wrap { max-width: 1100px; margin: 0 auto; }
        .h-title { font-family: Nunito, sans-serif; font-weight: 900; line-height: 1.15; }
        .duo { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .tool { background: white; border-radius: 20px; padding: 28px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 8px 32px rgba(0,0,0,0.07); }
        .tool .btn-primary { margin-top: auto; text-align: center; }
        .tool .cbn-buttons .btn-primary { margin-top: 0; }
        .art { height: 170px; display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; }
        .pointer { color: var(--pink); font-weight: 800; font-size: 14px; }
        .free { display: flex; flex-wrap: wrap; justify-content: center; gap: 20px; }
        .free a { flex: 1 1 300px; max-width: 350px; background: white; border-radius: 20px; padding: 24px; text-align: left; text-decoration: none; color: inherit; box-shadow: 0 8px 32px rgba(0,0,0,0.07); }
        .cbn { display: grid; grid-template-columns: 300px 1fr; gap: 48px; align-items: end; }
        .legends { display: flex; gap: 48px; align-items: flex-end; justify-content: center; margin-top: 20px; }
        .legend-a { width: 150px; text-align: center; }
        .legend-b { width: 240px; text-align: center; }
        .legends img { height: 340px; width: auto; max-width: 100%; object-fit: contain; display: block; margin: 0 auto; }
        .cbn-buttons { grid-column: 1 / -1; display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; margin-top: -16px; }
        .legend-label { display: flex; justify-content: center; color: var(--pink); font-weight: 800; font-size: 14px; line-height: 1.25; margin-bottom: 8px; }
        @media (max-width: 768px) {
          .duo, .cbn { grid-template-columns: 1fr; }
          .legends { gap: 16px; }
          .legend-a { width: 80px; }
          .legend-b { width: 160px; }
          .legends img { height: 220px; }
          .cbn-buttons { margin-top: 0; }
        }
      `}</style>

      <Navbar />
      <main>
        {/* HERO */}
        <section style={{ padding: "64px 24px 24px", textAlign: "center", background: "#FDF6F0" }}>
          <div className="wrap">
            <p style={{ color: "var(--pink)", fontWeight: 700, marginBottom: 12 }}>{t("badge")}</p>
            <h1 className="h-title" style={{ fontSize: "clamp(34px,5.5vw,56px)", marginBottom: 16 }}>
              {t("heroTitle1")}<br />
              <span style={{ color: "var(--pink)" }}>{t("heroTitle2")}</span>
            </h1>
            <p style={{ fontSize: 18, color: "#444", maxWidth: 640, margin: "0 auto", lineHeight: 1.7 }}>{t("heroSubtitle")}</p>
          </div>
        </section>

        {/* MYSTERY DECODER + SWATCH CARDS */}
        <section style={{ padding: "24px 24px 64px", background: "#FDF6F0" }}>
          <div className="wrap duo">
            <div className="tool">
              <div className="art">
                <div style={{ width: "100%" }}>
                <div className="pointer">{t("mdOriginal")} ↓</div>
                <div style={{ position: "relative", margin: "6px 0" }}>
                  <img src="/marketing/md-snippet.png" alt="Part of a mystery decoder: book symbols above the matching marker codes" style={{ width: "100%", display: "block" }} />
                  <span aria-hidden="true" style={{ position: "absolute", left: "-0.6%", top: "-2%", width: "7.6%", height: "104%", border: "3px solid var(--pink)", borderRadius: 8 }} />
                </div>
                <div className="pointer">↑ {t("mdMarkerCode")}</div>
                </div>
              </div>
              <h2 className="h-title" style={{ fontSize: 28 }}>{tNav("mysteryDecoder")}</h2>
              <p style={{ color: "#555", lineHeight: 1.7 }}>{t("mdText")}</p>
              <Link href="/mystery-decoder" className="btn-primary">{t("mdCta")}</Link>
            </div>
            <div className="tool">
              <div className="art" aria-hidden="true">
                {SWATCHES.map(c => <span key={c} style={{ width: 34, height: 52, borderRadius: 8, background: c }} />)}
              </div>
              <h2 className="h-title" style={{ fontSize: 28 }}>{tNav("swatchCreator")}</h2>
              <p style={{ color: "#555", lineHeight: 1.7 }}>{t("swatchText")}</p>
              <Link href="/swatch-creator" className="btn-primary">{t("swatchCta")}</Link>
            </div>
          </div>
        </section>

        {/* COLOR BY NUMBER */}
        <section style={{ padding: "0 24px 64px", background: "#FDF6F0" }}>
          <div className="wrap tool cbn">
            <div style={{ maxWidth: 300, width: "100%", margin: "0 auto" }}>
              <HomeSlider
                beforeImage="/marketing/dog-reference.jpg"
                afterImage="/marketing/dog-outline.jpg"
                beforeLabel={t("sliderBefore")}
                afterLabel={t("sliderAfter")}
              />
            </div>
            <div>
              <h2 className="h-title" style={{ fontSize: 28, marginBottom: 12 }}>{t("cbnTitle")}</h2>
              <p style={{ color: "#555", lineHeight: 1.7 }}>{t("cbnText")}</p>
              <div className="legends">
                <div className="legend-a">
                  <div className="legend-label">{t("cbnFrom")}</div>
                  <Image src="/marketing/simple-legend.jpg" alt={t("cbnFrom")} width={344} height={1320} sizes="90px" />
                </div>
                <div className="legend-b">
                  <div className="legend-label">{t("cbnTo")}</div>
                  <Image src="/marketing/guangna-legend.jpg" alt={t("cbnTo")} width={906} height={1320} sizes="240px" />
                </div>
              </div>
            </div>
            <div className="cbn-buttons">
              <Link href="/create" className="btn-primary">{t("cbnCta")}</Link>
              <Link href="/examples" className="btn-outline">{t("cbnExamples")}</Link>
            </div>
          </div>
        </section>

        {/* FREE TOOLS */}
        <section style={{ padding: "64px 24px", textAlign: "center", background: "#FFE8EE" }}>
          <div className="wrap">
            <h2 className="h-title" style={{ fontSize: 28, marginBottom: 28 }}>{t("toolsTitle")}</h2>
            <div className="free">
              {TOOLS.map(tool => (
                <Link key={tool.href} href={tool.href}>
                  <h3 style={{ fontWeight: 800, fontSize: 19, color: "var(--pink)", marginBottom: 8 }}>{tNav(tool.nav)} →</h3>
                  <p style={{ color: "#555", lineHeight: 1.6, fontSize: 15 }}>{t(tool.desc)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

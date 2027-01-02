"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { FaHouse } from "react-icons/fa6";
import LanguageSwitcher from "./LanguageSwitcher";
import { cartText, getCart } from "@/lib/cart";

// Languages with long menu names get a more compact navbar.
const LONG_LOCALES = ["fr", "it", "es"];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const t = useTranslations("nav");
  const locale = useLocale();
  const isLong = LONG_LOCALES.includes(locale);

  // number of items in the cart
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(getCart().length);
    update();
    window.addEventListener("cart-change", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("cart-change", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  const cartLink = (
    <Link href="/cart" title={cartText(locale).cart} aria-label={cartText(locale).cart} onClick={() => setOpen(false)}
      style={{ textDecoration: "none", color: "var(--ink)", fontSize: 20, padding: "6px 8px", whiteSpace: "nowrap" }}>
      🛒{count > 0 && <span style={{ fontSize: 12, fontWeight: 800, background: "var(--pink)", color: "white", borderRadius: 10, padding: "1px 6px", marginLeft: 2 }}>{count}</span>}
    </Link>
  );

  // UPDATED (2026-12-29): condensed menu. Home is a house icon, the three
  // paid products are top-level links, and all free items (converters,
  // reference guide, coloring pages) sit under "Free Tools".
  //
  // UPDATED (mobile language fix): the mobile menu had grown taller
  // than a phone screen, and because the navbar is sticky it could not
  // be scrolled -- the language switcher (previously at the very
  // bottom) was unreachable. Fixes: (1) language switcher moved to the
  // TOP of the mobile menu, (2) mobile menu now has a max-height with
  // its own scrolling (.mobile-menu rule in the <style> block).
  const LINKS = [
    ["home", "/"],
    ["createGuangna", "/create"],
    ["swatchCreator", "/swatch-creator"],
    ["mysteryDecoder", "/mystery-decoder"],
    { labelKey: "freeTools", children: [
      ["colorConverter", "/color-converter"],
      ["legendConverter", "/legend-converter"],
      ["languoConverter", "/languo-converter"],
      ["guangnaReference", "/guangna-reference"],
      ["freeColoringPages", "/free-coloring-pages"],
    ]},
    { labelKey: "helpCenter", children: [
      ["examples", "/examples"],
      ["tips", "/tips"],
      ["faq", "/faq"],
    ]},
  ];

  // ADDED: KreaDoe trade fair promo terms page (CREABEA15) -- nested
  // inside the Help Center dropdown rather than top-level, EN/NL only
  // (fair was in NL; flyer content is EN/NL/FR/DE but the site link
  // itself is EN/NL-gated per her decision). Needs a "promoKreadoe"
  // key added to nav namespace in en.json/nl.json -- no key needed in
  // fr.json/de.json since it never renders for those locales.
  const showPromoKreadoe = locale === "en" || locale === "nl";
  const visibleLinks = LINKS.map((item: any) => {
    if (item.labelKey === "helpCenter" && showPromoKreadoe) {
      return {
        ...item,
        children: [...item.children, ["promoKreadoe", "/promo-kreadoe"]],
      };
    }
    return item;
  });

  return (
    <>
      <style>{`
        .nav-link:hover { background: var(--cream); }
        .mobile-menu a:hover { background: var(--cream); }
        .tagline-short { display: none; }
        .desktop-links { display: flex; }
        .mobile-cart { display: none; }
        @media (max-width: 900px) { .mobile-cart { display: inline; } }
        @media (max-width: 1150px) { .nav-long .mobile-cart { display: inline; } }
        .dropdown-menu {
          display: none;
          position: absolute;
          top: 100%;
          left: 0;
          background: white;
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 8px;
          min-width: 220px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.10);
          z-index: 200;
          flex-direction: column;
          gap: 4px;
        }
        .dropdown-wrapper:hover .dropdown-menu { display: flex; }
        .dropdown-menu a:hover { background: var(--cream); border-radius: 8px; }
        @media (max-width: 900px) {
          .desktop-links { display: none !important; }
          .hamburger { display: flex !important; }
          .tagline-full { display: none; }
          .tagline-short { display: inline; }
          .mobile-menu {
            max-height: calc(100vh - 70px);
            max-height: calc(100dvh - 70px);
            overflow-y: auto;
            overscroll-behavior: contain;
            -webkit-overflow-scrolling: touch;
          }
        }
        @media (min-width: 901px) {
          nav:not(.nav-long) .hamburger { display: none !important; }
          nav:not(.nav-long) .mobile-menu { display: none !important; }
        }

        /* Phones: smaller logo and tighter spacing so cart and menu fit */
        @media (max-width: 600px) {
          .site-nav { padding: 0 12px !important; }
          .nav-row { gap: 8px !important; }
          .nav-brand { gap: 6px !important; }
          .nav-logo { width: 70px !important; height: 70px !important; }
          .tagline-short { font-size: 15px !important; }
          .hamburger { flex-shrink: 0; }
        }
        @media (max-width: 360px) {
          .nav-logo { width: 54px !important; height: 54px !important; }
          .tagline-short { font-size: 14px !important; }
        }

        /* French, Italian, Spanish */
        @media (max-width: 1599px) {
          .nav-long .tagline-full { display: none; }
          .nav-long .tagline-short { display: inline; }
        }
        @media (min-width: 1151px) and (max-width: 1320px) {
          .nav-long .tagline { display: none !important; }
          .nav-long .desktop-links .nav-link { font-size: 13.5px !important; padding: 6px 7px !important; }
        }
        @media (max-width: 1150px) {
          .nav-long .desktop-links { display: none !important; }
          .nav-long .hamburger { display: flex !important; }
          .nav-long .mobile-menu {
            max-height: calc(100vh - 70px);
            max-height: calc(100dvh - 70px);
            overflow-y: auto;
            overscroll-behavior: contain;
          }
        }
        @media (min-width: 1151px) {
          .nav-long .hamburger { display: none !important; }
          .nav-long .mobile-menu { display: none !important; }
        }
      `}</style>

      <nav className={isLong ? "site-nav nav-long" : "site-nav"} style={{
        background: "white",
        borderBottom: "1px solid var(--border)",
        position: "sticky",
        top: 0,
        zIndex: 100,
        padding: "0 24px",
      }}>
        <div className="nav-row" style={{
          maxWidth: isLong ? 1560 : 1400,
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 70,
          gap: isLong ? 12 : 24,
        }}>
          {/* Logo + tagline */}
          <Link href="/" className="nav-brand" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <Image src="/marketing/cat-logo.png" alt="CreaBeaStudio" width={100} height={100} className="nav-logo"
              style={{ objectFit: "contain", alignSelf: "flex-end", width:"auto" }} />
            <span className="tagline" style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ fontSize: 14, color: "var(--pink)" }}>♥</span>
              <span className="tagline-full" style={{ fontSize: 18, color: "var(--muted)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 700, whiteSpace: "nowrap" }}>{t("tagline")}</span>
              <span className="tagline-short" style={{ fontSize: 16, color: "var(--pink)", fontWeight: 700, whiteSpace: "nowrap" }}>{t("taglineShort")}</span>
              <span style={{ fontSize: 14, color: "var(--pink)" }}>♥</span>
            </span>
          </Link>

          {/* Desktop links */}
          <div className="desktop-links" style={{ alignItems: "center", gap: 4, flexWrap: "nowrap" }}>
            {visibleLinks.map((item: any) => {
              if (item.children) {
                return (
                  <div key={item.labelKey} className="dropdown-wrapper" style={{ position: "relative" }}>
                    <button className="nav-link" style={{
                      background: "none", border: "none", cursor: "pointer",
                      color: "var(--ink)", fontSize: 15, fontWeight: 500,
                      padding: "6px 12px", borderRadius: 8, whiteSpace: "nowrap",
                      display: "flex", alignItems: "center", gap: 4,
                    }}>
                      {t(item.labelKey)} <span style={{ fontSize: 11 }}>▾</span>
                    </button>
                    <div className="dropdown-menu">
                      {item.children.map(([labelKey, href]: string[]) => (
                        <Link key={labelKey} href={href} style={{
                          textDecoration: "none", color: "var(--ink)",
                          fontSize: 14, fontWeight: 500, padding: "8px 12px",
                          display: "block", whiteSpace: "nowrap",
                        }}>{t(labelKey)}</Link>
                      ))}
                    </div>
                  </div>
                );
              }
              const isHome = item[0] === "home";
              return (
                <Link key={item[0]} href={item[1]} className="nav-link" title={isHome ? t("home") : undefined} aria-label={isHome ? t("home") : undefined} style={{
                  textDecoration: "none", color: "var(--ink)",
                  fontSize: 15, fontWeight: 500,
                  padding: "6px 12px", borderRadius: 8, whiteSpace: "nowrap",
                  display: "flex", alignItems: "center",
                }}>
                  {isHome ? <FaHouse size={18} aria-hidden="true" /> : t(item[0])}
                </Link>
              );
            })}

            {/* Language switcher -- fixed width so it can neither stretch nor squash */}
            <div style={{ width: 90, flexShrink: 0 }}>
              <LanguageSwitcher />
            </div>

            {cartLink}

            {/* Email icon */}
            <a href="mailto:hello@creabeastudio.com" title="Contact us" style={{
              textDecoration: "none", color: "var(--ink)",
              padding: "6px 10px", borderRadius: 8, fontSize: 20,
              display: "flex", alignItems: "center",
            }}>
              ✉️
            </a>
          </div>

          {/* Hamburger (mobile only) */}
          <span className="mobile-cart" style={{ marginLeft: "auto" }}>{cartLink}</span>
          <button
            className="hamburger"
            onClick={() => setOpen(!open)}
            style={{
              display: "none", flexDirection: "column",
              justifyContent: "center", alignItems: "center",
              gap: 5, background: "none", border: "none",
              cursor: "pointer", padding: 8, borderRadius: 8,
            }}
            aria-label="Toggle menu"
          >
            <span style={{
              display: "block", width: 24, height: 2,
              background: "var(--ink)", borderRadius: 2,
              transition: "transform 0.2s",
              transform: open ? "rotate(45deg) translate(5px, 5px)" : "none",
            }} />
            <span style={{
              display: "block", width: 24, height: 2,
              background: "var(--ink)", borderRadius: 2,
              opacity: open ? 0 : 1, transition: "opacity 0.2s",
            }} />
            <span style={{
              display: "block", width: 24, height: 2,
              background: "var(--ink)", borderRadius: 2,
              transition: "transform 0.2s",
              transform: open ? "rotate(-45deg) translate(5px, -5px)" : "none",
            }} />
          </button>
        </div>

        {/* Mobile dropdown */}
        <div className="mobile-menu" style={{
          display: open ? "flex" : "none",
          flexDirection: "column",
          borderTop: "1px solid var(--border)",
          paddingBottom: 12,
        }}>
          {/* Language switcher -- at the TOP so it is always reachable on a phone */}
          <div style={{ padding: "12px 8px" }}>
            <LanguageSwitcher />
          </div>

          {visibleLinks.map((item: any) => {
            if (item.children) {
              return (
                <div key={item.labelKey}>
                  <div style={{ padding: "12px 8px 4px", fontSize: 13, fontWeight: 700, color: "var(--pink)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    {t(item.labelKey)}
                  </div>
                  {item.children.map(([labelKey, href]: string[]) => (
                    <Link key={labelKey} href={href} onClick={() => setOpen(false)} style={{
                      textDecoration: "none", color: "var(--ink)", fontSize: 16,
                      fontWeight: 500, padding: "10px 16px", display: "block", borderRadius: 8,
                    }}>{t(labelKey)}</Link>
                  ))}
                </div>
              );
            }
            const isHomeMobile = item[0] === "home";
            return (
              <Link key={item[0]} href={item[1]} onClick={() => setOpen(false)} aria-label={isHomeMobile ? t("home") : undefined} style={{
                textDecoration: "none", color: "var(--ink)",
                fontSize: 17, fontWeight: 500,
                padding: "12px 8px", borderRadius: 8,
              }}>{isHomeMobile ? <FaHouse size={20} aria-hidden="true" /> : t(item[0])}</Link>
            );
          })}

          <a href="mailto:hello@creabeastudio.com" style={{
            textDecoration: "none", color: "var(--ink)", fontSize: 17,
            fontWeight: 500, padding: "12px 8px", borderRadius: 8,
          }}>✉️ {t("contactUs")}</a>
        </div>
      </nav>
    </>
  );
}

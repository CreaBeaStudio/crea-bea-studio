import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // ── BLOCKED BOTS (2026-11-29): these two Meta crawlers were the biggest
      // source of bot traffic and were using up the free Vercel image
      // transformation quota (5,000/month). A bot with its own block like
      // this ignores the general "*" block below, so "/" blocks everything.
      // NOT blocked on purpose: facebookexternalhit (Facebook/Instagram/
      // WhatsApp link previews), Googlebot, and oai-searchbot.
      {
        userAgent: "meta-webindexer",
        disallow: "/",
      },
      {
        userAgent: "meta-externalagent",
        disallow: "/",
      },
      // Everyone else
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/*/confirm"],
      },
    ],
    sitemap: "https://www.creabeastudio.com/sitemap.xml",
  };
}

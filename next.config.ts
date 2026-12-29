import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
  },
  // ── MYSTERY DECODER EMAIL: the Stripe webhook reads these files from
  // disk to build the PDF attachment, so Vercel has to ship them with it.
  outputFileTracingIncludes: {
    "/api/stripe-webhook": ["./public/fonts/**/*", "./public/mystery-decoder/*.json"],
  },
  // ── PUBLIC ASSETS (2026-07-17): example-page comparison images (and,
  // once migrated, coloring-page assets) live in a public GCS bucket
  // instead of /public, to avoid baking large binary files into git
  // history. next/image refuses to optimize external sources unless
  // the hostname is explicitly allow-listed here. pathname is scoped to
  // this one bucket's name, not just the hostname, so this doesn't
  // accidentally allow-list every public GCS bucket on the internet.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "storage.googleapis.com",
        pathname: "/crea-bea-public-assets/**",
      },
    ],

    // ── IMAGE OPTIMIZATION USAGE (2026-11-29): Vercel's free tier allows
    // only 5,000 image transformations per month, and every cache MISS
    // or STALE image counts as one. Two changes to keep usage down:
    //
    // 1) Keep optimized images cached for a year instead of the default
    //    4 hours, so the same image isn't re-transformed over and over.
    //    (If you ever replace an image, give the new file a new name.)
    minimumCacheTTL: 31536000,

    // 2) Offer fewer image widths. Every extra width is a separate
    //    transformation for the same picture, and visitors with
    //    different screens each trigger their own. The browser simply
    //    picks the next size up from this shorter list.
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [64, 128, 256, 384],
  },
};

export default withNextIntl(nextConfig);

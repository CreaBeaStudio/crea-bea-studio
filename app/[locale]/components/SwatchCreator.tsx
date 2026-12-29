"use client";

// Save this file as app/[locale]/components/SwatchCreator.tsx  (REPLACES the old file)
//
// [crea-bea-studio]
//
// REWRITTEN (2026-12-24) and SIMPLIFIED (2026-12-28). The page is now ONE flow, in
// SwatchBuilder.tsx: pick sets -> overview -> optionally customize / change order.
// The old DIY builder, the ready-made packs and the separate customize box are gone.
// Every PDF is built on demand with lib/swatchDocument.ts. Checkout comes in step 5.

import SwatchBuilder from "./SwatchBuilder";

export default function SwatchCreator() {
  return (
    <div>
      <SwatchBuilder />
    </div>
  );
}

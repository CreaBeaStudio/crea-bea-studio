import type { PaperSize } from "@/lib/lemonSqueezyPricing";
import type { Source, SwatchStyle, HeaderHolePos, CardPacking } from "@/lib/swatchPdf";
import type { SwatchGroup } from "@/lib/swatchDocument";
import type { SwatchShape } from "@/lib/swatchShapes";

// Save this file as lib/swatchOrder.ts  (REPLACES the old file)
//
// [crea-bea-studio]
//
// The saved shape of a pre-payment Custom Swatch Card Set order,
// persisted to GCS under swatch-orders/<orderId>/selection.json.
// Pulled out into its own lib file (rather than living in a route.ts)
// because importing a type from inside app/api/.../route.ts isn't
// reliably resolved by Next.js's build.
//
// TWO shapes live here:
//
// 1. SwatchOrderJson (version 2) -- the NEW one, written by
//    /api/submit-swatch-order for the new SwatchBuilder. It stores a
//    snapshot of exactly what the customer saw: the groups (color
//    families with their swatches, in the chosen order) plus the PDF
//    options. The download page and the webhook just hand this snapshot
//    to lib/swatchDocument.ts, so what is paid for is what is
//    downloaded, and no color data has to be rebuilt from codes.
//
// 2. SwatchSelectionJson -- the OLD shape (items + paperSize +
//    cardPacking) from the previous Swatch Creator. Kept ONLY so older
//    files that still import it keep compiling. Remove it once nothing
//    imports it any more.

export interface SwatchOrderJson {
  version: 2;
  groups: SwatchGroup[];
  options: {
    headerHolePos: HeaderHolePos;
    shape: SwatchShape;
  };
  colorCount: number; // total swatches over all groups, counted on the server
  submittedAt: string;
}

// ---- OLD shape (kept for compatibility, see above) ----

export interface SwatchSelectionItem {
  source: Source;
  code: string;
  origin: string;
}

export interface SwatchSelectionJson {
  items: SwatchSelectionItem[];
  excluded: string[]; // "itemId::family" membership keys hidden from one family -- see membershipKey in lib/swatchPdf.ts
  options: {
    swatchStyle: SwatchStyle;
    headerHolePos: HeaderHolePos;
    cardPacking: CardPacking;
    paperSize: PaperSize;
  };
  colorCount: number;
  submittedAt: string;
}

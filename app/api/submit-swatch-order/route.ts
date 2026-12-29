import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";
import { FREE_COLOR_LIMIT } from "@/lib/lemonSqueezyPricing";
import { calculateSwatchPriceCents } from "@/lib/swatchPricing";
import { SWATCH_SHAPES, type SwatchShape } from "@/lib/swatchShapes";
import type { SwatchGroup } from "@/lib/swatchDocument";
import type { HeaderHolePos } from "@/lib/swatchPdf";
import type { SwatchOrderJson } from "@/lib/swatchOrder";

// Save this file as app/api/submit-swatch-order/route.ts  (REPLACES the old file)
//
// [crea-bea-studio]
//
// REWRITTEN for the new SwatchBuilder. Pre-payment step: saves a snapshot
// of the customer's finished selection (the groups exactly as shown, plus
// the PDF options) to GCS under a fresh order ID. After payment the
// download page and the webhook read this snapshot back and build the PDF
// from it. Doesn't touch Stripe at all -- see create-swatch-checkout for
// that.
//
// Request body: { groups: SwatchGroup[], options: { headerHolePos, shape } }
// Response:     { orderId, colorCount, amountCents }
//
// The swatch count (and with it the price) is counted HERE from the
// groups, never taken from the browser.
//
// Error codes reuse the existing ones so no new translations are needed:
// "NO_ITEMS" (nothing usable to save), "WITHIN_FREE_TIER" (nothing to
// sell), "SAVE_FAILED" (invalid options or a storage problem; the real
// reason is logged on the server).

const MAX_GROUPS = 100;
const MAX_SWATCHES = 3000;
const HOLE_POSITIONS: HeaderHolePos[] = ["none", "left", "center", "right"];

function isValidGroups(groups: unknown): groups is SwatchGroup[] {
  if (!Array.isArray(groups) || groups.length === 0 || groups.length > MAX_GROUPS) return false;
  return groups.every(
    (g) =>
      g &&
      typeof g === "object" &&
      typeof g.key === "string" &&
      typeof g.label === "string" &&
      typeof g.colorOrder === "boolean" &&
      Array.isArray(g.items) &&
      g.items.every(
        (it: any) =>
          it &&
          typeof it === "object" &&
          Array.isArray(it.rgb) &&
          it.rgb.length === 3 &&
          it.rgb.every((n: unknown) => typeof n === "number" && n >= 0 && n <= 255),
      ),
  );
}

function makeOrderId(): string {
  return `SWATCH-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      groups?: unknown;
      options?: { headerHolePos?: unknown; shape?: unknown };
    };

    if (!isValidGroups(body.groups)) {
      console.error("submit-swatch-order: invalid or empty groups");
      return NextResponse.json({ error: "NO_ITEMS" }, { status: 400 });
    }
    const groups = body.groups;

    const headerHolePos = body.options?.headerHolePos as HeaderHolePos;
    const shape = body.options?.shape as SwatchShape;
    if (!HOLE_POSITIONS.includes(headerHolePos) || !SWATCH_SHAPES.includes(shape)) {
      console.error("submit-swatch-order: invalid options", JSON.stringify(body.options));
      return NextResponse.json({ error: "SAVE_FAILED" }, { status: 400 });
    }

    const colorCount = groups.reduce((sum, g) => sum + g.items.length, 0);
    if (colorCount === 0 || colorCount > MAX_SWATCHES) {
      console.error(`submit-swatch-order: unusable swatch count ${colorCount}`);
      return NextResponse.json({ error: "NO_ITEMS" }, { status: 400 });
    }
    if (colorCount <= FREE_COLOR_LIMIT) {
      // Nothing to sell -- this selection is free, no order needed.
      return NextResponse.json({ error: "WITHIN_FREE_TIER" }, { status: 400 });
    }

    const orderId = makeOrderId();
    const order: SwatchOrderJson = {
      version: 2,
      groups,
      options: { headerHolePos, shape },
      colorCount,
      submittedAt: new Date().toISOString(),
    };

    await getStorageClient()
      .bucket(GCS_BUCKET_NAME)
      .file(`swatch-orders/${orderId}/selection.json`)
      .save(JSON.stringify(order), { contentType: "application/json", resumable: false });

    return NextResponse.json({
      orderId,
      colorCount,
      amountCents: calculateSwatchPriceCents(colorCount, shape !== "rectangle"),
    });
  } catch (e: any) {
    console.error("submit-swatch-order error:", e.message);
    return NextResponse.json({ error: "SAVE_FAILED" }, { status: 500 });
  }
}

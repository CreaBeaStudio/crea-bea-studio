import { NextRequest, NextResponse } from "next/server";
import { createManagedCheckoutSession, SITE_URL } from "@/lib/stripe";
import { calculateSwatchPriceCents } from "@/lib/swatchPricing";
import { FREE_COLOR_LIMIT } from "@/lib/lemonSqueezyPricing";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";
import type { SwatchOrderJson } from "@/lib/swatchOrder";

// Save this file as app/api/create-swatch-checkout/route.ts  (REPLACES the earlier version)
//
// [crea-bea-studio]
//
// REWRITTEN for Stripe, and for the new SwatchBuilder's saved order
// (version 2, written by /api/submit-swatch-order).
//
// Request body: { orderId, email?, locale? }
// Response:     { url }  -- the Stripe checkout page to send the customer to
//
// Price: no fixed price bands in Stripe. The amount is calculated by
// calculateSwatchPriceCents() (lib/swatchPricing.ts) and attached to the
// ONE "Swatch Card Set" product (STRIPE_SWATCH_PRODUCT_ID).
//
// Safety: the swatch count and the shape both come from the order SAVED
// on the server, never from the browser, so nobody can pay the small-set
// price for a big set by editing the request.
//
// Error codes: "ORDER_ID_REQUIRED", "WITHIN_FREE_TIER",
// "CHECKOUT_UNAVAILABLE", "CHECKOUT_FAILED".

export async function POST(req: NextRequest) {
  try {
    const { orderId, email, locale, withdrawalConsent } = (await req.json()) as {
      withdrawalConsent?: boolean;
      orderId: string;
      email?: string;
      locale?: string;
    };

    // The customer must have ticked the checkbox (right of withdrawal).
    if (withdrawalConsent !== true) {
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }
    if (!orderId) {
      return NextResponse.json({ error: "ORDER_ID_REQUIRED" }, { status: 400 });
    }

    const productId = process.env.STRIPE_SWATCH_PRODUCT_ID;
    if (!process.env.STRIPE_SECRET_KEY || !productId) {
      console.error("Missing Stripe configuration (STRIPE_SECRET_KEY / STRIPE_SWATCH_PRODUCT_ID)");
      return NextResponse.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 500 });
    }

    // Load the order the customer saved before paying.
    let order: SwatchOrderJson;
    try {
      const bucket = getStorageClient().bucket(GCS_BUCKET_NAME);
      const [raw] = await bucket.file(`swatch-orders/${orderId}/selection.json`).download();
      order = JSON.parse(raw.toString("utf-8")) as SwatchOrderJson;
    } catch (e: any) {
      console.error(`create-swatch-checkout: could not load saved order ${orderId}:`, e.message);
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }
    if (order.version !== 2 || !Array.isArray(order.groups)) {
      console.error(`create-swatch-checkout: order ${orderId} is not a version 2 order`);
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }

    // Count again from the saved groups (do not trust the stored number).
    const colorCount = order.groups.reduce((sum, g) => sum + g.items.length, 0);
    if (colorCount <= FREE_COLOR_LIMIT) {
      return NextResponse.json({ error: "WITHIN_FREE_TIER" }, { status: 400 });
    }

    const differentShape = order.options.shape !== "rectangle";
    const amountCents = calculateSwatchPriceCents(colorCount, differentShape);

    // Only allow simple language codes into the redirect URL.
    const resolvedLocale = /^[a-z]{2}(-[A-Za-z]{2})?$/.test(locale || "") ? (locale as string) : "en";
    const successUrl = `${SITE_URL}/${resolvedLocale}/swatch-download?order=${encodeURIComponent(orderId)}`;

    const session = await createManagedCheckoutSession({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: amountCents,
            tax_behavior: "inclusive", // prices include VAT / sales tax
            product: productId,
          },
        },
      ],
      customer_email: email || undefined,
      client_reference_id: orderId,
      metadata: {
        order_id: orderId,
        product: "custom-swatch",
        locale: resolvedLocale,
        withdrawal_consent: new Date().toISOString(), // proof of consent
        color_count: String(colorCount),
        shape: order.options.shape,
        expected_amount_cents: String(amountCents),
      },
      success_url: successUrl,
    });

    if (!session.url) {
      console.error("Stripe swatch checkout session had no URL:", session.id);
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
    }

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("create-swatch-checkout error:", e.message);
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
  }
}

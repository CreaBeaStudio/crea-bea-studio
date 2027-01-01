import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { createManagedCheckoutSession, getPriceIdByLookupKey, getStripe, SITE_URL } from "@/lib/stripe";
import { calculateSwatchPriceCents } from "@/lib/swatchPricing";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";
import type { SwatchOrderJson } from "@/lib/swatchOrder";

// One Stripe checkout for everything in the cart.
// POST { items: [{ type, orderId }], locale, withdrawalConsent } -> { url }
// GET -> { mysteryCents }  (the price shown in the cart)

const MAX_ITEMS = 15; // Stripe metadata values are limited to 500 characters
const LOOKUP_KEY = "mystery-decoder";

export async function GET() {
  try {
    const priceId = await getPriceIdByLookupKey(LOOKUP_KEY);
    const price = priceId ? await getStripe().prices.retrieve(priceId) : null;
    return NextResponse.json({ mysteryCents: price?.unit_amount ?? 0 });
  } catch (e: any) {
    console.error("create-cart-checkout price error:", e.message);
    return NextResponse.json({ mysteryCents: 0 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { items, locale, withdrawalConsent } = await req.json();
    if (withdrawalConsent !== true || !Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS) {
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }

    const bucket = getStorageClient().bucket(GCS_BUCKET_NAME);
    const lines: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    const entries: string[] = [];

    for (const item of items) {
      const orderId = String(item.orderId);
      if (item.type === "mystery" && /^MYSTERY-[\w-]+$/.test(orderId)) {
        const [exists] = await bucket.file(`mystery-orders/${orderId}/selection.json`).exists();
        const priceId = await getPriceIdByLookupKey(LOOKUP_KEY);
        if (!exists || !priceId) throw new Error(`mystery order or price missing: ${orderId}`);
        lines.push({ price: priceId, quantity: 1 });
        entries.push(`m:${orderId}`);
      } else if (item.type === "swatch" && /^[\w-]+$/.test(orderId)) {
        const productId = process.env.STRIPE_SWATCH_PRODUCT_ID;
        const [raw] = await bucket.file(`swatch-orders/${orderId}/selection.json`).download();
        const order = JSON.parse(raw.toString("utf-8")) as SwatchOrderJson;
        if (!productId || order.version !== 2) throw new Error(`swatch order unusable: ${orderId}`);
        const count = order.groups.reduce((sum, g) => sum + g.items.length, 0);
        lines.push({
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: calculateSwatchPriceCents(count, order.options.shape !== "rectangle"),
            tax_behavior: "inclusive",
            product: productId,
          },
        });
        entries.push(`s:${orderId}`);
      } else {
        throw new Error(`bad cart item: ${orderId}`);
      }
    }

    const list = entries.join(",");
    if (list.length > 500) throw new Error("cart too long");
    const lang = /^[a-z]{2}$/.test(locale || "") ? locale : "en";

    const session = await createManagedCheckoutSession({
      mode: "payment",
      line_items: lines,
      metadata: { product: "cart", items: list, locale: lang, withdrawal_consent: new Date().toISOString() },
      success_url: `${SITE_URL}/${lang}/cart?done=${encodeURIComponent(list)}`,
      cancel_url: `${SITE_URL}/${lang}/cart`,
    });
    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("create-cart-checkout error:", e.message);
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
  }
}

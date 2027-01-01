import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { createManagedCheckoutSession, getPriceIdByLookupKey, getStripe, SITE_URL } from "@/lib/stripe";
import { calculateSwatchPriceCents } from "@/lib/swatchPricing";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";
import type { SwatchOrderJson } from "@/lib/swatchOrder";

// One Stripe checkout for everything in the cart.
// POST { items: [{ type, orderId }], locale, withdrawalConsent } -> { url }
// GET -> { mysteryCents, a4Cents, letterCents }  (prices shown in the cart)

const MAX_ITEMS = 15; // Stripe metadata values are limited to 500 characters
const LOOKUP_KEY = "mystery-decoder";
const CBN_KEYS = { a4: "cbn-a4", letter: "cbn-us" } as const;
// same bucket as submit-order and fulfillOrder
const CBN_BUCKET = process.env.GCS_ORDERS_BUCKET || "crea-bea-pbn-orders";

async function cents(lookupKey: string) {
  const id = await getPriceIdByLookupKey(lookupKey);
  return id ? (await getStripe().prices.retrieve(id)).unit_amount ?? 0 : 0;
}

export async function GET() {
  try {
    const [mysteryCents, a4Cents, letterCents] = await Promise.all([cents(LOOKUP_KEY), cents(CBN_KEYS.a4), cents(CBN_KEYS.letter)]);
    return NextResponse.json({ mysteryCents, a4Cents, letterCents });
  } catch (e: any) {
    console.error("create-cart-checkout price error:", e.message);
    return NextResponse.json({});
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
    let email: string | undefined;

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
      } else if (item.type === "cbn" && /^PBN-[\w-]+$/.test(orderId)) {
        // paper size and email come from the saved order, not from the browser
        const [raw] = await getStorageClient().bucket(CBN_BUCKET).file(`orders/${orderId}/order.json`).download();
        const order = JSON.parse(raw.toString("utf-8"));
        const priceId = await getPriceIdByLookupKey(order.paperSize === "letter" ? CBN_KEYS.letter : CBN_KEYS.a4);
        if (!priceId) throw new Error(`no price for: ${orderId}`);
        email = email || order.customerEmail;
        lines.push({ price: priceId, quantity: 1 });
        entries.push(`c:${orderId}`);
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
      customer_email: email,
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

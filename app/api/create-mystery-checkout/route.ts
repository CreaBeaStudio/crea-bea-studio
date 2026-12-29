import { NextRequest, NextResponse } from "next/server";
import { createManagedCheckoutSession, getPriceIdByLookupKey, SITE_URL } from "@/lib/stripe";

// Save this file as app/api/create-mystery-checkout/route.ts
//
// [crea-bea-studio]
//
// REWRITTEN for Stripe (Lemon Squeezy -> Stripe migration). Same request
// body ({ orderId, email, locale }) and same locale-aware redirect as
// before (/{locale}/mystery-decoder-download?order=...), so the client
// code needs no change.
//
// The price (EUR 7.50 excl. VAT) lives in Stripe and is found by the
// lookup key "mystery-decoder". To change the price later, change it in
// the Stripe dashboard; no code change needed.
//
// Error codes: "ORDER_ID_REQUIRED", "MYSTERY_VARIANT_UNAVAILABLE" (kept
// as the code for "price not found" so existing translations still apply),
// "CHECKOUT_UNAVAILABLE", "CHECKOUT_FAILED".

const SUPPORTED_LOCALES = new Set(["en", "fr"]);
const PRICE_LOOKUP_KEY = "mystery-decoder";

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

    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("Missing Stripe credentials (STRIPE_SECRET_KEY)");
      return NextResponse.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 500 });
    }

    const priceId = await getPriceIdByLookupKey(PRICE_LOOKUP_KEY);
    if (!priceId) {
      console.error(`No active Stripe price with lookup key "${PRICE_LOOKUP_KEY}" for the Custom Mystery Decoder`);
      return NextResponse.json({ error: "MYSTERY_VARIANT_UNAVAILABLE" }, { status: 500 });
    }

    const resolvedLocale = SUPPORTED_LOCALES.has(locale || "") ? (locale as string) : "en";
    const successUrl = `${SITE_URL}/${resolvedLocale}/mystery-decoder-download?order=${encodeURIComponent(orderId)}`;

    const session = await createManagedCheckoutSession({
      mode: "payment",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: email || undefined,
      client_reference_id: orderId,
      metadata: {
        order_id: orderId,
        product: "custom-mystery-decoder",
        locale: resolvedLocale,
        withdrawal_consent: new Date().toISOString(), // proof of consent
      },
      success_url: successUrl,
    });

    if (!session.url) {
      console.error("Stripe mystery-decoder checkout session had no URL:", session.id);
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
    }

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("create-mystery-checkout error:", e.message);
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
  }
}

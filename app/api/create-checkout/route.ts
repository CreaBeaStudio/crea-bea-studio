import { NextRequest, NextResponse } from "next/server";
import { createManagedCheckoutSession, getPriceIdByLookupKey, SITE_URL } from "@/lib/stripe";

// Save this file as app/api/create-checkout/route.ts
//
// [crea-bea-studio]
//
// REWRITTEN for Stripe (Lemon Squeezy -> Stripe migration). Same request
// body and same error codes as before ("NO_LEVELS",
// "MULTI_ORDER_NOT_SUPPORTED", "INVALID_PAPER_SIZE",
// "CHECKOUT_UNAVAILABLE", "CHECKOUT_FAILED"), so the client code in
// create/page.tsx and confirm-page.tsx keeps working.
//
// Prices live in Stripe, found by lookup key:
//   cbn-a4  -> Custom by Number, A4      (EUR 8.00 excl. VAT)
//   cbn-us  -> Custom by Number, US Letter (EUR 9.00 excl. VAT)
// To change a price later, change it in the Stripe dashboard; no code
// change needed.
//
// NEW optional field in the request body: `locale` (en, nl, de, es, fr,
// it). It decides which language the thank-you page opens in after
// payment. If the client doesn't send it yet, it falls back to "en" --
// the one-line client change is to add `locale` next to `orderId` in the
// fetch body (create/page.tsx already has the locale via useParams()).
//
// Stripe needs a success URL (Lemon Squeezy used its own confirmation
// page), so customers land on the new /{locale}/order-thanks page.
//
// Cart bundling is still dropped: one checkout = one order.

const LOOKUP_KEYS = {
  a4: "cbn-a4",
  letter: "cbn-us",
} as const;

const SUPPORTED_LOCALES = new Set(["en", "nl", "de", "es", "fr", "it"]);

export async function POST(req: NextRequest) {
  try {
    const { levels, paperSize, email, orderId, levelLabel, locale, withdrawalConsent } = await req.json();

    // The customer must have ticked the checkbox (right of withdrawal).
    if (withdrawalConsent !== true) {
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }
    if (!Array.isArray(levels) || levels.length === 0) {
      return NextResponse.json({ error: "NO_LEVELS" }, { status: 400 });
    }
    if (levels.length > 1) {
      return NextResponse.json({ error: "MULTI_ORDER_NOT_SUPPORTED" }, { status: 400 });
    }
    if (paperSize !== "a4" && paperSize !== "letter") {
      return NextResponse.json({ error: "INVALID_PAPER_SIZE" }, { status: 400 });
    }
    if (!orderId) {
      // Without an order ID the webhook couldn't fulfil the order.
      console.error("create-checkout: missing orderId");
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 400 });
    }

    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("Missing Stripe credentials (STRIPE_SECRET_KEY)");
      return NextResponse.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 500 });
    }

    const lookupKey = LOOKUP_KEYS[paperSize as "a4" | "letter"];
    const priceId = await getPriceIdByLookupKey(lookupKey);
    if (!priceId) {
      console.error(`create-checkout: no active Stripe price with lookup key "${lookupKey}"`);
      return NextResponse.json({ error: "CHECKOUT_UNAVAILABLE" }, { status: 500 });
    }

    const resolvedLocale = SUPPORTED_LOCALES.has(locale || "") ? (locale as string) : "en";
    const successUrl = `${SITE_URL}/${resolvedLocale}/order-thanks?order=${encodeURIComponent(orderId)}`;

    const session = await createManagedCheckoutSession({
      mode: "payment",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: email || undefined,
      client_reference_id: orderId,
      metadata: {
        order_id: orderId,
        level_label: levelLabel || "",
        product: "guangna-by-number",
        locale: resolvedLocale,
        withdrawal_consent: new Date().toISOString(), // proof of consent
      },
      success_url: successUrl,
    });

    if (!session.url) {
      console.error("Stripe checkout session had no URL:", session.id);
      return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
    }

    return NextResponse.json({ url: session.url });
  } catch (e: any) {
    console.error("create-checkout error:", e.message);
    return NextResponse.json({ error: "CHECKOUT_FAILED" }, { status: 500 });
  }
}

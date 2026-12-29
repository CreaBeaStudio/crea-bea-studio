import Stripe from "stripe";

// Save this file as lib/stripe.ts
//
// [crea-bea-studio]
//
// NEW (Lemon Squeezy -> Stripe migration). Shared by the three checkout
// routes and the Stripe webhook.
//
// Required environment variables:
//   STRIPE_SECRET_KEY          sandbox key while testing, live key later
//   STRIPE_WEBHOOK_SECRET      whsec_... (used by app/api/stripe-webhook)
//   STRIPE_SWATCH_PRODUCT_ID   prod_... of the "Swatch Card Set" product
//                              (differs between sandbox and live)
//
// Why a lazy client: same lesson as the Resend client -- creating it at
// module load crashes `npm run build` if the key is empty in that
// environment. It is only built on first real use, inside a request.
//
// Why createManagedCheckoutSession(): Managed Payments is switched on per
// Checkout Session with `managed_payments[enabled]=true`. Keeping that
// flag in one place means no route can forget it (and accidentally make
// you the seller of record again).

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://creabeastudio.com";

let client: Stripe | null = null;

export function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    client = new Stripe(key);
  }
  return client;
}

// Looks up a price by its lookup key (e.g. "cbn-a4"), so the code never
// contains sandbox- or live-specific price IDs. Cached per server instance.
const priceIdCache = new Map<string, string>();

export async function getPriceIdByLookupKey(lookupKey: string): Promise<string | null> {
  const cached = priceIdCache.get(lookupKey);
  if (cached) return cached;

  const result = await getStripe().prices.list({
    lookup_keys: [lookupKey],
    active: true,
    limit: 1,
  });
  const id = result.data[0]?.id ?? null;
  if (id) priceIdCache.set(lookupKey, id);
  return id;
}

// Creates a Checkout Session with Managed Payments switched on.
//
// Do NOT pass these (Managed Payments does not support them): automatic_tax,
// tax_id_collection, payment_method_types, payment_method_configuration,
// excluded_payment_method_types, adaptive_pricing, shipping_*,
// invoice_creation, custom_text[submit], payment_intent_data.receipt_email,
// payment_intent_data.statement_descriptor*.
//
// The `as` cast is there in case the installed Stripe package's TypeScript
// types don't list `managed_payments` yet; at runtime Stripe accepts it.
export async function createManagedCheckoutSession(
  params: Stripe.Checkout.SessionCreateParams,
): Promise<Stripe.Checkout.Session> {
  return getStripe().checkout.sessions.create({
    ...params,
    managed_payments: { enabled: true },
  } as Stripe.Checkout.SessionCreateParams);
}

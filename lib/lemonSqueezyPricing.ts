// Save this file as lib/lemonSqueezyPricing.ts  (REPLACES the old file)
//
// [crea-bea-studio]
//
// REWRITTEN for the Lemon Squeezy -> Stripe migration. The file name is
// kept on purpose so none of the existing imports have to change (you can
// rename it to lib/pricing.ts later, after launch).
//
// What is GONE from the old file:
//  - all Lemon Squeezy variant IDs
//  - the swatch price bands (SWATCH_BANDS, getSwatchBand, getSwatchVariant).
//    Swatch prices are now calculated by lib/swatchPricing.ts.
//  - getGuangnaByNumberVariant(). The checkout route now finds the Stripe
//    price by lookup key ("cbn-a4" / "cbn-us").
//
// What is KEPT (still imported around the site):
//  - PaperSize (type)
//  - FREE_COLOR_LIMIT
//  - GUANGNA_BY_NUMBER (display prices only)
//  - EUR_TO_USD_RATE, parseEuroPrice, toUsdEstimate
//
// IMPORTANT: the display prices below are only what the website SHOWS.
// The amount customers are actually charged is the price stored in Stripe.
// If you ever change a price in Stripe, change it here too.
//
// All prices are EXCLUDING VAT / sales tax. Stripe adds the tax at
// checkout, so the website should say "excl. VAT" next to these prices.

export type PaperSize = "a4" | "letter";

interface PriceInfo {
  price: string; // display string, e.g. "8,00€" (excl. VAT)
}

interface PaperPrices {
  a4: PriceInfo;
  us: PriceInfo; // "us" key matches the "letter" PaperSize value's meaning
}

// First 48 colors (one full page: 4 cards x 12 swatches) are free.
// Everything above that is paid -- see lib/swatchPricing.ts.
export const FREE_COLOR_LIMIT = 48;

// ---- Custom by Number ----
// Flat price by paper size only -- difficulty (Beginner/Intermediate/
// Advanced) is still selected by the customer and still affects
// generation, but does not affect price.
// Stripe price lookup keys: "cbn-a4" and "cbn-us".
export const GUANGNA_BY_NUMBER: PaperPrices = {
  a4: { price: "8,00€" },
  us: { price: "9,00€" },
};

// ---- USD display estimate (confirm page only). Stripe shows customers
// outside the euro area the price in their own currency at Stripe's own
// exchange rate, so this is purely an approximate figure, same approach
// as before: a static rate, updated now and then rather than a live FX
// feed. Keep the wording "approximately" wherever it is shown.
//
// Rate as of 2026-07-23 (EUR/USD mid-market, via Xe): ~1.14
export const EUR_TO_USD_RATE = 1.14;

/** Parses a "X,XX€" display price into a number, e.g. "8,00€" -> 8. */
export function parseEuroPrice(price: string): number {
  return parseFloat(price.replace("€", "").replace(",", "."));
}

/** Formats a EUR price string as an approximate USD display string, e.g. "8,00€" -> "$9.12". */
export function toUsdEstimate(eurPrice: string): string {
  const usd = parseEuroPrice(eurPrice) * EUR_TO_USD_RATE;
  return `$${usd.toFixed(2)}`;
}

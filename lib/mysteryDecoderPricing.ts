// Save this file as lib/mysteryDecoderPricing.ts  (REPLACES the old file)
//
// [crea-bea-studio]
//
// REWRITTEN for the Lemon Squeezy -> Stripe migration.
//
// Display price for the Custom Mystery Decoder. Single flat-price product
// -- the full decoder for one book is one price. No paper-size branching:
// the real PDF renderer (lib/mysteryDecoderPdf.ts) always builds at its
// "safe" page size (595x792pt), which prints cleanly on both A4 and US
// Letter, so one PDF covers both.
//
// The price is EUR 7.50 EXCLUDING VAT / sales tax (Stripe adds the tax at
// checkout), the same price the old pre-generated decoders had. The
// website should say "excl. VAT" next to it.
//
// IMPORTANT: this constant is only what the website SHOWS. The amount
// customers are actually charged is the price stored in Stripe, found by
// the lookup key "mystery-decoder" in
// app/api/create-mystery-checkout/route.ts. If you change the price in
// Stripe, change it here too.
//
// REMOVED: the Lemon Squeezy product and variant IDs. If the build now
// complains about `variantId` somewhere, that file is still reading the
// old Lemon Squeezy field and should just stop using it.

export const MYSTERY_DECODER_VARIANT = {
  price: "8,00€",
};

export function getMysteryDecoderVariant() {
  return MYSTERY_DECODER_VARIANT;
}

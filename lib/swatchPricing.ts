import { SHAPE_SURCHARGE_EUR } from "@/lib/swatchShapes";

// Save this file as lib/swatchPricing.ts  (REPLACES the earlier version)
//
// [crea-bea-studio]
//
// One single source of truth for the Custom Swatch Card Set price. Pure
// function, so it is used by the server (create-swatch-checkout) AND by
// SwatchBuilder.tsx (to show the price) -- the two can never drift apart.
//
// All prices are EXCLUDING VAT / sales tax (Stripe adds the tax at
// checkout). Amounts are in euro CENTS, because that is what Stripe
// expects.
//
//   up to 48 swatches   free (handled by the callers, FREE_COLOR_LIMIT)
//   49 - 192            EUR 3.95
//   193 - 288           EUR 4.75
//   289 - 384           EUR 5.50
//   385 - 480           EUR 6.25
//   ... then +EUR 0.75 for every further 96 swatches
//   different shape     + SHAPE_SURCHARGE_EUR (lives in lib/swatchShapes.ts,
//                       so the label in the builder and the real charge
//                       always use the same number)

export const SWATCH_BASE_PRICE_CENTS = 395; // 49-192 swatches
export const SWATCH_SECOND_BAND_PRICE_CENTS = 475; // 193-288 swatches
export const SWATCH_BAND_STEP_CENTS = 75; // each further 96 swatches
export const SWATCH_BAND_SIZE = 96;
export const SWATCH_FIRST_BAND_MAX = 192;
export const SWATCH_DIFFERENT_SHAPE_CENTS = Math.round(SHAPE_SURCHARGE_EUR * 100);

export function calculateSwatchPriceCents(colorCount: number, differentShape = false): number {
  let cents: number;

  if (colorCount <= SWATCH_FIRST_BAND_MAX) {
    cents = SWATCH_BASE_PRICE_CENTS;
  } else {
    const bandsAboveFirst = Math.ceil((colorCount - SWATCH_FIRST_BAND_MAX) / SWATCH_BAND_SIZE);
    cents = SWATCH_SECOND_BAND_PRICE_CENTS + (bandsAboveFirst - 1) * SWATCH_BAND_STEP_CENTS;
  }

  if (differentShape) {
    cents += SWATCH_DIFFERENT_SHAPE_CENTS;
  }
  return cents;
}

import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import type Stripe from "stripe";
import { getStripe, SITE_URL } from "@/lib/stripe";
import { fulfillOrder } from "@/lib/fulfillOrder";
import { getStorageClient, GCS_BUCKET_NAME } from "@/lib/gcs";
import { renderSwatchDocumentBuffer } from "@/lib/swatchDocument";
import type { SwatchOrderJson } from "@/lib/swatchOrder";
import { renderMysteryDecoderBuffer } from "@/lib/mysteryDecoderServer";
import type { MysteryDecoderSelectionJson } from "@/lib/mysteryOrder";

// Save this file as app/api/stripe-webhook/route.ts
//
// [crea-bea-studio]
//
// NEW (Lemon Squeezy -> Stripe migration). Replaces
// app/api/lemon-webhook/route.ts. KEEP the old lemon-webhook file in
// place until the cutover is finished and Lemon Squeezy has stopped
// taking orders -- both routes can live side by side.
//
// In Stripe (Developers > Webhooks) the endpoint must listen to:
//   checkout.session.completed
//   checkout.session.async_payment_succeeded
// (and optionally checkout.session.async_payment_failed, which is only
// logged here).
//
// Same three product branches as before:
//   "guangna-by-number"      -> fulfillOrder(orderId)
//   "custom-swatch"          -> paid.json flag + backup email (with PDF
//                               attachment when it fits)
//   "custom-mystery-decoder" -> paid.json flag + backup email (with PDF
//                               attachment when it fits)
//
// What is NEW compared with the Lemon Squeezy webhook:
//
// 1. Duplicate protection. Stripe can deliver the same event more than
//    once (retries, or both "completed" and "async_payment_succeeded").
//    Every Checkout Session gets a small marker file in GCS
//    (stripe-sessions/<session id>.json) with status processing / done /
//    failed. A repeat delivery of a session that is already done, failed,
//    or still being processed is skipped, so nobody gets two delivery
//    emails or two generated orders. A marker stuck on "processing" for
//    more than 10 minutes (function crashed or timed out) is treated as
//    stale and the session is processed again.
//    These markers are also a paper trail: if a paid order ever seems to
//    be missing, look in this folder first. A "failed" marker means the
//    payment arrived but processing broke -- fix the cause, delete that
//    marker file, and use the admin tools (or "Resend webhook event" in
//    the Stripe dashboard) to run it again.
//
// 2. Unpaid sessions are ignored. For delayed payment methods Stripe
//    sends "completed" while payment_status is still "unpaid"; the order
//    is only processed once the payment has really succeeded.
//
// Like before, errors inside a branch are logged and the route still
// answers 200, so Stripe does not retry-storm a slow or failing
// generation.

export const runtime = "nodejs";
// a cart builds several files in one go (Color by Number takes the longest)
export const maxDuration = 300;

let resend: Resend | null = null;
function getResend(): Resend {
  if (!resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not set");
    }
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

// Same 18MB real-file cap as the PBN delivery email (see
// fulfillOrder.ts's MAX_TOTAL_ATTACHMENT_BYTES).
const MAX_ATTACHMENT_BYTES = 18 * 1024 * 1024;
const STALE_PROCESSING_MS = 10 * 60 * 1000;

type Bucket = ReturnType<ReturnType<typeof getStorageClient>["bucket"]>;

// ---------------------------------------------------------------------
// Duplicate protection
// ---------------------------------------------------------------------

async function claimSession(
  bucket: Bucket,
  sessionId: string,
  info: Record<string, string>,
): Promise<boolean> {
  const file = bucket.file(`stripe-sessions/${sessionId}.json`);
  try {
    const [exists] = await file.exists();
    if (exists) {
      const [raw] = await file.download();
      const existing = JSON.parse(raw.toString("utf-8")) as { status?: string; receivedAt?: string };
      const age = Date.now() - new Date(existing.receivedAt ?? 0).getTime();
      if (existing.status === "processing" && age > STALE_PROCESSING_MS) {
        console.warn(`Webhook: session ${sessionId} was stuck on "processing" for ${Math.round(age / 1000)}s, processing it again.`);
      } else {
        console.log(`Webhook: session ${sessionId} already ${existing.status}, skipping duplicate delivery.`);
        return false;
      }
    }
    await file.save(
      JSON.stringify({ status: "processing", receivedAt: new Date().toISOString(), ...info }, null, 2),
      { contentType: "application/json", resumable: false },
    );
    return true;
  } catch (e: any) {
    // If the marker itself can't be read or written, process the order
    // anyway: a possible duplicate is better than losing a paid order.
    console.error(`Webhook: could not use the marker for session ${sessionId}, processing anyway:`, e.message);
    return true;
  }
}

async function finishSession(
  bucket: Bucket,
  sessionId: string,
  status: "done" | "failed",
  info: Record<string, string>,
): Promise<void> {
  try {
    await bucket.file(`stripe-sessions/${sessionId}.json`).save(
      JSON.stringify({ status, finishedAt: new Date().toISOString(), ...info }, null, 2),
      { contentType: "application/json", resumable: false },
    );
  } catch (e: any) {
    console.error(`Webhook: could not update marker for session ${sessionId}:`, e.message);
  }
}

// ---------------------------------------------------------------------
// Product branches (same behaviour as the Lemon Squeezy webhook)
// Each returns true when the order was handled successfully.
// ---------------------------------------------------------------------

async function handleGuangnaByNumber(orderId: string): Promise<boolean> {
  if (!orderId) {
    console.error("Webhook: guangna-by-number order missing order_id in metadata, cannot fulfill.");
    return false;
  }
  try {
    await fulfillOrder(orderId);
    console.log("Webhook processed, fulfillOrder completed for order:", orderId);
    return true;
  } catch (e: any) {
    // Recoverable via the admin resend-links / fulfill-order endpoints
    // once the underlying issue is fixed; logging is what makes that
    // possible.
    console.error(`Webhook: fulfillOrder failed for order ${orderId}:`, e.message);
    return false;
  }
}

async function regenerateSwatchPdf(bucket: Bucket, orderId: string): Promise<Buffer | null> {
  try {
    const [raw] = await bucket.file(`swatch-orders/${orderId}/selection.json`).download();
    const selection = JSON.parse(raw.toString("utf-8")) as SwatchOrderJson;
    const buffer = await renderSwatchDocumentBuffer(selection.groups, {
      headerHolePos: selection.options.headerHolePos,
      shape: selection.options.shape,
    });

    if (buffer.byteLength > MAX_ATTACHMENT_BYTES) {
      console.warn(`Webhook: swatch PDF for ${orderId} is ${buffer.byteLength} bytes, over the attachment cap -- sending link-only.`);
      return null;
    }
    return buffer;
  } catch (e: any) {
    console.error(`Webhook: could not regenerate PDF for swatch order ${orderId}, sending link-only email:`, e.message);
    return null;
  }
}

// Confirmation of the consent ticked before checkout.
const CONSENT_LINES: Record<string, string> = {
  en: "You agreed to immediate delivery of your digital file and acknowledged that this ends your 14-day right of withdrawal.",
  nl: "Je hebt ingestemd met directe levering van je digitale bestand en erkend dat je daarmee je herroepingsrecht van 14 dagen verliest.",
  de: "Du hast der sofortigen Lieferung deiner digitalen Datei zugestimmt und bestätigt, dass dein 14-tägiges Widerrufsrecht damit erlischt.",
  es: "Aceptaste la entrega inmediata de tu archivo digital y reconociste que con ello pierdes el derecho de desistimiento de 14 días.",
  fr: "Vous avez accepté la livraison immédiate de votre fichier numérique et reconnu que vous perdez ainsi votre droit de rétractation de 14 jours.",
  it: "Hai accettato la consegna immediata del tuo file digitale e riconosciuto che in questo modo perdi il diritto di recesso di 14 giorni.",
};

function consentLine(locale: string): string {
  const text = CONSENT_LINES[locale.slice(0, 2)] ?? CONSENT_LINES.en;
  return `<p style="margin-top:20px;font-size:12px;color:#888;line-height:1.6;">${text}</p>`;
}

async function handleCustomSwatch(
  bucket: Bucket,
  orderId: string,
  customerEmail: string | undefined,
  locale: string,
): Promise<boolean> {
  if (!orderId) {
    console.error("Webhook: custom-swatch order missing order_id in metadata, cannot mark paid.");
    return false;
  }

  try {
    await bucket.file(`swatch-orders/${orderId}/paid.json`).save(
      JSON.stringify({ paidAt: new Date().toISOString() }, null, 2),
      { contentType: "application/json", resumable: false },
    );
    console.log("Webhook processed, custom-swatch order marked paid:", orderId);
  } catch (e: any) {
    console.error(`Webhook: failed to write paid.json for swatch order ${orderId}:`, e.message);
    return false; // don't send a "here's your link" email if we couldn't even mark it paid
  }

  const attachmentBuffer = await regenerateSwatchPdf(bucket, orderId);

  if (!customerEmail) return true;
  const swatchLocale = /^[a-z]{2}(-[A-Za-z]{2})?$/.test(locale) ? locale : "en";
  const downloadUrl = `${SITE_URL}/${swatchLocale}/swatch-download?order=${encodeURIComponent(orderId)}`;
  try {
    await getResend().emails.send({
      from: "CreaBea Studio <orders@creabeastudio.com>",
      to: customerEmail,
      subject: "💖 Your swatch cards are ready to download!",
      attachments: attachmentBuffer
        ? [{ filename: `creabeastudio-swatch-cards-${orderId}.pdf`, content: attachmentBuffer }]
        : undefined,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#e75480;padding:20px 24px;border-radius:12px 12px 0 0;">
            <h1 style="color:white;margin:0;font-size:22px;">💖 Thank you for your order!</h1>
          </div>
          <div style="background:#FFF8F9;padding:24px;border:1px solid #f0d0d8;border-top:none;border-radius:0 0 12px 12px;">
            <p style="font-size:16px;color:#444;line-height:1.7;">
              Your complete Custom Swatch Card Set is ready${attachmentBuffer ? " and attached to this email" : ""}.
              ${attachmentBuffer ? "You can also use the link below" : "If the download didn't start automatically after checkout, use the link below"}.
            </p>
            <p style="text-align:center;margin:24px 0;">
              <a href="${downloadUrl}" style="background:#e75480;color:white;padding:12px 28px;border-radius:50px;text-decoration:none;font-weight:600;">Download your swatch cards</a>
            </p>
            <div style="margin-top:24px;padding:16px;background:#FFF0F3;border-radius:10px;">
              <p style="margin:0;font-size:14px;color:#888;">🔖 Order reference: <strong style="color:#e75480;">${orderId}</strong></p>
            </div>
            ${consentLine(locale)}
            <p style="margin-top:24px;font-size:13px;color:#aaa;text-align:center;">
              Questions? Reply to this email or contact us at
              <a href="mailto:hello@creabeastudio.com" style="color:#e75480;">hello@creabeastudio.com</a>
            </p>
          </div>
        </div>
      `,
    });
  } catch (e: any) {
    // The order IS paid and marked; only the backup email failed.
    console.error("Failed to send custom-swatch backup email:", e.message);
  }
  return true;
}

async function regenerateMysteryPdf(bucket: Bucket, orderId: string): Promise<Buffer | null> {
  try {
    const [raw] = await bucket.file(`mystery-orders/${orderId}/selection.json`).download();
    const selection = JSON.parse(raw.toString("utf-8")) as MysteryDecoderSelectionJson;
    const buffer = await renderMysteryDecoderBuffer(selection);

    if (buffer.byteLength > MAX_ATTACHMENT_BYTES) {
      console.warn(`Webhook: decoder PDF for ${orderId} is ${buffer.byteLength} bytes, over the attachment cap -- sending link-only.`);
      return null;
    }
    console.log(`Webhook: decoder PDF for ${orderId} built (${buffer.byteLength} bytes), attaching.`);
    return buffer;
  } catch (e: any) {
    console.error(`Webhook: could not build PDF for mystery order ${orderId}, sending link-only email:`, e.message);
    return null;
  }
}

async function handleCustomMysteryDecoder(
  bucket: Bucket,
  orderId: string,
  customerEmail: string | undefined,
  locale: string,
): Promise<boolean> {
  if (!orderId) {
    console.error("Webhook: custom-mystery-decoder order missing order_id in metadata, cannot mark paid.");
    return false;
  }

  try {
    await bucket.file(`mystery-orders/${orderId}/paid.json`).save(
      JSON.stringify({ paidAt: new Date().toISOString() }, null, 2),
      { contentType: "application/json", resumable: false },
    );
    console.log("Webhook processed, custom-mystery-decoder order marked paid:", orderId);
  } catch (e: any) {
    console.error(`Webhook: failed to write paid.json for mystery order ${orderId}:`, e.message);
    return false;
  }

  const attachmentBuffer = await regenerateMysteryPdf(bucket, orderId);

  if (!customerEmail) return true;
  const resolvedLocale = locale === "fr" ? "fr" : "en";
  const downloadUrl = `${SITE_URL}/${resolvedLocale}/mystery-decoder-download?order=${encodeURIComponent(orderId)}`;
  try {
    await getResend().emails.send({
      from: "CreaBea Studio <orders@creabeastudio.com>",
      to: customerEmail,
      subject: resolvedLocale === "fr" ? "🔎 Votre décodeur mystère est prêt !" : "🔎 Your mystery decoder is ready to download!",
      attachments: attachmentBuffer
        ? [{ filename: `creabeastudio-mystery-decoder-${orderId}.pdf`, content: attachmentBuffer }]
        : undefined,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#e75480;padding:20px 24px;border-radius:12px 12px 0 0;">
            <h1 style="color:white;margin:0;font-size:22px;">🔎 ${resolvedLocale === "fr" ? "Merci pour votre commande !" : "Thank you for your order!"}</h1>
          </div>
          <div style="background:#FFF8F9;padding:24px;border:1px solid #f0d0d8;border-top:none;border-radius:0 0 12px 12px;">
            <p style="font-size:16px;color:#444;line-height:1.7;">
              ${attachmentBuffer
                ? resolvedLocale === "fr"
                  ? "Votre décodeur est joint à cet e-mail. Vous pouvez aussi utiliser le lien ci-dessous."
                  : "Your decoder is attached to this email. You can also use the link below."
                : resolvedLocale === "fr"
                ? "Si le téléchargement n'a pas démarré automatiquement après le paiement, utilisez le lien ci-dessous."
                : "If the download didn't start automatically after checkout, use the link below."}
            </p>
            <p style="text-align:center;margin:24px 0;">
              <a href="${downloadUrl}" style="background:#e75480;color:white;padding:12px 28px;border-radius:50px;text-decoration:none;font-weight:600;">
                ${resolvedLocale === "fr" ? "Télécharger mon décodeur" : "Download your decoder"}
              </a>
            </p>
            <div style="margin-top:24px;padding:16px;background:#FFF0F3;border-radius:10px;">
              <p style="margin:0;font-size:14px;color:#888;">🔖 ${resolvedLocale === "fr" ? "Référence de commande" : "Order reference"}: <strong style="color:#e75480;">${orderId}</strong></p>
            </div>
            ${consentLine(locale)}
            <p style="margin-top:24px;font-size:13px;color:#aaa;text-align:center;">
              ${resolvedLocale === "fr" ? "Des questions" : "Questions"}? ${resolvedLocale === "fr" ? "Répondez à cet e-mail ou contactez-nous à" : "Reply to this email or contact us at"}
              <a href="mailto:hello@creabeastudio.com" style="color:#e75480;">hello@creabeastudio.com</a>
            </p>
          </div>
        </div>
      `,
    });
  } catch (e: any) {
    // The order IS paid and marked; only the backup email failed.
    console.error("Failed to send custom-mystery-decoder backup email:", e.message);
  }
  return true;
}

// ---------------------------------------------------------------------
// Webhook entry point
// ---------------------------------------------------------------------

// One payment for several orders. Everything is marked paid first, so the
// download links work even if building a later PDF or email fails.
async function handleCart(
  bucket: Bucket,
  list: string,
  customerEmail: string | undefined,
  locale: string,
): Promise<boolean> {
  const items = list.split(",").filter(Boolean).map((e) => ({ type: e.slice(0, 1), orderId: e.slice(2) }));
  if (!items.length) return false;

  let ok = true;
  for (const { type, orderId } of items) {
    if (type === "c") continue; // Color by Number needs no paid.json
    const folder = type === "m" ? "mystery-orders" : "swatch-orders";
    try {
      await bucket.file(`${folder}/${orderId}/paid.json`).save(
        JSON.stringify({ paidAt: new Date().toISOString() }, null, 2),
        { contentType: "application/json", resumable: false },
      );
    } catch (e: any) {
      console.error(`Webhook: could not mark cart order ${orderId} paid:`, e.message);
      ok = false;
    }
  }
  for (const { type, orderId } of items) {
    if (type === "c") continue;
    const sent = type === "m"
      ? await handleCustomMysteryDecoder(bucket, orderId, customerEmail, locale)
      : await handleCustomSwatch(bucket, orderId, customerEmail, locale);
    ok = ok && sent;
  }
  // Color by Number last, all at the same time. Each one sends its own email.
  const cbn = await Promise.all(items.filter((i) => i.type === "c").map((i) => handleGuangnaByNumber(i.orderId)));
  return ok && cbn.every(Boolean);
}

async function processSession(session: Stripe.Checkout.Session): Promise<void> {
  const metadata = session.metadata ?? {};
  const orderId = metadata.order_id ?? session.client_reference_id ?? "";
  const product = metadata.product ?? "";
  const locale = metadata.locale ?? "en";
  const customerEmail = session.customer_details?.email ?? session.customer_email ?? undefined;

  if (!product) {
    console.warn(`Webhook: session ${session.id} has no "product" in its metadata -- not one of ours, ignoring.`);
    return;
  }

  const bucket = getStorageClient().bucket(GCS_BUCKET_NAME);

  const shouldProcess = await claimSession(bucket, session.id, { product, orderId });
  if (!shouldProcess) return;

  console.log(
    `Webhook: processing session ${session.id}, product=${product}, order=${orderId}, ` +
      `subtotal=${session.amount_subtotal} ${session.currency}`,
  );

  let ok = false;
  try {
    if (product === "cart") {
      ok = await handleCart(bucket, metadata.items ?? "", customerEmail, locale);
    } else if (product === "custom-swatch") {
      ok = await handleCustomSwatch(bucket, orderId, customerEmail, locale);
    } else if (product === "custom-mystery-decoder") {
      ok = await handleCustomMysteryDecoder(bucket, orderId, customerEmail, locale);
    } else if (product === "guangna-by-number") {
      ok = await handleGuangnaByNumber(orderId);
    } else {
      console.error(`Webhook: session ${session.id} has unknown product "${product}".`);
    }
  } catch (e: any) {
    console.error(`Webhook: unexpected error processing session ${session.id}:`, e.message);
  }

  await finishSession(bucket, session.id, ok ? "done" : "failed", { product, orderId });
}

export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook secret not set" }, { status: 500 });
  }

  // The signature is calculated over the exact raw text, so read the body
  // as text -- never as JSON -- before verifying.
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch (e: any) {
    console.error("Webhook: invalid Stripe signature:", e.message);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.async_payment_failed") {
    const failed = event.data.object as Stripe.Checkout.Session;
    console.warn(`Webhook: delayed payment FAILED for session ${failed.id}, order ${failed.metadata?.order_id ?? "?"}`);
    return NextResponse.json({ received: true });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return NextResponse.json({ received: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;

  // "completed" with an unpaid status means a delayed payment method is
  // still pending; wait for async_payment_succeeded.
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    console.log(`Webhook: session ${session.id} completed but payment_status is "${session.payment_status}", waiting for payment.`);
    return NextResponse.json({ received: true });
  }

  await processSession(session);

  return NextResponse.json({ received: true });
}

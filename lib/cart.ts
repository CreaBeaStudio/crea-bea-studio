"use client";

// Shopping cart, kept in the customer's own browser. Each item points to an
// order that is already saved on the server; prices are re-checked there.

export type CartItem = {
  type: "mystery" | "swatch" | "cbn";
  orderId: string;
  detail: string;
  sig: string;          // identifies the selection, so it is not added twice
  priceCents?: number;  // swatch only; other prices come from Stripe
  paper?: "a4" | "letter"; // Color by Number only
};

const KEY = "cbs-cart";
export const MAX_ITEMS = 15;

export function getCart(): CartItem[] {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

export function setCart(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event("cart-change"));
}

export function addToCart(item: CartItem) {
  const items = getCart();
  if (items.some(i => i.sig === item.sig)) return;
  if (items.length >= MAX_ITEMS) throw new Error("CART_FULL");
  setCart([...items, item]);
}

const TEXT = {
  en: { add: "Add to cart", adding: "Adding…", view: "✓ In your cart. View cart", cart: "Your cart", empty: "Your cart is empty.", remove: "Remove", total: "Total", pay: "Pay now", paying: "Opening checkout…", mystery: "Mystery Decoder", swatch: "Swatch Cards", error: "Something went wrong. Please try again or write to hello@creabeastudio.com.", thanks: "Thank you for your order!", ready: "Download your files below. You will also receive them by email.", download: "Download", cbn: "Color by Number", emailed: "Your Color by Number files are being made and will arrive by email.", more: "Add another item:" },
  nl: { add: "In winkelwagen", adding: "Toevoegen…", view: "✓ In je winkelwagen. Bekijken", cart: "Je winkelwagen", empty: "Je winkelwagen is leeg.", remove: "Verwijderen", total: "Totaal", pay: "Nu betalen", paying: "Betaalpagina openen…", mystery: "Mystery Decoder", swatch: "Swatch Cards", error: "Er ging iets mis. Probeer opnieuw of mail hello@creabeastudio.com.", thanks: "Bedankt voor je bestelling!", ready: "Download je bestanden hieronder. Je ontvangt ze ook per e-mail.", download: "Downloaden", cbn: "Color by Number", emailed: "Je Color by Number-bestanden worden gemaakt en komen per e-mail.", more: "Nog iets toevoegen:" },
  de: { add: "In den Warenkorb", adding: "Wird hinzugefügt…", view: "✓ Im Warenkorb. Ansehen", cart: "Dein Warenkorb", empty: "Dein Warenkorb ist leer.", remove: "Entfernen", total: "Gesamt", pay: "Jetzt bezahlen", paying: "Kasse wird geöffnet…", mystery: "Mystery Decoder", swatch: "Swatch-Karten", error: "Etwas ist schiefgelaufen. Versuche es erneut oder schreibe an hello@creabeastudio.com.", thanks: "Danke für deine Bestellung!", ready: "Lade deine Dateien unten herunter. Du erhältst sie auch per E-Mail.", download: "Herunterladen", cbn: "Malen nach Zahlen", emailed: "Deine Malen-nach-Zahlen-Dateien werden erstellt und kommen per E-Mail.", more: "Noch etwas hinzufügen:" },
  fr: { add: "Ajouter au panier", adding: "Ajout…", view: "✓ Dans ton panier. Voir le panier", cart: "Ton panier", empty: "Ton panier est vide.", remove: "Retirer", total: "Total", pay: "Payer", paying: "Ouverture du paiement…", mystery: "Décodeur Mystère", swatch: "Cartes de Nuancier", error: "Une erreur s’est produite. Réessaie ou écris à hello@creabeastudio.com.", thanks: "Merci pour ta commande !", ready: "Télécharge tes fichiers ci-dessous. Tu les recevras aussi par e-mail.", download: "Télécharger", cbn: "Coloriage par numéros", emailed: "Tes fichiers de coloriage par numéros sont en préparation et arriveront par e-mail.", more: "Ajouter un autre article :" },
  it: { add: "Aggiungi al carrello", adding: "Aggiunta…", view: "✓ Nel carrello. Vedi il carrello", cart: "Il tuo carrello", empty: "Il carrello è vuoto.", remove: "Rimuovi", total: "Totale", pay: "Paga ora", paying: "Apertura del pagamento…", mystery: "Mystery Decoder", swatch: "Schede colore", error: "Qualcosa è andato storto. Riprova o scrivi a hello@creabeastudio.com.", thanks: "Grazie per il tuo ordine!", ready: "Scarica i tuoi file qui sotto. Li riceverai anche per e-mail.", download: "Scarica", cbn: "Colora con i numeri", emailed: "I tuoi file da colorare con i numeri sono in preparazione e arriveranno per e-mail.", more: "Aggiungi un altro articolo:" },
  es: { add: "Añadir al carrito", adding: "Añadiendo…", view: "✓ En tu carrito. Ver carrito", cart: "Tu carrito", empty: "Tu carrito está vacío.", remove: "Quitar", total: "Total", pay: "Pagar", paying: "Abriendo el pago…", mystery: "Mystery Decoder", swatch: "Tarjetas de muestras", error: "Algo ha salido mal. Inténtalo de nuevo o escribe a hello@creabeastudio.com.", thanks: "¡Gracias por tu pedido!", ready: "Descarga tus archivos abajo. También los recibirás por correo.", download: "Descargar", cbn: "Colorear por números", emailed: "Tus archivos para colorear por números se están preparando y llegarán por correo.", more: "Añadir otro artículo:" },
};

export function cartText(locale: string) {
  return TEXT[locale as keyof typeof TEXT] ?? TEXT.en;
}

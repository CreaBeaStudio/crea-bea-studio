"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Navbar from "../components/Navbar";

// Save this file as app/[locale]/order-thanks/page.tsx
//
// [crea-bea-studio]
//
// NEW (Lemon Squeezy -> Stripe migration). Lemon Squeezy showed its own
// "thank you" page after payment; Stripe sends customers back to a page
// on YOUR site, so Custom by Number now needs one.
//
// Kept deliberately simple and self-contained: the six languages are in
// the TEXT table below instead of the locale JSON files, so it works
// without touching messages/<locale>.json. Move the text into next-intl
// later if you prefer -- and please have the non-English wording
// checked, I wrote it quickly.
//
// It reads the order reference from the URL in useEffect (not
// useSearchParams) so the page builds without a Suspense wrapper.

type Text = {
  title: string;
  body: string;
  spam: string;
  contact: string;
  reference: string;
  home: string;
};

const TEXT: Record<string, Text> = {
  en: {
    title: "Thank you for your order!",
    body: "Your payment was received. We're preparing your files now and will email them to you shortly.",
    spam: "Don't see the email? Check your spam folder, and make sure your inbox isn't full.",
    contact: "Questions? Contact us at",
    reference: "Order reference",
    home: "Back to the homepage",
  },
  nl: {
    title: "Bedankt voor je bestelling!",
    body: "Je betaling is ontvangen. We maken je bestanden nu klaar en mailen ze je zo snel mogelijk.",
    spam: "Geen e-mail ontvangen? Kijk in je spammap en controleer of je inbox niet vol is.",
    contact: "Vragen? Neem contact met ons op via",
    reference: "Bestelreferentie",
    home: "Terug naar de homepage",
  },
  de: {
    title: "Vielen Dank für deine Bestellung!",
    body: "Deine Zahlung ist eingegangen. Wir bereiten deine Dateien jetzt vor und senden sie dir in Kürze per E-Mail.",
    spam: "Keine E-Mail erhalten? Schau bitte in deinem Spam-Ordner nach und prüfe, ob dein Postfach voll ist.",
    contact: "Fragen? Schreib uns an",
    reference: "Bestellnummer",
    home: "Zurück zur Startseite",
  },
  es: {
    title: "¡Gracias por tu pedido!",
    body: "Hemos recibido tu pago. Estamos preparando tus archivos y te los enviaremos por correo en breve.",
    spam: "¿No ves el correo? Revisa tu carpeta de spam y comprueba que tu bandeja de entrada no esté llena.",
    contact: "¿Preguntas? Escríbenos a",
    reference: "Referencia del pedido",
    home: "Volver a la página de inicio",
  },
  fr: {
    title: "Merci pour votre commande !",
    body: "Votre paiement a bien été reçu. Nous préparons vos fichiers et vous les enverrons par e-mail sous peu.",
    spam: "Vous ne voyez pas l'e-mail ? Vérifiez vos courriers indésirables et assurez-vous que votre boîte de réception n'est pas pleine.",
    contact: "Des questions ? Contactez-nous à",
    reference: "Référence de commande",
    home: "Retour à l'accueil",
  },
  it: {
    title: "Grazie per il tuo ordine!",
    body: "Abbiamo ricevuto il tuo pagamento. Stiamo preparando i tuoi file e te li invieremo via e-mail a breve.",
    spam: "Non vedi l'e-mail? Controlla la cartella spam e assicurati che la tua casella di posta non sia piena.",
    contact: "Domande? Contattaci a",
    reference: "Riferimento ordine",
    home: "Torna alla home",
  },
};

export default function OrderThanksPage() {
  const params = useParams();
  const rawLocale = Array.isArray(params?.locale) ? params.locale[0] : (params?.locale as string | undefined);
  const locale = rawLocale && TEXT[rawLocale] ? rawLocale : "en";
  const t = TEXT[locale];

  const [orderId, setOrderId] = useState<string>("");
  useEffect(() => {
    const order = new URLSearchParams(window.location.search).get("order");
    if (order) setOrderId(order);
  }, []);

  return (
    <>
      <Navbar />
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "64px 24px", textAlign: "center" }}>
      <h1 style={{ fontSize: 28, margin: "0 0 16px", color: "#e75480" }}>💖 {t.title}</h1>
      <p style={{ fontSize: 17, lineHeight: 1.7, color: "#444", margin: "0 0 12px" }}>{t.body}</p>
      <p style={{ fontSize: 15, lineHeight: 1.6, color: "#777", margin: "0 0 28px" }}>{t.spam}</p>

      {orderId && (
        <p style={{ fontSize: 14, color: "#888", margin: "0 0 28px" }}>
          🔖 {t.reference}: <strong style={{ color: "#e75480" }}>{orderId}</strong>
        </p>
      )}

      <p style={{ fontSize: 14, color: "#888", margin: "0 0 28px" }}>
        {t.contact}{" "}
        <a href="mailto:hello@creabeastudio.com" style={{ color: "#e75480" }}>
          hello@creabeastudio.com
        </a>
      </p>

      <a
        href={`/${locale}`}
        style={{
          display: "inline-block",
          background: "#e75480",
          color: "white",
          padding: "12px 28px",
          borderRadius: 50,
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        {t.home}
      </a>
    </main>
    </>
  );
}

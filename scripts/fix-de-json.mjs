import fs from "fs";
import path from "path";

const messagesDir = path.join(process.cwd(), "messages");
let deRaw = fs.readFileSync(path.join(messagesDir, "de.json"), "utf8");

// Fix broken LegendConverter JSON
deRaw = deRaw.replace(
  /("disclaimer": "[^"]*"),\n    \},\n    "step1"/,
  '$1,\n    "step1"'
);
deRaw = deRaw.replace(
  /(\n    "pdf": \{[\s\S]*?"columnAvailable": "[^"]*"\n    \}),\n  "crossLink"/,
  '$1,\n    "crossLink"'
);
deRaw = deRaw.replace(
  /("linkText": "Farbkonverter ausprobieren →"\n  \}),\n  "coloringPages"/,
  '$1\n  },\n  "coloringPages"'
);

const de = JSON.parse(deRaw);
const en = JSON.parse(fs.readFileSync(path.join(messagesDir, "en.json"), "utf8"));

// Fix known typos in existing German strings
if (de.faq?.a1) {
  de.faq.a1 =
    "Du erhältst ein komplettes digitales Paket: eine Guangna Malen-nach-Zahlen-Vorlage (PDF), einen persönlichen Guangna Farbpalette-Guide und einen Eindruck der fertigen Malvorlage (PDF). Bitte beachte: Dies ist ein digitales Maßwerk — es werden keine physischen Artikel versendet.";
}
if (de.coloringPages?.donate?.text) {
  de.coloringPages.donate.text =
    "Wenn sie dir gefallen, freue ich mich über ein Trinkgeld auf Ko-fi, damit ich weiterhin neue Bilder erstellen kann. Viel Spaß beim Ausmalen!";
}

// German translations for keys missing from de.json (aligned with en.json)
const additions = {
  examples: {
    descCelebrationFamily: "Perfekt für dein liebstes Feiern- oder Familienfoto",
  },
  LegendConverter: {
    myMarkers: { extraCodesLabel: "Zusätzliche Codes" },
    results: {
      gnFallbackNotice: "Guangna Acrylic Brush Alternative: {code} ({name})",
      pdfLanguoUnavailable:
        "PDF-Download ist für Languo-Treffer noch nicht verfügbar.",
    },
    pdf: {
      titleText: "Male deine Erinnerungen",
      gnFallbackLabel: "GN alt.:",
      scopeOwned: "Abgeglichen mit deinen eigenen Markern",
      scopeFull:
        "Abgeglichen mit den vollständigen Guangna- und Languo-Farbtabellen",
    },
  },
  LanguoConverter: {
    subtitle:
      "Wandle zwischen Languo Art 288 Acryl-Codes und Guangna-Markern um — wähle unten eine Richtung.",
    step1: {
      headingToGuangna: "1 · Gib deinen Languo-Code ein",
      descriptionToGuangna: "Gib einen Code ein, z. B. RY-06.",
      placeholderToGuangna: "z. B. RY-06",
      headingToLanguo: "1 · Gib deinen Guangna-Code ein",
      descriptionToLanguo: "Gib einen Code ein, z. B. GN-605 oder F01.",
      placeholderToLanguo: "z. B. GN-605",
    },
    myMarkers: {
      setLabel: "Marker-Set",
      metallicNote: "Hinweis: Metallic-Marker wurden nicht berücksichtigt.",
      glitterNote: "Hinweis: Glitter-Marker wurden nicht berücksichtigt.",
      extraCodesLabel: "Zusätzliche Codes",
    },
    results: {
      codeLabelToGuangna: "Languo-Code",
      codeLabelToLanguo: "Guangna-Code",
      gnFallbackNotice: "Guangna Acrylic Brush Alternative: {code} ({name})",
    },
    step2: { matchButton: "Nächstgelegene Treffer finden" },
    errors: {
      codeNotFound:
        '"{code}" ist kein bekannter Code. Überprüfe die Schreibweise oder wähle einen aus der Liste.',
    },
  },
  GuangnaReference: {
    byCode: {
      metallicNote: "✨ Metallic-Marker — die angezeigte Farbe ist nur indikativ.",
      hgNote: "✨ HG = High-Gloss-Marker-Set.",
    },
    bySet: {
      metallicHeading: "✨ Metallic ({count})",
    },
  },
  readyMadePacks: {
    linkNotSetUp: "Bezahllink noch nicht eingerichtet",
    linkNeeded: "Link fehlt",
    a4Label: "A4",
    usLabel: "US",
  },
  swatchCreator: {
    pageTitle: "Farbkarten-Generator",
    brushAlt: "Guangna Pinselmarker",
    diyToggleTitle: "🎨 Individuelle Farbkarten",
    tabs: {
      guangnaSet: "Guangna-Set",
      guangnaCodes: "Guangna-Codes",
      languoSet: "Languo-Set",
      languoCodes: "Languo-Codes",
      colorFamily: "Farbfamilie",
    },
    resetFilters: "↺ Filter zurücksetzen",
    placeholders: {
      guangnaSetSearch: "Guangna-Set suchen…",
      languoSetSearch: "Languo-Set suchen…",
      guangnaCodeSearch: "Nach Code oder Name suchen…",
      languoCodeSearch: "Nach Languo-Code suchen…",
    },
    hints: {
      pickSet: "Wähle oben ein Set aus, um dessen Farben zu durchsuchen.",
      typeGuangnaCode: "Tippe, um Guangna-Codes zu suchen.",
      typeLanguoCode: "Tippe, um Languo-Codes zu suchen.",
      pickFamily: "Wähle oben eine Farbfamilie aus, um deren Farben zu durchsuchen.",
    },
    metallicNote: "Hinweis: Metallic-Marker wurden nicht berücksichtigt.",
    addAll: "Alle {count, plural, one {# Farbe} other {# Farben}} hinzufügen",
    selectFamilyPlaceholder: "— Farbfamilie auswählen —",
    autocomplete: {
      clearSelection: "✕ Auswahl löschen",
      noMatches: "Keine Treffer",
    },
    selectedColors: "Ausgewählt ({count, plural, one {# Farbe} other {# Farben}})",
    selectedColorsWithFamilies:
      "Ausgewählt ({count, plural, one {# Farbe} other {# Farben}}, {familyCount, plural, one {# Farbfamilie} other {# Farbfamilien}})",
    undo: "↺ Rückgängig",
    clearAll: "Alles löschen",
    dragHint:
      "💡 Ziehe eine Farbe innerhalb ihrer Familie auf eine andere, um sie neu anzuordnen.",
    emptySelection:
      "Ziehe Farben hierher oder klicke links auf ein Farbfeld, um es hinzuzufügen.",
    familyActions: {
      downloadFamily: "Nur diese Farbfamilie herunterladen",
      downloadFamilyLocked:
        "Im vollständigen Download enthalten, sobald du dein Set unten freischaltest",
      removeFamily: "Diese Farbfamilie aus der Auswahl entfernen",
    },
    a11y: {
      removeFromFamily: "{code} aus {family} entfernen",
      moveBack: "{code} an die ursprüngliche Position zurücksetzen",
    },
    alsoIn: "auch: {families}",
    toast: {
      added: "Zur Auswahl hinzugefügt",
      addedMany:
        "{count, plural, one {# Farbe zur Auswahl hinzugefügt} other {# Farben zur Auswahl hinzugefügt}}",
    },
    undoLabels: {
      removedItem: "{label} entfernt",
      removedItemFromFamily: "{label} aus {family} entfernt",
      removedFamily:
        "{family} entfernt ({count, plural, one {# Farbe} other {# Farben}})",
      clearedAll:
        "Alles gelöscht ({count, plural, one {# Farbe} other {# Farben}})",
    },
    options: {
      swatchStyle: "Farbkarten-Stil",
      swatchStyleFilled: "Gefüllt (zeigt die Farbe)",
      swatchStyleBlank: "Leer (nur Umriss, zum manuellen Swatchen)",
      bundleHole: "Lochung (Kopfzeile)",
      holeNone: "Keine",
      holeLeft: "Links",
      holeCenter: "Mitte",
      holeRight: "Rechts",
      cardLayout: "Kartenlayout",
      layoutPerFamily: "Eine Farbfamilie pro Karte",
      layoutPacked: "Mehrere Familien pro Karte",
      paperSize: "Papierformat",
      paperA4: "A4",
      paperLetter: "US Letter",
    },
    cardCountSummary:
      "{cardCount, plural, one {# Karte} other {# Karten}} ({colorCount, plural, one {# Farbfeld} other {# Farbfelder}}, bis zu 12 pro Karte, 4 pro Querformat-Seite)",
    errors: {
      saveSelection:
        "Deine Auswahl konnte nicht gespeichert werden. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
      startCheckout:
        "Bezahlvorgang konnte nicht gestartet werden. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
      generic:
        "Etwas ist schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    },
    checkoutOpened: {
      line1:
        "🔗 Bezahlvorgang in neuem Tab geöffnet — schließe dort deine Zahlung ab, um dein Set freizuschalten. Keine Sorge, diese Seite bleibt hier geöffnet.",
      line2:
        "📧 Sofort-Download: Deine Datei wird nach dem Bezahlvorgang automatisch heruntergeladen, plus ein Backup-Link wird dir per E-Mail von Lemon Squeezy (unserem Zahlungsanbieter) gesendet.",
      orderReference: "Bestellreferenz: {id}",
    },
    paywallStatus:
      "Du hast {count, plural, one {# Farbe} other {# Farben}} ausgewählt — die ersten {limit} (eine volle Seite) sind kostenlos. Schalte das komplette Set für {price} frei.",
    actions: {
      downloadFreePreview: "Kostenlose Vorschau herunterladen (erste {limit})",
      unlockFullSet: "Komplettes Set freischalten — {price}",
      downloadBlankTemplate: "Leere Vorlage herunterladen",
      downloadAll: "Alles als PDF herunterladen",
      generating: "Wird erstellt…",
      redirecting: "Weiterleitung…",
    },
  },
  create: {
    pageTitle: "Erstelle dein individuelles Guangna Malen-nach-Zahlen",
    pageSubtitle:
      "Lade dein Foto hoch, wähle deine Guangna-Marker und sieh dir dein Design kostenlos an, bevor du bestellst.",
    cart: {
      summary:
        "{count, plural, one {🛒 Du hast # Bestellung in deinem Warenkorb} other {🛒 Du hast # Bestellungen in deinem Warenkorb}} — bisheriger Gesamtbetrag: {total}",
      backToOrder: "← Zurück zu meiner Bestellung",
    },
    step1: {
      title: "Schritt 1: 📸 Foto hochladen",
      dropHint: "Foto hier ablegen",
      browseHint: "oder klicken zum Durchsuchen · JPG, PNG, HEIC",
      restoredNotice: "↺ Willkommen zurück — dein hochgeladenes Foto wurde wiederhergestellt.",
      dimWarning:
        "Dieses Foto ist {width}×{height}px — etwas klein für ein scharfes Ergebnis. Wir empfehlen mindestens {min}px auf der kürzeren Seite, aber du kannst trotzdem damit fortfahren.",
      continueAnyway: "Ja, trotzdem fortfahren",
      chooseDifferent: "Anderes Foto wählen",
      cropLabel: "Zuschneiden",
      resetToOriginal: "↺ Auf Original zurücksetzen",
      remove: "Entfernen",
      removeBackground: "🪄 Hintergrund entfernen",
      removingBackground: "⏳ Wird entfernt…",
      blurBackground: "🌫️ Hintergrund weichzeichnen",
      blurringBackground: "⏳ Wird weichgezeichnet…",
      bgToolWakingUp:
        "Das kann bis zu einer Minute dauern, wenn das Fototool gerade erst startet — bitte kurz warten.",
      bgErrorDefault:
        "Beim Verarbeiten deines Fotos ist etwas schiefgelaufen. Bitte versuche es erneut.",
      cropper: {
        aspectFree: "Frei",
        apply: "✂️ Zuschnitt anwenden",
        cancel: "Abbrechen",
      },
    },
    step2: {
      title: "Schritt 2: 🖊️ Deine Guangna-Marker-Sets",
      description:
        "Wähle jedes Set aus, das du besitzt — wir erstellen die Palette aus deinen Markern. Du kannst beliebig viele auswählen oder dieses Feld leer lassen, um gegen die vollständige Guangna-Farbpalette zu prüfen.",
      setsSelected: "{count, plural, one {# Set ausgewählt} other {# Sets ausgewählt}}",
      additionalCodesTitle: "Zusätzliche Markercodes",
      additionalCodesDescription:
        "Füge einzelne Marker hinzu — GN-Codes (3-stellig, durch Komma oder Leerzeichen getrennt). Metallic-Stifte nicht enthalten.",
      codesPlaceholder: "z. B. 603, 648, 712",
      invalidCodes:
        "Ungültige Code(s): {codes}. Müssen 3-stellige Zahlen zwischen 600 und 965 sein.",
    },
    step3: {
      title: "Schritt 3: 🖼️ Kostenlose Sofortvorschau",
      description:
        "Sieh dir in 20–40 Sekunden eine kostenlose Entwurfsvorschau in niedriger Auflösung an. Erhalte die vollständige Datei in hoher Auflösung direkt in dein Postfach für {price}.",
      generating: "⏳ Vorschau wird erstellt… (~20–40s)",
      regenerate: "🔄 Vorschau neu erstellen",
      generate: "🎨 Kostenlose Vorschau erstellen",
      skipPreview: "Vorschau überspringen — ich weiß schon, was ich möchte →",
      previewSkippedNotice:
        "✓ Vorschau übersprungen — du kannst jederzeit vor der Bestellung unten noch eine erstellen.",
      uploadFirst: "Lade zuerst ein Foto hoch.",
      noSetsWarning:
        "Du hast keine Guangna-Sets ausgewählt — möchtest du mit der vollständigen Farbpalette fortfahren?",
      useFullSet: "Ja, vollständiges Set verwenden",
      cancelPickSets: "Abbrechen, ich wähle Sets aus",
      genericError:
        "Beim Erstellen deiner Vorschau ist etwas schiefgelaufen. Bitte versuche es erneut.",
      connectionError:
        "Beim Erstellen deiner Vorschau ist etwas schiefgelaufen. Bitte prüfe deine Verbindung und versuche es erneut.",
      stalePreview:
        "Dein Foto oder deine Auswahl hat sich geändert — erstelle vor der Bestellung eine neue Vorschau.",
      yourMarkers: "Deine Marker",
      fullColorPalette: "Vollständige Farbpalette",
      matchedFullPalette:
        "🎨 Abgestimmt auf echte Guangna-Marker — die Farben, die du siehst, sind die, die du verwenden wirst.",
      matchedYourMarkers:
        "🎨 Abgestimmt auf deine Guangna-Marker — diese wirst du beim Ausmalen deines Guangna Malen-nach-Zahlen verwenden.",
      addingMarkersHelps:
        "✨ Diese Marker helfen dabei, dass dein Guangna Malen-nach-Zahlen dem ursprünglich hochgeladenen Bild ähnlicher wird.",
      includeFullGuide:
        "📩 Bitte füge meinem kostenlosen vollständigen Farbpaletten-Guide bei, falls ich später weitere Marker hinzufügen möchte.",
      scaledDownNotice:
        "💡 Diese Vorschau ist zur Beschleunigung verkleinert, daher sind einige feine Details hier weicher. Deine gekaufte Datei wird in voller Auflösung erstellt, mit schärferen Linien und reicheren Details. Sieh dir den Unterschied auf unserer",
      examplesLink: "Beispielseite an →",
      beforeLabel: "Farbige Vorschau",
      afterLabel: "Nummerierte Vorlage",
      happyOrChange: "Sieht gut aus, oder möchtest du Änderungen vornehmen?",
      largerAreas: "Größere Malflächen",
      ultraDetailed: "Ultra-detailliertes Design",
      revertPrevious: "↺ Die vorherige Version war besser",
      individualMarkers:
        "{count, plural, one {# einzelner Marker} other {# einzelne Marker}}",
    },
    step4: {
      title: "Schritt 4: 📄 Papierformat",
      description:
        "Wähle das Format, für das deine fertige PDF ausgelegt wird. Du kannst dies später noch ändern.",
    },
    step5: {
      title: "Schritt 5: ✉️ Deine E-Mail",
      description: "Deine fertige Datei wird direkt an deine E-Mail-Adresse gesendet.",
    },
    summary: {
      title: "📋 Bestellübersicht",
      photo: "Foto",
      level: "Level",
      markerSets: "Marker-Sets",
      preview: "Vorschau",
      paperSize: "Papierformat",
      price: "Preis",
      previousOrders: "Frühere Bestellungen ({count})",
      nSelected: "{count, plural, one {# ausgewählt} other {# ausgewählt}}",
      noneSelected: "Keine ausgewählt",
      generated: "✓ Erstellt",
      skipped: "Übersprungen",
      notYetGenerated: "Noch nicht erstellt",
      none: "—",
    },
    submit: {
      sending: "⏳ Bestellung wird gesendet…",
      order: "✨ Dein individuelles Guangna Malen-nach-Zahlen bestellen →",
      orderDisabled: "✨ Dein individuelles Guangna Malen-nach-Zahlen bestellen",
      uploadToStart: "Lade ein Foto hoch, um zu starten",
      generateOrSkip: "Erstelle eine Vorschau oder überspringe sie, um fortzufahren",
      addEmail: "Gib deine E-Mail ein, um fortzufahren",
      genericError:
        "Beim Senden deiner Bestellung ist etwas schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    },
    levels: {
      beginner: "🌱 Anfänger",
      beginnerDesc: "Weniger Farben, größere Flächen.",
      intermediate: "🌿 Mittel",
      intermediateDesc: "Ausgewogene Mischung aus Aufwand und Detail.",
      advanced: "🌲 Fortgeschritten",
      advancedDesc: "Große Farbpalette, detailliert.",
    },
    paper: { a4: "A4", letter: "US Letter" },
  },
  confirm: {
    pageTitle: "Ist alles korrekt?",
    pageSubtitle: "Bitte überprüfe deine Bestellung, bevor du fortfährst.",
    brushAlt: "Guangna Pinselmarker",
    previousOrdersHeading: "🛒 Frühere Bestellungen in deinem Warenkorb:",
    orderNumber: "📦 Bestellung #{number}:",
    summary: {
      photoSubmitted: "📷 Foto übermittelt",
      difficulty: "🎯 Schwierigkeit",
      paperSize: "📄 Papierformat",
      markerSets: "🖊️ Marker-Set(s)",
      defaultPalette: "Standardpalette",
      additionalMarkers: "➕ Zusätzliche Marker",
      email: "✉️ E-Mail",
      orderRef: "🔖 Bestellreferenz",
    },
    total: {
      single: "🧾 Gesamtbetrag",
      multiple: "🧾 Gesamtbetrag für {count} Bestellungen",
      estimateNote: "nur Schätzung, abhängig vom aktuellen Wechselkurs.",
    },
    deliveryNote:
      "📦 Sobald deine Bestellung abgeschlossen ist, stehen deine Dateien 30 Tage lang zum Download bereit. Frist verpasst? Schreib einfach an hello@creabeastudio.com und wir senden dir einen neuen Link.",
    errors: {
      startCheckout:
        "Bezahlvorgang konnte nicht gestartet werden. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
      generic:
        "Etwas ist schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    },
    checkoutOpenedNotice:
      "🔗 Bezahlvorgang in neuem Tab geöffnet — schließe dort deine Zahlung ab. Diese Seite bleibt hier, falls du sie brauchst.",
    buttons: {
      makeChanges: "✏️ Nein, ich möchte Änderungen vornehmen",
      orderAnother: "🖼️ Weiteres Guangna Malen-nach-Zahlen bestellen",
      checkout: "🔒 Zur Zahlung — {price}",
      preparingCheckout: "⏳ Bezahlvorgang wird vorbereitet…",
    },
  },
  apiErrors: {
    NO_IMAGE: "Kein Bild bereitgestellt.",
    EMAIL_REQUIRED: "Bitte gib deine E-Mail-Adresse ein.",
    SAVE_FAILED:
      "Beim Speichern deiner Bestellung ist etwas schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    SUBMIT_FAILED:
      "Beim Senden deiner Bestellung ist etwas schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    SERVICE_UNAVAILABLE:
      "Der Vorschau-Dienst ist derzeit nicht verfügbar. Bitte versuche es später erneut.",
    NO_MARKERS_SELECTED:
      "Wähle mindestens ein Marker-Set aus oder gib zuerst Markercodes ein.",
    GENERATION_FAILED:
      "Beim Erstellen deiner Vorschau ist etwas schiefgelaufen. Bitte versuche es erneut.",
    NO_MATCH_FOUND:
      "Mit diesen Markern konnte keine Vorschau erstellt werden. Versuche ein größeres Set auszuwählen.",
    NO_LEVELS: "Kein Level ausgewählt.",
    MULTI_ORDER_NOT_SUPPORTED:
      "Mehrere Fotos in einem Bezahlvorgang sind noch nicht möglich — schließe zuerst diese Bestellung ab und starte dann eine neue für dein nächstes Foto, oder kontaktiere hello@creabeastudio.com, um sie manuell zu kombinieren.",
    INVALID_PAPER_SIZE: "Papierformat fehlt oder ist ungültig.",
    CHECKOUT_UNAVAILABLE:
      "Bezahlvorgang ist derzeit nicht verfügbar. Bitte versuche es später erneut oder kontaktiere hello@creabeastudio.com.",
    CHECKOUT_FAILED:
      "Bezahlvorgang konnte nicht erstellt werden. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
    ORDER_ID_REQUIRED: "Bestellreferenz fehlt.",
    COLOR_COUNT_REQUIRED: "Farbanzahl fehlt.",
    WITHIN_FREE_TIER:
      "Diese Auswahl liegt im kostenlosen Bereich — kein Bezahlvorgang nötig.",
    SWATCH_VARIANT_UNAVAILABLE:
      "Diese Option ist derzeit nicht verfügbar. Bitte kontaktiere hello@creabeastudio.com.",
    NO_ITEMS: "Keine Farben ausgewählt.",
    COLOR_COUNT_MISMATCH:
      "Etwas stimmte nicht mit deiner Auswahl überein. Bitte versuche es erneut.",
    INVALID_ORDER_ID: "Das sieht nicht nach einer gültigen Bestellreferenz aus.",
    ORDER_NOT_FOUND: "Diese Bestellung konnten wir nicht finden.",
    STATUS_CHECK_FAILED:
      "Beim Prüfen deines Bestellstatus ist etwas schiefgelaufen. Bitte versuche es erneut.",
    generic:
      "Etwas ist schiefgelaufen. Bitte versuche es erneut oder kontaktiere hello@creabeastudio.com.",
  },
  emails: {
    orderConfirmation: {
      subject:
        "🎨 Dein individuelles Guangna Malen-nach-Zahlen ist fertig! (Bestellung #{orderId})",
      heading: "🎨 Dein individuelles Guangna Malen-nach-Zahlen ist fertig!",
      orderIdLabel: "🔖 Bestellnummer",
      levelLabel: "🎯 Level",
      markerSetsLabel: "🖊️ Marker-Sets",
      defaultPalette: "Standardpalette",
      extraMarkersLabel: "➕ Zusätzliche Marker",
      downloadOutline: "📄 Nummerierte Vorlage herunterladen (druckfertig)",
      downloadPreviewGuide:
        "🖼️ Farbvorschau und Marker-Guide herunterladen",
      fullGuide: {
        title: "🎁 Dein kostenloser vollständiger Paletten-Guide",
        body: "Praktisch, falls du später weitere Marker bestellst — dieser Link bleibt 30 Tage aktiv.",
        link: "Kostenlosen Guide herunterladen →",
      },
      upsell: {
        title: "✨ Deine Farbpalette verbessern?",
        intro:
          "Das sind die Marker, die dein Design am meisten verbessern würden, und welche nummerierten Bereiche sie ersetzen würden:",
        columnMarker: "Marker",
        columnName: "Name",
        columnImproves: "Verbessert",
        newArea: "Neuer Bereich",
        shopLink: "Guangna-Marker shoppen →",
      },
      footerNote:
        "💡 Fragen zu deiner Bestellung? Antworte einfach auf diese E-Mail oder schreib uns an hello@creabeastudio.com.",
    },
    reminder: {
      subject:
        "🎨 Kurze Erinnerung — deine Guangna Malen-nach-Zahlen-Dateien warten (Bestellung #{orderId})",
      heading: "🎨 Vergiss deine Dateien nicht!",
      intro:
        "Kurze Erinnerung: Deine Guangna Malen-nach-Zahlen-Dateien aus Bestellung <strong>{orderId}</strong> sind bereit — noch etwa <strong>{days}</strong> Tage, bevor dieser Download-Link abläuft.",
      downloadOutline: "📄 Nummerierte Vorlage herunterladen (druckfertig)",
      downloadPreviewGuide:
        "🖼️ Farbvorschau und Marker-Guide herunterladen",
      downloadFullGuide:
        "🎁 Kostenlosen vollständigen Paletten-Guide herunterladen",
      footerNote:
        "💡 Frist komplett verpasst? Antworte einfach auf diese E-Mail oder schreib uns an hello@creabeastudio.com und wir senden dir einen neuen Link.",
    },
  },
  swatchDownload: {
    checkingTitle: "Zahlung wird bestätigt…",
    checkingBody:
      "Das dauert normalerweise nur wenige Sekunden. Bitte schließe diese Seite nicht.",
    readyTitle: "Deine Farbkarten sind fertig! 💖",
    readyBody:
      "Dein Download sollte automatisch starten. Falls nicht, nutze den Button unten.",
    generating: "Wird erstellt…",
    downloadButton: "Farbkarten herunterladen",
    orderReferenceNote:
      "Bestellreferenz: {orderId}. Bewahre sie auf, falls du hello@creabeastudio.com kontaktieren musst.",
    timedOutTitle: "Wird noch verarbeitet…",
    timedOutBody:
      "Die Bestätigung deiner Zahlung dauert länger als üblich. Das kann gelegentlich vorkommen — deine Bestellung ist nicht verloren.",
    timedOutEmailPrefix:
      "Falls sich diese Seite nach ein paar Minuten nicht aktualisiert hat, schreib an",
    timedOutRefSuffix: "mit dieser Bestellreferenz:",
    errorTitle: "Etwas ist schiefgelaufen",
    errorEmailPrefix:
      "Wir konnten diese Bestellung nicht finden oder prüfen. Bitte schreib an",
    errorRefSuffix: "mit dieser Bestellreferenz:",
    errorNoRefSuffix: "für Hilfe.",
    pdfGenerationError:
      "Beim Erstellen deiner PDF ist etwas schiefgelaufen. Versuche den Button erneut oder kontaktiere hello@creabeastudio.com mit deiner Bestellreferenz.",
  },
  mysteryDecoder: {
    books: {
      princessVol2: "Prinzessinnen Band 2",
      greatClassicsVol4: "Die großen Klassiker Band 4",
    },
  },
  common: {
    brands: {
      guangna: "Guangna",
      languo: "Languo",
      both: "deine Marker",
    },
    setsSelected: "{count} Set(s) ausgewählt",
  },
};

function deepMerge(base, overlay) {
  const out = { ...base };
  for (const [key, value] of Object.entries(overlay)) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      base[key] &&
      typeof base[key] === "object" &&
      !Array.isArray(base[key])
    ) {
      out[key] = deepMerge(base[key], value);
    } else if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

function alignToEnStructure(enObj, deObj) {
  if (
    enObj &&
    typeof enObj === "object" &&
    !Array.isArray(enObj) &&
    deObj &&
    typeof deObj === "object" &&
    !Array.isArray(deObj)
  ) {
    const out = {};
    for (const key of Object.keys(enObj)) {
      out[key] = alignToEnStructure(enObj[key], deObj[key]);
    }
    return out;
  }
  return deObj ?? enObj;
}

const merged = deepMerge(deepMerge(de, additions), {});
const aligned = alignToEnStructure(en, merged);

function flatten(obj, prefix = "") {
  const keys = [];
  for (const k of Object.keys(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (obj[k] && typeof obj[k] === "object" && !Array.isArray(obj[k])) {
      keys.push(...flatten(obj[k], p));
    } else {
      keys.push(p);
    }
  }
  return keys;
}

const enKeys = flatten(en);
const outKeys = new Set(flatten(aligned));
const missing = enKeys.filter((k) => !outKeys.has(k));
if (missing.length) {
  console.error("Still missing keys:", missing);
  process.exit(1);
}

fs.writeFileSync(
  path.join(messagesDir, "de.json"),
  `${JSON.stringify(aligned, null, 2)}\n`
);
console.log("Fixed de.json — keys:", outKeys.size);

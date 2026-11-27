import type { FehltGrund } from "@/lib/flaechen";

/** id des Paketinhalt-Feldes – die mobile Ergebnisleiste springt dorthin. */
export const PAKET_FELD_ID = "paketinhalt";

/** Warum der Kopieren-Button noch gesperrt ist – steht direkt im Button (lang) bzw. in der Leiste (kurz). */
export const KOPIER_SPERRE: Record<FehltGrund, { lang: string; kurz: string }> = {
  masse: {
    lang: "Trage zuerst die Maße einer Fläche ein, dann kannst du kopieren.",
    kurz: "Maße fehlen",
  },
  aussparung: { lang: "Prüfe die Aussparungen, dann kannst du kopieren.", kurz: "Werte prüfen" },
  paket: { lang: "Trage den Paketinhalt ein, dann kannst du kopieren.", kurz: "Paketinhalt fehlt" },
};

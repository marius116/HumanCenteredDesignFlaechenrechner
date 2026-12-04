// Fachlogik des Flächenrechners (Trapezflächen, Summe, Verschnitt, Pakete, Knappzone).
// Alle Flächen werden intern in ganzzahligen Hundertstel-m² gerechnet,
// damit die Gesamtfläche exakt der Summe der angezeigten Einzelflächen entspricht.

export const MAX_FLAECHEN = 20;
export const MAX_NAME_LAENGE = 30;
export const KNAPPZONE_M2 = 0.3;
/** Längen über 30 m sind in Wohnräumen unplausibel – meist wurden Zentimeter getippt. */
export const MAX_PLAUSIBEL_M = 30;
/** Wählbarer Verschnittzuschlag in Prozent; Standard 0 %. */
export const VERSCHNITT_STUFEN = [0, 5, 10] as const;
export type Verschnitt = (typeof VERSCHNITT_STUFEN)[number];

/**
 * Maße eines Trapezes: a = untere, b = obere parallele Seite, h = Höhe.
 * In der Oberfläche heißt die obere Seite „c“ (übliche Schreibweise ½ × (a + c) × h);
 * intern bleibt der Schlüssel `b`, damit gespeicherte Eingaben weiter geladen werden.
 */
export type Feld = "a" | "b" | "h";
export const FELD_NAME: Record<Feld, string> = { a: "Seite a", b: "Seite c", h: "Höhe h" };

export type Teilflaeche = {
  id: string;
  name: string;
  a: string;
  /** Obere parallele Seite – angezeigt als „Seite c“. */
  b: string;
  h: string;
  abziehen: boolean;
};

type Masse = Pick<Teilflaeche, "a" | "b" | "h">;

/** Jede Teilfläche ist ein Trapez – a, c (intern b) und h sind immer Pflicht. */
export const PFLICHT_FELDER: readonly Feld[] = ["a", "b", "h"];

export type FeldErgebnis = { wert: number | null; fehler: string | null };

/** Was in ein Feld gehört: Längen (in m) oder der Paketinhalt (in m²). */
export type ZahlArt = "laenge" | "paket";

const BEISPIEL: Record<ZahlArt, string> = { laenge: "4,20", paket: "3,00" };

export const fehlerKeineZahl = (art: ZahlArt = "laenge") =>
  `Nur Zahlen eingeben, z. B. ${BEISPIEL[art]}.`;
export const fehlerEinKomma = (art: ZahlArt = "laenge") =>
  `Nur ein Komma verwenden, z. B. ${BEISPIEL[art]}.`;
export const fehlerNichtPositiv = (art: ZahlArt = "laenge") =>
  `Der Wert muss größer als 0 sein, z. B. ${BEISPIEL[art]}.`;

/** Einheiten, die am Ende einer Eingabe stehen dürfen, mit Umrechnungsteiler auf m bzw. m². */
const EINHEITEN: Record<ZahlArt, [RegExp, number][]> = {
  laenge: [
    [/mm$/, 1000],
    [/cm$/, 100],
    [/m$/, 1],
  ],
  paket: [[/(m²|m2|qm)$/, 1]],
};

/**
 * Liest eine Zahl aus einem Eingabefeld. Akzeptiert Komma und Punkt als Dezimaltrennzeichen,
 * Leerzeichen und eine Einheit am Ende (Länge: m, cm, mm; Paket: m², m2, qm).
 * Leer => null ohne Fehler. Fehlermeldungen nennen die Ursache und ein Beispiel.
 */
export function parseZahl(eingabe: string, art: ZahlArt = "laenge"): FeldErgebnis {
  let roh = eingabe.replace(/\s/g, "").toLowerCase();
  if (roh === "") return { wert: null, fehler: null };

  let teiler = 1;
  for (const [muster, t] of EINHEITEN[art]) {
    if (muster.test(roh)) {
      roh = roh.replace(muster, "");
      teiler = t;
      break;
    }
  }

  if (/^[-+]?[\d.,]+$/.test(roh) && (roh.match(/[.,]/g) ?? []).length > 1) {
    return { wert: null, fehler: fehlerEinKomma(art) };
  }
  const normal = roh.replace(",", ".");
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(normal)) return { wert: null, fehler: fehlerKeineZahl(art) };
  const zahl = Number(normal) / teiler;
  if (!Number.isFinite(zahl) || zahl <= 0) return { wert: null, fehler: fehlerNichtPositiv(art) };
  return { wert: zahl, fehler: null };
}

export const parseLaenge = (eingabe: string) => parseZahl(eingabe, "laenge");
export const parsePaket = (eingabe: string) => parseZahl(eingabe, "paket");

/**
 * Plausibilitätsprüfung für Längen: Über 30 m wurde vermutlich in cm (oder mm) getippt.
 * Liefert den vermuteten Wert in m oder null, wenn die Länge plausibel ist.
 */
export function laengenVorschlag(wertM: number | null): number | null {
  if (wertM === null || wertM <= MAX_PLAUSIBEL_M) return null;
  const ausCm = wertM / 100;
  return ausCm <= MAX_PLAUSIBEL_M ? ausCm : wertM / 1000;
}

/** Gültige Maße in m (ungültige oder leere Felder => null). */
export function masseVon(f: Masse) {
  return { a: parseLaenge(f.a).wert, b: parseLaenge(f.b).wert, h: parseLaenge(f.h).wert };
}

/** Trapezfläche ½ × (a + c) × h in Hundertstel-m², kaufmännisch gerundet (c = Parameter b). */
export function trapezCents(a: number, b: number, h: number): number {
  const flaeche = 0.5 * (a + b) * h;
  return Math.round((flaeche + Number.EPSILON) * 100);
}

export function flaecheCents(f: Masse): number | null {
  const { a, b, h } = masseVon(f);
  if (a === null || b === null || h === null) return null;
  return trapezCents(a, b, h);
}

/** Welche Pflichtmaße noch fehlen bzw. falsch eingegeben sind. */
export function offeneMasse(f: Masse) {
  const leer: Feld[] = [];
  const fehlerhaft: Feld[] = [];
  for (const k of PFLICHT_FELDER) {
    const r = parseLaenge(f[k]);
    if (r.fehler) fehlerhaft.push(k);
    else if (r.wert === null) leer.push(k);
  }
  return { leer, fehlerhaft };
}

function aufzaehlen(teile: string[]): string {
  if (teile.length <= 1) return teile.join("");
  return `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`;
}

/** Konkrete Rückmeldung, was noch zu tun ist, z. B. „Seite c und Höhe h eintragen“. Vollständig => null. */
export function offenText(f: Masse): string | null {
  const { leer, fehlerhaft } = offeneMasse(f);
  const teile: string[] = [];
  if (fehlerhaft.length)
    teile.push(`${aufzaehlen(fehlerhaft.map((k) => FELD_NAME[k]))} korrigieren`);
  if (leer.length) teile.push(`${aufzaehlen(leer.map((k) => FELD_NAME[k]))} eintragen`);
  return teile.length ? teile.join(" und ") : null;
}

export type Summe = {
  /** Bodenfläche abzüglich Aussparungen. */
  gesamtCents: number;
  /** Summe aller Teilflächen, die zur Bodenfläche zählen. */
  bodenCents: number;
  /** Summe aller Aussparungen (positiv). */
  abzugCents: number;
  gueltigeFlaechen: number;
  gueltigeAbzuege: number;
};

/**
 * Jede Teilfläche zählt genau einmal: entweder als Bodenfläche (+) oder als
 * Aussparung (−). Eine Aussparung verringert die Gesamtfläche exakt um ihren Wert.
 */
export function summiere(flaechen: Teilflaeche[]): Summe {
  let bodenCents = 0;
  let abzugCents = 0;
  let gueltigeFlaechen = 0;
  let gueltigeAbzuege = 0;
  for (const f of flaechen) {
    const c = flaecheCents(f);
    if (c === null) continue;
    if (f.abziehen) {
      abzugCents += c;
      gueltigeAbzuege++;
    } else {
      bodenCents += c;
      gueltigeFlaechen++;
    }
  }
  return {
    gesamtCents: bodenCents - abzugCents,
    bodenCents,
    abzugCents,
    gueltigeFlaechen,
    gueltigeAbzuege,
  };
}

/** Verschnittzuschlag in Hundertstel-m², gerundet – Bedarf = Gesamtfläche + Zuschlag (exakt summierbar). */
export function verschnittCents(gesamtCents: number, prozent: number): number {
  if (gesamtCents <= 0 || prozent <= 0) return 0;
  return Math.round((gesamtCents * prozent) / 100);
}

export function istVerschnitt(wert: unknown): wert is Verschnitt {
  return (VERSCHNITT_STUFEN as readonly unknown[]).includes(wert);
}

export type PaketErgebnis = { pakete: number; exakt: number; knapp: boolean };

/** Pakete = Fläche ÷ Paketinhalt, immer aufgerundet. */
export function berechnePakete(gesamtM2: number, paketM2: number): PaketErgebnis | null {
  if (!(gesamtM2 > 0) || !(paketM2 > 0)) return null;
  // Auf 9 Stellen runden, um Gleitkomma-Artefakte (z. B. 18 / 3 = 6.0000000001) zu vermeiden.
  const exakt = Math.round((gesamtM2 / paketM2) * 1e9) / 1e9;
  const pakete = Math.ceil(exakt);
  return { pakete, exakt, knapp: istKnapp(gesamtM2, paketM2) };
}

/** Knappzone: ±0,3 m² um jedes Vielfache des Paketinhalts. */
export function istKnapp(gesamtM2: number, paketM2: number): boolean {
  if (!(gesamtM2 > 0) || !(paketM2 > 0)) return false;
  const naechstesVielfaches = Math.round(gesamtM2 / paketM2) * paketM2;
  if (naechstesVielfaches <= 0) return false;
  const abstand = Math.abs(gesamtM2 - naechstesVielfaches);
  return abstand <= KNAPPZONE_M2 + 1e-9;
}

const zahlFormat = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const laengenFormat = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 3,
});

export function formatM2(m2: number): string {
  return zahlFormat.format(m2);
}

export function formatCents(cents: number): string {
  return zahlFormat.format(cents / 100);
}

/** Länge in m für Anzeige und Eingabevorschläge, z. B. „5,20“ oder „0,525“. */
export function formatLaenge(m: number): string {
  return laengenFormat.format(m);
}

/** Nachvollziehbarer Rechenweg, z. B. „½ × (5,20 + 4,40) × 3,80 = 18,24 m²“. Unvollständig => null. */
export function rechenweg(f: Masse): string | null {
  const { a, b, h } = masseVon(f);
  const cents = flaecheCents(f);
  if (a === null || b === null || h === null || cents === null) return null;
  return `½ × (${formatLaenge(a)} + ${formatLaenge(b)}) × ${formatLaenge(h)} = ${formatCents(cents)} m²`;
}

/**
 * Format für die Zwischenablage: „11 Pakete (23,45 m²)“,
 * mit Verschnitt „12 Pakete (23,45 m² + 10 % Verschnitt)“.
 */
export function ergebnisText(pakete: number, gesamtCents: number, verschnitt = 0): string {
  const wort = pakete === 1 ? "Paket" : "Pakete";
  const zuschlag = verschnitt > 0 ? ` + ${verschnitt} % Verschnitt` : "";
  return `${pakete} ${wort} (${formatCents(gesamtCents)} m²${zuschlag})`;
}

/** Warum noch kein Ergebnis kopiert werden kann. */
export type FehltGrund = "masse" | "aussparung" | "paket";

export type Ergebnis = {
  summe: Summe;
  /** Mindestens eine Fläche ist vollständig. */
  hatGesamt: boolean;
  /** Aussparungen sind mindestens so groß wie die Bodenfläche. */
  negativ: boolean;
  paketM2: number | null;
  verschnitt: number;
  verschnittCents: number;
  /** Gesamtfläche + Verschnitt – daraus werden die Pakete berechnet. */
  bedarfCents: number;
  pakete: PaketErgebnis | null;
  text: string | null;
  fehlt: FehltGrund | null;
};

/**
 * Gesamtergebnis: Summe der Teilflächen, optionaler Verschnitt, Pakete (aufgerundet) und Knappzone.
 * Pakete und Knappzone beziehen sich auf den Bedarf inkl. Verschnitt (bei 0 % = Summe der Teilflächen).
 */
export function berechneErgebnis(flaechen: Teilflaeche[], paket: string, verschnitt = 0): Ergebnis {
  const summe = summiere(flaechen);
  const hatGesamt = summe.gueltigeFlaechen + summe.gueltigeAbzuege > 0;
  const negativ = hatGesamt && summe.gesamtCents <= 0;
  const paketM2 = parsePaket(paket).wert;
  const zuschlag = negativ ? 0 : verschnittCents(summe.gesamtCents, verschnitt);
  const bedarfCents = summe.gesamtCents + zuschlag;
  const pakete = paketM2 !== null && !negativ ? berechnePakete(bedarfCents / 100, paketM2) : null;
  const text = pakete ? ergebnisText(pakete.pakete, summe.gesamtCents, verschnitt) : null;
  const fehlt: FehltGrund | null = !hatGesamt
    ? "masse"
    : negativ
      ? "aussparung"
      : paketM2 === null
        ? "paket"
        : null;
  return {
    summe,
    hatGesamt,
    negativ,
    paketM2,
    verschnitt,
    verschnittCents: zuschlag,
    bedarfCents,
    pakete,
    text,
    fehlt,
  };
}

/** Quotient für die Rechenzeile: 2 Nachkommastellen, mehr nur, wenn er sonst ganzzahlig aussähe (5,003 statt 5,00). */
function formatQuotient(q: number): string {
  const siehtGanzzahligAus = (s: number) => Number.isInteger(Math.round(q * 10 ** s) / 10 ** s);
  let stellen = 2;
  while (!Number.isInteger(q) && stellen < 6 && siehtGanzzahligAus(stellen)) stellen++;
  return q.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: stellen });
}

/**
 * Rechenzeilen direkt unter der Paketzahl, z. B.
 * „13,50 m² + 5 % Verschnitt = 14,18 m²“ (nur mit Verschnitt) und
 * „14,18 m² ÷ 3,00 m² pro Paket = 4,73 → aufgerundet auf 5 Pakete“.
 * Ohne Paketergebnis => leere Liste.
 */
export function paketRechnung(e: Ergebnis): string[] {
  if (!e.pakete || e.paketM2 === null) return [];
  const zeilen: string[] = [];
  if (e.verschnitt > 0) {
    zeilen.push(
      `${formatCents(e.summe.gesamtCents)} m² + ${e.verschnitt} % Verschnitt = ${formatCents(e.bedarfCents)} m²`,
    );
  }
  const { pakete, exakt } = e.pakete;
  const wort = pakete === 1 ? "Paket" : "Pakete";
  const ziel = Number.isInteger(exakt) ? `${pakete} ${wort}` : `aufgerundet auf ${pakete} ${wort}`;
  zeilen.push(
    `${formatCents(e.bedarfCents)} m² ÷ ${formatLaenge(e.paketM2)} m² pro Paket = ${formatQuotient(exakt)} → ${ziel}`,
  );
  return zeilen;
}

/**
 * Wie knapp der Bedarf an einer Paketgrenze liegt (Knappzone ±0,3 m²):
 * „reserve“ – knapp unter oder genau auf der Grenze, im letzten Paket bleibt kaum etwas übrig;
 * „ueber“ – knapp über der Grenze, deshalb wird ein Paket mehr gebraucht.
 */
export type Knappheit =
  | { art: "reserve"; pakete: number; reserveCents: number }
  | { art: "ueber"; pakete: number; ueberCents: number; reserveCents: number };

export function knappheit(bedarfCents: number, paketM2: number | null): Knappheit | null {
  if (paketM2 === null) return null;
  const ergebnis = berechnePakete(bedarfCents / 100, paketM2);
  if (!ergebnis?.knapp) return null;
  const { pakete } = ergebnis;
  const grenzeCents = (n: number) => Math.round(n * paketM2 * 100);
  const reserveCents = grenzeCents(pakete) - bedarfCents;
  // Nächstes Vielfaches = gebrauchte Pakete => Bedarf liegt darunter (oder genau darauf).
  if (Math.round(bedarfCents / 100 / paketM2) === pakete) {
    return { art: "reserve", pakete, reserveCents };
  }
  return { art: "ueber", pakete, ueberCents: bedarfCents - grenzeCents(pakete - 1), reserveCents };
}

/**
 * Meldung in der Knappzone mit konkreten Zahlen und Empfehlung, z. B.
 * „Deine Fläche reicht fast genau für 5 Pakete – es bleiben nur 0,15 m² Reserve. …“
 */
export function knappText(k: Knappheit, mitVerschnitt = false): string {
  const flaeche = mitVerschnitt ? "Deine Fläche inkl. Verschnitt" : "Deine Fläche";
  const paketWort = (n: number) => (n === 1 ? "Paket" : "Pakete");
  if (k.art === "reserve") {
    const lage =
      k.reserveCents === 0
        ? `${flaeche} füllt genau ${k.pakete} ${paketWort(k.pakete)} – es bleibt keine Reserve.`
        : `${flaeche} reicht fast genau für ${k.pakete} ${paketWort(k.pakete)} – es bleiben nur ${formatCents(k.reserveCents)} m² Reserve.`;
    return `${lage} Kleine Messfehler oder zusätzlicher Verschnitt können ein weiteres Paket nötig machen. Wir empfehlen ein Reservepaket.`;
  }
  const weniger = k.pakete - 1;
  const ueberWeniger = weniger === 1 ? "1 Paket" : `${weniger} Paketen`;
  const reichenWeniger = weniger === 1 ? "reicht 1 Paket" : `reichen ${weniger} Pakete`;
  return `${flaeche} liegt nur ${formatCents(k.ueberCents)} m² über ${ueberWeniger} – deshalb brauchst du ${k.pakete} Pakete und hast ${formatCents(k.reserveCents)} m² Reserve. Miss am besten noch einmal nach: Sind die Maße etwas kleiner, ${reichenWeniger}.`;
}

export function standardName(nummer: number, abziehen = false): string {
  return `${abziehen ? "Aussparung" : "Fläche"} ${nummer}`;
}

/** true für automatisch vergebene Namen wie „Fläche 2“ oder „Aussparung 1“. */
export function istStandardName(name: string): boolean {
  return /^(Fläche|Aussparung) \d+$/.test(name.trim());
}

/**
 * Name für eine duplizierte Karte: „Schlafzimmer (Kopie)“, dann „Schlafzimmer (Kopie 2)“ usw.
 * Ein vorhandener Kopie-Zusatz wird nicht verdoppelt; der Name bleibt innerhalb der maximalen Länge.
 */
export function kopieName(name: string, vorhandeneNamen: string[] = []): string {
  const basis = name.trim().replace(/ \(Kopie(?: \d+)?\)$/, "") || "Fläche";
  const belegt = new Set(vorhandeneNamen.map((n) => n.trim()));
  for (let n = 1; ; n++) {
    const zusatz = n === 1 ? " (Kopie)" : ` (Kopie ${n})`;
    const kandidat = `${basis.slice(0, MAX_NAME_LAENGE - zusatz.length).trimEnd()}${zusatz}`;
    if (!belegt.has(kandidat)) return kandidat;
  }
}

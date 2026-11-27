// Maßstabsgetreue Geometrie für die Trapez-Skizze.
// Das Trapez wird symmetrisch gezeichnet (die Lage der oberen zur unteren Seite ist aus a, c und h
// nicht bestimmbar). Intern heißt die obere parallele Seite `b`, in der Oberfläche „c“.

export type Masse = { a: number | null; b: number | null; h: number | null };

export type Strecke = { x1: number; x2: number; y: number };

export type Geometrie = {
  /** Eckpunkte: unten links, unten rechts, oben rechts, oben links */
  punkte: [number, number][];
  /** Seite a (unten) */
  unten: Strecke;
  /** Seite c (oben, parallel zu a) */
  oben: Strecke;
  /** Höhe h: senkrechte Strecke innerhalb des Trapezes von Seite c bis Seite a */
  hoehe: { x: number; y1: number; y2: number };
  /** Rechter Winkel am Fußpunkt der Höhe: Viertelkreis (Mittelpunkt, Radius) mit Punkt darin */
  rechterWinkel: { cx: number; cy: number; r: number; punkt: [number, number] };
  /** true, wenn alle drei Maße gültig sind und die Form maßstabsgetreu ist */
  exakt: boolean;
  /** Tatsächlich verwendete Maße (inkl. Ersatzwerte) */
  masse: { a: number; b: number; h: number };
};

type Rahmen = {
  breite: number;
  hoehe: number;
  links: number;
  rechts: number;
  oben: number;
  unten: number;
};

/** Radius des Winkelbogens in Pixeln (wird bei flachen oder schmalen Formen verkleinert). */
const WINKEL_RADIUS = 12;
/** Lage der Höhe auf der kürzeren parallelen Seite, von links gemessen (0 … 1). */
const HOEHE_LAGE = 0.3;

/** Fehlende Maße werden durch plausible Ersatzwerte ersetzt, damit die Form trotzdem mitwächst. */
export function vervollstaendige({ a, b, h }: Masse) {
  const basis = a ?? b ?? (h ? h * 1.6 : 5);
  const aa = a ?? (b ? b / 0.7 : basis);
  const bb = b ?? aa * 0.7;
  const hh = h ?? Math.max(aa, bb) * 0.6;
  return { a: aa, b: bb, h: hh };
}

export function berechneGeometrie(eingabe: Masse, r: Rahmen): Geometrie {
  const exakt = eingabe.a !== null && eingabe.b !== null && eingabe.h !== null;
  const { a, b, h } = vervollstaendige(eingabe);
  const nutzBreite = r.breite - r.links - r.rechts;
  const nutzHoehe = r.hoehe - r.oben - r.unten;
  const breitesteSeite = Math.max(a, b);
  const massstab = Math.min(nutzBreite / breitesteSeite, nutzHoehe / h);

  const mitteX = r.links + nutzBreite / 2;
  const mitteY = r.oben + nutzHoehe / 2;
  const yUnten = mitteY + (h * massstab) / 2;
  const yOben = mitteY - (h * massstab) / 2;
  const halbA = (a * massstab) / 2;
  const halbB = (b * massstab) / 2;

  const unten = { x1: mitteX - halbA, x2: mitteX + halbA, y: yUnten };
  const oben = { x1: mitteX - halbB, x2: mitteX + halbB, y: yOben };

  // Die Höhe liegt innen, auf der kürzeren Seite – so trifft sie beide parallelen Seiten senkrecht.
  const kurz = halbA <= halbB ? unten : oben;
  const hoeheX = kurz.x1 + (kurz.x2 - kurz.x1) * HOEHE_LAGE;
  const radius = Math.max(
    0,
    Math.min(WINKEL_RADIUS, (yUnten - yOben) / 2.5, (unten.x2 - hoeheX) * 0.8),
  );

  return {
    punkte: [
      [unten.x1, unten.y],
      [unten.x2, unten.y],
      [oben.x2, oben.y],
      [oben.x1, oben.y],
    ],
    unten,
    oben,
    hoehe: { x: hoeheX, y1: yOben, y2: yUnten },
    rechterWinkel: {
      cx: hoeheX,
      cy: yUnten,
      r: radius,
      punkt: [hoeheX + radius * 0.42, yUnten - radius * 0.42],
    },
    exakt,
    masse: { a, b, h },
  };
}

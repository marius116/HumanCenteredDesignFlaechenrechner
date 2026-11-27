// Maßstabsgetreue Geometrie für die Trapez-Skizze.
// Das Trapez wird symmetrisch gezeichnet (die Lage von b zu a ist aus a, b und h nicht bestimmbar).

export type Masse = { a: number | null; b: number | null; h: number | null };

export type Geometrie = {
  /** Eckpunkte: unten links, unten rechts, oben rechts, oben links */
  punkte: [number, number][];
  unten: { x1: number; x2: number; y: number };
  oben: { x1: number; x2: number; y: number };
  hoehe: { x: number; y1: number; y2: number };
  /**
   * Maßhilfslinien von den rechten Ecken waagerecht bis zur Höhenlinie (oben = Linie von b, unten = Linie von a).
   * Sie zeigen, dass h zwischen den parallelen Seiten gemessen wird und nicht entlang der schrägen Wand.
   */
  hilfslinien: {
    oben: { x1: number; x2: number; y: number };
    unten: { x1: number; x2: number; y: number };
  };
  /** Zeichen für den rechten Winkel am Fußpunkt der Höhe (drei Punkte eines kleinen Quadrats). */
  rechterWinkel: [[number, number], [number, number], [number, number]];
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

/** Kantenlänge des Rechter-Winkel-Zeichens in Pixeln. */
const WINKEL_GROESSE = 9;
/** Abstand der Höhen-Maßlinie von der breitesten Seite – Platz für das Winkelzeichen. */
const HOEHE_ABSTAND = 12;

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
  const hoeheX = mitteX + (breitesteSeite * massstab) / 2 + HOEHE_ABSTAND;
  // Winkelzeichen nie größer als die halbe gezeichnete Höhe, damit es bei flachen Formen nicht übersteht.
  const winkel = Math.min(WINKEL_GROESSE, (yUnten - yOben) / 2);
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
    hilfslinien: {
      oben: { x1: oben.x2, x2: hoeheX, y: yOben },
      unten: { x1: unten.x2, x2: hoeheX, y: yUnten },
    },
    rechterWinkel: [
      [hoeheX - winkel, yUnten],
      [hoeheX - winkel, yUnten - winkel],
      [hoeheX, yUnten - winkel],
    ],
    exakt,
    masse: { a, b, h },
  };
}

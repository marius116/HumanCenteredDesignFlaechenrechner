import { describe, expect, it } from "vitest";
import {
  berechneErgebnis,
  berechnePakete,
  ergebnisText,
  fehlerEinKomma,
  fehlerKeineZahl,
  fehlerNichtPositiv,
  flaecheCents,
  formatCents,
  istStandardName,
  knappheit,
  knappText,
  kopieName,
  laengenVorschlag,
  MAX_NAME_LAENGE,
  offenText,
  paketRechnung,
  parseLaenge,
  parsePaket,
  rechenweg,
  summiere,
  verschnittCents,
  type Teilflaeche,
} from "./flaechen";

const f = (a: string, b: string, h: string, abziehen = false): Teilflaeche => ({
  id: Math.random().toString(),
  name: "x",
  a,
  b,
  h,
  abziehen,
});

/** Rechteckiger Raum aus der Fallstudie (Länge × Breite) als Trapez mit a = b = Länge, h = Breite. */
const r = (laenge: string, breite: string): Teilflaeche => f(laenge, laenge, breite);

describe("Einzelfläche ½ × (a + c) × h", () => {
  it("Wohnzimmer Teil 1: 5,20 / 4,40 / 3,80 = 18,24 m²", () => {
    expect(flaecheCents(f("5,20", "4,40", "3,80"))).toBe(1824);
  });
  it("Erker: 2,10 / 1,30 / 0,90 = 1,53 m²", () => {
    expect(flaecheCents(f("2,10", "1,30", "0,90"))).toBe(153);
  });
  it("a = b ergibt Länge × Breite: 5,0 / 5,0 / 3,5 = 17,50 m²", () => {
    expect(flaecheCents(r("5,0", "3,5"))).toBe(1750);
  });
  it("Seite c ist immer Pflicht", () => {
    expect(offenText(f("5", "", "3"))).toBe("Seite c eintragen");
  });
});

describe("Dezimaltrennzeichen und Einheiten", () => {
  it("3,95 und 3.95 ergeben dasselbe", () => {
    expect(parseLaenge("3,95").wert).toBe(parseLaenge("3.95").wert);
  });
  it("„5m“, „5 m“ und Leerzeichen am Ende werden toleriert", () => {
    expect(parseLaenge("5m")).toEqual({ wert: 5, fehler: null });
    expect(parseLaenge("5 m ")).toEqual({ wert: 5, fehler: null });
    expect(parseLaenge(" 4,20 ")).toEqual({ wert: 4.2, fehler: null });
  });
  it("„520 cm“ wird in 5,20 m umgerechnet, „5200 mm“ ebenso", () => {
    expect(parseLaenge("520 cm").wert).toBeCloseTo(5.2, 9);
    expect(parseLaenge("5200mm").wert).toBeCloseTo(5.2, 9);
  });
  it("Paketinhalt darf „m²“, „m2“ oder „qm“ enthalten", () => {
    expect(parsePaket("3 m²").wert).toBe(3);
    expect(parsePaket("2,4m2").wert).toBe(2.4);
    expect(parsePaket("3 qm").wert).toBe(3);
  });
});

describe("Fehlermeldungen nach Ursache", () => {
  it("negativ und 0: Wert muss größer als 0 sein", () => {
    expect(parseLaenge("-1,10").fehler).toBe(fehlerNichtPositiv());
    expect(parseLaenge("0").fehler).toBe("Der Wert muss größer als 0 sein, z. B. 4,20.");
  });
  it("Text: nur Zahlen, mit Beispiel", () => {
    expect(parseLaenge("abc").fehler).toBe("Nur Zahlen eingeben, z. B. 4,20.");
    expect(parseLaenge("5 Meter").fehler).toBe(fehlerKeineZahl());
  });
  it("mehrere Trennzeichen: nur ein Komma", () => {
    expect(parseLaenge("4,2,0").fehler).toBe(fehlerEinKomma());
  });
  it("Paketinhalt nennt ein passendes Beispiel", () => {
    expect(parsePaket("drei").fehler).toBe("Nur Zahlen eingeben, z. B. 3,00.");
  });
});

describe("Plausibilität (Zentimeter statt Meter)", () => {
  it("520 m ist unplausibel – Vorschlag 5,20 m", () => {
    expect(laengenVorschlag(520)).toBeCloseTo(5.2, 9);
  });
  it("5200 (mm) – Vorschlag 5,20 m", () => {
    expect(laengenVorschlag(5200)).toBeCloseTo(5.2, 9);
  });
  it("bis 30 m kein Vorschlag", () => {
    expect(laengenVorschlag(30)).toBeNull();
    expect(laengenVorschlag(5.2)).toBeNull();
    expect(laengenVorschlag(null)).toBeNull();
  });
});

describe("Rückmeldung bei unvollständiger Karte", () => {
  it("nennt die fehlenden Maße konkret", () => {
    expect(offenText(f("5,20", "", ""))).toBe("Seite c und Höhe h eintragen");
    expect(offenText(f("", "", ""))).toBe("Seite a, Seite c und Höhe h eintragen");
  });
  it("unterscheidet falsche und fehlende Maße", () => {
    expect(offenText(f("abc", "4", ""))).toBe("Seite a korrigieren und Höhe h eintragen");
  });
  it("vollständige Karte => null", () => {
    expect(offenText(f("5", "4", "3"))).toBeNull();
  });
});

describe("Rechenweg", () => {
  it("Trapez: ½ × (5,20 + 4,40) × 3,80 = 18,24 m²", () => {
    expect(rechenweg(f("5,20", "4,40", "3,80"))).toBe("½ × (5,20 + 4,40) × 3,80 = 18,24 m²");
  });
  it("a = b: ½ × (5,00 + 5,00) × 3,50 = 17,50 m²", () => {
    expect(rechenweg(r("5", "3,5"))).toBe("½ × (5,00 + 5,00) × 3,50 = 17,50 m²");
  });
  it("unvollständig => null", () => {
    expect(rechenweg(f("5", "", "3"))).toBeNull();
  });
});

describe("Szenarien", () => {
  it("Elif: 42,23 m², 15 Pakete (aufgerundet von 14,08)", () => {
    const s = summiere([
      f("5,20", "4,40", "3,80"),
      f("3,00", "2,40", "2,50"),
      f("4,20", "3,60", "1,10"),
      f("4,00", "3,40", "3,50"),
    ]);
    expect(formatCents(s.gesamtCents)).toBe("42,23");
    const p = berechnePakete(s.gesamtCents / 100, 3)!;
    expect(p.pakete).toBe(15);
    expect(p.exakt.toFixed(2)).toBe("14.08");
    expect(ergebnisText(p.pakete, s.gesamtCents)).toBe("15 Pakete (42,23 m²)");
  });
  it("Markus: 51,33 m², 22 Pakete (aufgerundet von 21,39)", () => {
    const s = summiere([
      f("6,40", "5,80", "4,50"),
      f("2,10", "1,30", "0,90"),
      f("3,60", "3,20", "3,20"),
      f("3,95", "3,45", "3,10"),
    ]);
    expect(formatCents(s.gesamtCents)).toBe("51,33");
    const p = berechnePakete(s.gesamtCents / 100, 2.4)!;
    expect(p.pakete).toBe(22);
    expect(p.exakt.toFixed(2)).toBe("21.39");
  });
});

describe("Beispielwerte der Fallstudie (Paket = 3 m², Knappzone ±0,3 m²)", () => {
  it("Normalfall: 5,0 × 3,5 + 3,0 × 1,0 = 20,50 m² → 7 Pakete, nicht knapp", () => {
    const e = berechneErgebnis([r("5,0", "3,5"), r("3,0", "1,0")], "3");
    expect(formatCents(e.summe.gesamtCents)).toBe("20,50");
    expect(e.pakete).toMatchObject({ pakete: 7, knapp: false });
    expect(e.text).toBe("7 Pakete (20,50 m²)");
  });
  it("Genau auf der Grenze: 5,0 × 3,0 + 3,0 m² = 18,00 m² → 6 Pakete, knapp", () => {
    const e = berechneErgebnis([r("5,0", "3,0"), r("3,0", "1,0")], "3");
    expect(formatCents(e.summe.gesamtCents)).toBe("18,00");
    expect(e.pakete).toMatchObject({ pakete: 6, knapp: true });
  });
  it("Knapp darüber: 15,0 m² + 2,0 × 1,6 = 18,20 m² → 7 Pakete, knapp", () => {
    const e = berechneErgebnis([r("5,0", "3,0"), r("2,0", "1,6")], "3");
    expect(formatCents(e.summe.gesamtCents)).toBe("18,20");
    expect(e.pakete).toMatchObject({ pakete: 7, knapp: true });
  });
});

describe("Pakete aufrunden", () => {
  it("23,45 m² ÷ 2,2 m² = 11 Pakete", () => {
    expect(berechnePakete(23.45, 2.2)!.pakete).toBe(11);
  });
  it("20,5 m² bei 3 m² = 7 Pakete, nicht knapp", () => {
    expect(berechnePakete(20.5, 3)).toMatchObject({ pakete: 7, knapp: false });
  });
  it("18,0 m² bei 3 m² = 6 Pakete, knapp", () => {
    expect(berechnePakete(18, 3)).toMatchObject({ pakete: 6, knapp: true });
  });
  it("18,2 m² bei 3 m² = 7 Pakete, knapp", () => {
    expect(berechnePakete(18.2, 3)).toMatchObject({ pakete: 7, knapp: true });
  });
});

describe("Verschnitt", () => {
  it("0 % ändert nichts (Standard)", () => {
    const e = berechneErgebnis([r("5,0", "3,5"), r("3,0", "1,0")], "3", 0);
    expect(e.verschnittCents).toBe(0);
    expect(e.bedarfCents).toBe(2050);
    expect(e.pakete?.pakete).toBe(7);
  });
  it("10 % auf 20,50 m² = 2,05 m² → Bedarf 22,55 m² → 8 Pakete", () => {
    const e = berechneErgebnis([r("5,0", "3,5"), r("3,0", "1,0")], "3", 10);
    expect(e.verschnittCents).toBe(205);
    expect(formatCents(e.bedarfCents)).toBe("22,55");
    expect(e.pakete?.pakete).toBe(8);
    expect(e.text).toBe("8 Pakete (20,50 m² + 10 % Verschnitt)");
  });
  it("Bedarf ist exakt Gesamtfläche + angezeigter Zuschlag", () => {
    expect(verschnittCents(4223, 5)).toBe(211);
    const e = berechneErgebnis([f("5,20", "4,40", "3,80"), f("3,00", "2,40", "2,50")], "3", 5);
    expect(e.bedarfCents).toBe(e.summe.gesamtCents + e.verschnittCents);
  });
  it("Knappzone gilt für den Bedarf inkl. Verschnitt", () => {
    // 17,15 m² + 5 % (0,86 m²) = 18,01 m² → 7 Pakete, knapp über der Grenze von 18 m²
    const e = berechneErgebnis([r("4,9", "3,5")], "3", 5);
    expect(formatCents(e.bedarfCents)).toBe("18,01");
    expect(e.pakete).toMatchObject({ pakete: 7, knapp: true });
  });
});

describe("Warum noch nicht kopiert werden kann", () => {
  it("ohne vollständige Fläche fehlen Maße", () => {
    expect(berechneErgebnis([f("5", "", "")], "3").fehlt).toBe("masse");
  });
  it("ohne Paketinhalt fehlt der Paketinhalt", () => {
    const e = berechneErgebnis([f("5", "4", "3")], "");
    expect(e.fehlt).toBe("paket");
    expect(e.text).toBeNull();
  });
  it("Aussparungen größer als Bodenfläche", () => {
    expect(berechneErgebnis([f("1", "1", "1"), f("2", "2", "2", true)], "3").fehlt).toBe(
      "aussparung",
    );
  });
  it("alles da => kein Grund", () => {
    expect(berechneErgebnis([f("5", "4", "3")], "3").fehlt).toBeNull();
  });
});

describe("Aussparung abziehen", () => {
  it("Aussparung von 12,95 m² senkt Elifs 42,23 m² um genau 12,95 m² auf 29,28 m²", () => {
    const raeume = [
      f("5,20", "4,40", "3,80"),
      f("3,00", "2,40", "2,50"),
      f("4,20", "3,60", "1,10"),
      f("4,00", "3,40", "3,50"),
    ];
    const vorher = summiere(raeume).gesamtCents;
    const nachher = summiere([...raeume, f("4,00", "3,40", "3,50", true)]);
    expect(vorher - nachher.gesamtCents).toBe(1295);
    expect(formatCents(nachher.gesamtCents)).toBe("29,28");
    expect(nachher.bodenCents).toBe(4223);
    expect(nachher.abzugCents).toBe(1295);
  });
  it("eine Aussparung beeinflusst die anderen Teilflächen nicht", () => {
    const s = summiere([f("5", "5", "4"), f("2", "2", "3"), f("1", "1", "0,5", true)]);
    expect(s.bodenCents).toBe(2600);
    expect(s.gesamtCents).toBe(2550);
  });
  it("Aussparung wird von der Gesamtfläche abgezogen", () => {
    const s = summiere([f("5", "5", "4"), f("1", "1", "0,5", true)]);
    expect(s.gesamtCents).toBe(1950);
  });
});

describe("Namen", () => {
  it("erkennt automatisch vergebene Namen", () => {
    expect(istStandardName("Fläche 2")).toBe(true);
    expect(istStandardName("Aussparung 1")).toBe(true);
    expect(istStandardName("Wohnzimmer")).toBe(false);
  });
  it("Kopie bleibt innerhalb der maximalen Namenslänge", () => {
    expect(kopieName("Schlafzimmer")).toBe("Schlafzimmer (Kopie)");
    expect(kopieName("x".repeat(40)).length).toBeLessThanOrEqual(MAX_NAME_LAENGE);
  });
  it("Kopie einer Kopie wird durchnummeriert statt „(Kopie) (Kopie)“", () => {
    const vorhanden = ["Schlafzimmer", "Schlafzimmer (Kopie)"];
    expect(kopieName("Schlafzimmer (Kopie)", vorhanden)).toBe("Schlafzimmer (Kopie 2)");
    expect(kopieName("Schlafzimmer", [...vorhanden, "Schlafzimmer (Kopie 2)"])).toBe(
      "Schlafzimmer (Kopie 3)",
    );
  });
});

describe("Rechenzeile unter der Paketzahl", () => {
  it("ohne Verschnitt: 13,50 m² ÷ 3,00 m² pro Paket = 4,50 → aufgerundet auf 5 Pakete", () => {
    expect(paketRechnung(berechneErgebnis([r("4,5", "3")], "3"))).toEqual([
      "13,50 m² ÷ 3,00 m² pro Paket = 4,50 → aufgerundet auf 5 Pakete",
    ]);
  });
  it("mit Verschnitt kommt der Zwischenschritt dazu", () => {
    expect(paketRechnung(berechneErgebnis([r("4,5", "3")], "3", 5))).toEqual([
      "13,50 m² + 5 % Verschnitt = 14,18 m²",
      "14,18 m² ÷ 3,00 m² pro Paket = 4,73 → aufgerundet auf 5 Pakete",
    ]);
  });
  it("geht es genau auf, wird nicht aufgerundet; 1 Paket im Singular", () => {
    expect(paketRechnung(berechneErgebnis([r("6", "3")], "3"))).toEqual([
      "18,00 m² ÷ 3,00 m² pro Paket = 6,00 → 6 Pakete",
    ]);
    expect(paketRechnung(berechneErgebnis([r("1", "1")], "3"))).toEqual([
      "1,00 m² ÷ 3,00 m² pro Paket = 0,33 → aufgerundet auf 1 Paket",
    ]);
  });
  it("knapp über einer Grenze mehr Stellen statt „5,00 → aufgerundet auf 6“", () => {
    expect(paketRechnung(berechneErgebnis([r("15,01", "1")], "3"))).toEqual([
      "15,01 m² ÷ 3,00 m² pro Paket = 5,003 → aufgerundet auf 6 Pakete",
    ]);
  });
  it("ohne Paketinhalt keine Rechnung", () => {
    expect(paketRechnung(berechneErgebnis([r("4,5", "3")], ""))).toEqual([]);
  });
});

describe("Grenzmeldung mit konkreten Zahlen", () => {
  it("genau auf der Grenze: 18,00 m² → 6 Pakete, keine Reserve", () => {
    expect(knappheit(1800, 3)).toEqual({ art: "reserve", pakete: 6, reserveCents: 0 });
  });
  it("knapp darunter: 17,85 m² → 6 Pakete, 0,15 m² Reserve", () => {
    const k = knappheit(1785, 3)!;
    expect(k).toEqual({ art: "reserve", pakete: 6, reserveCents: 15 });
    expect(knappText(k)).toBe(
      "Deine Fläche reicht fast genau für 6 Pakete – es bleiben nur 0,15 m² Reserve. " +
        "Kleine Messfehler oder zusätzlicher Verschnitt können ein weiteres Paket nötig machen. " +
        "Wir empfehlen ein Reservepaket.",
    );
  });
  it("knapp darüber: 18,20 m² → 7 Pakete, 0,20 m² über 6 Paketen, 2,80 m² Reserve", () => {
    const k = knappheit(1820, 3)!;
    expect(k).toEqual({ art: "ueber", pakete: 7, ueberCents: 20, reserveCents: 280 });
    expect(knappText(k, true)).toBe(
      "Deine Fläche inkl. Verschnitt liegt nur 0,20 m² über 6 Paketen – deshalb brauchst du 7 Pakete " +
        "und hast 2,80 m² Reserve. Miss am besten noch einmal nach: Sind die Maße etwas kleiner, reichen 6 Pakete.",
    );
  });
  it("außerhalb der Knappzone oder ohne Paketinhalt keine Meldung", () => {
    expect(knappheit(2050, 3)).toBeNull();
    expect(knappheit(1800, null)).toBeNull();
  });
});

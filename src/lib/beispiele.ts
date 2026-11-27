import type { Teilflaeche } from "./flaechen";

type Beispiel = {
  id: string;
  titel: string;
  beschreibung: string;
  paket: string;
  flaechen: Omit<Teilflaeche, "id" | "abziehen">[];
};

/** Werte aus den Raumskizzen der Fallstudie (Szenario 1 und 2). */
export const BEISPIELE: Beispiel[] = [
  {
    id: "elif",
    titel: "Szenario 1 · Elifs Wohnung",
    beschreibung: "Vinyl, 3 m² pro Paket",
    paket: "3",
    flaechen: [
      { name: "Wohnzimmer – Teil 1", a: "5,20", b: "4,40", h: "3,80" },
      { name: "Wohnzimmer – Teil 2", a: "3,00", b: "2,40", h: "2,50" },
      { name: "Flur", a: "4,20", b: "3,60", h: "1,10" },
      { name: "Schlafzimmer", a: "4,00", b: "3,40", h: "3,50" },
    ],
  },
  {
    id: "schneider",
    titel: "Szenario 2 · Wohnung Schneider",
    beschreibung: "Laminat, 2,4 m² pro Paket",
    paket: "2,4",
    flaechen: [
      { name: "Wohnzimmer", a: "6,40", b: "5,80", h: "4,50" },
      { name: "Erker", a: "2,10", b: "1,30", h: "0,90" },
      { name: "Esszimmer", a: "3,60", b: "3,20", h: "3,20" },
      { name: "Arbeitszimmer", a: "3,95", b: "3,45", h: "3,10" },
    ],
  },
];

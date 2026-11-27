import { useEffect, useState } from "react";
import { istVerschnitt, standardName, type Teilflaeche, type Verschnitt } from "@/lib/flaechen";

const SPEICHER_SCHLUESSEL = "flaechenrechner:v1";
/** Eingaben bleiben mindestens 2 Stunden erhalten – wir halten sie 7 Tage. */
const AUFBEWAHRUNG_MS = 7 * 24 * 60 * 60 * 1000;

export type Zustand = { flaechen: Teilflaeche[]; paket: string; verschnitt: Verschnitt };

export function neueId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function neueFlaeche(nummer: number, werte?: Partial<Teilflaeche>): Teilflaeche {
  return {
    id: neueId(),
    name: standardName(nummer),
    a: "",
    b: "",
    h: "",
    abziehen: false,
    ...werte,
  };
}

export const startZustand = (): Zustand => ({
  flaechen: [{ id: "start-1", name: standardName(1), a: "", b: "", h: "", abziehen: false }],
  paket: "",
  verschnitt: 0,
});

/**
 * Eine Zwischenversion kannte einen Rechteck-Schalter (b = a, Feld b blieb leer).
 * Solche gespeicherten Flächen werden als Trapez mit b = a übernommen, damit ihr Wert erhalten bleibt.
 */
function alsTrapez(f: Teilflaeche & { rechteck?: boolean }): Teilflaeche {
  const { rechteck, ...rest } = f;
  return rechteck ? { ...rest, b: rest.a } : rest;
}

function lade(): Zustand | null {
  try {
    const roh = window.localStorage.getItem(SPEICHER_SCHLUESSEL);
    if (!roh) return null;
    const daten = JSON.parse(roh) as { gespeichertAm: number; zustand: Partial<Zustand> };
    if (Date.now() - daten.gespeichertAm > AUFBEWAHRUNG_MS) return null;
    if (!Array.isArray(daten.zustand?.flaechen)) return null;
    // Ältere Speicherstände kennen noch keinen Verschnitt – dann gilt der Standard 0 %.
    return {
      flaechen: daten.zustand.flaechen.map(alsTrapez),
      paket: typeof daten.zustand.paket === "string" ? daten.zustand.paket : "",
      verschnitt: istVerschnitt(daten.zustand.verschnitt) ? daten.zustand.verschnitt : 0,
    };
  } catch {
    return null;
  }
}

/** Speichert alle Eingaben lokal auf dem Gerät – übersteht Neuladen, Standby und Funklöcher. */
export function useGespeicherteEingaben() {
  const [zustand, setZustand] = useState<Zustand>(startZustand);
  const [geladen, setGeladen] = useState(false);

  useEffect(() => {
    const gespeichert = lade();
    if (gespeichert) setZustand(gespeichert);
    setGeladen(true);
  }, []);

  useEffect(() => {
    if (!geladen) return;
    try {
      window.localStorage.setItem(
        SPEICHER_SCHLUESSEL,
        JSON.stringify({ gespeichertAm: Date.now(), zustand }),
      );
    } catch {
      /* Speicher voll oder deaktiviert – Rechner funktioniert trotzdem. */
    }
  }, [zustand, geladen]);

  return { zustand, setZustand, geladen };
}

import { useState, type CSSProperties } from "react";
import { AlertTriangle, Check, ChevronDown, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  VERSCHNITT_STUFEN,
  flaecheCents,
  formatCents,
  formatM2,
  offenText,
  type Ergebnis,
  type Teilflaeche,
  type Verschnitt,
} from "@/lib/flaechen";
import { KOPIER_SPERRE, PAKET_FELD_ID } from "./ergebnis-texte";
import { SegmentAuswahl } from "./SegmentAuswahl";
import { ZahlFeld } from "./ZahlFeld";

type Props = {
  flaechen: Teilflaeche[];
  ergebnis: Ergebnis;
  paket: string;
  onPaketChange: (v: string) => void;
  verschnitt: Verschnitt;
  onVerschnittChange: (v: Verschnitt) => void;
  kopierStatus: "idle" | "kopiert" | "fehler";
  onKopieren: (text: string) => void;
  className?: string;
};

const RECHENWEG_ID = "rechenweg-flaechen";

function anzahl(n: number, einzahl: string, mehrzahl: string) {
  return `${n} ${n === 1 ? einzahl : mehrzahl}`;
}

/**
 * Schriftgröße der großen Zahlen im Ergebnis-Kopf: so groß, dass die Zahl samt Einheit in eine halbe
 * Kopfbreite passt (50cqi abzüglich `reserve` für Innenabstand und Einheit), höchstens 2,75rem.
 * Gemessene Breiten der Display-Schrift: Ziffer 0,61 em, Komma/Punkt 0,23 em. Zusätzlich nie größer
 * als eine fünfstellige Fläche wie „13,50 m²“ – so sind beide Zahlen bei üblichen Werten gleich groß.
 */
function zahlStil(text: string, reserve: string): CSSProperties {
  const em = [...text].reduce((summe, zeichen) => summe + (/\d/.test(zeichen) ? 0.61 : 0.23), 0);
  return {
    fontSize: `min(2.75rem, calc((50cqi - 2.75rem) / 2.67), calc((50cqi - ${reserve}) / ${em.toFixed(2)}))`,
  };
}

export function ErgebnisPanel({
  flaechen,
  ergebnis,
  paket,
  onPaketChange,
  verschnitt,
  onVerschnittChange,
  kopierStatus,
  onKopieren,
  className,
}: Props) {
  const { summe, hatGesamt, negativ, paketM2, pakete, text, fehlt, verschnittCents, bedarfCents } =
    ergebnis;
  const [rechenwegOffen, setRechenwegOffen] = useState(false);
  const unvollstaendig = flaechen.filter((f) => flaecheCents(f) === null);
  const ersteOffene = unvollstaendig[0];

  const gesamtText = hatGesamt ? formatCents(summe.gesamtCents) : "0,00";
  const paketText = pakete ? String(pakete.pakete) : "–";

  const unterzeile = hatGesamt
    ? `aus ${anzahl(summe.gueltigeFlaechen, "Teilfläche", "Teilflächen")}` +
      (summe.gueltigeAbzuege > 0
        ? ` minus ${anzahl(summe.gueltigeAbzuege, "Aussparung", "Aussparungen")}`
        : "") +
      (unvollstaendig.length > 0
        ? ` · ${anzahl(unvollstaendig.length, "Karte", "Karten")} noch unvollständig`
        : "")
    : ersteOffene
      ? `Bei „${ersteOffene.name || "Fläche"}“ noch ${offenText(ersteOffene)}.`
      : "Lege zuerst eine Fläche an.";

  return (
    <section
      id="ergebnis"
      aria-labelledby="ergebnis-titel"
      className={cn("panel flex flex-col overflow-hidden rounded-[1.75rem]", className)}
    >
      {/*
        Bereiche: Ergebnis (Gesamtfläche + Pakete) · Paketinhalt und Verschnitt · Rechenweg · Kopieren.
        Innerer Scrollbereich: Glasrand und Lichtglanz bleiben stehen, falls das Fenster sehr niedrig ist.
      */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]">
        {/* Ergebnis-Kopf: Gesamtfläche und Pakete nebeneinander auf hellem Pfirsich-Orange. */}
        <div className="@container m-2 grid grid-cols-2 rounded-[1.25rem] border border-white/70 bg-[linear-gradient(140deg,oklch(0.975_0.025_70),oklch(0.915_0.07_55))] px-4 pb-9 pt-8 shadow-[inset_0_1px_0_oklch(1_0_0/0.85),0_8px_20px_-12px_oklch(0.6_0.15_45/0.45)]">
          <div className="min-w-0 pr-4">
            <h2 id="ergebnis-titel" className="text-sm font-medium text-[oklch(0.4_0.07_40)]">
              Gesamtfläche
            </h2>
            <output aria-live="polite" className="mt-4 flex flex-wrap items-baseline gap-x-1">
              <span
                className={cn(
                  "result-number text-[oklch(0.24_0.04_40)]",
                  !hatGesamt && "opacity-40",
                )}
                style={zahlStil(gesamtText, "2.75rem")}
              >
                {gesamtText}
              </span>
              <span className="text-base font-semibold text-[oklch(0.3_0.05_40)]">m²</span>
            </output>
            <p className="mt-4 text-sm leading-snug text-[oklch(0.38_0.06_40)]">{unterzeile}</p>
          </div>

          <div className="min-w-0 border-l border-[oklch(0.45_0.1_40/0.18)] pl-4">
            <p className="text-sm font-medium text-[oklch(0.4_0.07_40)]">Benötigte Pakete</p>
            <p
              className={cn(
                "mt-4 flex flex-wrap items-baseline gap-x-1.5",
                pakete ? "text-[oklch(0.52_0.17_40)]" : "text-[oklch(0.24_0.04_40)] opacity-40",
              )}
            >
              <span className="result-number" style={zahlStil(paketText, "5.5rem")}>
                {paketText}
              </span>
              <span className="font-display text-xl font-semibold tracking-tight">
                {pakete?.pakete === 1 ? "Paket" : "Pakete"}
              </span>
            </p>
            <p className="mt-4 text-sm leading-snug text-[oklch(0.38_0.06_40)]">
              {pakete && paketM2 !== null ? (
                <>
                  je {formatM2(paketM2)} m², aufgerundet
                  {verschnitt > 0 && <>, inkl. {verschnitt} % Verschnitt</>}
                </>
              ) : (
                KOPIER_SPERRE[fehlt ?? "masse"].kurz
              )}
            </p>
          </div>
        </div>

        {negativ && (
          <p
            role="alert"
            className="mx-2 mt-2 rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            Die Aussparungen sind zusammen größer als die Bodenfläche. Prüfe, ob eine Karte
            versehentlich auf „wird abgezogen“ steht.
          </p>
        )}
        {pakete?.knapp && (
          <p
            role="status"
            className="mx-2 mt-2 flex gap-2 rounded-xl border border-warn/25 bg-warn-soft/80 p-3 text-sm leading-snug"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
            <span>
              <span className="font-semibold">Knapp an der Paketgrenze</span> (±0,3 m²).{" "}
              {verschnitt === 0
                ? "Schon wenig Verschnitt kann ein weiteres Paket nötig machen – wähle einen Verschnitt oder plane ein Reservepaket ein."
                : "Überlege dir ein Reservepaket."}
            </span>
          </p>
        )}

        {/* Eingaben, die auf die Paketanzahl wirken: Paketinhalt und Verschnitt. */}
        <div className="px-6 pb-10 pt-10">
          <ZahlFeld
            id={PAKET_FELD_ID}
            art="paket"
            variante="zeile"
            label="Paketinhalt"
            einheit="m²"
            placeholder="z. B. 3,00"
            value={paket}
            onChange={onPaketChange}
          />

          <div className="mt-8">
            <div className="flex items-center justify-between gap-4">
              {/* Sichtbare Bezeichnung; vorgelesen wird die Legende der Auswahl. */}
              <span aria-hidden className="text-base font-semibold">
                Verschnitt
              </span>
              <SegmentAuswahl
                name="verschnitt"
                legende="Verschnitt"
                legendeVersteckt
                className="w-[11.5rem] shrink-0"
                wert={verschnitt}
                onChange={onVerschnittChange}
                optionen={VERSCHNITT_STUFEN.map((p) => ({ wert: p, label: `${p} %` }))}
              />
            </div>
            <p className="mt-3 text-right text-sm leading-snug text-muted-foreground">
              5 % bei geraden Räumen, 10 % bei vielen Ecken
            </p>
          </div>
        </div>

        {/* Rechenweg und Aufstellung der Flächen – standardmäßig eingeklappt. */}
        <div className="mx-6 border-t border-black/[0.07]">
          <button
            type="button"
            aria-expanded={rechenwegOffen}
            aria-controls={RECHENWEG_ID}
            onClick={() => setRechenwegOffen((offen) => !offen)}
            className="-mx-2 flex min-h-16 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 py-3 text-left text-base font-semibold transition-colors hover:bg-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            Rechenweg und Flächen
            <ChevronDown
              aria-hidden
              className={cn(
                "size-5 shrink-0 text-muted-foreground transition-transform",
                rechenwegOffen && "rotate-180",
              )}
            />
          </button>

          {rechenwegOffen && (
            <div id={RECHENWEG_ID} className="pb-4">
              {hatGesamt ? (
                <>
                  <ul className="glass-inset max-h-48 divide-y divide-black/[0.06] overflow-y-auto px-3.5 text-sm">
                    {flaechen.map((f, i) => {
                      const c = flaecheCents(f);
                      if (c === null) return null;
                      return (
                        <li key={f.id} className="flex items-baseline justify-between gap-3 py-2">
                          <span className="truncate text-muted-foreground">
                            {f.name || `Fläche ${i + 1}`}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 font-semibold tabular-nums",
                              f.abziehen && "text-signal",
                            )}
                          >
                            {f.abziehen ? "− " : "+ "}
                            {formatCents(c)} m²
                          </span>
                        </li>
                      );
                    })}
                    {summe.gueltigeAbzuege > 0 && (
                      <>
                        <li className="flex items-baseline justify-between gap-3 py-2 font-semibold">
                          <span>Bodenfläche</span>
                          <span className="tabular-nums">{formatCents(summe.bodenCents)} m²</span>
                        </li>
                        <li className="flex items-baseline justify-between gap-3 py-2 font-semibold text-signal">
                          <span>Aussparungen</span>
                          <span className="tabular-nums">− {formatCents(summe.abzugCents)} m²</span>
                        </li>
                      </>
                    )}
                    <li className="flex items-baseline justify-between gap-3 py-2 font-semibold">
                      <span>Gesamtfläche</span>
                      <span className="tabular-nums">{formatCents(summe.gesamtCents)} m²</span>
                    </li>
                  </ul>

                  {/* Wie aufgerundet wird und woraus. */}
                  {pakete && paketM2 !== null && (
                    <div className="mt-3 space-y-1 px-1 text-sm leading-snug text-muted-foreground">
                      {verschnitt > 0 && (
                        <p>
                          {formatCents(summe.gesamtCents)} m² + {verschnitt} % Verschnitt (
                          {formatCents(verschnittCents)} m²) ={" "}
                          <span className="font-semibold text-foreground">
                            {formatCents(bedarfCents)} m²
                          </span>
                        </p>
                      )}
                      <p>
                        {pakete.pakete} {pakete.pakete === 1 ? "Paket" : "Pakete"}, aufgerundet von{" "}
                        {formatM2(pakete.exakt)} ({formatCents(bedarfCents)} m² ÷{" "}
                        {formatM2(paketM2)} m²)
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <p className="px-1 text-sm text-muted-foreground">
                  Sobald eine Fläche vollständig ist, steht hier der Rechenweg.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Kopieren */}
        <div className="px-6 pb-8 pt-6">
          <Button
            variant="signal"
            size="xl"
            className="h-auto min-h-13 w-full whitespace-normal rounded-full py-3 text-center leading-snug disabled:bg-black/[0.05] disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-[inset_0_1px_2px_oklch(0.25_0.02_265/0.08)]"
            disabled={!text}
            onClick={() => text && onKopieren(text)}
          >
            {kopierStatus === "kopiert" ? <Check /> : <Copy />}
            {text
              ? kopierStatus === "kopiert"
                ? "Kopiert!"
                : "Ergebnis kopieren"
              : KOPIER_SPERRE[fehlt ?? "masse"].lang}
          </Button>
          <p aria-live="polite" className="mt-4 min-h-4 text-center text-sm text-muted-foreground">
            {kopierStatus === "kopiert" && text && (
              <>
                „<span className="font-semibold text-foreground">{text}</span>“ ist in der
                Zwischenablage.
              </>
            )}
            {kopierStatus === "fehler" && "Kopieren nicht möglich – bitte Text manuell markieren."}
            {kopierStatus === "idle" &&
              (text ? (
                <>
                  Kopiert wird: <span className="font-semibold text-foreground">{text}</span>
                </>
              ) : (
                <>Kopiert wird z. B.: 7 Pakete (20,50 m²)</>
              ))}
          </p>
        </div>
      </div>
    </section>
  );
}

import { useState, type CSSProperties } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, ChevronDown, Copy, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  VERSCHNITT_STUFEN,
  flaecheCents,
  formatCents,
  formatLaenge,
  knappText,
  knappheit,
  offenText,
  paketRechnung,
  standardName,
  type Ergebnis,
  type Teilflaeche,
  type Verschnitt,
} from "@/lib/flaechen";
import { KOPIER_SPERRE, PAKET_FELD_ID } from "./ergebnis-texte";
import { SegmentAuswahl } from "./SegmentAuswahl";
import { ZahlFeld } from "./ZahlFeld";
import { zahlBreiteEm } from "./zahl-breite";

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

const ZUSAMMENSETZUNG_ID = "zusammensetzung-gesamtflaeche";
const RECHNUNG_ID = "paket-rechnung";
const PAKET_ERKLAERUNG_ID = "paketinhalt-erklaerung";

function anzahl(n: number, einzahl: string, mehrzahl: string) {
  return `${n} ${n === 1 ? einzahl : mehrzahl}`;
}

/**
 * Schriftgröße der großen Zahlen im Ergebnis-Kopf: so groß, dass die Zahl samt Einheit in eine halbe
 * Kopfbreite passt (50cqi abzüglich `reserve` für Innenabstand und Einheit), höchstens 2,75rem.
 * Zusätzlich nie größer als eine fünfstellige Fläche wie „13,50 m²“ (2,67 em) – so sind beide
 * Zahlen bei üblichen Werten gleich groß.
 */
function zahlStil(text: string, reserve: string): CSSProperties {
  const em = zahlBreiteEm(text).toFixed(2);
  return {
    fontSize: `min(2.75rem, calc((50cqi - 2.75rem) / 2.67), calc((50cqi - ${reserve}) / ${em}))`,
  };
}

/** Holt ein Element per Fokus in den sichtbaren Bereich (Paketinhalt-Feld, Rechenzeile). */
function fokussiere(id: string) {
  document.getElementById(id)?.focus();
}

/**
 * Ergebnis-Panel mit klarer Rangfolge: oben Gesamtfläche und Pakete gleich groß nebeneinander
 * (darunter die Rechnung), dann die Eingaben Paketinhalt und Verschnitt, ganz unten Kopieren.
 */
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
  const { summe, hatGesamt, negativ, paketM2, pakete, text, fehlt, bedarfCents } = ergebnis;
  const [zusammensetzungOffen, setZusammensetzungOffen] = useState(false);
  const unvollstaendig = flaechen.filter((f) => flaecheCents(f) === null);
  const ersteOffene = unvollstaendig[0];
  const paketFehlt = paketM2 === null;
  const rechnung = paketRechnung(ergebnis);
  const knapp = pakete?.knapp ? knappheit(bedarfCents, paketM2) : null;

  const gesamtText = hatGesamt ? formatCents(summe.gesamtCents) : "0,00";
  const paketText = pakete ? String(pakete.pakete) : "–";

  return (
    <section
      id="ergebnis"
      aria-labelledby="ergebnis-titel"
      className={cn("panel flex flex-col overflow-hidden rounded-[1.75rem]", className)}
    >
      {/* Innerer Scrollbereich: Glasrand und Lichtglanz bleiben stehen, falls das Fenster sehr niedrig ist. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]">
        {/* Ergebnis-Kopf: Gesamtfläche und Pakete nebeneinander auf hellem Pfirsich-Orange. */}
        <div className="@container m-2 rounded-[1.25rem] border border-white/70 bg-[linear-gradient(140deg,oklch(0.96_0.04_62),oklch(0.89_0.09_50))] px-4 pb-4 pt-5 text-[oklch(0.38_0.06_40)] shadow-[inset_0_1px_0_oklch(1_0_0/0.85),0_8px_20px_-12px_oklch(0.6_0.15_45/0.45)]">
          {/*
            Zwei Spalten mit gemeinsamen Zeilen (Subgrid): Überschriften, Zahlen und Zusatzzeilen stehen
            auf einer Höhe – auch wenn „Benötigte Pakete“ in einem schmalen Panel umbricht.
          */}
          <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-y-2.5">
            <div className="row-span-3 grid min-w-0 grid-rows-subgrid pr-4">
              <h2
                id="ergebnis-titel"
                className="self-end text-sm font-medium text-[oklch(0.4_0.07_40)]"
              >
                Gesamtfläche
              </h2>
              <output aria-live="polite" className="flex flex-wrap items-baseline gap-x-1 self-end">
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
              <p className="text-sm leading-snug">
                {hatGesamt
                  ? unvollstaendig.length > 0 &&
                    `${anzahl(unvollstaendig.length, "Karte", "Karten")} noch unvollständig`
                  : ersteOffene
                    ? `Bei „${ersteOffene.name || "Fläche"}“ noch ${offenText(ersteOffene)}.`
                    : "Lege zuerst eine Fläche an."}
              </p>
            </div>

            <div className="row-span-3 grid min-w-0 grid-rows-subgrid border-l border-[oklch(0.45_0.1_40/0.18)] pl-4">
              <p className="self-end text-sm font-medium text-[oklch(0.4_0.07_40)]">
                Benötigte Pakete
              </p>
              {paketFehlt ? (
                // Statt eines leeren Werts: direkt zum Feld Paketinhalt springen.
                <button
                  type="button"
                  onClick={() => fokussiere(PAKET_FELD_ID)}
                  className="flex min-h-12 w-full items-center gap-2 self-end rounded-xl border border-white/80 bg-white/75 px-3 py-2 text-left text-sm font-semibold leading-tight text-[oklch(0.45_0.16_40)] shadow-[inset_0_1px_0_oklch(1_0_0)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <ArrowDown aria-hidden className="size-4 shrink-0" />
                  {paket.trim() ? "Paketinhalt prüfen" : "Paketinhalt eintragen"}
                </button>
              ) : (
                <p
                  className={cn(
                    "flex flex-wrap items-baseline gap-x-1.5 self-end",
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
              )}
              <p className="text-sm leading-snug">
                {pakete && paketM2 !== null
                  ? `je ${formatLaenge(paketM2)} m²`
                  : !paketFehlt && KOPIER_SPERRE[fehlt ?? "masse"].kurz}
              </p>
            </div>
          </div>

          {/* Unter der Gesamtfläche: Zusammensetzung (Teilflächen +, Aussparungen −, Summe), standardmäßig zu. */}
          {hatGesamt && (
            <button
              type="button"
              aria-expanded={zusammensetzungOffen}
              aria-controls={ZUSAMMENSETZUNG_ID}
              onClick={() => setZusammensetzungOffen((offen) => !offen)}
              className="-mx-2 mt-1.5 inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-[oklch(0.34_0.07_40)] transition-colors hover:bg-white/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              Zusammensetzung {zusammensetzungOffen ? "ausblenden" : "anzeigen"}
              <ChevronDown
                aria-hidden
                className={cn("size-4 transition-transform", zusammensetzungOffen && "rotate-180")}
              />
            </button>
          )}

          {hatGesamt && (
            <div id={ZUSAMMENSETZUNG_ID} hidden={!zusammensetzungOffen} className="mt-1">
              <div className="rounded-xl bg-white/55 px-3 text-sm text-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.8)]">
                <ul className="max-h-44 divide-y divide-[oklch(0.45_0.1_40/0.12)] overflow-y-auto">
                  {flaechen.map((f, i) => {
                    const c = flaecheCents(f);
                    return (
                      <li key={f.id} className="flex items-baseline justify-between gap-3 py-1.5">
                        <span className="truncate text-muted-foreground">
                          {f.name || standardName(i + 1, f.abziehen)}
                        </span>
                        {c === null ? (
                          <span className="shrink-0 text-xs text-muted-foreground">
                            zählt noch nicht
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "shrink-0 font-semibold tabular-nums",
                              f.abziehen && "text-[oklch(0.5_0.17_35)]",
                            )}
                          >
                            {f.abziehen ? "− " : "+ "}
                            {formatCents(c)} m²
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="flex items-baseline justify-between gap-3 border-t border-[oklch(0.45_0.1_40/0.25)] py-1.5 font-semibold">
                  <span>= Gesamtfläche</span>
                  <span className="tabular-nums">{formatCents(summe.gesamtCents)} m²</span>
                </p>
              </div>
            </div>
          )}

          {/* Rechnung direkt unter den Zahlen: (Verschnitt,) Teilen durch den Paketinhalt, Aufrunden. */}
          {rechnung.length > 0 && (
            <div
              id={RECHNUNG_ID}
              tabIndex={-1}
              role="group"
              aria-label="Rechnung"
              className="-mx-2 mt-4 rounded-lg px-2 outline-none focus:ring-2 focus:ring-signal/60"
            >
              <div className="space-y-1 border-t border-[oklch(0.45_0.1_40/0.18)] pt-3 text-sm leading-snug tabular-nums text-[oklch(0.32_0.05_40)]">
                {rechnung.map((zeile) => {
                  const [weg, schluss] = zeile.split(" → ");
                  return (
                    <p key={zeile}>
                      {weg}
                      {schluss && (
                        <>
                          {" "}
                          <span className="whitespace-nowrap font-semibold">→ {schluss}</span>
                        </>
                      )}
                    </p>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {negativ && (
          <p
            role="alert"
            className="mx-2 mt-2 rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
          >
            Die Aussparungen sind zusammen größer als die Bodenfläche. Prüfe, ob eine Karte
            versehentlich auf „Als Aussparung markieren“ steht.
          </p>
        )}
        {knapp && (
          <div
            role="status"
            className="mx-2 mt-2 flex gap-2 rounded-xl border border-warn/25 bg-warn-soft/80 p-3 text-sm leading-snug"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
            <div>
              <p className="font-semibold">Knapp an der Paketgrenze</p>
              <p className="mt-1">
                {knappText(knapp, verschnitt > 0)}{" "}
                {/* Verweis auf den Rechenweg unter der Paketzahl. */}
                <button
                  type="button"
                  onClick={() => fokussiere(RECHNUNG_ID)}
                  className="inline-flex items-center gap-0.5 rounded-md font-semibold underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <ArrowUp aria-hidden className="size-3.5" />
                  Zur Rechnung
                </button>
              </p>
            </div>
          </div>
        )}

        {/* Eingaben, die auf die Paketanzahl wirken – jede als eigener, klar beschrifteter Block. */}
        <div
          className={cn(
            "mx-2 mt-2 rounded-[1.25rem] border px-4 py-3.5 transition-colors",
            paketFehlt
              ? "border-signal/35 bg-[oklch(0.975_0.03_60/0.8)] shadow-[0_0_0_3px_oklch(0.585_0.19_40/0.08)]"
              : "border-black/[0.06] bg-white/45",
          )}
        >
          <ZahlFeld
            id={PAKET_FELD_ID}
            art="paket"
            variante="zeile"
            label="Paketinhalt"
            einheit="m²"
            placeholder="z. B. 3,00"
            hinweisId={PAKET_ERKLAERUNG_ID}
            value={paket}
            onChange={onPaketChange}
          />
          {/* Erklärung unter „Paketinhalt“ – bleibt stehen, auch wenn eine Fehlermeldung erscheint. */}
          <p id={PAKET_ERKLAERUNG_ID} className="mt-1.5 text-sm leading-snug text-muted-foreground">
            Bitte gib die Fläche an, welche ein Paket Bodenbelag abdeckt (siehe Verpackung).
          </p>
        </div>

        <div className="mx-2 mt-2 rounded-[1.25rem] border border-black/[0.06] bg-white/45 px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            {/* Sichtbare Bezeichnung; vorgelesen wird die Legende der Auswahl. */}
            <span aria-hidden className="text-base font-semibold">
              Verschnitt
            </span>
            <SegmentAuswahl
              name="verschnitt"
              legende="Verschnitt"
              legendeVersteckt
              className="w-44 shrink-0"
              wert={verschnitt}
              onChange={onVerschnittChange}
              optionen={VERSCHNITT_STUFEN.map((p) => ({ wert: p, label: `${p} %` }))}
            />
          </div>
          {/* Kurze Erklärung direkt am Feld; das Info-Symbol öffnet ein Rechenbeispiel. */}
          <p className="mt-3 text-sm leading-snug text-muted-foreground">
            Reste, die beim Zuschneiden an Wänden, Ecken und Türen anfallen und nicht verlegt werden
            können. Faustregel: 5 % bei geraden Räumen, 10 % bei vielen Ecken.{" "}
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md font-semibold text-foreground/80 underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <Info aria-hidden className="size-4 text-signal" />
                  Beispiel
                  <span className="sr-only"> zum Verschnitt</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-72 rounded-2xl border-white/70 bg-white/95 text-sm leading-snug shadow-[0_12px_32px_-12px_oklch(0.25_0.02_265/0.35)] backdrop-blur"
              >
                <p className="font-semibold">Beispiel</p>
                <p className="mt-1 text-muted-foreground">
                  Dein Raum hat 20,00 m². Mit 10 % Verschnitt brauchst du Material für 22,00 m² –
                  die 2,00 m² sind Reststücke, die an Wänden, Ecken und Türen abgeschnitten werden.
                </p>
                <p className="mt-3 font-semibold">Faustregel</p>
                <p className="mt-1 text-muted-foreground">
                  5 % bei geraden Räumen, 10 % bei vielen Ecken, Nischen oder schrägen Wänden.
                </p>
              </PopoverContent>
            </Popover>
          </p>
        </div>

        {/* Kopieren – ganz unten. */}
        <div className="px-6 pb-5 pt-3">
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
          <p aria-live="polite" className="mt-3 min-h-4 text-center text-sm text-muted-foreground">
            {kopierStatus === "kopiert" && text && (
              <>
                „<span className="font-semibold text-foreground">{text}</span>“ ist in der
                Zwischenablage.
              </>
            )}
            {kopierStatus === "fehler" && "Kopieren nicht möglich – bitte Text manuell markieren."}
            {kopierStatus === "idle" && text && (
              <>
                Kopiert wird: <span className="font-semibold text-foreground">{text}</span>
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

import { useState } from "react";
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

const AUFSTELLUNG_ID = "aufstellung-flaechen";

function anzahl(n: number, einzahl: string, mehrzahl: string) {
  return `${n} ${n === 1 ? einzahl : mehrzahl}`;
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
  const [aufstellungOffen, setAufstellungOffen] = useState(false);
  const unvollstaendig = flaechen.filter((f) => flaecheCents(f) === null);
  const ersteOffene = unvollstaendig[0];

  const unterzeile = hatGesamt
    ? `Summe aus ${anzahl(summe.gueltigeFlaechen, "Teilfläche", "Teilflächen")}` +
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
        Bereiche: Gesamtfläche · Paketinhalt mit benötigten Paketen · Verschnitt · Kopieren.
        Innerer Scrollbereich: Glasrand und Lichtglanz bleiben stehen, falls das Fenster sehr niedrig ist.
      */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]">
        {/*
          Gesamtfläche: präsent, aber eine Stufe ruhiger als die Paketanzahl –
          helles Pfirsich-Orange (Pakete: derselbe Verlauf, eine Stufe dunkler).
        */}
        <div className="m-2 mb-2 rounded-[1.25rem] border border-white/70 bg-[linear-gradient(140deg,oklch(0.975_0.025_70),oklch(0.915_0.07_55))] px-4 pb-2.5 pt-2.5 shadow-[inset_0_1px_0_oklch(1_0_0/0.85),0_8px_20px_-12px_oklch(0.6_0.15_45/0.45)]">
          <div className="flex items-center justify-between gap-2">
            <h2 id="ergebnis-titel" className="eyebrow text-[oklch(0.44_0.13_40)]">
              Gesamtfläche
            </h2>
            {/* Aufstellung als kleiner Schalter in der Kopfzeile – spart eine eigene Zeile im Panel. */}
            {hatGesamt && (
              <button
                type="button"
                aria-expanded={aufstellungOffen}
                aria-controls={AUFSTELLUNG_ID}
                onClick={() => setAufstellungOffen((offen) => !offen)}
                className="-my-1.5 -mr-2 flex h-7 items-center gap-1 rounded-full px-2 text-xs font-medium text-[oklch(0.38_0.07_40)] transition-colors hover:bg-white/50 hover:text-[oklch(0.24_0.04_40)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                Aufstellung der Flächen
                <ChevronDown
                  aria-hidden
                  className={cn("size-3.5 transition-transform", aufstellungOffen && "rotate-180")}
                />
              </button>
            )}
          </div>
          <output aria-live="polite" className="mt-1 block">
            <span
              className={cn(
                "result-number text-[3.25rem] text-[oklch(0.24_0.04_40)]",
                !hatGesamt && "opacity-40",
              )}
            >
              {hatGesamt ? formatCents(summe.gesamtCents) : "0,00"}
            </span>
            <span className="ml-1.5 text-xl font-medium text-[oklch(0.4_0.07_40)]">m²</span>
          </output>
          <p className="mt-0.5 text-sm text-[oklch(0.38_0.06_40)]">{unterzeile}</p>
        </div>

        {/* Aufstellung standardmäßig eingeklappt – jede Karte zeigt ihre Fläche selbst. */}
        {hatGesamt && aufstellungOffen && (
          <div id={AUFSTELLUNG_ID} className="glass-inset mx-2 mb-2 rounded-2xl">
            <ul className="max-h-48 divide-y divide-black/[0.06] overflow-y-auto px-3.5 text-sm">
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
            </ul>
          </div>
        )}

        {/* Pakete-Bereich: Paketinhalt eingeben und direkt darunter die benötigten Pakete sehen. */}
        <div className="mx-2 rounded-[1.25rem] border border-black/[0.05] bg-white/55 px-3.5 pb-4 pt-3 shadow-[inset_0_1px_0_oklch(1_0_0/0.9),0_1px_2px_oklch(0.25_0.02_265/0.05)]">
          <ZahlFeld
            id={PAKET_FELD_ID}
            art="paket"
            label="Paketinhalt in m²"
            placeholder="z. B. 3,00"
            value={paket}
            onChange={onPaketChange}
            hinweis="Steht auf der Verpackung bzw. im Onlineshop."
            inputClassName="lg:h-12"
          />

          {negativ && (
            <p
              role="alert"
              className="mt-3 rounded-2xl bg-destructive/10 p-3 text-sm font-medium text-destructive"
            >
              Die Aussparungen sind zusammen größer als die Bodenfläche. Prüfe, ob eine Karte
              versehentlich auf „wird abgezogen“ steht.
            </p>
          )}

          {/* Benötigte Pakete: wichtigstes Ergebnis – oranges Glas mit großer Zahl. */}
          <div
            className={cn(
              "mt-2.5 rounded-2xl px-4 pb-3.5 pt-3",
              pakete
                ? "glass-orange text-[oklch(0.3_0.09_38)]"
                : "bg-black/[0.04] shadow-[inset_0_1px_2px_oklch(0.25_0.02_265/0.06)]",
            )}
          >
            <p className={cn("eyebrow", pakete && "text-[oklch(0.4_0.12_40)]")}>Benötigte Pakete</p>
            {pakete ? (
              <p className="mt-1.5 flex items-baseline gap-2.5">
                <span className="result-number text-[4.5rem]">{pakete.pakete}</span>
                <span className="font-display text-2xl font-semibold tracking-tight">
                  {pakete.pakete === 1 ? "Paket" : "Pakete"}
                </span>
              </p>
            ) : (
              <p className="mt-1.5 text-sm text-muted-foreground">
                {fehlt === "paket"
                  ? "Trage den Paketinhalt ein, um die Paketanzahl zu sehen."
                  : fehlt === "aussparung"
                    ? "Prüfe die Aussparungen, um die Paketanzahl zu sehen."
                    : "Gib zuerst die Maße einer Fläche ein."}
              </p>
            )}
          </div>

          {/* Rechenweg unter der Kachel: wie aufgerundet wird und woraus. */}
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
                aufgerundet von {formatM2(pakete.exakt)} ({formatCents(bedarfCents)} m² ÷{" "}
                {formatM2(paketM2)} m²)
              </p>
            </div>
          )}
          {pakete?.knapp && (
            <p
              role="status"
              className="mt-3 flex gap-2 rounded-xl border border-warn/25 bg-warn-soft/80 p-3 text-sm leading-snug"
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
        </div>

        {/* Verschnitt wirkt direkt auf die Paketanzahl darüber. */}
        <div className="px-5 pb-2.5 pt-2">
          <SegmentAuswahl
            name="verschnitt"
            legende="Verschnittzuschlag"
            wert={verschnitt}
            onChange={onVerschnittChange}
            optionen={VERSCHNITT_STUFEN.map((p) => ({ wert: p, label: `${p} %` }))}
          />
          <p className="mt-1 text-sm leading-snug text-muted-foreground">
            Heizungsrohre, Türzargen und Schrägen erzeugen Verschnitt. Faustregel: 5 % bei geraden
            Räumen, 10 % bei vielen Ecken.
          </p>
        </div>

        {/* Kopieren: direkt nach dem Verschnitt, ohne Leerraum dazwischen. */}
        <div className="border-t border-black/[0.06] bg-white/40 px-5 pb-3 pt-2.5">
          <div>
            <Button
              variant="signal"
              size="xl"
              className="h-auto min-h-12 w-full whitespace-normal rounded-full py-2.5 text-center leading-snug disabled:bg-black/[0.05] disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-[inset_0_1px_2px_oklch(0.25_0.02_265/0.08)]"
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
            <p
              aria-live="polite"
              className="mt-1 min-h-4 text-center text-xs text-muted-foreground"
            >
              {kopierStatus === "kopiert" && text && (
                <>
                  „<span className="font-semibold text-foreground">{text}</span>“ ist in der
                  Zwischenablage.
                </>
              )}
              {kopierStatus === "fehler" &&
                "Kopieren nicht möglich – bitte Text manuell markieren."}
              {kopierStatus === "idle" &&
                (text ? (
                  <>
                    Wird kopiert als: <span className="font-semibold text-foreground">{text}</span>
                  </>
                ) : (
                  <>Wird kopiert als z. B.: 7 Pakete (20,50 m²)</>
                ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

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
      className={cn("panel overflow-hidden", className)}
    >
      <div className="bg-primary px-5 py-4 text-primary-foreground">
        <h2 id="ergebnis-titel" className="eyebrow text-primary-foreground/70">
          Gesamtfläche
        </h2>
        <output aria-live="polite" className="mt-1.5 block">
          <span className={cn("result-number text-4xl", !hatGesamt && "opacity-40")}>
            {hatGesamt ? formatCents(summe.gesamtCents) : "0,00"}
          </span>
          <span className="ml-1 font-display text-xl font-bold">m²</span>
        </output>
        <p className="mt-1 text-sm text-primary-foreground/75">{unterzeile}</p>
      </div>

      {/* Aufstellung eingeklappt – jede Karte zeigt ihre Fläche selbst; so bleibt das Panel kurz. */}
      {hatGesamt && (
        <details className="group border-b">
          <summary className="flex h-11 cursor-pointer list-none items-center justify-between gap-2 px-5 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal [&::-webkit-details-marker]:hidden">
            Aufstellung der Flächen
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform group-open:rotate-180"
            />
          </summary>
          <ul className="max-h-56 divide-y divide-dashed overflow-y-auto border-t border-dashed px-5 text-sm">
            {flaechen.map((f, i) => {
              const c = flaecheCents(f);
              if (c === null) return null;
              return (
                <li key={f.id} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="truncate text-muted-foreground">
                    {f.name || `Fläche ${i + 1}`}
                  </span>
                  <span
                    className={cn("shrink-0 font-bold tabular-nums", f.abziehen && "text-signal")}
                  >
                    {f.abziehen ? "− " : "+ "}
                    {formatCents(c)} m²
                  </span>
                </li>
              );
            })}
            {summe.gueltigeAbzuege > 0 && (
              <>
                <li className="flex items-baseline justify-between gap-3 py-2 font-bold">
                  <span>Bodenfläche</span>
                  <span className="tabular-nums">{formatCents(summe.bodenCents)} m²</span>
                </li>
                <li className="flex items-baseline justify-between gap-3 py-2 font-bold text-signal">
                  <span>Aussparungen</span>
                  <span className="tabular-nums">− {formatCents(summe.abzugCents)} m²</span>
                </li>
              </>
            )}
          </ul>
        </details>
      )}

      <div className="space-y-3 px-5 py-4">
        <ZahlFeld
          id={PAKET_FELD_ID}
          art="paket"
          label="Paketinhalt in m²"
          placeholder="z. B. 3,00"
          value={paket}
          onChange={onPaketChange}
          hinweis="Steht auf der Verpackung bzw. im Onlineshop."
        />

        {negativ && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 p-3 text-sm font-semibold text-destructive"
          >
            Die Aussparungen sind zusammen größer als die Bodenfläche. Prüfe, ob eine Karte
            versehentlich auf „wird abgezogen“ steht.
          </p>
        )}

        <div>
          <SegmentAuswahl
            name="verschnitt"
            legende="Verschnittzuschlag"
            wert={verschnitt}
            onChange={onVerschnittChange}
            optionen={VERSCHNITT_STUFEN.map((p) => ({ wert: p, label: `${p} %` }))}
          />
          <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
            Heizungsrohre, Türzargen und Schrägen erzeugen Verschnitt. Faustregel: 5 % bei geraden
            Räumen, 10 % bei vielen Ecken.
          </p>
        </div>

        <div className="rounded-xl bg-sand px-4 py-3">
          <p className="eyebrow">Benötigte Pakete</p>
          {pakete && paketM2 !== null ? (
            <>
              <p className="mt-1.5 flex items-baseline gap-2 text-signal">
                <span className="result-number text-5xl">{pakete.pakete}</span>
                <span className="font-display text-xl font-bold">
                  {pakete.pakete === 1 ? "Paket" : "Pakete"}
                </span>
              </p>
              {verschnitt > 0 && (
                <p className="mt-1.5 text-sm">
                  {formatCents(summe.gesamtCents)} m² + {verschnitt} % Verschnitt (
                  {formatCents(verschnittCents)} m²) ={" "}
                  <span className="font-bold">{formatCents(bedarfCents)} m²</span>
                </p>
              )}
              <p className="mt-1 text-sm text-muted-foreground">
                aufgerundet von {formatM2(pakete.exakt)} ({formatCents(bedarfCents)} m² ÷{" "}
                {formatM2(paketM2)} m²)
              </p>
              {pakete.knapp && (
                <p
                  role="status"
                  className="mt-3 flex gap-2 rounded-lg border border-warn/30 bg-warn-soft p-2.5 text-sm leading-snug"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden />
                  <span>
                    <span className="font-bold">Knapp an der Paketgrenze</span> (±0,3 m²).{" "}
                    {verschnitt === 0
                      ? "Schon wenig Verschnitt kann ein weiteres Paket nötig machen – wähle einen Verschnitt oder plane ein Reservepaket ein."
                      : "Überlege dir ein Reservepaket."}
                  </span>
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {fehlt === "paket"
                ? "Trage den Paketinhalt ein, um die Paketanzahl zu sehen."
                : fehlt === "aussparung"
                  ? "Prüfe die Aussparungen, um die Paketanzahl zu sehen."
                  : "Gib zuerst die Maße einer Fläche ein."}
            </p>
          )}
        </div>

        <div>
          <Button
            variant="signal"
            size="xl"
            className="h-auto min-h-14 w-full whitespace-normal py-3 text-center leading-snug disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 disabled:shadow-none"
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
            className="mt-1.5 min-h-4 text-center text-xs text-muted-foreground"
          >
            {kopierStatus === "kopiert" && text && (
              <>
                „<span className="font-bold text-foreground">{text}</span>“ ist in der
                Zwischenablage.
              </>
            )}
            {kopierStatus === "fehler" && "Kopieren nicht möglich – bitte Text manuell markieren."}
            {kopierStatus === "idle" &&
              (text ? (
                <>
                  Wird kopiert als: <span className="font-bold text-foreground">{text}</span>
                </>
              ) : (
                <>Wird kopiert als z. B.: 7 Pakete (20,50 m²)</>
              ))}
          </p>
        </div>
      </div>
    </section>
  );
}

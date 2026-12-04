import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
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
const RECHNUNG_BEREICH_ID = "paket-zusammensetzung";
const RECHNUNG_ID = "paket-rechnung";
const PAKET_ERKLAERUNG_ID = "paketinhalt-erklaerung";

/** Ergebnis-Kachel auf hellem Pfirsich-Orange; die drei Zeilen teilt sie mit der Nachbarkachel. */
const KACHEL =
  "row-span-3 grid min-w-0 grid-rows-subgrid rounded-[1.25rem] border border-white/70 bg-[linear-gradient(140deg,oklch(0.96_0.04_62),oklch(0.89_0.09_50))] px-4 pb-4 pt-4 shadow-[inset_0_1px_0_oklch(1_0_0/0.85),0_8px_20px_-12px_oklch(0.6_0.15_45/0.45)]";

function anzahl(n: number, einzahl: string, mehrzahl: string) {
  return `${n} ${n === 1 ? einzahl : mehrzahl}`;
}

/**
 * Schriftgröße der großen Zahlen in den Ergebnis-Kacheln: so groß, dass die Zahl samt Einheit in die
 * Kachel passt (Innenbreite 50cqi − 2,25rem, abzüglich `einheit` für die Einheit), höchstens 2,75rem.
 * Zusätzlich nie größer als eine fünfstellige Fläche wie „13,50 m²“ (2,67 em) – so sind beide
 * Zahlen bei üblichen Werten gleich groß.
 */
function zahlStil(text: string, einheit: string): CSSProperties {
  const em = zahlBreiteEm(text).toFixed(2);
  const innen = "(50cqi - 2.25rem)";
  return {
    fontSize: `min(2.75rem, calc((${innen} - 1.75rem) / 2.67), calc((${innen} - ${einheit}) / ${em}))`,
  };
}

/**
 * Aufklappbare Zeile unter den Ergebnis-Kacheln: zugeklappt eine Pille, aufgeklappt eine Karte mit
 * dem Inhalt unter der Überschrift.
 */
function AufklappZeile({
  id,
  titel,
  offen,
  onUmschalten,
  children,
}: {
  id: string;
  titel: string;
  offen: boolean;
  onUmschalten: () => void;
  children: ReactNode;
}) {
  return (
    <div className="mt-2 rounded-[1.25rem] border border-white/70 bg-[oklch(0.975_0.022_62/0.85)] shadow-[inset_0_1px_0_oklch(1_0_0/0.85),0_6px_16px_-12px_oklch(0.6_0.15_45/0.45)]">
      <button
        type="button"
        aria-expanded={offen}
        aria-controls={id}
        onClick={onUmschalten}
        className="flex min-h-10 w-full items-center justify-center gap-1 rounded-[1.25rem] px-3 py-2 text-center text-sm font-semibold leading-tight tracking-tight text-balance text-[oklch(0.34_0.07_40)] transition-colors hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        <span>
          {titel} {offen ? "ausblenden" : "anzeigen"}
        </span>
        <ChevronDown
          aria-hidden
          className={cn("size-4 shrink-0 transition-transform", offen && "rotate-180")}
        />
      </button>
      <div
        id={id}
        hidden={!offen}
        className="mx-3 border-t border-[oklch(0.45_0.1_40/0.15)] pb-2 pt-1.5 text-sm"
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Breite der Scrollleiste eines Bereichs, sofern sie Platz einnimmt (z. B. unter Windows; Leisten,
 * die nur überlagern, zählen 0). Ändert sich mit, wenn die Leiste erscheint oder verschwindet – die
 * Inhaltsbreite des Bereichs ändert sich dann, das meldet der ResizeObserver.
 */
function useScrollleistenBreite(ref: RefObject<HTMLElement | null>) {
  const [breite, setBreite] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const messen = () => setBreite(el.offsetWidth - el.clientWidth);
    messen();
    const beobachter = new ResizeObserver(messen);
    beobachter.observe(el);
    return () => beobachter.disconnect();
  }, [ref]);
  return breite;
}

/** Holt ein Element per Fokus in den sichtbaren Bereich (Paketinhalt-Feld, Rechenzeile). */
function fokussiere(id: string) {
  document.getElementById(id)?.focus();
}

/**
 * Ergebnis-Panel mit klarer Rangfolge: oben Gesamtfläche und Pakete als gleich große Kacheln
 * nebeneinander (darunter aufklappbar, wie sie sich zusammensetzen), dann die Eingaben Paketinhalt
 * und Verschnitt, ganz unten Kopieren.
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
  const [rechnungOffen, setRechnungOffen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollleiste = useScrollleistenBreite(scrollRef);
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
      {/*
        Innerer Scrollbereich: Glasrand und Lichtglanz bleiben stehen, falls das Fenster sehr niedrig ist.
        Nimmt die Scrollleiste rechts Platz ein, bekommt die linke Seite denselben Abstand – so sitzt der
        Inhalt immer mittig im Panel.
      */}
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:thin]"
        style={scrollleiste > 0 ? { paddingLeft: scrollleiste } : undefined}
      >
        {/*
          Ergebnis-Kopf: zwei Kacheln (Gesamtfläche | Benötigte Pakete), darunter zwei aufklappbare
          Zeilen mit der Zusammensetzung der Grundfläche und der Pakete.
        */}
        <div className="@container m-2 text-[oklch(0.38_0.06_40)]">
          {/*
            Zwei Kacheln mit gemeinsamen Zeilen (Subgrid): Überschriften, Zahlen und Zusatzzeilen stehen
            auf einer Höhe – auch wenn „Benötigte Pakete“ in einer schmalen Kachel umbricht.
          */}
          <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-x-2 gap-y-2.5">
            <div className={KACHEL}>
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
                  style={zahlStil(gesamtText, "1.75rem")}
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

            <div className={KACHEL}>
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
                  <span className="result-number" style={zahlStil(paketText, "4.5rem")}>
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

          {/* Zusammensetzung der Grundfläche (Teilflächen +, Aussparungen −, Summe), standardmäßig zu. */}
          {hatGesamt && (
            <AufklappZeile
              id={ZUSAMMENSETZUNG_ID}
              titel="Grundflächenzusammensetzung"
              offen={zusammensetzungOffen}
              onUmschalten={() => setZusammensetzungOffen((offen) => !offen)}
            >
              <div className="text-foreground">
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
                <p className="flex items-baseline justify-between gap-3 border-t border-[oklch(0.45_0.1_40/0.25)] pt-1.5 font-semibold">
                  <span>= Gesamtfläche</span>
                  <span className="tabular-nums">{formatCents(summe.gesamtCents)} m²</span>
                </p>
              </div>
            </AufklappZeile>
          )}

          {/* Zusammensetzung der Pakete: (Verschnitt,) Teilen durch den Paketinhalt, Aufrunden. */}
          {rechnung.length > 0 && (
            <AufklappZeile
              id={RECHNUNG_BEREICH_ID}
              titel="Paketzusammensetzung"
              offen={rechnungOffen}
              onUmschalten={() => setRechnungOffen((offen) => !offen)}
            >
              <div
                id={RECHNUNG_ID}
                tabIndex={-1}
                role="group"
                aria-label="Rechnung"
                className="-mx-1.5 space-y-1 rounded-lg px-1.5 py-1 leading-snug tabular-nums text-[oklch(0.32_0.05_40)] outline-none focus:ring-2 focus:ring-signal/60"
              >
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
            </AufklappZeile>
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
                {/* Verweis auf die Paketzusammensetzung oben: erst aufklappen, dann hinspringen. */}
                <button
                  type="button"
                  onClick={() => {
                    flushSync(() => setRechnungOffen(true));
                    fokussiere(RECHNUNG_ID);
                  }}
                  className="inline-flex items-center gap-0.5 rounded-md font-semibold underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <ArrowUp aria-hidden className="size-3.5" />
                  Zur Rechnung
                </button>
              </p>
            </div>
          </div>
        )}

        {/*
          Eingaben, die auf die Paketanzahl wirken – jede als eigener, klar beschrifteter Block.
          Paketinhalt ist etwas kräftiger weiß und leicht abgehoben, damit er nicht untergeht;
          fehlt er noch, zeigt ein oranger Rand, dass hier etwas einzutragen ist.
        */}
        <div
          className={cn(
            "mx-2 mt-2 rounded-[1.25rem] border bg-white/80 px-4 py-3.5 transition-[border-color,box-shadow]",
            paketFehlt
              ? "border-signal/35 shadow-[inset_0_1px_0_oklch(1_0_0),0_0_0_3px_oklch(0.585_0.19_40/0.08)]"
              : "border-black/[0.06] shadow-[inset_0_1px_0_oklch(1_0_0),0_6px_16px_-10px_oklch(0.25_0.02_265/0.2)]",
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

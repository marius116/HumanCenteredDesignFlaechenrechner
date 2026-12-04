import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  RotateCcw,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { FlaechenKarte } from "@/components/rechner/FlaechenKarte";
import { ErgebnisPanel } from "@/components/rechner/ErgebnisPanel";
import { KOPIER_SPERRE, PAKET_FELD_ID } from "@/components/rechner/ergebnis-texte";
import { TrapezSkizze } from "@/components/rechner/TrapezSkizze";
import { zahlBreiteEm } from "@/components/rechner/zahl-breite";
import {
  neueFlaeche,
  neueId,
  startZustand,
  useGespeicherteEingaben,
} from "@/hooks/use-gespeicherte-eingaben";
import { useKopieren } from "@/hooks/use-kopieren";
import {
  MAX_FLAECHEN,
  berechneErgebnis,
  flaecheCents,
  formatCents,
  istStandardName,
  kopieName,
  standardName,
  type Teilflaeche,
} from "@/lib/flaechen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flächenrechner Bodenbelag – Pakete einfach berechnen" },
      {
        name: "description",
        content:
          "Räume in Trapeze aufteilen, Seiten a, c und Höhe h eingeben – der Rechner summiert die Fläche und zeigt, wie viele Pakete Bodenbelag du brauchst.",
      },
      { property: "og:title", content: "Flächenrechner Bodenbelag – Pakete einfach berechnen" },
      {
        property: "og:description",
        content: "Teilflächen addieren, Pakete aufrunden, Ergebnis für die Bestellliste kopieren.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Flaechenrechner,
});

const SCHRITTE = [
  "Teile deinen Raum in Trapeze auf und miss für jedes Trapez die Seiten a und c und die Höhe h – so wie in der Skizze.",
  "Trage die Längen der Seiten und die Höhe in Metern in die Eingabefelder ein – z. B. 5,20 m für 520 cm.",
  "Gib an, wie viel Fläche ein Paket des Bodenbelags abdeckt, z. B. 3,00 m². Das steht auf der Verpackung.",
];

function SchrittNummer({ nummer }: { nummer: number }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.2)]">
      {nummer}
    </span>
  );
}

/**
 * Über den Schritten, aufklappbar: wofür der Rechner gut ist – damit klar ist, was man hier
 * herausbekommt. Standardmäßig zu, damit die Schritte im Vordergrund stehen.
 */
function Nutzen() {
  return (
    <details className="@container glass group rounded-3xl">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-signal text-signal-foreground shadow-[inset_0_1px_0_oklch(1_0_0/0.3)]">
            <Calculator aria-hidden className="size-4" />
          </span>
          Wofür ist dieser Rechner?
        </span>
        <ChevronDown
          aria-hidden
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      {/* Breit: Text links, Stichpunkte rechts (bündig mit dem Titel); schmal: untereinander. */}
      <div className="grid gap-4 px-5 pb-5 @min-[36rem]:grid-cols-2 @min-[36rem]:items-center @min-[36rem]:gap-8 @min-[36rem]:pl-16">
        <p className="leading-relaxed text-foreground/80">
          Hier berechnest du die Gesamtfläche deiner Räume – und daraus, wie viele Pakete Bodenbelag
          du dafür brauchst.
        </p>
        <ul className="space-y-2 text-sm leading-snug text-muted-foreground">
          {["Teilflächen addieren", "Aussparungen abziehen", "Pakete inkl. Verschnitt"].map(
            (punkt) => (
              <li key={punkt} className="flex gap-2">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-signal" />
                {punkt}
              </li>
            ),
          )}
        </ul>
      </div>
    </details>
  );
}

/**
 * Messanleitung im ersten Schritt: allgemeine Skizze und was a, c und h sind (h ≠ Raumhöhe).
 * Richtet sich nach der Breite der Kachel (Container-Query), weil Schritt 1 je nach Layout
 * die ganze Zeile oder nur einen Teil davon einnimmt.
 */
function Messanleitung() {
  return (
    <figure className="grid gap-4 @min-[24rem]:grid-cols-[minmax(0,170px)_minmax(0,1fr)] @min-[24rem]:items-center @min-[30rem]:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
      <div className="glass-inset mx-auto w-full max-w-[300px] p-3 @min-[24rem]:max-w-none">
        <TrapezSkizze variante="erklaerung" />
      </div>
      <figcaption>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm leading-snug text-muted-foreground">
          <dt className="font-semibold text-parallel">a, c</dt>
          <dd>die beiden parallelen Seiten der Fläche</dd>
          <dt className="font-semibold text-signal">h</dt>
          <dd>
            der Abstand zwischen a und c, im rechten Winkel quer über den Boden gemessen –{" "}
            <strong className="font-semibold text-foreground">
              nicht die Raumhöhe vom Boden bis zur Decke
            </strong>
          </dd>
          <dt className="font-semibold text-foreground">Fläche</dt>
          <dd>½ × (a + c) × h – rechnet der Rechner für dich</dd>
        </dl>
      </figcaption>
    </figure>
  );
}

/**
 * Seitenrahmen: Auf breiten Bildschirmen ist der Rand links und rechts 20 % schmaler als bei der
 * früheren Maximalbreite von 72rem (Breite = 72rem + 80 % des übrigen Platzes = 20vw + 57,6rem).
 * Auf schmalen Bildschirmen bleibt ein fester Innenabstand.
 */
const RAHMEN = "mx-auto w-full max-w-[calc(20vw_+_57.6rem)] px-4 sm:px-5";

type Fokus = { id: string; ziel: "name" | "a" };

function Flaechenrechner() {
  const { zustand, setZustand } = useGespeicherteEingaben();
  const { flaechen, paket, verschnitt } = zustand;
  const { status: kopierStatus, kopiere } = useKopieren();
  const ergebnis = berechneErgebnis(flaechen, paket, verschnitt);

  const felder = useRef(new Map<string, HTMLInputElement>());
  const namen = useRef(new Map<string, HTMLInputElement>());
  const [fokus, setFokus] = useState<Fokus | null>(null);

  useEffect(() => {
    if (!fokus) return;
    const el = (fokus.ziel === "name" ? namen : felder).current.get(fokus.id);
    if (el) {
      el.focus({ preventScroll: true });
      if (fokus.ziel === "name") el.select();
      el.closest("article")?.scrollIntoView({ behavior: "smooth", block: "center" });
      setFokus(null);
    }
  }, [fokus, flaechen]);

  const aendere = (id: string, patch: Partial<Teilflaeche>) =>
    setZustand((z) => ({
      ...z,
      flaechen: z.flaechen.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));

  /** Bodenfläche ↔ Aussparung. Automatisch vergebene Namen („Fläche 2“) wandern mit. */
  const wechsleArt = (id: string, abziehen: boolean) =>
    setZustand((z) => ({
      ...z,
      flaechen: z.flaechen.map((f) => {
        if (f.id !== id || f.abziehen === abziehen) return f;
        const name =
          istStandardName(f.name) || f.name.trim() === ""
            ? standardName(z.flaechen.filter((x) => x.abziehen === abziehen).length + 1, abziehen)
            : f.name;
        return { ...f, abziehen, name };
      }),
    }));

  /** Löscht sofort (keine Rückfrage) und bietet 6 Sekunden lang „Rückgängig“ an. */
  const entferne = (id: string) => {
    const index = flaechen.findIndex((f) => f.id === id);
    const weg = flaechen[index];
    if (!weg) return;
    setZustand((z) => ({ ...z, flaechen: z.flaechen.filter((f) => f.id !== id) }));
    toast(`${weg.name || standardName(index + 1, weg.abziehen)} entfernt`, {
      id: `entfernt-${id}`,
      duration: 6000,
      action: {
        label: "Rückgängig",
        onClick: () =>
          setZustand((z) => {
            if (z.flaechen.some((f) => f.id === weg.id) || z.flaechen.length >= MAX_FLAECHEN)
              return z;
            const neu = [...z.flaechen];
            neu.splice(Math.min(index, neu.length), 0, weg);
            return { ...z, flaechen: neu };
          }),
      },
    });
  };

  const dupliziere = (id: string) => {
    if (flaechen.length >= MAX_FLAECHEN) return;
    const quelle = flaechen.find((f) => f.id === id);
    if (!quelle) return;
    const kopie: Teilflaeche = {
      ...quelle,
      id: neueId(),
      name: kopieName(
        quelle.name,
        flaechen.map((f) => f.name),
      ),
    };
    setZustand((z) => {
      const i = z.flaechen.findIndex((f) => f.id === id);
      const neu = [...z.flaechen];
      neu.splice(i + 1, 0, kopie);
      return { ...z, flaechen: neu };
    });
    setFokus({ id: kopie.id, ziel: "name" });
  };

  const hinzufuegen = (abziehen = false) => {
    if (flaechen.length >= MAX_FLAECHEN) return;
    const gleicheArt = flaechen.filter((f) => f.abziehen === abziehen).length;
    const neu = neueFlaeche(gleicheArt + 1, {
      abziehen,
      name: standardName(gleicheArt + 1, abziehen),
    });
    setZustand((z) => ({ ...z, flaechen: [...z.flaechen, neu] }));
    setFokus({ id: neu.id, ziel: "a" });
  };

  /** Mobile Ergebnisleiste: springt zu dem, was zum Kopieren noch fehlt. */
  const zumFehlenden = () => {
    if (ergebnis.fehlt === "paket") {
      const el = document.getElementById(PAKET_FELD_ID);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (ergebnis.fehlt === "masse") {
      const offen = flaechen.find((f) => flaecheCents(f) === null);
      if (offen) setFokus({ id: offen.id, ziel: "a" });
      else hinzufuegen(false);
      return;
    }
    document.getElementById("ergebnis")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const voll = flaechen.length >= MAX_FLAECHEN;

  // Mobile Ergebnisleiste: Die Gesamtfläche (höchstens 1,5rem) bekommt die Breite, die neben
  // Einheit, Abständen, Trennstrich (zusammen ≈ 52 px) und Paket-Spalte übrig bleibt. Die
  // Paket-Spalte ist mindestens so breit wie ihre Überschrift „PAKETE“ (≈ 50 px).
  const leistenGesamt = ergebnis.hatGesamt ? formatCents(ergebnis.summe.gesamtCents) : "0,00";
  const leistenPakete = ergebnis.pakete ? String(ergebnis.pakete.pakete) : "–";
  const leistenReserve = 52 + Math.max(50, zahlBreiteEm(leistenPakete) * 24);
  const leistenZahlStil = {
    fontSize: `min(1.5rem, calc((100cqi - ${Math.ceil(leistenReserve)}px) / ${zahlBreiteEm(leistenGesamt).toFixed(2)}))`,
  };

  // Unterer Abstand ab Desktop = Abstand des Ergebnis-Panels zum Fensterrand (top-6 / 1.5rem).
  // Sonst schiebt das Seitenende das klebende Panel über den oberen Rand hinaus.
  return (
    <div className="min-h-screen pb-32 lg:pb-6">
      {/* Schwebende Glas-Kopfleiste */}
      <header className={cn(RAHMEN, "pt-4")}>
        <div className="glass flex h-14 items-center rounded-full px-5">
          <Logo />
        </div>
      </header>

      <main className={RAHMEN}>
        <section className="pb-10 pt-12 md:pb-14 md:pt-16">
          <h1 className="mx-auto max-w-3xl text-center text-4xl font-semibold leading-[1.05] sm:text-6xl">
            Wie viele Pakete Boden <span className="text-signal">brauchst du?</span>
          </h1>
          {/*
            Oben aufklappbar, wofür der Rechner gut ist; darunter die drei Schritte als Glas-Karten.
            Die Messanleitung (Skizze + was a, c und h sind) steht direkt im ersten Schritt, damit sie
            nicht übersehen wird; Schritt 1 ist dafür breiter.
          */}
          <div className="mt-10 grid gap-4">
            <Nutzen />
            <ol className="grid gap-4 text-base md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
              {SCHRITTE.map((t, i) => (
                <li
                  key={i}
                  className={cn(
                    "glass flex flex-col gap-3 rounded-3xl p-5",
                    i === 0 && "@container md:col-span-2 xl:col-span-1",
                  )}
                >
                  <div className="flex items-start gap-3 md:flex-col">
                    <SchrittNummer nummer={i + 1} />
                    <span className="leading-relaxed text-foreground/80">{t}</span>
                  </div>
                  {i === 0 && <Messanleitung />}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/*
          Ab Desktop zwei Spalten: Teilflächen | Ergebnis.
          Das Ergebnis beginnt bündig mit der ersten Karte (Zeile 2) und bleibt beim Scrollen sichtbar.
        */}
        <div className="grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="flex items-baseline justify-between lg:col-start-1 lg:row-start-1">
            <h2 id="flaechen-titel" className="text-2xl font-semibold">
              Teilflächen
            </h2>
            <span className="text-sm text-muted-foreground tabular-nums">
              {flaechen.length} von {MAX_FLAECHEN}
            </span>
          </div>

          <section
            aria-labelledby="flaechen-titel"
            className="space-y-4 lg:col-start-1 lg:row-start-2"
          >
            {flaechen.length === 0 && (
              <p className="panel rounded-[1.75rem] p-6 text-center text-muted-foreground">
                Noch keine Fläche angelegt. Tippe auf „Neue Fläche hinzufügen“.
              </p>
            )}

            {flaechen.map((f, i) => (
              <FlaechenKarte
                key={f.id}
                flaeche={f}
                nummer={flaechen.slice(0, i + 1).filter((x) => x.abziehen === f.abziehen).length}
                onChange={(p) => aendere(f.id, p)}
                onArtWechsel={(abziehen) => wechsleArt(f.id, abziehen)}
                onRemove={() => entferne(f.id)}
                onDuplizieren={() => dupliziere(f.id)}
                duplizierenMoeglich={!voll}
                ersteFeldRef={(el) => {
                  if (el) felder.current.set(f.id, el);
                  else felder.current.delete(f.id);
                }}
                nameRef={(el) => {
                  if (el) namen.current.set(f.id, el);
                  else namen.current.delete(f.id);
                }}
              />
            ))}

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                variant="sand"
                size="xl"
                className="h-auto min-h-16 w-full rounded-3xl text-base"
                onClick={() => hinzufuegen(false)}
                disabled={voll}
              >
                <Plus /> Neue Fläche hinzufügen
              </Button>
              <Button
                variant="outline"
                size="xl"
                className="h-auto min-h-16 w-full flex-col gap-0.5 whitespace-normal rounded-3xl border border-dashed border-signal/45 bg-white/40 py-2 text-signal hover:bg-white/75 hover:text-signal"
                onClick={() => hinzufuegen(true)}
                disabled={voll}
                aria-describedby="aussparung-erklaerung"
              >
                <span className="flex items-center gap-2 text-base font-semibold">
                  <Minus /> Aussparung abziehen
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  z. B. Kaminsockel, Einbauschrank
                </span>
              </Button>
            </div>
            <p
              id="aussparung-erklaerung"
              className="glass-inset rounded-2xl px-4 py-3 text-sm leading-relaxed text-foreground/80"
            >
              <span className="font-semibold text-foreground">Aussparung:</span> Eine Stelle im
              Raum, die keinen neuen Boden bekommt, z. B. ein Kaminsockel oder Einbauschrank. Diese
              Fläche wird von der Gesamtfläche abgezogen.
            </p>
            {voll && (
              <p className="text-center text-sm text-muted-foreground">
                Maximal {MAX_FLAECHEN} Teilflächen pro Berechnung.
              </p>
            )}

            <div className="flex justify-end">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="quiet" size="touch">
                    <RotateCcw /> Alles zurücksetzen
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="glass rounded-3xl bg-white/75 shadow-[0_24px_60px_-20px_oklch(0.25_0.03_265/0.4)] sm:rounded-3xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Alle Eingaben löschen?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Alle Teilflächen, der Paketinhalt und der Verschnitt werden zurückgesetzt. Das
                      lässt sich nicht rückgängig machen.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="gap-2">
                    <AlertDialogCancel className="h-12">Abbrechen</AlertDialogCancel>
                    <AlertDialogAction className="h-12" onClick={() => setZustand(startZustand())}>
                      Ja, alles löschen
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </section>

          <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-start-2">
            <ErgebnisPanel
              className="lg:max-h-[calc(100dvh-3rem)]"
              flaechen={flaechen}
              ergebnis={ergebnis}
              paket={paket}
              onPaketChange={(p) => setZustand((z) => ({ ...z, paket: p }))}
              verschnitt={verschnitt}
              onVerschnittChange={(v) => setZustand((z) => ({ ...z, verschnitt: v }))}
              kopierStatus={kopierStatus}
              onKopieren={kopiere}
            />
          </aside>
        </div>
      </main>

      {/* Immer sichtbare, schwebende Ergebnisleiste aus Glas auf Handy und Tablet hochkant */}
      {/*
        Auf schmalen Handys darf nichts unter den Button rutschen: Die Gesamtfläche wird bei Bedarf
        kleiner, der Hinweis-Button zweizeilig; unter 360 px zeigen die Buttons nur ihr Symbol
        (die Beschriftung bleibt als aria-label erhalten).
      */}
      <div className="fixed inset-x-3 bottom-3 z-40 lg:hidden">
        <div className="glass mx-auto flex max-w-3xl items-center gap-3 rounded-[1.75rem] py-2.5 pl-4 pr-2.5 sm:pl-5">
          <a href="#ergebnis" className="@container flex min-w-0 flex-1 items-center gap-3">
            <span className="min-w-0">
              <span className="eyebrow block">Gesamt</span>
              <span className="flex items-baseline gap-1 whitespace-nowrap">
                <span className="result-number" style={leistenZahlStil}>
                  {leistenGesamt}
                </span>
                <span className="text-base font-semibold">m²</span>
              </span>
            </span>
            <span className="h-8 w-px shrink-0 bg-border" aria-hidden />
            <span className="shrink-0">
              <span className="eyebrow block">Pakete</span>
              <span className="result-number text-2xl text-signal">{leistenPakete}</span>
            </span>
          </a>
          {ergebnis.text ? (
            <Button
              variant="signal"
              size="touch"
              className="shrink-0"
              onClick={() => ergebnis.text && kopiere(ergebnis.text)}
              aria-label="Ergebnis kopieren"
            >
              {kopierStatus === "kopiert" ? <Check /> : <Copy />}
              <span className="hidden sm:inline">
                {kopierStatus === "kopiert" ? "Kopiert!" : "Ergebnis kopieren"}
              </span>
              <span className="hidden min-[360px]:inline sm:hidden">
                {kopierStatus === "kopiert" ? "Kopiert!" : "Kopieren"}
              </span>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="touch"
              className="shrink-0 whitespace-normal border-dashed px-3 text-left text-sm leading-tight max-sm:max-w-[8.75rem]"
              onClick={zumFehlenden}
              aria-label={`${KOPIER_SPERRE[ergebnis.fehlt ?? "masse"].lang} Zum fehlenden Feld springen.`}
            >
              {ergebnis.fehlt === "masse" ? <ArrowUp /> : <ArrowDown />}
              <span className="hidden min-[360px]:inline">
                {KOPIER_SPERRE[ergebnis.fehlt ?? "masse"].kurz}
              </span>
            </Button>
          )}
        </div>
      </div>

      <Toaster position="bottom-center" offset={{ bottom: 104 }} mobileOffset={{ bottom: 104 }} />
    </div>
  );
}

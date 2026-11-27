import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, Check, Copy, Minus, Plus, RotateCcw } from "lucide-react";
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
          "Räume in Trapeze aufteilen, Seiten a, b und Höhe h eingeben – der Rechner summiert die Fläche und zeigt, wie viele Pakete Bodenbelag du brauchst.",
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
  "Teile deinen Raum in Trapeze auf und miss für jedes Trapez die Seiten a und b und die Höhe h (siehe Skizze).",
  "Trage die Längen der Seiten und die Höhe in Metern in die Eingabefelder ein – z. B. 5,20 für 520 cm.",
  "Gib an, wie viel Fläche ein Paket des Bodenbelags abdeckt. Das steht auf der Verpackung.",
];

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

  return (
    <div className="min-h-screen pb-32 lg:pb-16">
      <header className="border-b bg-background/85 backdrop-blur">
        <div className={cn(RAHMEN, "flex items-center gap-3 py-3")}>
          <span aria-hidden className="grid size-10 place-items-center rounded-lg bg-primary">
            <svg viewBox="0 0 24 24" className="size-6">
              <polygon points="3,19 21,19 17,6 7,6" fill="var(--signal)" />
            </svg>
          </span>
          <p className="font-display text-lg font-extrabold">Flächenrechner</p>
        </div>
      </header>

      <main className={RAHMEN}>
        <section className="grid gap-6 py-8 md:grid-cols-[minmax(0,1fr)_260px] md:items-center md:py-10">
          <div>
            <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl">
              Wie viele Pakete Boden <span className="text-signal">brauchst du?</span>
            </h1>
            <ol className="mt-5 grid gap-3 text-base lg:grid-cols-3 lg:gap-6">
              {SCHRITTE.map((t, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sand-strong text-xs font-extrabold">
                    {i + 1}
                  </span>
                  <span className="leading-snug">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          {/* Allgemeine Erklärung, welche Strecken a, b und h sind – unabhängig von den Eingaben. */}
          <figure className="panel mx-auto w-full max-w-xs p-4 md:max-w-none">
            <p className="eyebrow">So wird gemessen</p>
            <TrapezSkizze variante="erklaerung" className="mt-1" />
            <figcaption className="mt-2 text-xs leading-snug text-muted-foreground">
              <span className="font-bold text-foreground">a</span> und{" "}
              <span className="font-bold text-foreground">b</span> sind die parallelen Seiten.{" "}
              <span className="font-bold text-foreground">h</span> ist der senkrechte Abstand
              dazwischen (⟂). Fläche = ½ × (a + b) × h. Rechteck? a und b gleich lang eingeben.
            </figcaption>
          </figure>
        </section>

        {/*
          Ab Desktop zwei Spalten: Teilflächen | Ergebnis.
          Das Ergebnis beginnt bündig mit der ersten Karte (Zeile 2) und bleibt beim Scrollen sichtbar.
        */}
        <div className="grid gap-x-6 gap-y-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="flex items-baseline justify-between lg:col-start-1 lg:row-start-1">
            <h2 id="flaechen-titel" className="text-2xl font-extrabold">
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
              <p className="panel p-6 text-center text-muted-foreground">
                Noch keine Fläche angelegt. Tippe auf „Fläche hinzufügen“.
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
                className="h-auto min-h-16 w-full text-lg"
                onClick={() => hinzufuegen(false)}
                disabled={voll}
              >
                <Plus /> Fläche hinzufügen
              </Button>
              <Button
                variant="outline"
                size="xl"
                className="h-auto min-h-16 w-full flex-col gap-0 whitespace-normal border-2 border-dashed border-signal/50 py-2 text-signal hover:bg-accent hover:text-signal"
                onClick={() => hinzufuegen(true)}
                disabled={voll}
                aria-describedby="aussparung-erklaerung"
              >
                <span className="flex items-center gap-2 text-base font-bold">
                  <Minus /> Aussparung abziehen
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  z. B. Kaminsockel, Einbauschrank
                </span>
              </Button>
            </div>
            <p
              id="aussparung-erklaerung"
              className="rounded-xl bg-sand/70 px-4 py-3 text-sm leading-snug"
            >
              <span className="font-bold">Aussparung</span> = eine Stelle innerhalb deiner Räume,
              die keinen neuen Boden bekommt, z. B. ein Kaminsockel oder ein fest eingebauter
              Schrank. Ihre Fläche wird von der Gesamtfläche abgezogen. Jede Karte lässt sich unten
              zwischen „zählt zur Bodenfläche“ und „wird abgezogen“ umschalten.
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
                <AlertDialogContent className="rounded-2xl">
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
              className="[scrollbar-width:thin] lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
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

      {/* Immer sichtbare Ergebnisleiste auf Handy und Tablet hochkant */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur lg:hidden">
        <div className={cn(RAHMEN, "flex items-center gap-3 py-3")}>
          <a href="#ergebnis" className="flex min-w-0 flex-1 items-center gap-4">
            <span>
              <span className="eyebrow block">Gesamt</span>
              <span className="result-number text-2xl">
                {ergebnis.hatGesamt ? formatCents(ergebnis.summe.gesamtCents) : "0,00"} m²
              </span>
            </span>
            <span className="h-8 w-px bg-border" aria-hidden />
            <span>
              <span className="eyebrow block">Pakete</span>
              <span className="result-number text-2xl text-signal">
                {ergebnis.pakete ? ergebnis.pakete.pakete : "–"}
              </span>
            </span>
          </a>
          {ergebnis.text ? (
            <Button
              variant="signal"
              size="touch"
              onClick={() => ergebnis.text && kopiere(ergebnis.text)}
              aria-label="Ergebnis kopieren"
            >
              {kopierStatus === "kopiert" ? <Check /> : <Copy />}
              <span className="hidden sm:inline">
                {kopierStatus === "kopiert" ? "Kopiert!" : "Ergebnis kopieren"}
              </span>
              <span className="sm:hidden">
                {kopierStatus === "kopiert" ? "Kopiert!" : "Kopieren"}
              </span>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="touch"
              className="border-2 border-dashed px-3 text-sm"
              onClick={zumFehlenden}
              aria-label={`${KOPIER_SPERRE[ergebnis.fehlt ?? "masse"].lang} Zum fehlenden Feld springen.`}
            >
              {ergebnis.fehlt === "masse" ? <ArrowUp /> : <ArrowDown />}{" "}
              {KOPIER_SPERRE[ergebnis.fehlt ?? "masse"].kurz}
            </Button>
          )}
        </div>
      </div>

      <Toaster position="bottom-center" offset={{ bottom: 96 }} mobileOffset={{ bottom: 96 }} />
    </div>
  );
}

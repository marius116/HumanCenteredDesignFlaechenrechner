import { useRef, useState } from "react";
import {
  ChevronRight,
  CopyPlus,
  EllipsisVertical,
  Minus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  MAX_NAME_LAENGE,
  flaecheCents,
  formatCents,
  masseVon,
  offenText,
  rechenweg,
  type Teilflaeche,
} from "@/lib/flaechen";
import { SegmentAuswahl } from "./SegmentAuswahl";
import { TrapezSkizze, type Feld } from "./TrapezSkizze";
import { ZahlFeld } from "./ZahlFeld";

type Props = {
  flaeche: Teilflaeche;
  nummer: number;
  onChange: (patch: Partial<Teilflaeche>) => void;
  /** Umschalten zwischen „zählt zur Bodenfläche“ und „wird abgezogen“. */
  onArtWechsel: (abziehen: boolean) => void;
  onRemove: () => void;
  onDuplizieren: () => void;
  duplizierenMoeglich: boolean;
  ersteFeldRef?: ((el: HTMLInputElement | null) => void) | undefined;
  nameRef?: ((el: HTMLInputElement | null) => void) | undefined;
};

export function FlaechenKarte({
  flaeche,
  nummer,
  onChange,
  onArtWechsel,
  onRemove,
  onDuplizieren,
  duplizierenMoeglich,
  ersteFeldRef,
  nameRef,
}: Props) {
  /** Feld, das gerade bearbeitet wird – wird in der Skizze hervorgehoben. */
  const [aktiv, setAktiv] = useState<Feld | null>(null);
  const fokusWeitergegeben = useRef(false);
  const masse = masseVon(flaeche);
  const cents = flaecheCents(flaeche);
  const offen = offenText(flaeche);
  const weg = rechenweg(flaeche);
  const anzeigeName = flaeche.name || `${flaeche.abziehen ? "Aussparung" : "Fläche"} ${nummer}`;
  const nameId = `name-${flaeche.id}`;
  const hHinweisId = `h-hinweis-${flaeche.id}`;

  return (
    <article
      className={cn("panel animate-pop-in p-4 sm:p-5", flaeche.abziehen && "panel-subtract")}
      aria-label={anzeigeName}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            "mt-1 grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold",
            flaeche.abziehen
              ? "bg-signal text-signal-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {flaeche.abziehen ? "−" : nummer}
        </span>
        <div className="relative min-w-0 flex-1">
          <label htmlFor={nameId} className="sr-only">
            Name der Fläche ändern (max. {MAX_NAME_LAENGE} Zeichen)
          </label>
          <input
            id={nameId}
            ref={nameRef}
            type="text"
            maxLength={MAX_NAME_LAENGE}
            value={flaeche.name}
            onChange={(e) => onChange({ name: e.target.value.slice(0, MAX_NAME_LAENGE) })}
            placeholder={`${flaeche.abziehen ? "Aussparung" : "Fläche"} ${nummer}`}
            className="h-11 w-full border-b-2 border-dashed border-input bg-transparent pl-1 pr-9 font-display text-xl font-bold outline-none transition-colors hover:border-muted-foreground focus-visible:border-solid focus-visible:border-signal"
          />
          <Pencil
            aria-hidden
            className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </div>
        {/* Nicht modal: Das Menü hält den Fokus nicht fest, sodass „Duplizieren“ ihn direkt an die neue Karte geben kann. */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="quiet"
              size="touch"
              className="px-3"
              aria-label={`Aktionen für ${anzeigeName}`}
            >
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-52 rounded-xl p-1.5"
            onCloseAutoFocus={(e) => {
              // Hat eine Aktion den Fokus weitergegeben, nicht zurück auf den Menü-Button springen.
              if (fokusWeitergegeben.current) {
                e.preventDefault();
                fokusWeitergegeben.current = false;
              }
            }}
          >
            <DropdownMenuItem
              className="h-11 gap-2.5 rounded-lg px-3 text-base [&>svg]:size-5"
              disabled={!duplizierenMoeglich}
              onSelect={() => {
                fokusWeitergegeben.current = true;
                onDuplizieren();
              }}
            >
              <CopyPlus /> Duplizieren
            </DropdownMenuItem>
            <DropdownMenuItem
              className="h-11 gap-2.5 rounded-lg px-3 text-base text-destructive focus:bg-destructive/10 focus:text-destructive [&>svg]:size-5"
              onSelect={() => {
                fokusWeitergegeben.current = true;
                onRemove();
              }}
            >
              <Trash2 /> Entfernen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Skizze dieser Teilfläche mit ihren Maßen: auf dem Handy über den Feldern, sonst links daneben. */}
      <div className="mt-4 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center md:grid-cols-[240px_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[260px] rounded-xl bg-sand/60 p-2 sm:max-w-none">
          <TrapezSkizze variante="karte" abziehen={flaeche.abziehen} aktiv={aktiv} masse={masse} />
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <ZahlFeld
              label="Seite a in m"
              placeholder="z. B. 5,20"
              value={flaeche.a}
              onChange={(a) => onChange({ a })}
              onFocus={() => setAktiv("a")}
              onBlur={() => setAktiv(null)}
              inputRef={ersteFeldRef}
            />
            <ZahlFeld
              label="Seite b in m"
              placeholder="z. B. 4,40"
              value={flaeche.b}
              onChange={(b) => onChange({ b })}
              onFocus={() => setAktiv("b")}
              onBlur={() => setAktiv(null)}
            />
            <ZahlFeld
              label="Höhe h in m"
              placeholder="z. B. 3,80"
              value={flaeche.h}
              onChange={(h) => onChange({ h })}
              onFocus={() => setAktiv("h")}
              onBlur={() => setAktiv(null)}
              hinweisId={hHinweisId}
            />
          </div>
          <p
            id={hHinweisId}
            className={cn(
              "mt-1 flex items-start gap-1.5 text-sm leading-snug text-muted-foreground transition-colors",
              aktiv === "h" && "text-foreground",
            )}
          >
            <span aria-hidden className="font-bold text-signal">
              ⟂
            </span>
            <span>
              <b>Höhe h</b> = senkrechter Abstand zwischen a und b
            </span>
          </p>
        </div>
      </div>

      <footer className="mt-4 grid gap-3 border-t border-dashed pt-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <SegmentAuswahl
          name={`art-${flaeche.id}`}
          legende={`Wie zählt ${anzeigeName}?`}
          legendeVersteckt
          wert={flaeche.abziehen ? "abzug" : "boden"}
          onChange={(w) => onArtWechsel(w === "abzug")}
          optionen={[
            {
              wert: "boden",
              label: (
                <>
                  <Plus className="size-4 shrink-0" aria-hidden /> zählt zur Bodenfläche
                </>
              ),
            },
            {
              wert: "abzug",
              label: (
                <>
                  <Minus className="size-4 shrink-0" aria-hidden /> wird abgezogen
                </>
              ),
              aktivKlasse: "text-signal",
            },
          ]}
        />
        <output className="block text-right" aria-live="polite">
          <span className="eyebrow block">{flaeche.abziehen ? "Aussparung" : "Fläche"}</span>
          {cents === null ? (
            <span className="mt-1 block text-sm font-semibold text-muted-foreground">
              Noch {offen}
            </span>
          ) : (
            <span className={cn("result-number text-2xl", flaeche.abziehen && "text-signal")}>
              {flaeche.abziehen ? "− " : ""}
              {formatCents(cents)} m²
            </span>
          )}
        </output>
      </footer>

      <details className="group mt-2">
        <summary className="flex h-10 w-fit cursor-pointer list-none items-center gap-1 rounded-md pr-2 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
          Rechenweg
        </summary>
        <p className="rounded-lg bg-sand/70 px-3 py-2 text-sm font-semibold tabular-nums">
          {weg ? (
            <>
              {weg}
              {flaeche.abziehen && (
                <span className="font-normal text-muted-foreground"> – wird abgezogen</span>
              )}
            </>
          ) : (
            <>
              Fläche = ½ × (a + b) × h
              <span className="block font-normal text-muted-foreground">
                Sobald alle Maße eingetragen sind, steht hier deine Rechnung.
              </span>
            </>
          )}
        </p>
      </details>
    </article>
  );
}

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentOption<T extends string | number> = {
  wert: T;
  label: ReactNode;
  /** Klassen für die gewählte Option, z. B. Signalfarbe für „wird abgezogen“. */
  aktivKlasse?: string;
};

type Props<T extends string | number> = {
  /** Eindeutiger Gruppenname (Radio-Buttons). */
  name: string;
  legende: ReactNode;
  legendeVersteckt?: boolean;
  optionen: SegmentOption<T>[];
  wert: T;
  onChange: (wert: T) => void;
  className?: string;
  /** „klein“: kompakte Variante, nur so breit wie ihr Inhalt (z. B. in den Teilflächen-Karten). */
  groesse?: "normal" | "klein";
};

/** Segmentierte Auswahl aus nativen Radio-Buttons: per Tippen, Klick oder Pfeiltasten bedienbar. */
export function SegmentAuswahl<T extends string | number>({
  name,
  legende,
  legendeVersteckt = false,
  optionen,
  wert,
  onChange,
  className,
  groesse = "normal",
}: Props<T>) {
  const klein = groesse === "klein";
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={cn("mb-1.5 text-sm font-semibold", legendeVersteckt && "sr-only")}>
        {legende}
      </legend>
      {/* Vertiefte Spur mit gläsernem Schieber – wie ein Segment-Control bei Apple. */}
      <div
        className={cn(
          "grid grid-flow-col bg-black/[0.045] shadow-[inset_0_1px_2px_oklch(0.25_0.02_265/0.08)]",
          klein
            ? "inline-grid auto-cols-auto gap-0.5 rounded-full p-0.5"
            : "auto-cols-fr gap-1 rounded-2xl p-1",
        )}
      >
        {optionen.map((o) => {
          const gewaehlt = o.wert === wert;
          return (
            <label key={String(o.wert)} className="min-w-0">
              <input
                type="radio"
                name={name}
                value={String(o.wert)}
                checked={gewaehlt}
                onChange={() => onChange(o.wert)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex cursor-pointer items-center justify-center text-center font-semibold leading-tight text-muted-foreground transition-all hover:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-signal",
                  klein
                    ? "min-h-8 gap-1 whitespace-nowrap rounded-full px-3 text-xs"
                    : "min-h-11 gap-1.5 rounded-xl px-2 py-1.5 text-sm",
                  gewaehlt &&
                    "bg-white/90 text-foreground shadow-[inset_0_1px_0_oklch(1_0_0),0_1px_2px_oklch(0.25_0.02_265/0.1),0_4px_12px_-4px_oklch(0.25_0.02_265/0.18)]",
                  gewaehlt && o.aktivKlasse,
                )}
              >
                {o.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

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
}: Props<T>) {
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={cn("mb-1.5 text-sm font-bold", legendeVersteckt && "sr-only")}>
        {legende}
      </legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-muted p-1">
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
                  "flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-center text-sm font-bold leading-tight text-muted-foreground transition-colors hover:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-signal",
                  gewaehlt && "bg-card text-foreground shadow-sm",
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

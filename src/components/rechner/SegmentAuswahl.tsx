import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SegmentOption<T extends string | number> = {
  wert: T;
  label: ReactNode;
  /** Klassen für die gewählte Option, z. B. Signalfarbe für „Als Aussparung markieren“. */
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

type Lage = { x: number; y: number; b: number; h: number };

/** Gleiche Kapsel-Optik wie der Schieber – solange er noch nicht gemessen ist (Server-Rendering, ohne JS). */
const GEWAEHLT_OHNE_SCHIEBER =
  "bg-white/90 shadow-[inset_0_1px_0_oklch(1_0_0),0_1px_2px_oklch(0.25_0.02_265/0.1),0_4px_12px_-4px_oklch(0.25_0.02_265/0.18)]";

function setzeLage(el: HTMLElement, l: Lage) {
  el.style.left = `${l.x}px`;
  el.style.top = `${l.y}px`;
  el.style.width = `${l.b}px`;
  el.style.height = `${l.h}px`;
}

function lageVon(el: HTMLElement): Lage {
  return { x: el.offsetLeft, y: el.offsetTop, b: el.offsetWidth, h: el.offsetHeight };
}

/**
 * Segmentierte Auswahl aus nativen Radio-Buttons: per Tippen, Klick oder Pfeiltasten bedienbar.
 *
 * Die Markierung ist ein flüssiger Glas-Schieber: zwei Tropfen, die ein SVG-Filter zu einer Form
 * verschmilzt (Weichzeichnen + Alpha-Schwelle, dann Glanz und Schatten). Beim Wechsel gleitet der
 * vordere Tropfen ins Ziel und der hintere folgt knapp dahinter – die Kapsel dehnt sich dabei
 * leicht und zieht sich am Ziel wieder zusammen. Bei „Bewegung reduzieren“ springt er nur.
 */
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
  const filterId = `fluessig-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const spurRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const kopfRef = useRef<HTMLSpanElement>(null);
  const schwanzRef = useRef<HTMLSpanElement>(null);
  const [gemessen, setGemessen] = useState(false);
  const index = Math.max(
    0,
    optionen.findIndex((o) => o.wert === wert),
  );

  // Bei jedem Wechsel: Schieber an die neue Option setzen und – von seiner aktuellen Lage aus,
  // auch mitten in einer laufenden Animation – flüssig dorthin animieren.
  useLayoutEffect(() => {
    const ziel = optionRefs.current[index];
    const kopf = kopfRef.current;
    const schwanz = schwanzRef.current;
    if (!ziel || !kopf || !schwanz) return;
    const neu = lageVon(ziel);

    if (!gemessen) {
      setzeLage(kopf, neu);
      setzeLage(schwanz, neu);
      setGemessen(true);
      return;
    }

    const altKopf = lageVon(kopf);
    const altSchwanz = lageVon(schwanz);
    for (const el of [kopf, schwanz]) {
      el.getAnimations().forEach((a) => a.cancel());
      setzeLage(el, neu);
    }
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (ruhig || (altKopf.x === neu.x && altKopf.b === neu.b)) return;

    const weg = (a: Lage) => [
      { left: `${a.x}px`, width: `${a.b}px` },
      { left: `${neu.x}px`, width: `${neu.b}px` },
    ];
    // Kopf: gleitet zügig ins Ziel und federt nur ganz leicht nach.
    kopf.animate(weg(altKopf), {
      duration: 380,
      easing: "cubic-bezier(0.3, 1.08, 0.5, 1)",
    });
    // Schwanz: folgt knapp dahinter – die Kapsel dehnt sich beim Gleiten etwas und zieht sich
    // am Ziel weich wieder zusammen.
    schwanz.animate(weg(altSchwanz), {
      duration: 430,
      delay: 20,
      easing: "cubic-bezier(0.25, 0.8, 0.3, 1)",
      fill: "backwards",
    });
    // Unterwegs minimal schmaler, damit die Dehnung flüssig wirkt.
    for (const el of [kopf, schwanz]) {
      el.animate(
        [
          { transform: "scaleY(1)" },
          { transform: "scaleY(0.94)", offset: 0.4 },
          { transform: "scaleY(1)" },
        ],
        { duration: 440, easing: "ease-in-out" },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur bei Wechsel der Option animieren
  }, [index]);

  // Größenänderungen (Schrift geladen, Fenster, Kartenbreite): Schieber ohne Animation nachführen.
  useEffect(() => {
    const spur = spurRef.current;
    if (!spur) return;
    const beobachter = new ResizeObserver(() => {
      const ziel = optionRefs.current[index];
      if (!ziel) return;
      for (const el of [kopfRef.current, schwanzRef.current]) {
        if (el && el.getAnimations().length === 0) setzeLage(el, lageVon(ziel));
      }
    });
    beobachter.observe(spur);
    return () => beobachter.disconnect();
  }, [index]);

  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className={cn("mb-1.5 text-sm font-semibold", legendeVersteckt && "sr-only")}>
        {legende}
      </legend>
      {/* Vertiefte Spur mit flüssigem Glas-Schieber – wie ein Segment-Control bei Apple. */}
      <div
        ref={spurRef}
        className={cn(
          "relative isolate grid grid-flow-col rounded-full bg-black/[0.045] shadow-[inset_0_1px_2px_oklch(0.25_0.02_265/0.08)]",
          klein ? "inline-grid auto-cols-auto gap-0.5 p-0.5" : "auto-cols-fr gap-1 p-1",
        )}
      >
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter
            id={filterId}
            x="-10%"
            y="-50%"
            width="120%"
            height="200%"
            colorInterpolationFilters="sRGB"
          >
            {/* Form: Tropfen weichzeichnen und per Alpha-Schwelle zu einer Fläche verschmelzen. */}
            <feGaussianBlur in="SourceAlpha" stdDeviation={klein ? 3.5 : 4.5} result="weich" />
            <feColorMatrix
              in="weich"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 30 -14"
              result="form"
            />
            {/* Glaskörper: fast weiß, leicht durchscheinend. */}
            <feFlood floodColor="#ffffff" floodOpacity="0.88" />
            <feComposite in2="form" operator="in" result="koerper" />
            {/* Glanzkante: Licht von oben links auf der gewölbten Form. */}
            <feGaussianBlur in="form" stdDeviation="1.5" result="relief" />
            <feSpecularLighting
              in="relief"
              surfaceScale="3"
              specularConstant="0.9"
              specularExponent="16"
              lightingColor="#ffffff"
              result="glanz"
            >
              <feDistantLight azimuth="235" elevation="40" />
            </feSpecularLighting>
            <feComposite in="glanz" in2="form" operator="in" result="glanzInnen" />
            {/* Weicher Schatten unter der Form. */}
            <feGaussianBlur in="form" stdDeviation="3" result="schattenWeich" />
            <feOffset in="schattenWeich" dy="1.5" result="schattenVersatz" />
            <feColorMatrix
              in="schattenVersatz"
              type="matrix"
              values="0 0 0 0 0.12  0 0 0 0 0.12  0 0 0 0 0.16  0 0 0 0.22 0"
              result="schatten"
            />
            <feMerge>
              <feMergeNode in="schatten" />
              <feMergeNode in="koerper" />
              <feMergeNode in="glanzInnen" />
            </feMerge>
          </filter>
        </svg>

        <div
          aria-hidden
          className={cn("pointer-events-none absolute inset-0 -z-10", !gemessen && "invisible")}
          style={{ filter: `url(#${filterId})` }}
        >
          <span ref={schwanzRef} className="absolute rounded-full bg-white" />
          <span ref={kopfRef} className="absolute rounded-full bg-white" />
        </div>

        {optionen.map((o, i) => {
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
                ref={(el) => {
                  optionRefs.current[i] = el;
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-center rounded-full text-center font-semibold leading-tight text-muted-foreground transition-colors duration-300 hover:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-signal",
                  klein
                    ? // Bricht nur um, wenn der Platz nicht reicht (z. B. schmale Handys).
                      "min-h-8 gap-1 px-2.5 py-1 text-xs sm:px-3"
                    : "min-h-11 gap-1.5 px-2 py-1.5 text-sm",
                  gewaehlt && "text-foreground",
                  gewaehlt && !gemessen && GEWAEHLT_OHNE_SCHIEBER,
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

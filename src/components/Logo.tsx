import { cn } from "@/lib/utils";

/** Markenfarben, exakt aus der Logo-Vorlage. */
export const LOGO_FARBEN = {
  dunkel: "#2A1A12",
  orange: "#C2410C",
  untertitel: "#6B5E57",
} as const;

/**
 * Logo-Zeichen: dunkles Rechteck und daneben ein orangefarbenes rechtwinkliges Dreieck
 * (Spitze oben links) – Maße wie in der Vorlage (77 × 110, Abstand 11, Dreieck 42 breit).
 * Die runde Kontur am Dreieck rundet seine Ecken leicht ab, ohne die Außenmaße zu ändern.
 */
export function LogoZeichen({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 110" aria-hidden className={cn("shrink-0", className)}>
      <rect width="77" height="110" rx="6" fill={LOGO_FARBEN.dunkel} />
      <polygon
        points="90,2 90,108 128,108"
        fill={LOGO_FARBEN.orange}
        stroke={LOGO_FARBEN.orange}
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Wort-Bild-Marke: Zeichen, Name und Untertitel nebeneinander (Kopfleiste). */
export function Logo({ className }: { className?: string }) {
  return (
    // Proportionen wie in der Vorlage: Zeichen ≈ 2/3 der Höhe des Textblocks, Abstand ≈ 0,85 em.
    <div className={cn("flex items-center gap-3.5", className)}>
      <LogoZeichen className="h-6 w-auto" />
      <div className="leading-none">
        <p
          className="font-display text-[1.0625rem] font-bold tracking-tight"
          style={{ color: LOGO_FARBEN.dunkel }}
        >
          Flächenrechner
        </p>
        <p className="mt-1 text-xs font-medium" style={{ color: LOGO_FARBEN.untertitel }}>
          Bodenbelag · Materialbedarf
        </p>
      </div>
    </div>
  );
}

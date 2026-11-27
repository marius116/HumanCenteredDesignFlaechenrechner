import { cn } from "@/lib/utils";

/** Markenfarben, exakt aus der Logo-Vorlage. */
export const LOGO_FARBEN = {
  dunkel: "#2A1A12",
  orange: "#C2410C",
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

/** Wort-Bild-Marke: Zeichen und Name nebeneinander (Kopfleiste). */
export function Logo({ className }: { className?: string }) {
  return (
    // Proportionen wie in der Vorlage: Zeichen ≈ 1,5 × Versalhöhe des Namens, Abstand ≈ 1,25 × Versalhöhe.
    <div className={cn("flex items-center gap-4", className)}>
      <LogoZeichen className="h-5 w-auto" />
      <p
        className="font-display text-[1.125rem] font-bold leading-none tracking-tight"
        style={{ color: LOGO_FARBEN.dunkel }}
      >
        Flächenrechner
      </p>
    </div>
  );
}

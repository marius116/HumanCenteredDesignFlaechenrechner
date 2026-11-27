import { cn } from "@/lib/utils";
import { formatM2, type Feld } from "@/lib/flaechen";
import { berechneGeometrie, type Masse } from "@/lib/trapez-geometrie";

export type { Feld };

/**
 * „karte“: Skizze einer Teilfläche – maßstabsgetreu, mit den eingegebenen Maßen („a = 5,20 m“).
 * „erklaerung“: allgemeine Beispielform, die nur erklärt, welche Strecken a, b und h sind.
 */
export type SkizzenVariante = "karte" | "erklaerung";

type Props = {
  variante: SkizzenVariante;
  className?: string;
  abziehen?: boolean;
  /** Welche Strecke gerade bearbeitet wird – wird hervorgehoben. */
  aktiv?: Feld | null;
  /** Eingegebene Maße in m; fehlende Maße werden durch eine Beispielform ersetzt. */
  masse?: Masse | undefined;
};

const LEER: Masse = { a: null, b: null, h: null };

const GROESSE: Record<
  SkizzenVariante,
  { breite: number; hoehe: number; schrift: number; links: number; rechts: number; rand: number }
> = {
  // rechts: Platz für Maßlinie (12) + Abstand (6) + Beschriftung bis „h = 12,50 m“ (~76).
  karte: { breite: 250, hoehe: 170, schrift: 13, links: 8, rechts: 96, rand: 24 },
  erklaerung: { breite: 260, hoehe: 190, schrift: 12, links: 12, rechts: 84, rand: 26 },
};

const NAME: Record<Feld, string> = { a: "Seite a", b: "Seite b", h: "Höhe h" };

/**
 * Skizze eines Trapezes mit Seite a (unten), Seite b (oben) und Höhe h.
 * h ist als Maßlinie mit Hilfslinien und Rechter-Winkel-Zeichen dargestellt (senkrechter Abstand zwischen a und b).
 */
export function TrapezSkizze({
  variante,
  className,
  abziehen = false,
  aktiv = null,
  masse = LEER,
}: Props) {
  const { breite, hoehe, schrift, links, rechts, rand } = GROESSE[variante];
  const g = berechneGeometrie(masse, { breite, hoehe, links, rechts, oben: rand, unten: rand });
  // Die Erklärskizze ist eine Beispielform, wird aber wie eine fertige Fläche gezeichnet.
  const voll = g.exakt || variante === "erklaerung";

  const farbe = (k: Feld) => (aktiv === k ? "var(--signal)" : "var(--foreground)");
  const dicke = (k: Feld) => (aktiv === k ? 4 : 3);
  const text = (k: Feld) => {
    if (variante === "erklaerung") return NAME[k];
    const wert = masse[k];
    return wert === null ? `${k} = ?` : `${k} = ${formatM2(wert)} m`;
  };

  const mitteUnten = (g.unten.x1 + g.unten.x2) / 2;
  const mitteOben = (g.oben.x1 + g.oben.x2) / 2;
  const mitteH = (g.hoehe.y1 + g.hoehe.y2) / 2;
  const pfeil = 4;

  return (
    <svg
      viewBox={`0 0 ${breite} ${hoehe}`}
      role="img"
      aria-label={
        g.exakt
          ? `Maßstabsgetreue Skizze: Seite a ${formatM2(g.masse.a)} m, Seite b ${formatM2(g.masse.b)} m, Höhe h ${formatM2(g.masse.h)} m (senkrechter Abstand zwischen a und b)`
          : "Skizze: Seite a unten, Seite b oben (parallel zu a), Höhe h ist der senkrechte Abstand zwischen a und b"
      }
      className={cn("h-auto w-full", className)}
    >
      <polygon
        points={g.punkte.map(([x, y]) => `${x},${y}`).join(" ")}
        fill={abziehen ? "var(--accent)" : "var(--sand-strong)"}
        fillOpacity={voll ? 1 : 0.45}
        stroke="var(--plan)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeDasharray={abziehen || !voll ? "5 4" : undefined}
        style={{ transition: "all 200ms ease-out" }}
      />
      {/* a */}
      <line
        x1={g.unten.x1}
        y1={g.unten.y}
        x2={g.unten.x2}
        y2={g.unten.y}
        stroke={farbe("a")}
        strokeWidth={dicke("a")}
        strokeLinecap="round"
      />
      <text
        x={mitteUnten}
        y={g.unten.y + 17}
        textAnchor="middle"
        fontSize={schrift}
        fontWeight="700"
        fill={farbe("a")}
      >
        {text("a")}
      </text>
      {/* b */}
      <line
        x1={g.oben.x1}
        y1={g.oben.y}
        x2={g.oben.x2}
        y2={g.oben.y}
        stroke={farbe("b")}
        strokeWidth={dicke("b")}
        strokeLinecap="round"
      />
      <text
        x={mitteOben}
        y={g.oben.y - 8}
        textAnchor="middle"
        fontSize={schrift}
        fontWeight="700"
        fill={farbe("b")}
      >
        {text("b")}
      </text>
      {/* h: Hilfslinien von a und b, Maßlinie und rechter Winkel */}
      {[g.hilfslinien.oben, g.hilfslinien.unten].map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y}
          x2={l.x2}
          y2={l.y}
          stroke="var(--plan)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
      ))}
      <line
        x1={g.hoehe.x}
        y1={g.hoehe.y1}
        x2={g.hoehe.x}
        y2={g.hoehe.y2}
        stroke={farbe("h")}
        strokeWidth={aktiv === "h" ? 2.5 : 1.5}
        strokeDasharray="4 3"
      />
      <path
        d={`M${g.hoehe.x - pfeil},${g.hoehe.y1 + pfeil + 2} L${g.hoehe.x},${g.hoehe.y1} L${g.hoehe.x + pfeil},${g.hoehe.y1 + pfeil + 2}`}
        fill="none"
        stroke={farbe("h")}
        strokeWidth="1.5"
      />
      <polyline
        points={g.rechterWinkel.map(([x, y]) => `${x},${y}`).join(" ")}
        fill="none"
        stroke={farbe("h")}
        strokeWidth="1.5"
      />
      <text x={g.hoehe.x + 6} y={mitteH + 4} fontSize={schrift} fontWeight="700" fill={farbe("h")}>
        {text("h")}
      </text>
    </svg>
  );
}

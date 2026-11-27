import { cn } from "@/lib/utils";
import { formatM2, type Feld } from "@/lib/flaechen";
import { berechneGeometrie, type Masse } from "@/lib/trapez-geometrie";

export type { Feld };

/**
 * „karte“: Skizze einer Teilfläche – maßstabsgetreu, mit den eingegebenen Maßen („a = 5,20 m“).
 * „erklaerung“: allgemeine Beispielform, beschriftet nur mit a, c und h.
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
  karte: { breite: 250, hoehe: 170, schrift: 13, links: 10, rechts: 10, rand: 24 },
  erklaerung: { breite: 260, hoehe: 180, schrift: 15, links: 14, rechts: 14, rand: 26 },
};

/** Beschriftung der Strecken: intern heißt die obere parallele Seite `b`, angezeigt wird „c“. */
const BUCHSTABE: Record<Feld, string> = { a: "a", b: "c", h: "h" };

/** Farben wie in der Schulskizze: parallele Seiten blau, Höhe rot, schräge Seiten grau. */
const FARBE: Record<Feld, string> = {
  a: "var(--parallel)",
  b: "var(--parallel)",
  h: "var(--signal)",
};

/**
 * Skizze eines Trapezes mit den parallelen Seiten a (unten) und c (oben) und der Höhe h.
 * h steht senkrecht innerhalb des Trapezes; der rechte Winkel ist mit Bogen und Punkt markiert.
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

  const dicke = (k: Feld) => (aktiv === k ? 4 : k === "h" ? 2.5 : 3);
  const text = (k: Feld) => {
    if (variante === "erklaerung") return BUCHSTABE[k];
    const wert = masse[k];
    return wert === null ? `${BUCHSTABE[k]} = ?` : `${BUCHSTABE[k]} = ${formatM2(wert)} m`;
  };
  /** Weicher Schein unter der Strecke, die gerade bearbeitet wird. */
  const schein = (k: Feld, x1: number, y1: number, x2: number, y2: number) =>
    aktiv === k ? (
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={FARBE[k]}
        strokeOpacity={0.22}
        strokeWidth={11}
        strokeLinecap="round"
      />
    ) : null;

  const mitteUnten = (g.unten.x1 + g.unten.x2) / 2;
  const mitteOben = (g.oben.x1 + g.oben.x2) / 2;
  const mitteH = (g.hoehe.y1 + g.hoehe.y2) / 2;
  const w = g.rechterWinkel;

  return (
    <svg
      viewBox={`0 0 ${breite} ${hoehe}`}
      role="img"
      aria-label={
        g.exakt
          ? `Maßstabsgetreue Skizze: Seite a ${formatM2(g.masse.a)} m, Seite c ${formatM2(g.masse.b)} m, Höhe h ${formatM2(g.masse.h)} m (senkrechter Abstand zwischen a und c)`
          : "Skizze: Seite a unten, Seite c oben (parallel zu a), Höhe h ist der senkrechte Abstand zwischen a und c"
      }
      className={cn("h-auto w-full", className)}
    >
      {/* Fläche mit den schrägen Seiten (unbeschriftet) */}
      <polygon
        points={g.punkte.map(([x, y]) => `${x},${y}`).join(" ")}
        fill={abziehen ? "var(--accent)" : "var(--sand-strong)"}
        fillOpacity={voll ? 1 : 0.45}
        stroke="var(--kante)"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeDasharray={abziehen || !voll ? "5 4" : undefined}
        style={{ transition: "all 200ms ease-out" }}
      />

      {/* Seite a (unten) */}
      {schein("a", g.unten.x1, g.unten.y, g.unten.x2, g.unten.y)}
      <line
        x1={g.unten.x1}
        y1={g.unten.y}
        x2={g.unten.x2}
        y2={g.unten.y}
        stroke={FARBE.a}
        strokeWidth={dicke("a")}
        strokeLinecap="round"
      />
      <text
        x={mitteUnten}
        y={g.unten.y + schrift + 4}
        textAnchor="middle"
        fontSize={schrift}
        fontWeight={aktiv === "a" ? 800 : 600}
        fill={FARBE.a}
      >
        {text("a")}
      </text>

      {/* Seite c (oben, parallel zu a) */}
      {schein("b", g.oben.x1, g.oben.y, g.oben.x2, g.oben.y)}
      <line
        x1={g.oben.x1}
        y1={g.oben.y}
        x2={g.oben.x2}
        y2={g.oben.y}
        stroke={FARBE.b}
        strokeWidth={dicke("b")}
        strokeLinecap="round"
      />
      <text
        x={mitteOben}
        y={g.oben.y - 8}
        textAnchor="middle"
        fontSize={schrift}
        fontWeight={aktiv === "b" ? 800 : 600}
        fill={FARBE.b}
      >
        {text("b")}
      </text>

      {/* Höhe h: senkrecht innen zwischen c und a, mit rechtem Winkel (Bogen + Punkt) */}
      {schein("h", g.hoehe.x, g.hoehe.y1, g.hoehe.x, g.hoehe.y2)}
      <line
        x1={g.hoehe.x}
        y1={g.hoehe.y1}
        x2={g.hoehe.x}
        y2={g.hoehe.y2}
        stroke={FARBE.h}
        strokeWidth={dicke("h")}
        strokeLinecap="round"
      />
      {w.r > 0 && (
        <>
          <path
            d={`M ${w.cx + w.r} ${w.cy} A ${w.r} ${w.r} 0 0 0 ${w.cx} ${w.cy - w.r}`}
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1.3"
          />
          <circle cx={w.punkt[0]} cy={w.punkt[1]} r={1.7} fill="var(--foreground)" />
        </>
      )}
      <text
        x={g.hoehe.x + 6}
        y={mitteH + schrift / 3}
        fontSize={schrift}
        fontWeight={aktiv === "h" ? 800 : 600}
        fill={FARBE.h}
      >
        {text("h")}
      </text>
    </svg>
  );
}

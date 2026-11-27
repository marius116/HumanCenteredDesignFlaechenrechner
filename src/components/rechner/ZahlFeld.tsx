import { useId } from "react";
import { cn } from "@/lib/utils";
import { formatLaenge, laengenVorschlag, parseZahl, type ZahlArt } from "@/lib/flaechen";

type Props = {
  label: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  /** Länge in m (mit Plausibilitätsprüfung) oder Paketinhalt in m². */
  art?: ZahlArt;
  id?: string;
  /** id eines Hinweistextes außerhalb des Feldes, der vorgelesen werden soll. */
  hinweisId?: string;
  /** Kurzer Hilfetext unter dem Feld – wird durch eine Fehlermeldung ersetzt. */
  hinweis?: string;
  /** Zusätzliche Klassen für das Eingabefeld, z. B. eine geringere Höhe im Ergebnis-Panel. */
  inputClassName?: string;
  /** „zeile“: Bezeichnung links, schmales Feld rechts (Ergebnis-Panel); Meldung darunter. */
  variante?: "standard" | "zeile";
  /** Einheit rechts im Feld, z. B. „m²“ – nur bei variante „zeile“. */
  einheit?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  inputRef?: ((el: HTMLInputElement | null) => void) | undefined;
};

/**
 * Zahleneingabe mit sichtbarer Bezeichnung + Einheit, ursachenspezifischer Fehlermeldung direkt am Feld
 * und – bei Längen über 30 m – einem Korrekturvorschlag („Meinst du 5,20 m?“) mit einem Klick.
 */
export function ZahlFeld({
  label,
  value,
  placeholder,
  onChange,
  art = "laenge",
  id: festeId,
  hinweisId,
  hinweis,
  inputClassName,
  variante = "standard",
  einheit,
  onFocus,
  onBlur,
  inputRef,
}: Props) {
  const autoId = useId();
  const id = festeId ?? autoId;
  const { wert, fehler } = parseZahl(value, art);
  const vorschlag = art === "laenge" ? laengenVorschlag(wert) : null;
  const meldungId = `${id}-meldung`;
  const beschreibung = [hinweisId, fehler || vorschlag !== null || hinweis ? meldungId : null]
    .filter(Boolean)
    .join(" ");
  const zeile = variante === "zeile";

  const eingabe = (
    <input
      id={id}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      enterKeyHint="next"
      className={cn(
        "field-input",
        zeile && "h-12 pl-3 text-right",
        einheit && "pr-11",
        inputClassName,
      )}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      onBlur={onBlur}
      aria-invalid={fehler ? true : undefined}
      data-warnung={vorschlag !== null ? true : undefined}
      aria-describedby={beschreibung || undefined}
    />
  );

  return (
    <div className={cn("flex min-w-0 flex-col", zeile ? "gap-1" : "gap-1.5")}>
      {zeile ? (
        <div className="flex items-center justify-between gap-4">
          <label htmlFor={id} className="text-base font-semibold text-foreground">
            {label}
            {einheit && <span className="sr-only"> in {einheit}</span>}
          </label>
          <div className="relative w-36 shrink-0">
            {eingabe}
            {einheit && (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm font-medium text-muted-foreground"
              >
                {einheit}
              </span>
            )}
          </div>
        </div>
      ) : (
        <>
          <label htmlFor={id} className="text-sm font-medium text-foreground">
            {label}
          </label>
          {eingabe}
        </>
      )}
      <div
        id={meldungId}
        className={cn("text-sm font-medium", zeile ? "text-right empty:hidden" : "min-h-5")}
      >
        {fehler && (
          <p role="alert" className="text-destructive">
            {fehler}
          </p>
        )}
        {!fehler && vorschlag !== null && (
          <div role="status" className="flex flex-col gap-1.5 text-warn">
            <p>Meinst du {formatLaenge(vorschlag)} m?</p>
            <button
              type="button"
              onClick={() => onChange(formatLaenge(vorschlag))}
              className="h-10 rounded-full border border-warn/40 bg-white/80 px-2 text-sm font-semibold text-foreground shadow-[inset_0_1px_0_oklch(1_0_0)] transition-colors hover:bg-warn-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              Ja, {formatLaenge(vorschlag)} m
            </button>
          </div>
        )}
        {!fehler && vorschlag === null && hinweis && (
          <p className="font-normal text-muted-foreground">{hinweis}</p>
        )}
      </div>
    </div>
  );
}

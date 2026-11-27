/**
 * Ungefähre Breite einer Ergebniszahl in der Display-Schrift (Inter, Tabellenziffern) in em –
 * gemessen: Ziffer 0,61 em, Komma/Punkt/Strich 0,23 em. Damit wird die Schriftgröße so gewählt,
 * dass große Zahlen in ihren Platz passen (Ergebnis-Panel, mobile Ergebnisleiste).
 */
export function zahlBreiteEm(text: string): number {
  return [...text].reduce((summe, zeichen) => summe + (/\d/.test(zeichen) ? 0.61 : 0.23), 0);
}

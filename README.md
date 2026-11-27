# Flächenrechner Bodenbelag

Web-App aus der Fallstudie „Bodenrenovation“ (Human Centered Design, DHBW): Räume in Trapeze aufteilen, Seiten a und c sowie die Höhe h eingeben – der Rechner summiert die Fläche, berücksichtigt Aussparungen und Verschnitt und zeigt, wie viele Pakete Bodenbelag benötigt werden (aufgerundet, mit Knappzone ±0,3 m²).

## Einrichten

Voraussetzungen: Git und Node.js (inkl. npm).

```sh
git clone https://github.com/marius116/HumanCenteredDesignFlaechenrechner.git
cd HumanCenteredDesignFlaechenrechner
npm install
npm run dev
```

Die App läuft dann unter http://localhost:8080.

## Arbeiten auf mehreren Rechnern

- Vor dem Arbeiten: `git pull`
- Nach dem Arbeiten: `git add .`, `git commit -m "…"`, `git push`
- `node_modules` wird auf jedem Rechner selbst installiert (`npm install`), nicht synchronisiert.
- In Claude Code startet die Vorschau über `.claude/launch.json`: `dev-windows` bzw. `dev-mac`.

## Befehle

| Befehl          | Zweck              |
| --------------- | ------------------ |
| `npm run dev`   | Entwicklungsserver |
| `npm test`      | Tests (Vitest)     |
| `npm run lint`  | ESLint             |
| `npm run build` | Produktions-Build  |

Der Tag `vor-design` markiert den Stand vor der Liquid-Glass-Umgestaltung.

## Technik

TanStack Start, React, TypeScript, Tailwind CSS. Die Rechenregeln liegen in `src/lib/flaechen.ts`, die Skizzen-Geometrie in `src/lib/trapez-geometrie.ts` – beide mit Tests.

import { describe, expect, it } from "vitest";
import { berechneGeometrie } from "./trapez-geometrie";

const rahmen = { breite: 200, hoehe: 200, links: 10, rechts: 10, oben: 10, unten: 10 };

describe("Skizze folgt den eingegebenen Maßen", () => {
  it("Verhältnis der Seiten a : b entspricht der Eingabe (5,20 : 4,40)", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    const a = g.unten.x2 - g.unten.x1;
    const b = g.oben.x2 - g.oben.x1;
    expect(a / b).toBeCloseTo(5.2 / 4.4, 6);
  });
  it("Verhältnis Höhe : längste Seite entspricht der Eingabe (3,80 : 5,20)", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    const h = g.unten.y - g.oben.y;
    expect(h / (g.unten.x2 - g.unten.x1)).toBeCloseTo(3.8 / 5.2, 6);
  });
  it("ist b länger als a, ist die obere Kante breiter", () => {
    const g = berechneGeometrie({ a: 2, b: 4, h: 2 }, rahmen);
    expect(g.oben.x2 - g.oben.x1).toBeGreaterThan(g.unten.x2 - g.unten.x1);
  });
  it("bleibt innerhalb des Rahmens, auch bei Tippfehler 39,5", () => {
    const g = berechneGeometrie({ a: 39.5, b: 3.45, h: 3.1 }, rahmen);
    for (const [x, y] of g.punkte) {
      expect(x).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(x).toBeLessThanOrEqual(190 + 1e-9);
      expect(y).toBeGreaterThanOrEqual(10 - 1e-9);
      expect(y).toBeLessThanOrEqual(190 + 1e-9);
    }
  });
  it("h steht senkrecht zwischen den Linien von a und b (rechter Winkel am Fußpunkt)", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    expect(g.hilfslinien.unten.y).toBe(g.unten.y);
    expect(g.hilfslinien.oben.y).toBe(g.oben.y);
    expect(g.hilfslinien.unten.x2).toBe(g.hoehe.x);
    expect(g.hoehe.y1).toBe(g.oben.y);
    expect(g.hoehe.y2).toBe(g.unten.y);
    const [start, ecke, ende] = g.rechterWinkel;
    expect(start[1]).toBe(g.unten.y);
    expect(ende[0]).toBe(g.hoehe.x);
    expect(ecke[0]).toBe(start[0]);
    expect(ecke[1]).toBe(ende[1]);
  });
  it("Rechteck (b = a): Hilfslinien beginnen an den Ecken", () => {
    const g = berechneGeometrie({ a: 5, b: 5, h: 3 }, rahmen);
    expect(g.hilfslinien.oben.x1).toBeCloseTo(g.unten.x2, 9);
  });
  it("ohne vollständige Maße gilt die Form nicht als exakt", () => {
    expect(berechneGeometrie({ a: 5, b: null, h: null }, rahmen).exakt).toBe(false);
  });
});

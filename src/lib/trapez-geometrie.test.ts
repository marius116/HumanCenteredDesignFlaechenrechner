import { describe, expect, it } from "vitest";
import { berechneGeometrie, type Geometrie } from "./trapez-geometrie";

const rahmen = { breite: 200, hoehe: 200, links: 10, rechts: 10, oben: 10, unten: 10 };

/** Die Höhe muss beide parallelen Seiten treffen, also innerhalb beider x-Bereiche liegen. */
function hoeheLiegtInnen(g: Geometrie) {
  const links = Math.max(g.unten.x1, g.oben.x1);
  const rechts = Math.min(g.unten.x2, g.oben.x2);
  return g.hoehe.x >= links - 1e-9 && g.hoehe.x <= rechts + 1e-9;
}

describe("Skizze folgt den eingegebenen Maßen", () => {
  it("Verhältnis der Seiten a : c entspricht der Eingabe (5,20 : 4,40)", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    const a = g.unten.x2 - g.unten.x1;
    const c = g.oben.x2 - g.oben.x1;
    expect(a / c).toBeCloseTo(5.2 / 4.4, 6);
  });
  it("Verhältnis Höhe : längste Seite entspricht der Eingabe (3,80 : 5,20)", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    const h = g.unten.y - g.oben.y;
    expect(h / (g.unten.x2 - g.unten.x1)).toBeCloseTo(3.8 / 5.2, 6);
  });
  it("ist c länger als a, ist die obere Kante breiter", () => {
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
  it("ohne vollständige Maße gilt die Form nicht als exakt", () => {
    expect(berechneGeometrie({ a: 5, b: null, h: null }, rahmen).exakt).toBe(false);
  });
});

describe("Höhe h mit rechtem Winkel", () => {
  it("h ist eine senkrechte Strecke von Seite c bis Seite a", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    expect(g.hoehe.y1).toBe(g.oben.y);
    expect(g.hoehe.y2).toBe(g.unten.y);
  });
  it("h liegt innerhalb des Trapezes – auch wenn c länger als a ist oder fast spitz zuläuft", () => {
    expect(hoeheLiegtInnen(berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen))).toBe(true);
    expect(hoeheLiegtInnen(berechneGeometrie({ a: 2, b: 4, h: 2 }, rahmen))).toBe(true);
    expect(hoeheLiegtInnen(berechneGeometrie({ a: 6, b: 0.1, h: 3 }, rahmen))).toBe(true);
    expect(hoeheLiegtInnen(berechneGeometrie({ a: 5, b: 5, h: 3 }, rahmen))).toBe(true);
  });
  it("der Winkelbogen sitzt am Fußpunkt der Höhe auf Seite a, der Punkt liegt darin", () => {
    const g = berechneGeometrie({ a: 5.2, b: 4.4, h: 3.8 }, rahmen);
    const w = g.rechterWinkel;
    expect(w.cx).toBe(g.hoehe.x);
    expect(w.cy).toBe(g.unten.y);
    expect(w.r).toBeGreaterThan(0);
    const [px, py] = w.punkt;
    expect(px).toBeGreaterThan(w.cx);
    expect(py).toBeLessThan(w.cy);
    expect(Math.hypot(px - w.cx, py - w.cy)).toBeLessThan(w.r);
  });
  it("bei sehr flachen Formen wird der Bogen kleiner als die halbe Höhe", () => {
    const g = berechneGeometrie({ a: 10, b: 9, h: 0.3 }, rahmen);
    expect(g.rechterWinkel.r).toBeLessThan((g.unten.y - g.oben.y) / 2);
  });
});

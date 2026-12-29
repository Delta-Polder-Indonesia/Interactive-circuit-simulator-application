import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

function diagonalArrowLocal(ctx: CanvasRenderingContext2D, color: string): void {
  line(ctx, [[-18, 13], [16, -11]], color);
  line(ctx, [[8, -12], [17, -11], [16, -2]], color);
}

export const variableCapacitor: ComponentDefinition<"variableCapacitor"> = {
  type: "variableCapacitor",
  name: "Kapasitor Variabel",
  category: "Kapasitor",
  prefix: "CV",
  description: "Kapasitor yang kapasitansinya dapat diatur",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { capacitance: 100e-6, voltageRating: 50 },
  defaultRotation: 0,
  fields: [
    { key: "capacitance", label: "Kapasitansi", unit: "µF", min: 1e-9, max: 1e-2, scale: "log", unitFactor: 1e-6 },
    { key: "voltageRating", label: "Rating tegangan maksimum", unit: "V", min: 1, max: 1000, scale: "log" },
  ],
  summary: (p) => formatSI(p.capacitance, "F"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 5);
    line(ctx, [[-5, -14], [-5, 14]], style.leadA);
    line(ctx, [[5, -14], [5, 14]], style.leadB);
    diagonalArrowLocal(ctx, style.ink);
  },
};

export const variableInductor: ComponentDefinition<"variableInductor"> = {
  type: "variableInductor",
  name: "Induktor Variabel",
  category: "Induktor",
  prefix: "LV",
  description: "Induktor yang induktansinya dapat diatur",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { inductance: 10 },
  defaultRotation: 0,
  fields: [{ key: "inductance", label: "Induktansi", unit: "H", min: 1e-3, max: 1000, scale: "log" }],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 24);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) ctx.arc(-18 + i * 12, 0, 6, Math.PI, 0);
    ctx.stroke();
    diagonalArrowLocal(ctx, style.ink);
  },
};

export const crystal: ComponentDefinition<"crystal"> = {
  type: "crystal",
  name: "Kristal",
  category: "Kristal",
  prefix: "X",
  description: "Resonator presisi: seri RLC dengan f = 1/(2π√(LC))",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { frequency: 1000, capacitance: 20e-12, resistance: 10 },
  defaultRotation: 0,
  fields: [
    { key: "frequency", label: "Frekuensi resonansi", unit: "Hz", min: 1, max: 1e7, scale: "log" },
    { key: "capacitance", label: "Kapasitansi ekuivalen", unit: "F", min: 1e-12, max: 1e-6, scale: "log" },
    { key: "resistance", label: "Resistansi seri (ESR)", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  ],
  summary: (p) => formatSI(p.frequency, "Hz"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 14);
    ctx.beginPath();
    ctx.rect(-5, -10, 10, 20);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-11, -14], [-11, 14]], style.ink);
    line(ctx, [[11, -14], [11, 14]], style.ink);
  },
};

export const transformer: ComponentDefinition<"transformer"> = {
  type: "transformer",
  name: "Transformator",
  category: "Transformator",
  prefix: "T",
  description: "Vs = n × Vp dan Ip = −n × Is dengan n = Ns/Np. Jumlah lilitan primer/sekunder dan resistansi lilitannya dapat diatur (resistansi 0 Ω = ideal).",
  pins: [
    { id: "p1", name: "Primer 1", offset: { x: -2, y: -1 } },
    { id: "p2", name: "Primer 2", offset: { x: -2, y: 1 } },
    { id: "s1", name: "Sekunder 1", offset: { x: 2, y: -1 } },
    { id: "s2", name: "Sekunder 2", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { turnsRatio: 0.5, primaryTurns: 100, secondaryTurns: 50, primaryResistance: 0, secondaryResistance: 0 },
  defaultRotation: 0,
  fields: [
    { key: "primaryTurns", label: "Jumlah lilitan primer (Np)", unit: "", min: 1, max: 10000, scale: "log" },
    { key: "secondaryTurns", label: "Jumlah lilitan sekunder (Ns)", unit: "", min: 1, max: 10000, scale: "log" },
    { key: "turnsRatio", label: "Rasio lilitan (Ns/Np)", unit: "×", min: 0.01, max: 100, scale: "log" },
    { key: "primaryResistance", label: "Resistansi lilitan primer", unit: "Ω", min: 0, max: 1000, scale: "linear" },
    { key: "secondaryResistance", label: "Resistansi lilitan sekunder", unit: "Ω", min: 0, max: 1000, scale: "linear" },
  ],
  summary: (p) => `n ${formatSI(p.turnsRatio, "×")}`,
  draw: (ctx, _props, style) => {
    line(ctx, [[-40, -20], [-15, -20]], style.leadA);
    line(ctx, [[-40, 20], [-15, 20]], style.leadA);
    line(ctx, [[15, -20], [40, -20]], style.leadB);
    line(ctx, [[15, 20], [40, 20]], style.leadB);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.arc(-15, -15 + i * 10, 5, -Math.PI / 2, Math.PI / 2);
      ctx.arc(15, -15 + i * 10, 5, Math.PI / 2, Math.PI * 1.5);
    }
    ctx.stroke();
    line(ctx, [[-4, -24], [-4, 24]], style.ink);
    line(ctx, [[4, -24], [4, 24]], style.ink);
  },
};

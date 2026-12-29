import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

export const capacitor: ComponentDefinition<"capacitor"> = {
  type: "capacitor",
  name: "Kapasitor",
  category: "Kapasitor",
  prefix: "C",
  description: "Menyimpan muatan: I = C x dV/dt",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { capacitance: 1000e-6, initialVoltage: 0 },
  defaultRotation: 0,
  fields: [
    { key: "capacitance", label: "Kapasitansi", unit: "F", min: 1e-9, max: 1e-2, scale: "log" },
    { key: "initialVoltage", label: "Tegangan awal (berlaku saat Reset)", unit: "V", min: -24, max: 24, scale: "linear" },
  ],
  summary: (p) => formatSI(p.capacitance, "F"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 5);
    line(ctx, [[-5, -14], [-5, 14]], style.leadA);
    line(ctx, [[5, -14], [5, 14]], style.leadB);
  },
};

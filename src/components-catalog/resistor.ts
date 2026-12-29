import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

export const resistor: ComponentDefinition<"resistor"> = {
  type: "resistor",
  name: "Resistor",
  category: "Resistor & Potensiometer",
  prefix: "R",
  description: "Menghambat arus sesuai hukum Ohm: V = I x R",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 1000 },
  defaultRotation: 0,
  fields: [{ key: "resistance", label: "Resistansi", unit: "Ω", min: 1, max: 1e6, scale: "log" }],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 24);
    line(ctx, [[-24, 0], [-20, -8], [-12, 8], [-4, -8], [4, 8], [12, -8], [20, 8], [24, 0]], style.ink);
  },
};

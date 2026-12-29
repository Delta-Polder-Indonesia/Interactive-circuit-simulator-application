import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

export const diode: ComponentDefinition<"diode"> = {
  type: "diode",
  name: "Dioda",
  category: "Aktif & Semikonduktor",
  prefix: "D",
  description: "Meneruskan arus hanya dari anoda ke katoda",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda", "a", "k"),
  defaultProps: { forwardVoltage: 0.7, onResistance: 1 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 100, scale: "log" },
  ],
  summary: (p) => `Vf ${formatSI(p.forwardVoltage, "V")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 10);
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[10, -12], [10, 12]], style.ink);
  },
};

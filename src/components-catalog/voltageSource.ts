import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

export const voltageSource: ComponentDefinition<"voltageSource"> = {
  type: "voltageSource",
  name: "Sumber DC",
  category: "Sumber Tegangan & Arus",
  prefix: "V",
  description: "Sumber tegangan DC ideal",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { voltage: 9 },
  defaultRotation: 90,
  fields: [{ key: "voltage", label: "Tegangan", unit: "V", min: -24, max: 24, scale: "linear" }],
  summary: (p) => formatSI(p.voltage, "V"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 17);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, [[-11, 0], [-5, 0]], style.ink);
    line(ctx, [[-8, -3], [-8, 3]], style.ink);
    line(ctx, [[8, -3], [8, 3]], style.ink);
  },
};

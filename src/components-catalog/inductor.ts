import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads } from "./symbolUtils";

export const inductor: ComponentDefinition<"inductor"> = {
  type: "inductor",
  name: "Induktor",
  category: "Induktor",
  prefix: "L",
  description: "Menahan perubahan arus: V = L x dI/dt",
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
  },
};

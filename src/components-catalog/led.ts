import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

/** Warna emisi LED (datar, tanpa efek pendar). */
const LED_COLOR = "220, 38, 38";

export const led: ComponentDefinition<"led"> = {
  type: "led",
  name: "LED",
  category: "Aktif & Semikonduktor",
  prefix: "LED",
  description: "Menyala bila dibias maju melebihi tegangan maju",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda", "a", "k"),
  defaultProps: { forwardVoltage: 2, onResistance: 10, maxCurrent: 0.02 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 1, max: 4, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 1, max: 100, scale: "log" },
    { key: "maxCurrent", label: "Batas arus aman", unit: "A", min: 0.001, max: 0.1, scale: "log" },
  ],
  summary: (p) => `Vf ${formatSI(p.forwardVoltage, "V")}`,
  draw: (ctx, props, style, reading) => {
    leads(ctx, style, 10);
    const level = reading ? Math.min(1, Math.max(0, reading.current / props.maxCurrent)) : 0;
    const lit = level > 0.005;
    ctx.beginPath();
    ctx.moveTo(-10, -12);
    ctx.lineTo(10, 0);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    if (lit) {
      ctx.fillStyle = `rgba(${LED_COLOR}, ${0.25 + 0.75 * Math.sqrt(level)})`;
      ctx.fill();
    }
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[10, -12], [10, 12]], style.ink);
    const ray = lit ? `rgb(${LED_COLOR})` : style.ink;
    const length = lit ? 6 + 10 * Math.sqrt(level) : 6;
    for (const x of [-4, 5]) {
      const tipX = x + length * 0.7;
      const tipY = -13 - length * 0.7;
      line(ctx, [[x, -13], [tipX, tipY]], ray);
      line(ctx, [[tipX - 4, tipY], [tipX, tipY], [tipX, tipY + 4]], ray);
    }
  },
};

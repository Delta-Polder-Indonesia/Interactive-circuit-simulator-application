import type { ComponentDefinition, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { leads, line } from "./symbolUtils";

function diodeShape(ctx: CanvasRenderingContext2D, style: SymbolStyle, zener = false): void {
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
  if (zener) {
    line(ctx, [[10, -12], [10, 12]], style.ink);
    line(ctx, [[10, -12], [4, -12]], style.ink);
    line(ctx, [[10, 12], [4, 12]], style.ink);
  } else {
    line(ctx, [[10, -12], [10, 12]], style.ink);
    line(ctx, [[10, -12], [15, -8]], style.ink);
    line(ctx, [[10, 12], [15, 8]], style.ink);
  }
}

export const schottkyDiode: ComponentDefinition<"schottkyDiode"> = {
  type: "schottkyDiode",
  name: "Dioda Schottky",
  category: "Dioda & LED",
  prefix: "D",
  description: "Dioda penghalang Schottky dengan tegangan maju rendah; model piecewise-linear edukatif.",
  pins: [
    { id: "a", name: "Anoda", offset: { x: -2, y: 0 } },
    { id: "k", name: "Katoda", offset: { x: 2, y: 0 } },
  ],
  defaultProps: { forwardVoltage: 0.3, onResistance: 0.5, maxCurrent: 2 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju (Vf)", unit: "V", min: 0.1, max: 0.8, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.01, max: 100, scale: "log" },
    { key: "maxCurrent", label: "Arus maksimum", unit: "A", min: 0.01, max: 100, scale: "log" },
  ],
  summary: (p) => `Vf ${formatSI(p.forwardVoltage, "V")} · ${formatSI(p.maxCurrent, "A")}`,
  draw: (ctx, _props, style) => diodeShape(ctx, style),
};

export const tvsDiode: ComponentDefinition<"tvsDiode"> = {
  type: "tvsDiode",
  name: "Dioda TVS",
  category: "Dioda & LED",
  prefix: "D",
  description: "Transient Voltage Suppressor satu arah; membatasi tegangan balik melalui model breakdown Zener sederhana.",
  pins: [
    { id: "a", name: "Anoda", offset: { x: -2, y: 0 } },
    { id: "k", name: "Katoda", offset: { x: 2, y: 0 } },
  ],
  defaultProps: { forwardVoltage: 0.7, onResistance: 0.5, breakdownVoltage: 12 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju (Vf)", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat konduksi", unit: "Ω", min: 0.01, max: 100, scale: "log" },
    { key: "breakdownVoltage", label: "Tegangan breakdown (Vbr)", unit: "V", min: 1, max: 200, scale: "linear" },
  ],
  summary: (p) => `Vbr ${formatSI(p.breakdownVoltage, "V")}`,
  draw: (ctx, _props, style) => diodeShape(ctx, style, true),
};

export const vccs: ComponentDefinition<"vccs"> = {
  type: "vccs",
  name: "Sumber Arus Terkendali Tegangan (VCCS)",
  category: "Sumber Tegangan & Arus",
  prefix: "G",
  description: "Sumber arus ideal empat terminal: I(out+→out−) = gm × V(ctrl+−ctrl−).",
  pins: [
    { id: "outP", name: "Output +", offset: { x: 2, y: 0 } },
    { id: "outN", name: "Output −", offset: { x: -2, y: 0 } },
    { id: "ctrlP", name: "Kontrol +", offset: { x: 0, y: -2 } },
    { id: "ctrlN", name: "Kontrol −", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { transconductance: 0.001 },
  defaultRotation: 0,
  fields: [
    { key: "transconductance", label: "Transkonduktansi (gm)", unit: "S", min: 1e-9, max: 1e3, scale: "log" },
  ],
  summary: (p) => formatSI(p.transconductance, "S"),
  draw: (ctx, _props, style, reading) => {
    line(ctx, [[0, -40], [0, -18]], style.leadA);
    line(ctx, [[0, 18], [0, 40]], style.leadB);
    line(ctx, [[-40, 0], [-18, 0]], style.leadB);
    line(ctx, [[18, 0], [40, 0]], style.leadA);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    const active = Math.abs(reading?.current ?? 0) > 1e-8;
    const color = active ? "#2563eb" : style.ink;
    line(ctx, [[9, 0], [-9, 0]], color);
    line(ctx, [[-9, 0], [-3, -5]], color);
    line(ctx, [[-9, 0], [-3, 5]], color);
    line(ctx, [[-5, -25], [5, -25]], style.ink);
    line(ctx, [[0, -30], [0, -20]], style.ink);
    line(ctx, [[-5, 25], [5, 25]], style.ink);
  },
};

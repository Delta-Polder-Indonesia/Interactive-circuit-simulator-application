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

function fieldEffectDraw(pChannel: boolean, insulatedGate: boolean) {
  return (ctx: CanvasRenderingContext2D, _props: unknown, style: SymbolStyle) => {
    line(ctx, [[-40, 0], [insulatedGate ? -12 : -4, 0]], style.leadA);
    if (insulatedGate) line(ctx, [[-12, -12], [-12, 12]], style.ink);
    line(ctx, [[-4, -13], [-4, 13]], style.ink);
    line(ctx, [[-4, -10], [6, -16], [40, -20]], style.ink);
    line(ctx, [[-4, 10], [6, 16], [40, 20]], style.ink);
    if (!insulatedGate) {
      if (pChannel) {
        // JFET-P: panah keluar dari kanal (ujung panah mengarah ke kiri).
        line(ctx, [[-5, 0], [-18, 0]], style.ink);
        line(ctx, [[-18, 0], [-13, -4]], style.ink);
        line(ctx, [[-18, 0], [-13, 4]], style.ink);
      } else {
        // JFET-N: panah masuk ke kanal (ujung panah mengarah ke kanan).
        line(ctx, [[-18, 0], [-5, 0]], style.ink);
        line(ctx, [[-5, 0], [-10, -4]], style.ink);
        line(ctx, [[-5, 0], [-10, 4]], style.ink);
      }
    }
    if (insulatedGate) {
      line(ctx, [[-12, -8], [-4, -8]], style.ink);
      line(ctx, [[-12, 0], [-4, 0]], style.ink);
      line(ctx, [[-12, 8], [-4, 8]], style.ink);
    }
  };
}

const transistorPins = [
  { id: "g", name: "Gate", offset: { x: -2, y: 0 } },
  { id: "d", name: "Drain", offset: { x: 2, y: -1 } },
  { id: "s", name: "Source", offset: { x: 2, y: 1 } },
] as const;

export const jfetN: ComponentDefinition<"jfetN"> = {
  type: "jfetN",
  name: "JFET Kanal-N",
  category: "Transistor & MOSFET",
  prefix: "Q",
  description: "JFET kanal-N normally-on; kanal diputus saat VGS lebih negatif dari tegangan pinch-off. Model saklar ideal, tanpa kurva transfer.",
  pins: transistorPins,
  defaultProps: { pinchOffVoltage: 2.5, onResistance: 25 },
  defaultRotation: 0,
  fields: [
    { key: "pinchOffVoltage", label: "Tegangan pinch-off (|Vp|)", unit: "V", min: 0.1, max: 20, scale: "linear" },
    { key: "onResistance", label: "Resistansi kanal saat aktif", unit: "Ω", min: 0.1, max: 1e5, scale: "log" },
  ],
  summary: (p) => `Vp −${formatSI(p.pinchOffVoltage, "V")}`,
  draw: fieldEffectDraw(false, false),
};

export const jfetP: ComponentDefinition<"jfetP"> = {
  type: "jfetP",
  name: "JFET Kanal-P",
  category: "Transistor & MOSFET",
  prefix: "Q",
  description: "JFET kanal-P normally-on; kanal diputus saat VGS lebih positif dari tegangan pinch-off. Model saklar ideal, tanpa kurva transfer.",
  pins: transistorPins,
  defaultProps: { pinchOffVoltage: 2.5, onResistance: 25 },
  defaultRotation: 0,
  fields: [
    { key: "pinchOffVoltage", label: "Tegangan pinch-off (|Vp|)", unit: "V", min: 0.1, max: 20, scale: "linear" },
    { key: "onResistance", label: "Resistansi kanal saat aktif", unit: "Ω", min: 0.1, max: 1e5, scale: "log" },
  ],
  summary: (p) => `Vp +${formatSI(p.pinchOffVoltage, "V")}`,
  draw: fieldEffectDraw(true, false),
};

export const igbtN: ComponentDefinition<"igbtN"> = {
  type: "igbtN",
  name: "IGBT Kanal-N",
  category: "Transistor & MOSFET",
  prefix: "Q",
  description: "IGBT kanal-N tiga terminal; model saklar ideal resistif simetris yang dikendalikan VGE, tanpa diode antiparalel dan tail current.",
  pins: [
    { id: "g", name: "Gate", offset: { x: -2, y: 0 } },
    { id: "c", name: "Collector", offset: { x: 2, y: -1 } },
    { id: "e", name: "Emitter", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { thresholdVoltage: 5, onResistance: 0.1 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Tegangan ambang VGE", unit: "V", min: 1, max: 15, scale: "linear" },
    { key: "onResistance", label: "Resistansi C-E saat aktif", unit: "Ω", min: 0.001, max: 100, scale: "log" },
  ],
  summary: (p) => `VGE ${formatSI(p.thresholdVoltage, "V")}`,
  draw: fieldEffectDraw(false, true),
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

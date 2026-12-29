import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, circleBody, leads, line, symbolText } from "./symbolUtils";

function sinePath(ctx: CanvasRenderingContext2D, halfWidth: number, amp: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (let x = -halfWidth; x <= halfWidth; x += 2) {
    const y = amp * Math.sin(((x + halfWidth) / (2 * halfWidth)) * Math.PI * 2);
    if (x === -halfWidth) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

const WAVEFORM_OPTIONS = [
  { value: "sine", label: "Sinus" },
  { value: "square", label: "Kotak" },
  { value: "triangle", label: "Segitiga" },
] as const;

export const acVoltageSource: ComponentDefinition<"acVoltageSource"> = {
  type: "acVoltageSource",
  name: "Sumber AC",
  category: "Sumber Tegangan & Arus",
  prefix: "V",
  description: "Sumber tegangan AC sinus/kotak/segitiga terhadap waktu",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { amplitude: 5, frequency: 1, offset: 0, waveform: "sine" },
  defaultRotation: 90,
  fields: [
    { key: "amplitude", label: "Amplitudo (puncak)", unit: "V", min: 0.1, max: 50, scale: "log" },
    { key: "frequency", label: "Frekuensi", unit: "Hz", min: 0.01, max: 10000, scale: "log" },
    { key: "offset", label: "Offset DC", unit: "V", min: -24, max: 24, scale: "linear" },
    { key: "waveform", label: "Bentuk gelombang", unit: "", min: 0, max: 2, scale: "linear", kind: "select", options: WAVEFORM_OPTIONS },
  ],
  summary: (p) => `${formatSI(p.amplitude, "V")} ${formatSI(p.frequency, "Hz")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 17);
    circleBody(ctx, style, 17);
    sinePath(ctx, 11, 6, style.ink);
  },
};

export const battery: ComponentDefinition<"battery"> = {
  type: "battery",
  name: "Baterai",
  prefix: "BT",
  category: "Baterai & Sel Surya",
  description: "Sumber DC dengan resistansi internal (tegangan turun saat berbeban)",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { voltage: 9, internalResistance: 1 },
  defaultRotation: 90,
  fields: [
    { key: "voltage", label: "Tegangan nominal", unit: "V", min: -24, max: 24, scale: "linear" },
    { key: "internalResistance", label: "Resistansi internal", unit: "Ω", min: 0.01, max: 100, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.voltage, "V")} / ${formatSI(p.internalResistance, "Ω")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 14);
    // Pasangan pelat panjang/pendek (sel baterai).
    line(ctx, [[-14, -13], [-14, 13]], style.ink);
    line(ctx, [[-8, -6], [-8, 6]], style.ink);
    line(ctx, [[-2, -13], [-2, 13]], style.ink);
    line(ctx, [[4, -6], [4, 6]], style.ink);
    symbolText(ctx, "+", -11, -17, 12, style.ink);
  },
};

function currentArrow(ctx: CanvasRenderingContext2D, color: string): void {
  line(ctx, [[-11, 0], [9, 0]], color);
  line(ctx, [[3, -5], [10, 0], [3, 5]], color);
}

export const dcCurrentSource: ComponentDefinition<"dcCurrentSource"> = {
  type: "dcCurrentSource",
  name: "Sumber Arus DC",
  category: "Sumber Tegangan & Arus",
  prefix: "I",
  description: "Memaksa arus DC tetap mengalir dari A ke B",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { current: 0.01 },
  defaultRotation: 0,
  fields: [{ key: "current", label: "Arus", unit: "A", min: -1, max: 1, scale: "linear" }],
  summary: (p) => formatSI(p.current, "A"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 17);
    circleBody(ctx, style, 17);
    currentArrow(ctx, style.ink);
  },
};

export const acCurrentSource: ComponentDefinition<"acCurrentSource"> = {
  type: "acCurrentSource",
  name: "Sumber Arus AC",
  category: "Sumber Tegangan & Arus",
  prefix: "I",
  description: "Memaksa arus bolak-balik (sinus/kotak/segitiga) mengalir dari A ke B",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { amplitude: 0.01, frequency: 1, offset: 0, waveform: "sine" },
  defaultRotation: 0,
  fields: [
    { key: "amplitude", label: "Amplitudo (puncak)", unit: "A", min: 0.0001, max: 10, scale: "log" },
    { key: "frequency", label: "Frekuensi", unit: "Hz", min: 0.01, max: 10000, scale: "log" },
    { key: "offset", label: "Offset DC", unit: "A", min: -1, max: 1, scale: "linear" },
    { key: "waveform", label: "Bentuk gelombang", unit: "", min: 0, max: 2, scale: "linear", kind: "select", options: WAVEFORM_OPTIONS },
  ],
  summary: (p) => `${formatSI(p.amplitude, "A")} ${formatSI(p.frequency, "Hz")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 17);
    circleBody(ctx, style, 17);
    sinePath(ctx, 11, 6, style.ink);
  },
};

export const solarCell: ComponentDefinition<"solarCell"> = {
  type: "solarCell",
  name: "Sel Surya",
  category: "Baterai & Sel Surya",
  prefix: "PV",
  description: "Mengubah cahaya menjadi listrik; tegangan naik mengikuti tingkat cahaya",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { lightLevel: 100, openCircuitVoltage: 6, seriesResistance: 10 },
  defaultRotation: 90,
  fields: [
    { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
    { key: "openCircuitVoltage", label: "Tegangan rangkaian terbuka (100%)", unit: "V", min: 0.1, max: 50, scale: "log" },
    { key: "seriesResistance", label: "Resistansi seri", unit: "Ω", min: 0.1, max: 10000, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.openCircuitVoltage, "V")} · ${p.lightLevel}%`,
  draw: (ctx, props, style) => {
    leads(ctx, style, 16);
    ctx.beginPath();
    ctx.rect(-16, -11, 32, 22);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-6, -11], [-6, 11]], style.ink);
    line(ctx, [[4, -11], [4, 11]], style.ink);
    symbolText(ctx, "+", -11, 0, 13, style.ink);
    const ray = props.lightLevel > 0 ? "#ca8a04" : style.ink;
    for (const x of [-10, 0, 10]) {
      line(ctx, [[x + 8, -24], [x + 2, -14]], ray);
      line(ctx, [[x + 2, -14], [x - 1, -17]], ray);
      line(ctx, [[x + 2, -14], [x + 5, -17]], ray);
    }
  },
};

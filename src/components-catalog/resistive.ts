import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, circleBody, leads, line, symbolText } from "./symbolUtils";

function zigzag(ctx: CanvasRenderingContext2D, half: number, amp: number, color: string): void {
  line(
    ctx,
    [
      [-half, 0],
      [-half + 4, -amp],
      [-half + 12, amp],
      [-half + 20, -amp],
      [-half + 28, amp],
      [-half + 36, -amp],
      [half, 0],
    ],
    color,
  );
}

function diagonalArrow(ctx: CanvasRenderingContext2D, color: string): void {
  line(ctx, [[-18, 13], [16, -11]], color);
  line(ctx, [[8, -12], [17, -11], [16, -2]], color);
}

export const variableResistor: ComponentDefinition<"variableResistor"> = {
  type: "variableResistor",
  name: "Resistor Variabel",
  category: "Resistor & Potensiometer",
  prefix: "RV",
  description: "Resistor yang nilainya dapat diatur (rheostat dua terminal)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 1000 },
  defaultRotation: 0,
  fields: [{ key: "resistance", label: "Resistansi", unit: "Ω", min: 1, max: 1e6, scale: "log" }],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 24);
    zigzag(ctx, 24, 8, style.ink);
    diagonalArrow(ctx, style.ink);
  },
};

export const potentiometer: ComponentDefinition<"potentiometer"> = {
  type: "potentiometer",
  name: "Potensiometer",
  category: "Resistor & Potensiometer",
  prefix: "POT",
  description: "Resistor variabel 3 terminal; wiper membagi resistansi total (A-W-B)",
  pins: [
    { id: "a", name: "A", offset: { x: -2, y: 0 } },
    { id: "w", name: "Wiper", offset: { x: 0, y: -2 } },
    { id: "b", name: "B", offset: { x: 2, y: 0 } },
  ],
  defaultProps: { totalResistance: 10000, position: 50 },
  defaultRotation: 0,
  fields: [
    { key: "totalResistance", label: "Resistansi total", unit: "Ω", min: 10, max: 1e6, scale: "log" },
    { key: "position", label: "Posisi wiper dari A", unit: "%", min: 0, max: 100, scale: "linear" },
  ],
  summary: (p) => `${formatSI(p.totalResistance, "Ω")} · ${p.position}%`,
  draw: (ctx, _props, style) => {
    line(ctx, [[-40, 0], [-24, 0]], style.leadA);
    line(ctx, [[24, 0], [40, 0]], style.leadB);
    zigzag(ctx, 24, 8, style.ink);
    // Wiper: kaki dari atas dengan panah menyentuh badan resistor.
    line(ctx, [[0, -40], [0, -9]], style.ink);
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(6, -10);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = style.ink;
    ctx.fill();
  },
};

export const ldr: ComponentDefinition<"ldr"> = {
  type: "ldr",
  name: "LDR (Fotoresistor)",
  category: "Sensor",
  prefix: "LDR",
  description: "Resistansi turun saat cahaya naik (dari nilai gelap ke nilai terang)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { darkResistance: 100000, illuminatedResistance: 1000, lightLevel: 50 },
  defaultRotation: 0,
  fields: [
    { key: "darkResistance", label: "Resistansi gelap", unit: "Ω", min: 100, max: 1e7, scale: "log" },
    { key: "illuminatedResistance", label: "Resistansi terang (100%)", unit: "Ω", min: 10, max: 1e6, scale: "log" },
    { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
  ],
  summary: (p) => `${formatSI(p.darkResistance, "Ω")} → ${formatSI(p.illuminatedResistance, "Ω")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 20);
    ctx.beginPath();
    ctx.rect(-20, -12, 40, 24);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    zigzag(ctx, 16, 6, style.ink);
    for (const x of [-6, 6]) {
      line(ctx, [[x - 5, -24], [x + 2, -16]], style.ink);
      line(ctx, [[x + 2, -16], [x - 2, -17]], style.ink);
      line(ctx, [[x + 2, -16], [x + 1, -20]], style.ink);
    }
  },
};

export const thermistor: ComponentDefinition<"thermistor"> = {
  type: "thermistor",
  name: "Termistor NTC",
  category: "Sensor",
  prefix: "TH",
  description: "Resistansi turun saat suhu naik: R = R25 · exp(β·(1/T − 1/298,15))",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistanceAt25: 10000, temperature: 25, beta: 3950 },
  defaultRotation: 0,
  fields: [
    { key: "resistanceAt25", label: "Resistansi pada 25 °C", unit: "Ω", min: 10, max: 1e6, scale: "log" },
    { key: "temperature", label: "Suhu", unit: "°C", min: -40, max: 150, scale: "linear" },
    { key: "beta", label: "Koefisien β", unit: "K", min: 1000, max: 5000, scale: "linear" },
  ],
  summary: (p) => `${formatSI(p.resistanceAt25, "Ω")} · β${formatSI(p.beta, "K")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 20);
    zigzag(ctx, 20, 8, style.ink);
    line(ctx, [[-22, -13], [22, 13]], style.ink);
  },
};

export const fuse: ComponentDefinition<"fuse"> = {
  type: "fuse",
  name: "Sekering",
  category: "Relai & Sekering",
  prefix: "F",
  description: "Putus otomatis bila arus melebihi rating; tekan Reset untuk mengganti",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { rating: 0.5, resistance: 0.1 },
  defaultRotation: 0,
  fields: [
    { key: "rating", label: "Rating arus putus", unit: "A", min: 0.001, max: 10, scale: "log" },
    { key: "resistance", label: "Resistansi (sebelum putus)", unit: "Ω", min: 0.01, max: 10, scale: "log" },
  ],
  summary: (p) => formatSI(p.rating, "A"),
  draw: (ctx, _props, style, reading) => {
    leads(ctx, style, 18);
    ctx.beginPath();
    ctx.rect(-18, -6, 36, 12);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    if (reading?.blown) {
      line(ctx, [[-12, 0], [-4, -3]], "#dc2626");
      line(ctx, [[4, 3], [12, 0]], "#dc2626");
      line(ctx, [[-3, -5], [3, 5]], "#dc2626");
    } else {
      line(ctx, [[-12, 0], [-4, -3], [0, 3], [4, -3], [12, 0]], style.ink);
    }
  },
};

export const ammeter: ComponentDefinition<"ammeter"> = {
  type: "ammeter",
  name: "Amperemeter",
  category: "Meter & Pengukur",
  prefix: "A",
  description: "Mengukur arus yang melewatinya (dipasang seri, resistansi sangat kecil)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 0.01 },
  defaultRotation: 0,
  fields: [{ key: "resistance", label: "Resistansi internal", unit: "Ω", min: 0.001, max: 10, scale: "log" }],
  summary: (p) => `R ${formatSI(p.resistance, "Ω")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 16);
    circleBody(ctx, style, 16);
    symbolText(ctx, "A", 0, 1, 20, style.ink);
  },
};

export const voltmeter: ComponentDefinition<"voltmeter"> = {
  type: "voltmeter",
  name: "Voltmeter",
  category: "Meter & Pengukur",
  prefix: "VM",
  description: "Mengukur tegangan antar kedua terminal (dipasang paralel, resistansi besar)",
  pins: TWO_PIN_HORIZONTAL("+", "-"),
  defaultProps: { internalResistance: 1e6 },
  defaultRotation: 0,
  fields: [
    { key: "internalResistance", label: "Resistansi internal", unit: "Ω", min: 1e3, max: 1e9, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.internalResistance, "Ω")}`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 16);
    circleBody(ctx, style, 16);
    symbolText(ctx, "V", 0, 1, 20, style.ink);
  },
};

export const lamp: ComponentDefinition<"lamp"> = {
  type: "lamp",
  name: "Lampu Pijar",
  category: "Lampu, Display & Beban",
  prefix: "LMP",
  description: "Beban resistif yang bercahaya makin terang mengikuti daya yang diserap",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 100 },
  defaultRotation: 0,
  fields: [{ key: "resistance", label: "Resistansi filamen", unit: "Ω", min: 1, max: 1e5, scale: "log" }],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style, reading) => {
    leads(ctx, style, 15);
    const power = reading ? Math.max(0, reading.power) : 0;
    const glow = Math.min(0.85, Math.sqrt(power) * 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    if (glow > 0) {
      ctx.fillStyle = `rgba(245, 197, 66, ${glow})`;
      ctx.fill();
    } else {
      ctx.fillStyle = style.paper;
      ctx.fill();
    }
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-9, -9], [9, 9]], style.ink);
    line(ctx, [[-9, 9], [9, -9]], style.ink);
  },
};

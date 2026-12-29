import type { ComponentDefinition, ComponentType, PinDefinition, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line, symbolText } from "./symbolUtils";

/**
 * Varian simbol pasif dari pustaka komponen elektro.
 * Setiap item pustaka menjadi tipe tersendiri (untuk belajar mengenali simbol),
 * dengan model listrik sesuai fungsinya lewat set keluarga di bawah.
 */
type DrawFn = (ctx: CanvasRenderingContext2D, style: SymbolStyle) => void;

const RES_FIELDS = [
  { key: "resistance", label: "Resistansi", unit: "Ω", min: 0.001, max: 1e6, scale: "log" },
] as const;
const POT_FIELDS = [
  { key: "totalResistance", label: "Resistansi total", unit: "Ω", min: 10, max: 1e6, scale: "log" },
  { key: "position", label: "Posisi wiper", unit: "%", min: 0, max: 100, scale: "linear" },
] as const;
const TAPCHAIN_FIELDS = [
  { key: "totalResistance", label: "Resistansi total", unit: "Ω", min: 10, max: 1e6, scale: "log" },
] as const;
const THERMISTOR_FIELDS = [
  { key: "resistanceAt25", label: "Resistansi pada 25°C", unit: "Ω", min: 1, max: 1e6, scale: "log" },
  { key: "temperature", label: "Suhu", unit: "°C", min: -50, max: 300, scale: "linear" },
  { key: "beta", label: "Beta (β)", unit: "K", min: 500, max: 10000, scale: "linear" },
] as const;
const CAP_FIELDS = [
  { key: "capacitance", label: "Kapasitansi", unit: "µF", min: 1e-9, max: 1e-2, scale: "log", unitFactor: 1e-6 },
  { key: "voltageRating", label: "Rating tegangan maksimum", unit: "V", min: 1, max: 1000, scale: "log" },
  { key: "initialVoltage", label: "Tegangan awal (berlaku saat Reset)", unit: "V", min: -24, max: 24, scale: "linear" },
] as const;
const VARCAP_FIELDS = [
  { key: "capacitance", label: "Kapasitansi", unit: "µF", min: 1e-9, max: 1e-2, scale: "log", unitFactor: 1e-6 },
  { key: "voltageRating", label: "Rating tegangan maksimum", unit: "V", min: 1, max: 1000, scale: "log" },
] as const;
const IND_FIELDS = [
  { key: "inductance", label: "Induktansi", unit: "H", min: 1e-6, max: 1000, scale: "log" },
] as const;
const TRANS_FIELDS = [
  { key: "primaryTurns", label: "Jumlah lilitan primer (Np)", unit: "", min: 1, max: 10000, scale: "log" },
  { key: "secondaryTurns", label: "Jumlah lilitan sekunder (Ns)", unit: "", min: 1, max: 10000, scale: "log" },
  { key: "turnsRatio", label: "Rasio belitan (Ns/Np)", unit: "×", min: 0.01, max: 100, scale: "log" },
  { key: "primaryResistance", label: "Resistansi lilitan primer", unit: "Ω", min: 0, max: 1000, scale: "linear" },
  { key: "secondaryResistance", label: "Resistansi lilitan sekunder", unit: "Ω", min: 0, max: 1000, scale: "linear" },
] as const;
const RL_FIELDS = [
  { key: "resistance", label: "Resistansi", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "inductance", label: "Induktansi", unit: "H", min: 1e-6, max: 10, scale: "log" },
] as const;

function zigzag(ctx: CanvasRenderingContext2D, x0: number, x1: number, amp: number, peaks: number, color: string): void {
  const step = (x1 - x0) / peaks;
  const pts: Array<readonly [number, number]> = [[x0, 0]];
  for (let i = 0; i < peaks; i++) {
    pts.push([x0 + step * (i + 0.25), i % 2 === 0 ? -amp : amp]);
    pts.push([x0 + step * (i + 0.75), i % 2 === 0 ? -amp : amp]);
  }
  pts.push([x1, 0]);
  line(ctx, pts, color);
}

function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string): void {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const px = -uy, py = ux;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * 9 + px * 4, y - uy * 9 + py * 4);
  ctx.lineTo(x - ux * 9 - px * 4, y - uy * 9 - py * 4);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function diagArrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, knob = false): void {
  line(ctx, [[x0, y0], [x1, y1]], color);
  arrowHead(ctx, x1, y1, x1 - x0, y1 - y0, color);
  if (knob) {
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * 6, py = (dx / len) * 6;
    line(ctx, [[x1 - px, y1 - py], [x1 + px, y1 + py]], color);
  }
}

function boxBody(ctx: CanvasRenderingContext2D, style: SymbolStyle, w: number, h: number): void {
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}

function bumps(ctx: CanvasRenderingContext2D, y: number, x0: number, x1: number, count: number, r: number, color: string, down = false): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  const step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const cx = x0 + step * (i + 0.5);
    if (down) ctx.arc(cx, y, r, 0, Math.PI);
    else ctx.arc(cx, y, r, Math.PI, 0);
  }
  ctx.stroke();
}

function resistorVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string, defaultResistance: number, draw: DrawFn,
): ComponentDefinition<K> {
  return {
    type, name, category: "Resistor & Potensiometer", prefix, description,
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { resistance: defaultResistance },
    defaultRotation: 0,
    fields: [...RES_FIELDS],
    summary: (p: { resistance: number }) => formatSI(p.resistance, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

const POT3_PINS: readonly PinDefinition[] = [
  { id: "a", name: "Ujung A", offset: { x: -2, y: 0 } },
  { id: "b", name: "Ujung B", offset: { x: 2, y: 0 } },
  { id: "w", name: "Wiper", offset: { x: 0, y: 2 } },
];

function potentiometerVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string, draw: DrawFn,
): ComponentDefinition<K> {
  return {
    type, name, category: "Resistor & Potensiometer", prefix, description,
    pins: POT3_PINS,
    defaultProps: { totalResistance: 10000, position: 50 },
    defaultRotation: 0,
    fields: [...POT_FIELDS],
    summary: (p: { totalResistance: number }) => formatSI(p.totalResistance, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function capacitorVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string, draw: DrawFn, variable: boolean,
): ComponentDefinition<K> {
  return {
    type, name, category: "Kapasitor", prefix, description,
    pins: TWO_PIN_HORIZONTAL("+", "−"),
    defaultProps: variable
      ? { capacitance: 1000e-6, voltageRating: 50 }
      : { capacitance: 1000e-6, initialVoltage: 0, voltageRating: 25 },
    defaultRotation: 0,
    fields: variable ? [...VARCAP_FIELDS] : [...CAP_FIELDS],
    summary: (p: { capacitance: number }) => formatSI(p.capacitance, "F"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function inductorVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string, draw: DrawFn,
  pins: readonly PinDefinition[] = TWO_PIN_HORIZONTAL("A", "B"),
): ComponentDefinition<K> {
  return {
    type, name, category: "Induktor", prefix, description,
    pins,
    defaultProps: { inductance: 10 },
    defaultRotation: 0,
    fields: [...IND_FIELDS],
    summary: (p: { inductance: number }) => formatSI(p.inductance, "H"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

const TRANS_TB_PINS: readonly PinDefinition[] = [
  { id: "p1", name: "Primer 1", offset: { x: -1, y: -2 } },
  { id: "p2", name: "Primer 2", offset: { x: 1, y: -2 } },
  { id: "s1", name: "Sekunder 1", offset: { x: -1, y: 2 } },
  { id: "s2", name: "Sekunder 2", offset: { x: 1, y: 2 } },
];
const TRANS_LR_PINS: readonly PinDefinition[] = [
  { id: "p1", name: "Primer 1", offset: { x: -2, y: -1 } },
  { id: "p2", name: "Primer 2", offset: { x: -2, y: 1 } },
  { id: "s1", name: "Sekunder 1", offset: { x: 2, y: -1 } },
  { id: "s2", name: "Sekunder 2", offset: { x: 2, y: 1 } },
];

function transformerVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string, pins: readonly PinDefinition[], draw: DrawFn, defaultTurnsRatio = 1,
): ComponentDefinition<K> {
  return {
    type, name, category: "Transformator", prefix, description,
    pins,
    defaultProps: {
      turnsRatio: defaultTurnsRatio,
      primaryTurns: 100,
      secondaryTurns: Math.round(100 * defaultTurnsRatio),
      primaryResistance: 0,
      secondaryResistance: 0,
    },
    defaultRotation: 0,
    fields: [...TRANS_FIELDS],
    summary: (p: { turnsRatio: number }) => `${formatSI(p.turnsRatio, "×")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

const VERT2_PINS: readonly PinDefinition[] = [
  { id: "a", name: "A", offset: { x: 0, y: -2 } },
  { id: "b", name: "B", offset: { x: 0, y: 2 } },
];

// ============================== RESISTOR ==============================

export const resistorAnsi = resistorVariant("resistorAnsi", "Resistor (kotak ANSI)", "R",
  "Resistor gaya ANSI/Amerika: badan kotak", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
  });

export const resistorIec = resistorVariant("resistorIec", "Resistor (zigzag IEC)", "R",
  "Resistor gaya IEC: zigzag tajam", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    zigzag(ctx, -22, 22, 9, 4, style.ink);
  });

export const resistorFusible = resistorVariant("resistorFusible", "Resistor Fusibel", "R",
  "Resistor tipe sekring digambar gelombang kotak", 1000, (ctx, style) => {
    leads(ctx, style, 24);
    line(ctx, [[-24, 0], [-20, 0], [-20, -8], [-12, -8], [-12, 8], [-4, 8], [-4, -8], [4, -8], [4, 8], [12, 8], [12, -8], [20, -8], [20, 0], [24, 0]], style.ink);
  });

export const resistorFilled = resistorVariant("resistorFilled", "Resistor (berisi)", "R",
  "Resistor komposisi digambar kotak terisi garis", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
    for (const x of [-15, -7, 1, 9, 17]) line(ctx, [[x, -10], [x, 10]], style.ink);
  });

export const resistorHeater = resistorVariant("resistorHeater", "Elemen Pemanas", "R",
  "Resistor pemanas (tanda panas di ujungnya)", 100, (ctx, style) => {
    leads(ctx, style, 22);
    zigzag(ctx, -22, 14, 9, 3, style.ink);
    line(ctx, [[18, -16], [23, -11]], style.ink);
    line(ctx, [[23, -19], [28, -14]], style.ink);
  });

export const linkDotted = resistorVariant("linkDotted", "Penghubung Putus-putus", "J",
  "Simbol penghubung/kabel putus-putus; resistansi sangat kecil", 0.01, (ctx, style) => {
    ctx.save();
    ctx.setLineDash([7, 5]);
    line(ctx, [[-40, 0], [40, 0]], style.ink);
    ctx.restore();
  });

export const busbar = resistorVariant("busbar", "Busbar", "B",
  "Baris penghantar tebal; resistansi sangat kecil", 0.01, (ctx, style) => {
    ctx.save();
    ctx.lineWidth = 6;
    line(ctx, [[-40, 0], [40, 0]], style.ink);
    ctx.restore();
  });

export const railPair = resistorVariant("railPair", "Rel Sejajar", "B",
  "Dua rel sejajar (bus ganda); resistansi sangat kecil", 0.01, (ctx, style) => {
    line(ctx, [[-40, -4], [40, -4]], style.ink);
    line(ctx, [[-40, 4], [40, 4]], style.ink);
  });

export const rheostatBox = resistorVariant("rheostatBox", "Rheostat (kotak)", "RV",
  "Resistor variabel dua terminal gaya kotak dengan panah geser", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
    line(ctx, [[0, 26], [0, 12]], style.ink);
    arrowHead(ctx, 0, 10, 0, -1, style.ink);
  });

export const resistorTapArrow = resistorVariant("resistorTapArrow", "Resistor Variabel (tap)", "RV",
  "Resistor variabel dengan tap panah dari bawah", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    zigzag(ctx, -22, 22, 9, 4, style.ink);
    line(ctx, [[0, 24], [0, 9]], style.ink);
    arrowHead(ctx, 0, 8, 0, -1, style.ink);
  });

export const rheostatAnsi = resistorVariant("rheostatAnsi", "Rheostat ANSI", "RV",
  "Rheostat gaya ANSI: kotak dengan wiper T di bawah", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
    line(ctx, [[0, 10], [0, 20]], style.ink);
    line(ctx, [[-7, 20], [7, 20]], style.ink);
    line(ctx, [[0, 20], [0, 27]], style.ink);
  });

export const potentiometerSlide = resistorVariant("potentiometerSlide", "Potensiometer Geser (2 terminal)", "RV",
  "Variabel geser digambar kotak dengan panah diagonal", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
    diagArrow(ctx, -26, 14, 14, -20, style.ink, true);
  });

function zigArrow<K extends ComponentType>(type: K, name: string, desc: string, drawZig: DrawFn, arrow: DrawFn): ComponentDefinition<K> {
  return resistorVariant(type, name, "RV", desc, 1000, (ctx, style) => {
    leads(ctx, style, 22);
    drawZig(ctx, style);
    arrow(ctx, style);
  });
}

export const variableResistorIec = zigArrow("variableResistorIec", "Resistor Variabel IEC", "Resistor variabel zigzag dengan panah diagonal",
  (ctx, s) => zigzag(ctx, -22, 22, 9, 4, s.ink),
  (ctx, s) => diagArrow(ctx, -16, 18, 16, -18, s.ink, true));

export const variableResistorBox = resistorVariant("variableResistorBox", "Resistor Variabel Kotak", "RV",
  "Resistor variabel gaya kotak dengan panah diagonal", 1000, (ctx, style) => {
    leads(ctx, style, 22);
    boxBody(ctx, style, 44, 20);
    diagArrow(ctx, -16, 18, 16, -18, style.ink, true);
  });

export const variableResistorZigzag = zigArrow("variableResistorZigzag", "Resistor Variabel Zigzag", "Resistor variabel zigzag dengan panah pendek",
  (ctx, s) => zigzag(ctx, -22, 22, 9, 4, s.ink),
  (ctx, s) => diagArrow(ctx, -12, 20, 16, -16, s.ink, true));

export const variableResistorAlt = zigArrow("variableResistorAlt", "Resistor Variabel (panah kait)", "Resistor variabel dengan panah berkait",
  (ctx, s) => zigzag(ctx, -22, 22, 9, 4, s.ink),
  (ctx, s) => {
    diagArrow(ctx, -6, 20, 14, -18, s.ink);
    line(ctx, [[-13, 14], [-6, 20], [-1, 13]], s.ink);
  });

export const variableResistorAlt2 = zigArrow("variableResistorAlt2", "Resistor Variabel (panah panjang)", "Resistor variabel zigzag dengan panah panjang",
  (ctx, s) => zigzag(ctx, -22, 22, 9, 4, s.ink),
  (ctx, s) => diagArrow(ctx, -18, 22, 18, -20, s.ink, true));

export const variableResistorCross = zigArrow("variableResistorCross", "Resistor Variabel (×)", "Resistor variabel dengan tanda silang",
  (ctx, s) => zigzag(ctx, -22, 22, 9, 4, s.ink),
  (ctx, s) => {
    diagArrow(ctx, -14, 16, 14, -16, s.ink, true);
    symbolText(ctx, "×", -4, 17, 13, s.ink);
  });

// ============================== POTENSIOMETER 3 TERMINAL ==============================

export const resistorCenterTap = potentiometerVariant("resistorCenterTap", "Resistor Tap Tengah", "POT",
  "Resistor dengan tap tengah (T) dari bawah sebagai wiper", (ctx, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    zigzag(ctx, -22, 22, 9, 4, style.ink);
    line(ctx, [[0, 7], [0, 40]], style.leadB);
    line(ctx, [[-7, 30], [7, 30]], style.ink);
  });

export const resistorCenterPin = potentiometerVariant("resistorCenterPin", "Resistor Wiper Tengah", "POT",
  "Resistor dengan pin wiper tegak menembus tengah badan", (ctx, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    zigzag(ctx, -22, 22, 9, 4, style.ink);
    line(ctx, [[0, -24], [0, 40]], style.ink);
  });

export const resistorTapDown = potentiometerVariant("resistorTapDown", "Resistor Tap Segitiga", "POT",
  "Resistor dengan tap segitiga sebagai wiper bawah", (ctx, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    zigzag(ctx, -22, 22, 9, 4, style.ink);
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(6, 16);
    ctx.lineTo(0, 7);
    ctx.closePath();
    ctx.fillStyle = style.ink;
    ctx.fill();
    line(ctx, [[0, 16], [0, 40]], style.ink);
  });

export const resistorTapChain: ComponentDefinition<"resistorTapChain"> = {
  type: "resistorTapChain",
  name: "Resistor Bertap (4 terminal)",
  category: "Resistor & Potensiometer",
  prefix: "R",
  description: "Satu resistor dengan dua tap di atasnya: A–T1–T2–B membagi resistansi total menjadi tiga",
  pins: [
    { id: "a", name: "Ujung A", offset: { x: -2, y: 0 } },
    { id: "t1", name: "Tap 1", offset: { x: -1, y: -2 } },
    { id: "t2", name: "Tap 2", offset: { x: 1, y: -2 } },
    { id: "b", name: "Ujung B", offset: { x: 2, y: 0 } },
  ],
  defaultProps: { totalResistance: 3000 },
  defaultRotation: 0,
  fields: [...TAPCHAIN_FIELDS],
  summary: (p) => formatSI(p.totalResistance, "Ω"),
  draw: (ctx, _p, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    boxBody(ctx, style, 44, 20);
    line(ctx, [[-20, -10], [-20, -40]], style.leadA);
    line(ctx, [[20, -10], [20, -40]], style.leadB);
  },
};

export const thermistorBeads: ComponentDefinition<"thermistorBeads"> = {
  type: "thermistorBeads",
  name: "Termistor (manik)",
  category: "Sensor",
  prefix: "TH",
  description: "Termistor NTC digambar kotak berisi dua manik",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistanceAt25: 10000, temperature: 25, beta: 3950 },
  defaultRotation: 0,
  fields: [...THERMISTOR_FIELDS],
  summary: (p) => formatSI(p.resistanceAt25, "Ω"),
  draw: (ctx, _p, style) => {
    leads(ctx, style, 24);
    boxBody(ctx, style, 48, 22);
    for (const x of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(x, 0, 6, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
  },
};

// ============================== KAPASITOR ==============================

function curvedPlate(ctx: CanvasRenderingContext2D, x: number, bulge: number, color: string): void {
  ctx.beginPath();
  ctx.moveTo(x, -14);
  ctx.quadraticCurveTo(x + bulge, 0, x, 14);
  ctx.strokeStyle = color;
  ctx.stroke();
}

export const capacitorCurved = capacitorVariant("capacitorCurved", "Kapasitor (pelat lengkung)", "C",
  "Simbol IEC kapasitor: satu pelat lengkung", (ctx, style) => {
    line(ctx, [[-40, 0], [-5, 0]], style.leadA);
    line(ctx, [[5, 0], [40, 0]], style.leadB);
    line(ctx, [[-5, -14], [-5, 14]], style.ink);
    curvedPlate(ctx, 5, 10, style.ink);
  }, false);

export const capacitorPolarized = capacitorVariant("capacitorPolarized", "Kapasitor Polar", "C",
  "Kapasitor elektrolit: pelat lengkung dengan tanda kaki + dan −", (ctx, style) => {
    line(ctx, [[-40, 0], [-5, 0]], style.leadA);
    line(ctx, [[5, 0], [40, 0]], style.leadB);
    line(ctx, [[-5, -14], [-5, 14]], style.ink);
    curvedPlate(ctx, 5, 10, style.ink);
    symbolText(ctx, "+", -17, -14, 13, style.ink);
    symbolText(ctx, "−", 17, -14, 13, style.ink);
  }, false);

export const capacitorTwin = capacitorVariant("capacitorTwin", "Kapasitor (pelat tebal)", "C",
  "Kapasitor dengan pelat tebal terisi", (ctx, style) => {
    line(ctx, [[-40, 0], [-8, 0]], style.leadA);
    line(ctx, [[8, 0], [40, 0]], style.leadB);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.rect(-8, -14, 4, 28);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(4, -14, 4, 28);
    ctx.fill();
  }, false);

export const capacitorPolarizedAlt = capacitorVariant("capacitorPolarizedAlt", "Kapasitor Polar (tanda ±)", "C",
  "Kapasitor polar dengan tanda kutub atas dan bawah", (ctx, style) => {
    line(ctx, [[-40, 0], [-5, 0]], style.leadA);
    line(ctx, [[5, 0], [40, 0]], style.leadB);
    curvedPlate(ctx, -5, -10, style.ink);
    line(ctx, [[5, -14], [5, 14]], style.ink);
    symbolText(ctx, "−", -16, -15, 13, style.ink);
    symbolText(ctx, "+", 14, -15, 13, style.ink);
    symbolText(ctx, "+", 14, 18, 13, style.ink);
  }, false);

export const capacitorFilled = capacitorVariant("capacitorFilled", "Kapasitor (pelat arsir)", "C",
  "Kapasitor dengan pelat arsir bertanda kaki + dan −", (ctx, style) => {
    line(ctx, [[-40, 0], [-5, 0]], style.leadA);
    line(ctx, [[9, 0], [40, 0]], style.leadB);
    line(ctx, [[-5, -14], [-5, 14]], style.ink);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.rect(3, -14, 6, 28);
    ctx.fill();
    ctx.strokeStyle = style.paper;
    for (const y of [-8, 0, 8]) line(ctx, [[3, y + 4], [9, y - 4]], style.paper);
    symbolText(ctx, "+", -16, -15, 13, style.ink);
    symbolText(ctx, "−", 17, -15, 13, style.ink);
  }, false);

export const capacitorFeedthrough = capacitorVariant("capacitorFeedthrough", "Kapasitor Feedthrough", "C",
  "Kapasitor feedthrough dengan kabel putus-putus", (ctx, style) => {
    ctx.save();
    ctx.setLineDash([7, 5]);
    line(ctx, [[-40, 0], [-8, 0]], style.leadA);
    line(ctx, [[8, 0], [40, 0]], style.leadB);
    ctx.restore();
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.rect(-7, -16, 4, 32);
    ctx.fill();
    ctx.beginPath();
    ctx.rect(3, -16, 4, 32);
    ctx.fill();
    line(ctx, [[-1, -20], [-1, 20]], style.ink);
  }, false);

export const capacitorGanged = capacitorVariant("capacitorGanged", "Kapasitor Ganda (ganged)", "C",
  "Dua kapasitor digandeng satu poros (draw.io). Dimodelkan sebagai satu kapasitor", (ctx, style) => {
    line(ctx, [[-40, 0], [-20, 0]], style.leadA);
    line(ctx, [[20, 0], [40, 0]], style.leadB);
    line(ctx, [[-20, -20], [-20, 20]], style.ink);
    line(ctx, [[20, -20], [20, 20]], style.ink);
    line(ctx, [[-20, -12], [-2, -12]], style.ink);
    line(ctx, [[2, -12], [20, -12]], style.ink);
    line(ctx, [[-20, 12], [-2, 12]], style.ink);
    line(ctx, [[2, 12], [20, 12]], style.ink);
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, [[0, -12], [0, 12]], style.ink);
    ctx.restore();
  }, false);

export const capacitorSeries = capacitorVariant("capacitorSeries", "Kapasitor Seri (ganda)", "C",
  "Dua kapasitor terhubung seri dalam satu simbol. Dimodelkan sebagai satu kapasitor", (ctx, style) => {
    line(ctx, [[-40, 0], [-20, 0], [-20, -14]], style.leadA);
    line(ctx, [[20, 14], [20, 0], [40, 0]], style.leadB);
    line(ctx, [[-20, -14], [18, -14]], style.ink);
    line(ctx, [[-18, -6], [0, -6]], style.ink);
    line(ctx, [[0, -6], [0, 6]], style.ink);
    line(ctx, [[-18, 6], [0, 6]], style.ink);
    line(ctx, [[-20, 14], [18, 14]], style.ink);
    line(ctx, [[0, 6], [20, 14]], style.ink);
  }, false);

function bipolarCapDraw(topLeft: string, topRight: string, botLeft: string, botRight: string): DrawFn {
  return (ctx, style) => {
    line(ctx, [[-40, 0], [-14, 0]], style.leadA);
    line(ctx, [[14, 0], [40, 0]], style.leadB);
    line(ctx, [[0, -22], [0, 22]], style.ink);
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.quadraticCurveTo(0, -16, 16, -8);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.quadraticCurveTo(0, 16, 16, 8);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    symbolText(ctx, topLeft, -22, -18, 12, style.ink);
    symbolText(ctx, topRight, 22, -18, 12, style.ink);
    symbolText(ctx, botLeft, -22, 20, 12, style.ink);
    symbolText(ctx, botRight, 22, 20, 12, style.ink);
  };
}

export const capacitorBipolar = capacitorVariant("capacitorBipolar", "Kapasitor Bipolar (pasangan)", "C",
  "Pasangan kapasitor polar berlawanan. Dimodelkan sebagai satu kapasitor", bipolarCapDraw("−", "+", "+", "−"), false);

export const capacitorBipolarAlt = capacitorVariant("capacitorBipolarAlt", "Kapasitor Bipolar (pasangan 2)", "C",
  "Pasangan kapasitor polar berlawanan versi kedua", bipolarCapDraw("+", "−", "−", "+"), false);

function variableCapDraw(curved: boolean, ax0: number, ay0: number, ax1: number, ay1: number, knob: boolean): DrawFn {
  return (ctx, style) => {
    line(ctx, [[-40, 0], [-5, 0]], style.leadA);
    line(ctx, [[5, 0], [40, 0]], style.leadB);
    if (curved) {
      line(ctx, [[-5, -14], [-5, 14]], style.ink);
      curvedPlate(ctx, 5, 10, style.ink);
    } else {
      line(ctx, [[-5, -14], [-5, 14]], style.ink);
      line(ctx, [[5, -14], [5, 14]], style.ink);
    }
    diagArrow(ctx, ax0, ay0, ax1, ay1, style.ink, knob);
    if (curved) {
      // Elektrolit variabel: tandai kaki + (kiri atas) dan − (kanan bawah),
      // menghindari ujung panah diagonal.
      symbolText(ctx, "+", -17, -15, 13, style.ink);
      symbolText(ctx, "−", 17, 17, 13, style.ink);
    }
  };
}

export const variableCapacitorAlt = capacitorVariant("variableCapacitorAlt", "Kapasitor Variabel (panah)", "CV",
  "Kapasitor variabel dengan panah diagonal menembus pelat", variableCapDraw(false, -18, 20, 18, -20, false), true);
export const variableCapacitorKnob = capacitorVariant("variableCapacitorKnob", "Kapasitor Variabel (knop)", "CV",
  "Kapasitor variabel dengan panah berknop", variableCapDraw(false, -14, 18, 10, -14, true), true);
export const variableElectrolytic = capacitorVariant("variableElectrolytic", "Elektrolit Variabel", "CV",
  "Kapasitor elektrolit variabel (pelat lengkung + panah)", variableCapDraw(true, -14, 16, 14, -16, false), true);
export const variableCapacitorAlt2 = capacitorVariant("variableCapacitorAlt2", "Kapasitor Variabel (panah 2)", "CV",
  "Kapasitor variabel gaya kedua", variableCapDraw(false, -10, 20, 16, -18, false), true);
export const variableElectrolyticAlt = capacitorVariant("variableElectrolyticAlt", "Elektrolit Variabel 2", "CV",
  "Kapasitor elektrolit variabel gaya kedua", variableCapDraw(true, -12, 18, 16, -16, false), true);

// ============================== INDUKTOR ==============================

export const inductorSmooth = inductorVariant("inductorSmooth", "Induktor (bulat halus)", "L",
  "Induktor dengan busur halus", (ctx, style) => {
    leads(ctx, style, 24);
    bumps(ctx, 0, -24, 24, 3, 8, style.ink);
  });

export const inductorLoops = inductorVariant("inductorLoops", "Induktor (loop)", "L",
  "Induktor digambar loop-loop", (ctx, style) => {
    leads(ctx, style, 24);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) ctx.arc(-18 + i * 12, 0, 6.5, Math.PI * 0.85, Math.PI * 2.05);
    ctx.stroke();
  });

export const inductorBar = inductorVariant("inductorBar", "Induktor (batang)", "L",
  "Induktor digambar batang persegi panjang", (ctx, style) => {
    leads(ctx, style, 26);
    boxBody(ctx, style, 52, 14);
  });

export const inductorFeet: ComponentDefinition<"inductorFeet"> = {
  type: "inductorFeet", name: "Induktor (kaki bawah)", category: "Induktor", prefix: "L",
  description: "Induktor dengan kedua kaki ke bawah",
  pins: [
    { id: "a", name: "A", offset: { x: -1, y: 2 } },
    { id: "b", name: "B", offset: { x: 1, y: 2 } },
  ],
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[-20, 40], [-20, 14]], style.leadA);
    line(ctx, [[20, 40], [20, 14]], style.leadB);
    bumps(ctx, 14, -21, 21, 3, 7, style.ink);
  },
};

export const inductorSide: ComponentDefinition<"inductorSide"> = {
  type: "inductorSide", name: "Induktor (samping)", category: "Induktor", prefix: "L",
  description: "Induktor setengah lingkaran dengan kaki bawah",
  pins: [
    { id: "a", name: "A", offset: { x: -2, y: -1 } },
    { id: "b", name: "B", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[-40, -20], [0, -20]], style.leadA);
    ctx.beginPath();
    ctx.arc(0, 0, 20, -Math.PI / 2, Math.PI / 2, true);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[0, 20], [0, 40]], style.leadB);
  },
};

export const inductorCoupled = inductorVariant("inductorCoupled", "Induktor Kopling", "L",
  "Dua lilitan terkopling dengan terminal lingkaran", (ctx, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    for (const x of [-16, 16]) {
      ctx.beginPath();
      ctx.arc(x, 0, 6, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
    zigzag(ctx, -10, 10, 5, 2, style.ink);
    bumps(ctx, 7, -9, 9, 2, 4, style.ink, true);
  });

export const inductorOverlapH = inductorVariant("inductorOverlapH", "Induktor Kopling (2 lingkaran)", "L",
  "Dua lingkaran kopling sejajar horizontal", (ctx, style) => {
    line(ctx, [[-40, 0], [-22, 0]], style.leadA);
    line(ctx, [[22, 0], [40, 0]], style.leadB);
    for (const x of [-9, 9]) {
      ctx.beginPath();
      ctx.arc(x, 0, 13, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
  });

export const inductorOverlapV: ComponentDefinition<"inductorOverlapV"> = {
  type: "inductorOverlapV", name: "Induktor Kopling (vertikal)", category: "Induktor", prefix: "L",
  description: "Dua lingkaran kopling vertikal",
  pins: VERT2_PINS,
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[0, -40], [0, -24]], style.leadA);
    line(ctx, [[0, 24], [0, 40]], style.leadB);
    for (const y of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(0, y, 14, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
  },
};

export const inductorCore = inductorVariant("inductorCore", "Induktor Inti (lingkaran)", "L",
  "Simbol inti magnetik dalam lingkaran", (ctx, style) => {
    line(ctx, [[-40, 0], [-20, 0]], style.leadA);
    line(ctx, [[20, 0], [40, 0]], style.leadB);
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-5, 0, 8, Math.PI * 0.55, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
  });

export const inductorCoilsCircle = inductorVariant("inductorCoilsCircle", "Transformator Arus (lingkaran)", "L",
  "Lingkaran berisi tiga baris lilitan; dimodelkan sebagai induktor", (ctx, style) => {
    line(ctx, [[-40, 0], [-21, 0]], style.leadA);
    line(ctx, [[21, 0], [40, 0]], style.leadB);
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[0, -21], [0, 21]], style.ink);
    bumps(ctx, -11, -14, 14, 3, 5, style.ink);
    bumps(ctx, 0, -14, 14, 3, 5, style.ink);
    bumps(ctx, 11, -14, 14, 3, 5, style.ink);
  });

export const inductorSideCoils: ComponentDefinition<"inductorSideCoils"> = {
  type: "inductorSideCoils", name: "Induktor Kopling (samping)", category: "Induktor", prefix: "L",
  description: "Dua setengah lingkaran di sisi garis vertikal",
  pins: VERT2_PINS,
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[-6, -40], [-6, 40]], style.ink);
    ctx.beginPath();
    ctx.arc(-6, -11, 11, -Math.PI / 2, Math.PI / 2);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, 11, 11, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  },
};

export const inductorBumpsSmall = inductorVariant("inductorBumpsSmall", "Induktor (tonjolan bawah)", "L",
  "Garis dengan tonjolan kecil di bawahnya", (ctx, style) => {
    line(ctx, [[-40, 0], [40, 0]], style.ink);
    bumps(ctx, 0, -18, 10, 3, 5, style.ink, true);
  });

export const inductorTwinC = inductorVariant("inductorTwinC", "Induktor (dua C)", "L",
  "Alternatif simbol induktor: dua setengah lingkaran berhadapan", (ctx, style) => {
    leads(ctx, style, 20);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    ctx.arc(-10, 0, 10, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10, 0, 10, Math.PI / 2, Math.PI * 1.5);
    ctx.stroke();
  });

export const variableInductorAlt = inductorVariant("variableInductorAlt", "Induktor Variabel (panah)", "LV",
  "Induktor variabel dengan panah diagonal", (ctx, style) => {
    leads(ctx, style, 24);
    bumps(ctx, 0, -24, 24, 3, 8, style.ink);
    diagArrow(ctx, -16, 20, 16, -18, style.ink, true);
  });

export const variableInductorOverlap: ComponentDefinition<"variableInductorOverlap"> = {
  type: "variableInductorOverlap", name: "Induktor Variabel (kopling)", category: "Induktor", prefix: "LV",
  description: "Kopling dua lingkaran vertikal dengan panah variabel",
  pins: VERT2_PINS,
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[0, -40], [0, -24]], style.leadA);
    line(ctx, [[0, 24], [0, 40]], style.leadB);
    for (const y of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(0, y, 14, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
    diagArrow(ctx, -20, 20, 22, -22, style.ink, true);
  },
};

export const variableInductorCircle: ComponentDefinition<"variableInductorCircle"> = {
  type: "variableInductorCircle", name: "Induktor Variabel (lingkaran)", category: "Induktor", prefix: "LV",
  description: "Dua lingkaran bertumpang tindih dengan panah variabel",
  pins: VERT2_PINS,
  defaultProps: { inductance: 10 }, defaultRotation: 0, fields: [...IND_FIELDS],
  summary: (p) => formatSI(p.inductance, "H"),
  draw: (ctx, _p, style) => {
    line(ctx, [[0, -40], [0, -19]], style.leadA);
    line(ctx, [[0, 15], [0, 40]], style.leadB);
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -6, 9, 0, Math.PI * 2);
    ctx.stroke();
    diagArrow(ctx, -22, 22, 24, -24, style.ink, true);
  },
};

export const rlMachine: ComponentDefinition<"rlMachine"> = {
  type: "rlMachine", name: "Mesin Listrik (simbol)", category: "Lampu, Display & Beban", prefix: "M",
  description: "Simbol mesin (motor/generator) lingkaran dengan belitan samping; model beban RL",
  pins: VERT2_PINS,
  defaultProps: { resistance: 10, inductance: 0.01 },
  defaultRotation: 0,
  fields: [...RL_FIELDS],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _p, style) => {
    line(ctx, [[0, -40], [0, 40]], style.ink);
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[13, 0], [17, -5], [21, 5], [25, -5], [29, 0]], style.ink);
  },
};

// ============================== TRANSFORMATOR ==============================

function tbLeads(ctx: CanvasRenderingContext2D, style: SymbolStyle, topY: number, botY: number): void {
  line(ctx, [[-20, -40], [-20, topY]], style.leadA);
  line(ctx, [[20, -40], [20, topY]], style.leadB);
  line(ctx, [[-20, botY], [-20, 40]], style.leadA);
  line(ctx, [[20, botY], [20, 40]], style.leadB);
}

export const transformerPlain = transformerVariant("transformerPlain", "Transformator (lilitan atas-bawah)", "TR",
  "Dua lilitan berhadapan atas-bawah tanpa inti", TRANS_TB_PINS, (ctx, style) => {
    tbLeads(ctx, style, -13, 21);
    bumps(ctx, -6, -24, 24, 4, 7, style.ink);
    bumps(ctx, 14, -24, 24, 4, 7, style.ink, true);
  });

export const transformerCore = transformerVariant("transformerCore", "Transformator Inti", "TR",
  "Dua lilitan dengan inti tebal di tengah", TRANS_TB_PINS, (ctx, style) => {
    tbLeads(ctx, style, -13, 21);
    bumps(ctx, -6, -24, 24, 4, 7, style.ink);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.rect(-26, 1, 52, 6);
    ctx.fill();
    bumps(ctx, 14, -24, 24, 4, 7, style.ink, true);
  });

export const transformerLoops = transformerVariant("transformerLoops", "Transformator (loop)", "TR",
  "Dua lilitan loop dengan inti tebal", TRANS_TB_PINS, (ctx, style) => {
    tbLeads(ctx, style, -13, 21);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) ctx.arc(-18 + i * 12, -6, 6.5, Math.PI * 0.85, Math.PI * 2.05);
    ctx.stroke();
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.rect(-26, 1, 52, 6);
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) ctx.arc(-18 + i * 12, 14, 6.5, Math.PI * 0.95, Math.PI * 2.15);
    ctx.stroke();
  });

export const transformerArcs = transformerVariant("transformerArcs", "Transformator (lilitan busur)", "TR",
  "Dua lilitan berbentuk busur yang terpisah; empat terminal primer dan sekunder", TRANS_LR_PINS, (ctx, style) => {
    line(ctx, [[-40, -20], [-15, -20]], style.leadA);
    line(ctx, [[-40, 20], [-15, 20]], style.leadA);
    line(ctx, [[15, -20], [40, -20]], style.leadB);
    line(ctx, [[15, 20], [40, 20]], style.leadB);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.arc(-15, -15 + i * 10, 5, -Math.PI / 2, Math.PI / 2);
      ctx.arc(15, -15 + i * 10, 5, Math.PI / 2, Math.PI * 1.5);
    }
    ctx.stroke();
  });

export const transformerVariable = transformerVariant("transformerVariable", "Transformator Variabel", "TR",
  "Transformator dengan panah pengatur rasio", TRANS_TB_PINS, (ctx, style) => {
    tbLeads(ctx, style, -13, 21);
    bumps(ctx, -6, -24, 24, 4, 7, style.ink);
    bumps(ctx, 14, -24, 24, 4, 7, style.ink, true);
    line(ctx, [[30, -14], [30, 22]], style.ink);
    diagArrow(ctx, -24, 26, 24, -24, style.ink, true);
  });

export const transformerTap = transformerVariant("transformerTap", "Transformator dengan indikator tap (ilustratif)", "TR",
  "Indikator tap hanya bagian simbol; model listrik tetap dua lilitan terisolasi dengan empat terminal dan tidak menyediakan tap listrik tambahan.", TRANS_TB_PINS, (ctx, style) => {
    tbLeads(ctx, style, -13, 21);
    bumps(ctx, -6, -24, 24, 4, 7, style.ink);
    bumps(ctx, 14, -24, 24, 4, 7, style.ink, true);
    line(ctx, [[29, -12], [29, 20]], style.ink);
    line(ctx, [[22, -6], [29, -6]], style.ink);
    line(ctx, [[22, 14], [29, 14]], style.ink);
  });

export const transformerThreePhase = transformerVariant("transformerThreePhase", "Transformator 3 Fasa (model ekuivalen 1 fasa)", "TR",
  "Penanda simbol 3~; hanya satu pasangan primer-sekunder ekuivalen dengan empat terminal. Bukan simulasi tiga fasa.", TRANS_LR_PINS, (ctx, style) => {
    line(ctx, [[-40, -20], [-15, -20]], style.leadA);
    line(ctx, [[-40, 20], [-15, 20]], style.leadA);
    line(ctx, [[15, -20], [40, -20]], style.leadB);
    line(ctx, [[15, 20], [40, 20]], style.leadB);
    bumps(ctx, -6, -24, 24, 4, 7, style.ink);
    ctx.fillStyle = style.ink;
    ctx.fillRect(-3, -24, 6, 48);
    bumps(ctx, 14, -24, 24, 4, 7, style.ink, true);
    symbolText(ctx, "3~", 0, -30, 12, style.ink);
  });

export const transformerTripleCircle = transformerVariant("transformerTripleCircle", "Transformator (tiga lingkaran)", "TR",
  "Simbol tiga lingkaran dengan empat terminal; solver memetakannya sebagai satu pasangan primer-sekunder ekuivalen, bukan tiga lilitan independen.", [
    { id: "p1", name: "Primer 1", offset: { x: 0, y: -2 } },
    { id: "s1", name: "Sekunder 1", offset: { x: -2, y: 2 } },
    { id: "s2", name: "Sekunder 2", offset: { x: 0, y: 2 } },
    { id: "p2", name: "Primer 2", offset: { x: 2, y: 2 } },
  ], (ctx, style) => {
    line(ctx, [[0, -40], [0, -25]], style.leadA);
    line(ctx, [[-40, 40], [-14, 12]], style.leadA);
    line(ctx, [[0, 40], [0, 15]], style.leadB);
    line(ctx, [[40, 40], [14, 12]], style.leadB);
    for (const [x, y] of [[-11, 2], [11, 2], [0, -12]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
  });

export const transformerTapBox = transformerVariant("transformerTapBox", "Transformator dengan indikator tap", "TR",
  "Simbol transformator dengan mekanisme indikator tap; model listriknya dua lilitan ideal", TRANS_LR_PINS, (ctx, style) => {
    line(ctx, [[-40, -20], [-26, -20]], style.leadA);
    line(ctx, [[-40, 20], [-26, 20]], style.leadB);
    line(ctx, [[26, -20], [40, -20]], style.leadB);
    line(ctx, [[26, 20], [40, 20]], style.leadA);
    ctx.beginPath();
    ctx.rect(-26, -26, 52, 52);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-8, -12, 9, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    line(ctx, [[6, -16], [6, 16]], style.ink);
    ctx.beginPath();
    ctx.arc(6, -6, 3, 0, Math.PI * 2);
    ctx.fillStyle = style.ink;
    ctx.fill();
    bumps(ctx, 4, 10, 22, 2, 4, style.ink);
  });


export const transformerAirCore = transformerVariant("transformerAirCore", "Transformator Inti Udara", "TR",
  "Transformator dua lilitan tanpa inti feromagnetik; model ideal dengan rasio lilitan", TRANS_LR_PINS, (ctx, style) => {
    line(ctx, [[-40, -20], [-13, -20]], style.leadA);
    line(ctx, [[-40, 20], [-13, 20]], style.leadA);
    line(ctx, [[13, -20], [40, -20]], style.leadB);
    line(ctx, [[13, 20], [40, 20]], style.leadB);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.arc(-13, -15 + i * 10, 5, -Math.PI / 2, Math.PI / 2);
      ctx.arc(13, -15 + i * 10, 5, Math.PI / 2, Math.PI * 1.5);
    }
    ctx.stroke();
  });

export const transformerFerrite = transformerVariant("transformerFerrite", "Transformator Inti Ferit", "TR",
  "Transformator dua lilitan dengan inti ferit; model ideal dengan rasio lilitan", TRANS_LR_PINS, (ctx, style) => {
    line(ctx, [[-40, -20], [-15, -20]], style.leadA);
    line(ctx, [[-40, 20], [-15, 20]], style.leadA);
    line(ctx, [[15, -20], [40, -20]], style.leadB);
    line(ctx, [[15, 20], [40, 20]], style.leadB);
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.arc(-15, -15 + i * 10, 5, -Math.PI / 2, Math.PI / 2);
      ctx.arc(15, -15 + i * 10, 5, Math.PI / 2, Math.PI * 1.5);
    }
    ctx.stroke();
    line(ctx, [[-4, -24], [-4, 24]], style.ink);
    line(ctx, [[4, -24], [4, 24]], style.ink);
  });

export const transformerToroidal = transformerVariant("transformerToroidal", "Transformator Toroidal", "TR",
  "Transformator dengan inti cincin dan dua lilitan; model ideal dengan rasio lilitan", TRANS_LR_PINS, (ctx, style) => {
    ctx.strokeStyle = style.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, [[-40, -20], [-15, -16]], style.leadA);
    line(ctx, [[-40, 20], [-15, 16]], style.leadA);
    line(ctx, [[15, -16], [40, -20]], style.leadB);
    line(ctx, [[15, 16], [40, 20]], style.leadB);
    for (const x of [-14, 14]) {
      ctx.beginPath();
      ctx.arc(x, 0, 5, 0, Math.PI * 2);
      ctx.strokeStyle = style.ink;
      ctx.stroke();
    }
  });

const AUTOTRANSFORMER_PINS: readonly PinDefinition[] = [
  { id: "p1", name: "Ujung masukan", offset: { x: -2, y: 0 } },
  { id: "common", name: "Terminal bersama", offset: { x: 2, y: 0 } },
  { id: "tap", name: "Tap keluaran", offset: { x: 0, y: 2 } },
];

export const autotransformer = transformerVariant("autotransformer", "Autotransformator (3 terminal)", "AT",
  "Satu lilitan dengan terminal bersama dan tap keluaran. Rasio = V(tap-common) / V(p1-common); primer dan sekunder terhubung galvanis.",
  AUTOTRANSFORMER_PINS, (ctx, style) => {
    line(ctx, [[-40, 0], [-24, 0]], style.leadA);
    zigzag(ctx, -24, 24, 9, 6, style.ink);
    line(ctx, [[24, 0], [40, 0]], style.leadB);
    line(ctx, [[0, 40], [0, 0]], style.leadB);
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fillStyle = style.ink;
    ctx.fill();
  }, 0.5);

// ============================== SET KELUARGA (untuk netlistBuilder) ==============================

export const RESISTOR_FAMILY_TYPES = new Set<string>([
  "resistorAnsi", "resistorIec", "resistorFusible", "resistorFilled", "resistorHeater",
  "linkDotted", "busbar", "railPair",
  "rheostatBox", "resistorTapArrow", "rheostatAnsi", "potentiometerSlide",
  "variableResistorIec", "variableResistorBox", "variableResistorZigzag",
  "variableResistorAlt", "variableResistorAlt2", "variableResistorCross",
]);

export const POTENTIOMETER_VARIANT_TYPES = new Set<string>([
  "resistorCenterTap", "resistorCenterPin", "resistorTapDown",
]);

export const TAP_CHAIN_TYPES = new Set<string>(["resistorTapChain"]);

export const THERMISTOR_VARIANT_TYPES = new Set<string>(["thermistorBeads"]);

export const CAPACITOR_VARIANT_TYPES = new Set<string>([
  "capacitorCurved", "capacitorPolarized", "capacitorTwin", "capacitorPolarizedAlt",
  "capacitorFilled", "capacitorFeedthrough", "capacitorGanged", "capacitorSeries",
  "capacitorBipolar", "capacitorBipolarAlt",
]);

export const VARIABLE_CAPACITOR_VARIANT_TYPES = new Set<string>([
  "variableCapacitorAlt", "variableCapacitorKnob", "variableElectrolytic",
  "variableCapacitorAlt2", "variableElectrolyticAlt",
]);

export const INDUCTOR_FAMILY_TYPES = new Set<string>([
  "inductorSmooth", "inductorLoops", "inductorBar", "inductorFeet", "inductorSide",
  "inductorCoupled", "inductorOverlapH", "inductorOverlapV", "inductorCore",
  "inductorCoilsCircle", "inductorSideCoils", "inductorBumpsSmall", "inductorTwinC",
  "variableInductorAlt", "variableInductorOverlap", "variableInductorCircle",
]);

export const TRANSFORMER_VARIANT_TYPES = new Set<string>([
  "transformerCore", "transformerLoops", "transformerArcs", "transformerPlain",
  "transformerVariable", "transformerTap", "transformerThreePhase",
  "transformerTripleCircle", "transformerTapBox", "transformerAirCore", "transformerFerrite", "transformerToroidal",
]);

export const AUTOTRANSFORMER_TYPES = new Set<string>(["autotransformer"]);

export const RL_VARIANT_TYPES = new Set<string>(["rlMachine"]);

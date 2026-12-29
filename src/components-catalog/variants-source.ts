import type { ComponentCategory, ComponentDefinition, ComponentReading, ComponentType, PinDefinition, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, circleBody, jointDot, leads, line, symbolText } from "./symbolUtils";

/**
 * Varian sumber, baterai, antena, meter, opamp, kristal, lampu, speaker,
 * ground, terminal dan soket dari pustaka komponen elektro (Batch 6).
 * Setiap glif menjadi entri palet sendiri; model solver menumpang model terdekat.
 */
type DrawFn = (ctx: CanvasRenderingContext2D, style: SymbolStyle) => void;

const AC_FIELDS = [
  { key: "amplitude", label: "Amplitudo (puncak)", unit: "V", min: 0.1, max: 50, scale: "log" },
  { key: "frequency", label: "Frekuensi", unit: "Hz", min: 0.01, max: 10000, scale: "log" },
  { key: "offset", label: "Offset DC", unit: "V", min: -24, max: 24, scale: "linear" },
  { key: "waveform", label: "Bentuk gelombang", unit: "", min: 0, max: 2, scale: "linear", kind: "select", options: [{ value: "sine", label: "Sinus" }, { value: "square", label: "Kotak" }, { value: "triangle", label: "Segitiga" }] },
] as const;
const BATTERY_FIELDS = [
  { key: "voltage", label: "Tegangan nominal", unit: "V", min: -24, max: 24, scale: "linear" },
  { key: "internalResistance", label: "Resistansi internal", unit: "Ω", min: 0.01, max: 100, scale: "log" },
] as const;
const VOLTAGE_FIELDS = [{ key: "voltage", label: "Tegangan", unit: "V", min: -50, max: 50, scale: "linear" }] as const;
const CURRENT_FIELDS = [{ key: "current", label: "Arus", unit: "A", min: -1, max: 1, scale: "linear" }] as const;
const AMMETER_FIELDS = [{ key: "resistance", label: "Resistansi internal", unit: "Ω", min: 0.001, max: 10, scale: "log" }] as const;
const VOLTMETER_FIELDS = [{ key: "internalResistance", label: "Resistansi internal", unit: "Ω", min: 1e3, max: 1e9, scale: "log" }] as const;
const THERMISTOR_FIELDS = [
  { key: "resistanceAt25", label: "Resistansi @25°C", unit: "Ω", min: 10, max: 1e6, scale: "log" },
  { key: "temperature", label: "Suhu", unit: "°C", min: -40, max: 200, scale: "linear" },
  { key: "beta", label: "Beta (K)", unit: "K", min: 1000, max: 8000, scale: "linear" },
] as const;
const OPAMP_FIELDS = [
  { key: "gain", label: "Penguatan (A)", unit: "×", min: 10, max: 1e7, scale: "log" },
  { key: "saturationVoltage", label: "Batas saturasi (±)", unit: "V", min: 0.5, max: 24, scale: "linear" },
] as const;
const CRYSTAL_FIELDS = [
  { key: "frequency", label: "Frekuensi resonansi", unit: "Hz", min: 1, max: 1e7, scale: "log" },
  { key: "capacitance", label: "Kapasitansi ekuivalen", unit: "F", min: 1e-12, max: 1e-6, scale: "log" },
  { key: "resistance", label: "Resistansi seri (ESR)", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
] as const;
const FUSE_FIELDS = [
  { key: "rating", label: "Rating arus putus", unit: "A", min: 0.001, max: 10, scale: "log" },
  { key: "resistance", label: "Resistansi (sebelum putus)", unit: "Ω", min: 0.01, max: 10, scale: "log" },
] as const;
const LAMP_FIELDS = [{ key: "resistance", label: "Resistansi filamen", unit: "Ω", min: 1, max: 1e5, scale: "log" }] as const;
const SPEAKER_FIELDS = [
  { key: "resistance", label: "Resistansi kumparan", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "inductance", label: "Induktansi", unit: "H", min: 1e-6, max: 1, scale: "log" },
] as const;
const DIODE_FIELDS = [
  { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 3, scale: "linear" },
  { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "maxCurrent", label: "Batas arus aman", unit: "A", min: 1e-4, max: 10, scale: "log" },
] as const;
const LDR_FIELDS = [
  { key: "darkResistance", label: "Resistansi gelap", unit: "Ω", min: 1e3, max: 1e8, scale: "log" },
  { key: "illuminatedResistance", label: "Resistansi terang", unit: "Ω", min: 1, max: 1e5, scale: "log" },
  { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
] as const;
const PHOTODIODE_FIELDS = [
  { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
  { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "shortCircuitCurrent", label: "Arus hubung singkat (100%)", unit: "A", min: 1e-6, max: 0.1, scale: "log" },
  { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
] as const;
const RL_FIELDS = [
  { key: "resistance", label: "Resistansi", unit: "Ω", min: 0.1, max: 1e5, scale: "log" },
  { key: "inductance", label: "Induktansi", unit: "H", min: 1e-6, max: 10, scale: "log" },
] as const;

function sineGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfW: number, amp: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  for (let x = -halfW; x <= halfW; x += 2) {
    const y = amp * Math.sin(((x + halfW) / (2 * halfW)) * Math.PI * 2);
    if (x === -halfW) ctx.moveTo(cx + x, cy + y);
    else ctx.lineTo(cx + x, cy + y);
  }
  ctx.stroke();
}

function squareGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfW: number, amp: number, color: string): void {
  line(ctx, [[cx - halfW, cy + amp], [cx - halfW / 2, cy + amp], [cx - halfW / 2, cy - amp], [cx + halfW / 2, cy - amp], [cx + halfW / 2, cy + amp]], color);
}
function triangleGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfW: number, amp: number, color: string): void {
  line(ctx, [[cx - halfW, cy + amp], [cx, cy - amp], [cx + halfW, cy + amp]], color);
}
function arrowRight(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfW: number, color: string): void {
  line(ctx, [[cx - halfW, cy], [cx + halfW, cy]], color);
  line(ctx, [[cx + halfW - 6, cy - 5], [cx + halfW, cy]], color);
  line(ctx, [[cx + halfW - 6, cy + 5], [cx + halfW, cy]], color);
}
function arrowDown(ctx: CanvasRenderingContext2D, cx: number, cy: number, halfH: number, color: string): void {
  line(ctx, [[cx, cy - halfH], [cx, cy + halfH]], color);
  line(ctx, [[cx - 5, cy + halfH - 6], [cx, cy + halfH]], color);
  line(ctx, [[cx + 5, cy + halfH - 6], [cx, cy + halfH]], color);
}
function diamondBody(ctx: CanvasRenderingContext2D, style: SymbolStyle): void {
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(18, 0);
  ctx.lineTo(0, 20);
  ctx.lineTo(-18, 0);
  ctx.closePath();
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}
function boxBody(ctx: CanvasRenderingContext2D, style: SymbolStyle, halfW: number, halfH: number): void {
  ctx.beginPath();
  ctx.rect(-halfW, -halfH, halfW * 2, halfH * 2);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}
function groundHatch(ctx: CanvasRenderingContext2D, style: SymbolStyle, cx: number, topY: number, widths: readonly number[], gap: number): void {
  widths.forEach((w, i) => {
    line(ctx, [[cx - w / 2, topY + i * gap], [cx + w / 2, topY + i * gap]], style.ink);
  });
}

// ============================== SUMBER DC ==============================

function voltageVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Sumber Tegangan & Arus", prefix: "V", description: "Sumber tegangan DC (gaya simbol pustaka)",
    pins: TWO_PIN_HORIZONTAL("+", "-"),
    defaultProps: { voltage: 5 }, defaultRotation: 0, fields: [...VOLTAGE_FIELDS],
    summary: (p: { voltage: number }) => formatSI(p.voltage, "V"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const voltageSourcePlusMinus = voltageVariant("voltageSourcePlusMinus", "Sumber Tegangan (lingkaran +−)", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  symbolText(ctx, "+", 0, -6, 14, s.ink);
  symbolText(ctx, "−", 0, 11, 14, s.ink);
});
export const voltageSourceCirclePm = voltageVariant("voltageSourceCirclePm", "Sumber Tegangan (titik +−)", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  symbolText(ctx, "+", -11, -10, 12, s.ink);
  symbolText(ctx, "−", -11, 13, 12, s.ink);
});
export const voltageSourceDiamond = voltageVariant("voltageSourceDiamond", "Sumber Tegangan (belah ketupat)", (ctx, s) => {
  leads(ctx, s, 18);
  diamondBody(ctx, s);
});
export const voltageSourceDiamondPm = voltageVariant("voltageSourceDiamondPm", "Sumber Tegangan (belah ketupat +−)", (ctx, s) => {
  leads(ctx, s, 18);
  diamondBody(ctx, s);
  symbolText(ctx, "+", 0, -6, 13, s.ink);
  symbolText(ctx, "−", 0, 11, 13, s.ink);
});
export const voltageSourceBlock = voltageVariant("voltageSourceBlock", "Sumber Daya (blok)", (ctx, s) => {
  leads(ctx, s, 22);
  boxBody(ctx, s, 22, 12);
  line(ctx, [[0, -12], [0, -6]], s.ink);
  line(ctx, [[0, 12], [0, 6]], s.ink);
});
export const voltageSourceV = voltageVariant("voltageSourceV", "Sumber Tegangan (V)", (ctx, s) => {
  line(ctx, [[-40, -16], [-16, -16]], s.leadA);
  line(ctx, [[16, -16], [40, -16]], s.leadB);
  line(ctx, [[-16, -16], [0, 14], [16, -16]], s.ink);
  symbolText(ctx, "+", -14, -22, 12, s.ink);
  symbolText(ctx, "−", 14, -22, 12, s.ink);
});

function currentVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Sumber Tegangan & Arus", prefix: "I", description: "Sumber arus DC (gaya simbol pustaka)",
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { current: 0.01 }, defaultRotation: 0, fields: [...CURRENT_FIELDS],
    summary: (p: { current: number }) => formatSI(p.current, "A"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const currentSourceCircleArrow = currentVariant("currentSourceCircleArrow", "Sumber Arus (panah lingkaran)", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  arrowRight(ctx, 0, 0, 10, s.ink);
});
export const currentSourceCircleDown = currentVariant("currentSourceCircleDown", "Sumber Arus (panah bawah)", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  arrowDown(ctx, 0, 0, 10, s.ink);
});
export const currentSourceDiamond = currentVariant("currentSourceDiamond", "Sumber Arus (belah ketupat)", (ctx, s) => {
  leads(ctx, s, 18);
  diamondBody(ctx, s);
  arrowDown(ctx, 0, 0, 11, s.ink);
});

// ============================== SUMBER AC ==============================

function acVariant<K extends ComponentType>(
  type: K, name: string, description: string, waveform: string, draw: DrawFn,
): ComponentDefinition<K> {
  return {
    type, name, category: "Sumber Tegangan & Arus", prefix: "V", description,
    pins: TWO_PIN_HORIZONTAL("+", "-"),
    defaultProps: { amplitude: 5, frequency: 1, offset: 0, waveform },
    defaultRotation: 0, fields: [...AC_FIELDS],
    summary: (p: { amplitude: number; frequency: number }) => `${formatSI(p.amplitude, "V")} ${formatSI(p.frequency, "Hz")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function acCircle<K extends ComponentType>(type: K, name: string, waveform: string, glyph: "sine" | "square" | "triangle" | "stepUp" | "stepDown" | "pulse" | "pulseDown"): ComponentDefinition<K> {
  return acVariant(type, name, "Sumber AC lingkaran dari pustaka", waveform, (ctx, s) => {
    leads(ctx, s, 17);
    circleBody(ctx, s, 17);
    if (glyph === "sine") sineGlyph(ctx, 0, 0, 10, 6, s.ink);
    else if (glyph === "square") squareGlyph(ctx, 0, 0, 10, 6, s.ink);
    else if (glyph === "triangle") triangleGlyph(ctx, 0, 0, 10, 6, s.ink);
    else if (glyph === "stepUp") line(ctx, [[-10, 7], [-3, 7], [-3, -7], [10, -7]], s.ink);
    else if (glyph === "stepDown") line(ctx, [[-10, -7], [-3, -7], [-3, 7], [10, 7]], s.ink);
    else if (glyph === "pulse") line(ctx, [[-10, 7], [-5, 7], [-5, -7], [3, -7], [3, 7], [10, 7]], s.ink);
    else line(ctx, [[-10, -7], [-5, -7], [-5, 7], [3, 7], [3, -7], [10, -7]], s.ink);
  });
}

export const acSourceCircle = acCircle("acSourceCircle", "Sumber AC (sinus lingkaran)", "sine", "sine");
export const acSourceSquareCircle = acCircle("acSourceSquareCircle", "Sumber AC Kotak (lingkaran)", "square", "square");
export const acSourceTriangleCircle = acCircle("acSourceTriangleCircle", "Sumber AC Segitiga (lingkaran)", "triangle", "triangle");
export const acSourceStepCircle = acCircle("acSourceStepCircle", "Sumber Pulsa (tangga naik)", "square", "stepUp");
export const acSourceStepDownCircle = acCircle("acSourceStepDownCircle", "Sumber Pulsa (tangga turun)", "square", "stepDown");
export const acSourcePulseCircle = acCircle("acSourcePulseCircle", "Sumber Pulsa (kotak)", "square", "pulse");
export const acSourcePulseDownCircle = acCircle("acSourcePulseDownCircle", "Sumber Pulsa (kotak bawah)", "square", "pulseDown");

export const acSourceBlock = acVariant("acSourceBlock", "Sumber AC (blok)", "Sumber AC berbentuk blok dengan glif sinus", "sine", (ctx, s) => {
  leads(ctx, s, 24);
  boxBody(ctx, s, 24, 12);
  sineGlyph(ctx, -6, 0, 9, 5, s.ink);
});
export const acSourceInline = acVariant("acSourceInline", "Sumber AC (inline)", "Glif sinus inline sebagai sumber AC", "sine", (ctx, s) => {
  line(ctx, [[-40, 0], [-16, 0]], s.leadA);
  line(ctx, [[16, 0], [40, 0]], s.leadB);
  sineGlyph(ctx, 0, 0, 16, 8, s.ink);
});
export const functionGenerator = acVariant("functionGenerator", "Generator Fungsi", "Sumber AC dengan glif bentuk gelombang campuran", "triangle", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  sineGlyph(ctx, 0, -5, 9, 4, s.ink);
  squareGlyph(ctx, 0, 5, 9, 4, s.ink);
});

// ============================== BATERAI ==============================

function batteryVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Baterai & Sel Surya", prefix: "BT", description: "Baterai (gaya simbol pustaka): sumber DC dengan resistansi internal",
    pins: TWO_PIN_HORIZONTAL("+", "-"),
    defaultProps: { voltage: 9, internalResistance: 1 },
    defaultRotation: 0, fields: [...BATTERY_FIELDS],
    summary: (p: { voltage: number; internalResistance: number }) => `${formatSI(p.voltage, "V")} / ${formatSI(p.internalResistance, "Ω")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function platePair(ctx: CanvasRenderingContext2D, s: SymbolStyle, xLong: number, xShort: number): void {
  line(ctx, [[xLong, -13], [xLong, 13]], s.ink);
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.rect(xShort - 2, -6, 4, 12);
  ctx.fill();
}

export const batteryCell = batteryVariant("batteryCell", "Baterai (sel tunggal)", (ctx, s) => {
  leads(ctx, s, 8);
  platePair(ctx, s, -8, 0);
  symbolText(ctx, "+", -14, -16, 12, s.ink);
});
export const batteryStack = batteryVariant("batteryStack", "Baterai (tumpukan sel)", (ctx, s) => {
  leads(ctx, s, 22);
  platePair(ctx, s, -22, -14);
  platePair(ctx, s, -6, 2);
  platePair(ctx, s, 10, 18);
  symbolText(ctx, "+", -24, -16, 12, s.ink);
});
export const batteryAdjustable = batteryVariant("batteryAdjustable", "Baterai (dapat diatur)", (ctx, s) => {
  leads(ctx, s, 14);
  platePair(ctx, s, -14, -6);
  ctx.save();
  ctx.setLineDash([4, 3]);
  line(ctx, [[6, -13], [6, 13]], s.ink);
  ctx.restore();
  platePair(ctx, s, 14, 20);
  line(ctx, [[0, 15], [0, 23]], s.ink);
  line(ctx, [[-5, 19], [0, 24]], s.ink);
  line(ctx, [[5, 19], [0, 24]], s.ink);
});
export const batteryV = batteryVariant("batteryV", "Baterai (V zigzag)", (ctx, s) => {
  line(ctx, [[-40, -16], [-18, -16]], s.leadA);
  line(ctx, [[18, -16], [40, -16]], s.leadB);
  line(ctx, [[-18, -16], [0, 14], [18, -16]], s.ink);
  line(ctx, [[-12, 2], [-8, -3], [-4, 3], [0, -3], [4, 3], [8, -3], [12, 2]], s.ink);
  symbolText(ctx, "+", -20, -20, 12, s.ink);
  symbolText(ctx, "−", 20, -20, 12, s.ink);
});
export const batteryBlock = batteryVariant("batteryBlock", "Baterai (blok)", (ctx, s) => {
  leads(ctx, s, 24);
  boxBody(ctx, s, 24, 14);
  platePair(ctx, s, -12, -4);
  platePair(ctx, s, 4, 12);
});

// ============================== ANTENA ==============================

const ANTENNA_PINS_SIG_REF: readonly PinDefinition[] = [
  { id: "sig", name: "Sinyal", offset: { x: 0, y: 2 } },
  { id: "ref", name: "Referensi", offset: { x: 1, y: 2 } },
];
const ANTENNA_PINS_PAIR: readonly PinDefinition[] = [
  { id: "sig", name: "Sinyal", offset: { x: -1, y: 2 } },
  { id: "ref", name: "Referensi", offset: { x: 1, y: 2 } },
];

function antennaVariant<K extends ComponentType>(
  type: K, name: string, description: string, pins: readonly PinDefinition[], draw: DrawFn,
): ComponentDefinition<K> {
  return {
    type, name, category: "Antena", prefix: "ANT", description,
    pins,
    defaultProps: { amplitude: 1, frequency: 100e6, offset: 0, waveform: "sine" },
    defaultRotation: 0, fields: [...AC_FIELDS],
    summary: (p: { amplitude: number; frequency: number }) => `${formatSI(p.amplitude, "V")} ${formatSI(p.frequency, "Hz")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function refStub(ctx: CanvasRenderingContext2D, style: SymbolStyle, grounded: boolean): void {
  line(ctx, [[20, 40], [20, 24]], style.leadB);
  if (grounded) groundHatch(ctx, style, 20, 26, [16, 10, 5], 5);
}

export const antennaY = antennaVariant("antennaY", "Antena Y", "Antena bentuk Y: output sinyal AC antara pin sinyal dan referensi", ANTENNA_PINS_SIG_REF, (ctx, s) => {
  line(ctx, [[0, 40], [0, 0]], s.leadA);
  line(ctx, [[0, 0], [-20, -20]], s.ink);
  line(ctx, [[0, 0], [20, -20]], s.ink);
  refStub(ctx, s, false);
});
export const antennaDipole = antennaVariant("antennaDipole", "Antena Dipol", "Antena dipol segitiga: output sinyal AC antara kedua kaki", ANTENNA_PINS_SIG_REF, (ctx, s) => {
  ctx.beginPath();
  ctx.moveTo(-20, -22);
  ctx.lineTo(20, -22);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[0, 4], [0, 40]], s.leadA);
  refStub(ctx, s, false);
});
export const antennaLoop = antennaVariant("antennaLoop", "Antena Loop", "Antena loop melingkar terbuka di bawah", ANTENNA_PINS_PAIR, (ctx, s) => {
  ctx.beginPath();
  ctx.arc(0, -8, 17, Math.PI * 0.15, Math.PI * 1.85);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-14, 6], [-16, 24], [-20, 40]], s.leadA);
  line(ctx, [[14, 6], [16, 24], [20, 40]], s.leadB);
});
export const antennaDiamondLoop = antennaVariant("antennaDiamondLoop", "Antena Loop Belah Ketupat", "Antena loop belah ketupat dengan dua kaki bawah", ANTENNA_PINS_PAIR, (ctx, s) => {
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(20, -12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-20, -12);
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-8, 2], [-14, 22], [-20, 40]], s.leadA);
  line(ctx, [[8, 2], [14, 22], [20, 40]], s.leadB);
});
export const antennaMonopole = antennaVariant("antennaMonopole", "Antena Monopol", "Antena monopol dengan bidang ground", ANTENNA_PINS_SIG_REF, (ctx, s) => {
  ctx.beginPath();
  ctx.arc(0, -14, 11, 0, Math.PI * 2);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[11, -14], [28, -14]], s.leadA);
  line(ctx, [[0, -3], [0, 40]], s.leadA);
  refStub(ctx, s, true);
});
export const antennaTerminal = antennaVariant("antennaTerminal", "Terminal Antena", "Terminal antena berlingkar dengan ground", ANTENNA_PINS_SIG_REF, (ctx, s) => {
  ctx.beginPath();
  ctx.arc(0, -16, 13, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -16, 6, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[0, -3], [0, 40]], s.leadA);
  refStub(ctx, s, true);
});

// ============================== METER ==============================

function meterCircle(ctx: CanvasRenderingContext2D, style: SymbolStyle): void {
  leads(ctx, style, 17);
  circleBody(ctx, style, 17);
}

export const ammeterArrow = {
  type: "ammeterArrow", name: "Amperemeter (panah)", category: "Meter & Pengukur", prefix: "A",
  description: "Mengukur arus yang melewatinya (dipasang seri)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 0.01 }, defaultRotation: 0, fields: [...AMMETER_FIELDS],
  summary: (p: { resistance: number }) => `R ${formatSI(p.resistance, "Ω")}`,
  draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => {
    meterCircle(ctx, style);
    arrowDown(ctx, 0, 0, 10, style.ink);
  },
} as unknown as ComponentDefinition<"ammeterArrow">;

export const ammeterNeedle = {
  type: "ammeterNeedle", name: "Amperemeter Jarum", category: "Meter & Pengukur", prefix: "A",
  description: "Amperemeter analog: jarum menyimpang mengikuti arus yang melewatinya",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 0.01 }, defaultRotation: 0, fields: [...AMMETER_FIELDS],
  summary: (p: { resistance: number }) => `R ${formatSI(p.resistance, "Ω")}`,
  draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle, reading?: { current?: number }) => {
    meterCircle(ctx, style);
    const frac = Math.min(1, Math.abs(reading?.current ?? 0) / 0.1);
    const ang = (-210 + frac * 120) * (Math.PI / 180);
    const r = 12;
    line(ctx, [[Math.cos(ang) * r, Math.sin(ang) * r], [0, 4]], style.ink);
    jointDot(ctx, 0, 4, style);
    for (const deg of [-210, -150, -90]) {
      const a = deg * (Math.PI / 180);
      line(ctx, [[Math.cos(a) * 15, 4 + Math.sin(a) * 15], [Math.cos(a) * 12, 4 + Math.sin(a) * 12]], style.ink);
    }
  },
} as unknown as ComponentDefinition<"ammeterNeedle">;

function voltmeterVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Meter & Pengukur", prefix: "VM", description: "Mengukur tegangan antar kedua terminal (dipasang paralel)",
    pins: TWO_PIN_HORIZONTAL("+", "-"),
    defaultProps: { internalResistance: 1e6 }, defaultRotation: 0, fields: [...VOLTMETER_FIELDS],
    summary: (p: { internalResistance: number }) => formatSI(p.internalResistance, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const voltmeterHalf = voltmeterVariant("voltmeterHalf", "Voltmeter (garis tengah)", (ctx, s) => {
  meterCircle(ctx, s);
  line(ctx, [[-17, 0], [17, 0]], s.ink);
  symbolText(ctx, "V", 0, 11, 13, s.ink);
});
export const voltmeterStep = voltmeterVariant("voltmeterStep", "Voltmeter (tangga)", (ctx, s) => {
  meterCircle(ctx, s);
  line(ctx, [[-11, 9], [-3, 9], [-3, -9], [11, -9]], s.ink);
});

function thermistorVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Sensor", prefix: "TH", description: "Termistor NTC dalam lingkaran: R = R25 · exp(β·(1/T − 1/298,15))",
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { resistanceAt25: 10000, temperature: 25, beta: 3950 },
    defaultRotation: 0, fields: [...THERMISTOR_FIELDS],
    summary: (p: { resistanceAt25: number }) => formatSI(p.resistanceAt25, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function zigzagInCircle(ctx: CanvasRenderingContext2D, s: SymbolStyle): void {
  leads(ctx, s, 16);
  circleBody(ctx, s, 16);
  line(ctx, [[-11, 0], [-7, -7], [-2, 7], [3, -7], [8, 7], [11, 0]], s.ink);
}

export const thermistorCircle = thermistorVariant("thermistorCircle", "Termistor (lingkaran)", (ctx, s) => {
  zigzagInCircle(ctx, s);
});
export const thermistorArrowCircle = thermistorVariant("thermistorArrowCircle", "Termistor (panah lingkaran)", (ctx, s) => {
  zigzagInCircle(ctx, s);
  line(ctx, [[6, 14], [14, 20]], s.ink);
  line(ctx, [[14, 20], [8, 20]], s.ink);
  line(ctx, [[14, 20], [13, 15]], s.ink);
});

// ============================== OPAMP VARIAN ==============================

const OPAMP_PINS: readonly PinDefinition[] = [
  { id: "inp", name: "Non-inverting (+)", offset: { x: -2, y: -1 } },
  { id: "inn", name: "Inverting (−)", offset: { x: -2, y: 1 } },
  { id: "out", name: "Output", offset: { x: 2, y: 0 } },
  { id: "ref", name: "REF (Ground)", offset: { x: 0, y: 2 } },
];

function opampLeads(ctx: CanvasRenderingContext2D, s: SymbolStyle): void {
  line(ctx, [[-40, -20], [-16, -20]], s.leadB);
  line(ctx, [[-40, 20], [-16, 20]], s.leadA);
  line(ctx, [[16, 0], [40, 0]], s.leadA);
  line(ctx, [[0, 18], [0, 40]], s.ink);
}

function bodyPoly(ctx: CanvasRenderingContext2D, s: SymbolStyle, pts: readonly (readonly [number, number])[]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
}

function opampVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "IC & Penguat", prefix: "OP", description,
    pins: OPAMP_PINS,
    defaultProps: { gain: 100000, saturationVoltage: 12 },
    defaultRotation: 0, fields: [...OPAMP_FIELDS],
    summary: (p: { saturationVoltage: number }) => `±${formatSI(p.saturationVoltage, "V")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const opampAnsi = opampVariant("opampAnsi", "Op-Amp (ANSI)", "Op-amp segitiga ANSI", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -18], [16, 0], [-16, 18]]);
  symbolText(ctx, "−", -8, -9, 14, s.ink);
  symbolText(ctx, "+", -8, 10, 14, s.ink);
});
export const opampComparator = opampVariant("opampComparator", "Komparator (segitiga)", "Komparator segitiga dengan penanda bawah", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -18], [16, 0], [-16, 18]]);
  symbolText(ctx, "−", -8, -9, 14, s.ink);
  symbolText(ctx, "+", -8, 10, 14, s.ink);
  line(ctx, [[0, 14], [0, 20]], s.ink);
  line(ctx, [[-4, 17], [0, 21]], s.ink);
  line(ctx, [[4, 17], [0, 21]], s.ink);
});
export const opampWide = opampVariant("opampWide", "Op-Amp (segitiga lebar)", "Op-amp segitiga lebar dengan centang sisi", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-18, -20], [18, 0], [-18, 20]]);
  symbolText(ctx, "−", -9, -10, 14, s.ink);
  symbolText(ctx, "+", -9, 11, 14, s.ink);
  line(ctx, [[-18, -8], [-23, -8]], s.ink);
  line(ctx, [[-18, 8], [-23, 8]], s.ink);
});
export const opampTrapezoid = opampVariant("opampTrapezoid", "Op-Amp (trapesium)", "Op-amp bentuk trapesium", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -16], [16, -9], [16, 9], [-16, 16]]);
  symbolText(ctx, "−", -8, -7, 13, s.ink);
  symbolText(ctx, "+", -8, 10, 13, s.ink);
});
export const opampTrapezoidOut = opampVariant("opampTrapezoidOut", "Op-Amp (trapesium pin)", "Op-amp trapesium dengan pin output menonjol", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -16], [14, -9], [14, 9], [-16, 16]]);
  symbolText(ctx, "−", -8, -7, 13, s.ink);
  symbolText(ctx, "+", -8, 10, 13, s.ink);
});
export const opampTrapezoidDots = opampVariant("opampTrapezoidDots", "Op-Amp (trapesium titik)", "Op-amp trapesium dengan titik terminal", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -16], [16, -9], [16, 9], [-16, 16]]);
  jointDot(ctx, -16, -16, s);
  jointDot(ctx, -16, 16, s);
  symbolText(ctx, "−", -8, -7, 13, s.ink);
  symbolText(ctx, "+", -8, 10, 13, s.ink);
});
export const bufferBlock = opampVariant("bufferBlock", "Buffer (pentagon)", "Buffer bentuk pentagon (model op-amp pengikut)", (ctx, s) => {
  opampLeads(ctx, s);
  bodyPoly(ctx, s, [[-16, -16], [-2, -16], [16, 0], [-2, 16], [-16, 16]]);
  symbolText(ctx, "+", -9, 10, 13, s.ink);
});

// ============================== KRISTAL ==============================

function crystalVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Kristal", prefix: "X", description: "Resonator kristal: seri RLC dengan f = 1/(2π√(LC))",
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { frequency: 1000, capacitance: 20e-12, resistance: 10 },
    defaultRotation: 0, fields: [...CRYSTAL_FIELDS],
    summary: (p: { frequency: number }) => formatSI(p.frequency, "Hz"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function rectStroke(ctx: CanvasRenderingContext2D, s: SymbolStyle, x: number, y: number, w: number, h: number): void {
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
}

export const crystalBars = crystalVariant("crystalBars", "Kristal (batang)", (ctx, s) => {
  leads(ctx, s, 20);
  rectStroke(ctx, s, -16, -12, 10, 24);
  rectStroke(ctx, s, 6, -12, 10, 24);
});
export const crystalCircle = crystalVariant("crystalCircle", "Kristal (lingkaran)", (ctx, s) => {
  leads(ctx, s, 17);
  circleBody(ctx, s, 17);
  line(ctx, [[-6, -15], [-6, 15]], s.ink);
  rectStroke(ctx, s, 1, -9, 9, 18);
  jointDot(ctx, -9, 10, s);
});
export const crystalOval = crystalVariant("crystalOval", "Kristal (oval)", (ctx, s) => {
  leads(ctx, s, 20);
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-3, -10], [-3, 10]], s.ink);
  jointDot(ctx, -11, 0, s);
  jointDot(ctx, 11, 0, s);
});
export const crystalHolder = crystalVariant("crystalHolder", "Kristal (pemegang)", (ctx, s) => {
  line(ctx, [[-40, -20], [-8, -20], [-8, -10]], s.leadA);
  line(ctx, [[40, -20], [8, -20], [8, -10]], s.leadB);
  rectStroke(ctx, s, -16, -10, 32, 22);
  line(ctx, [[-16, 12], [16, 12]], s.ink);
  line(ctx, [[-8, 12], [-8, 20]], s.ink);
  line(ctx, [[8, 12], [8, 20]], s.ink);
});
export const crystalSmall = crystalVariant("crystalSmall", "Kristal (mini)", (ctx, s) => {
  leads(ctx, s, 16);
  rectStroke(ctx, s, -10, -7, 20, 14);
  line(ctx, [[-16, -10], [-16, 10]], s.ink);
  line(ctx, [[16, -10], [16, 10]], s.ink);
});
export const crystalTwin = crystalVariant("crystalTwin", "Kristal (ganda)", (ctx, s) => {
  leads(ctx, s, 22);
  rectStroke(ctx, s, -18, -9, 11, 18);
  rectStroke(ctx, s, 7, -9, 11, 18);
});

// ============================== SEKERING ==============================

function fuseVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Relai & Sekering", prefix: "F", description: "Sekering: putus otomatis bila arus melebihi rating",
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { rating: 0.5, resistance: 0.1 },
    defaultRotation: 0, fields: [...FUSE_FIELDS],
    summary: (p: { rating: number }) => formatSI(p.rating, "A"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const fuseCaps = fuseVariant("fuseCaps", "Sekering (tutup)", (ctx, s) => {
  leads(ctx, s, 22);
  rectStroke(ctx, s, -22, -7, 44, 14);
  line(ctx, [[-22, -11], [-22, 11]], s.ink);
  line(ctx, [[22, -11], [22, 11]], s.ink);
});
export const fuseLong = fuseVariant("fuseLong", "Sekering (panjang)", (ctx, s) => {
  leads(ctx, s, 26);
  rectStroke(ctx, s, -26, -5, 52, 10);
  line(ctx, [[-26, -9], [-26, 9]], s.ink);
  line(ctx, [[26, -9], [26, 9]], s.ink);
});

// ============================== LAMPU ==============================

function lampVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Lampu, Display & Beban", prefix: "LMP", description: "Lampu pijar: bercahaya makin terang mengikuti daya yang diserap",
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { resistance: 100 },
    defaultRotation: 0, fields: [...LAMP_FIELDS],
    summary: (p: { resistance: number }) => formatSI(p.resistance, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle, reading?: ComponentReading) => {
      const power = reading ? Math.max(0, reading.power) : 0;
      const glow = Math.min(0.85, Math.sqrt(power) * 0.35);
      draw(ctx, style);
      if (glow > 0) {
        ctx.save();
        ctx.globalAlpha = glow * 0.5;
        ctx.fillStyle = "#f5c542";
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  } as unknown as ComponentDefinition<K>;
}

function lampCircle(ctx: CanvasRenderingContext2D, s: SymbolStyle, r: number, leadHalf: number): void {
  line(ctx, [[-40, 0], [-leadHalf, 0]], s.leadA);
  line(ctx, [[leadHalf, 0], [40, 0]], s.leadB);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
}

export const lampStar = lampVariant("lampStar", "Lampu (bintang)", (ctx, s) => {
  lampCircle(ctx, s, 15, 15);
  for (const ang of [0, 60, 120]) {
    const a = (ang * Math.PI) / 180;
    const dx = Math.cos(a) * 11;
    const dy = Math.sin(a) * 11;
    line(ctx, [[-dx, -dy], [dx, dy]], s.ink);
  }
});
export const lampX = lampVariant("lampX", "Lampu (X)", (ctx, s) => {
  lampCircle(ctx, s, 15, 15);
  line(ctx, [[-10, -10], [10, 10]], s.ink);
  line(ctx, [[-10, 10], [10, -10]], s.ink);
});
export const lampXAlt = lampVariant("lampXAlt", "Lampu (X 2)", (ctx, s) => {
  lampCircle(ctx, s, 15, 15);
  line(ctx, [[-19, -19], [19, 19]], s.ink);
  line(ctx, [[-19, 19], [19, -19]], s.ink);
});
export const lampArc = lampVariant("lampArc", "Lampu (busur)", (ctx, s) => {
  lampCircle(ctx, s, 15, 15);
  ctx.beginPath();
  ctx.arc(0, 4, 10, Math.PI, 0);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const lampBlank = lampVariant("lampBlank", "Lampu (bulat)", (ctx, s) => {
  lampCircle(ctx, s, 13, 20);
});
export const lampInline = lampVariant("lampInline", "Lampu (inline)", (ctx, s) => {
  lampCircle(ctx, s, 10, 20);
});

// ============================== SPEAKER & HEADPHONE ==============================

function speakerVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Audio & Motor", prefix: "SPK", description,
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { resistance: 8, inductance: 0.001 },
    defaultRotation: 0, fields: [...SPEAKER_FIELDS],
    summary: (p: { resistance: number }) => formatSI(p.resistance, "Ω"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle, reading?: ComponentReading) => {
      draw(ctx, style);
      const level = Math.min(1, Math.abs(reading?.current ?? 0) * 20);
      if (level > 0.02) {
        ctx.strokeStyle = "#d97706";
        ctx.beginPath();
        ctx.arc(6, 0, 12, -0.7, 0.7);
        ctx.stroke();
      }
    },
  } as unknown as ComponentDefinition<K>;
}

function speakerCone(ctx: CanvasRenderingContext2D, s: SymbolStyle): void {
  line(ctx, [[-40, 0], [-14, 0]], s.leadA);
  ctx.beginPath();
  ctx.moveTo(-14, -15);
  ctx.lineTo(4, -8);
  ctx.lineTo(4, 8);
  ctx.lineTo(-14, 15);
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[4, 0], [40, 0]], s.leadB);
}

export const speakerHorn = speakerVariant("speakerHorn", "Speaker (terompet)", "Speaker dengan corong terompet (beban RL)", (ctx, s) => {
  speakerCone(ctx, s);
});
export const headphones = speakerVariant("headphones", "Headphone", "Headphone (beban RL, dua earphone)", (ctx, s) => {
  leads(ctx, s, 24);
  ctx.beginPath();
  ctx.arc(0, 2, 17, Math.PI * 1.08, Math.PI * 1.92);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-17, 6, 6, 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(17, 6, 6, 10, 0, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
function speakerDDraw(ctx: CanvasRenderingContext2D, s: SymbolStyle, pinsRight: boolean): void {
  ctx.beginPath();
  if (pinsRight) {
    // Datar di kiri, busur ke kanan (pin-pin di kanan)
    ctx.moveTo(-12, -16);
    ctx.arc(-12, 0, 16, -Math.PI / 2, Math.PI / 2);
  } else {
    // Busur ke kiri, datar di kanan (pin di kiri)
    ctx.moveTo(14, -16);
    ctx.arc(14, 0, 16, -Math.PI / 2, Math.PI / 2, true);
  }
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  if (pinsRight) {
    line(ctx, [[-40, 0], [-12, 0]], s.leadA);
    line(ctx, [[8, -8], [28, -8], [40, -4]], s.leadB);
    line(ctx, [[8, 8], [28, 8], [40, 4]], s.leadB);
  } else {
    line(ctx, [[-40, 0], [-2, 0]], s.leadA);
    line(ctx, [[14, 0], [40, 0]], s.leadB);
  }
}
export const speakerD = speakerVariant("speakerD", "Speaker (D)", "Speaker setengah lingkaran (beban RL)", (ctx, s) => speakerDDraw(ctx, s, false));
export const speakerDAlt = speakerVariant("speakerDAlt", "Speaker (D 2)", "Speaker setengah lingkaran dengan dua pin (beban RL)", (ctx, s) => speakerDDraw(ctx, s, true));
export const speakerDAlt2 = speakerVariant("speakerDAlt2", "Speaker (D 3)", "Speaker setengah lingkaran gaya ketiga (beban RL)", (ctx, s) => speakerDDraw(ctx, s, true));

// ============================== LED KUBAH / LDR / FOTODIODA ==============================

export const ledDome: ComponentDefinition<"ledDome"> = {
  type: "ledDome",
  name: "LED (kubah)",
  category: "Dioda & LED",
  prefix: "LED",
  description: "LED berkemasan kubah (model dioda pemancar cahaya)",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda"),
  defaultProps: { forwardVoltage: 2, onResistance: 10, maxCurrent: 0.02 },
  defaultRotation: 0,
  fields: [...DIODE_FIELDS],
  summary: (p) => `Vf ${formatSI(p.forwardVoltage, "V")}`,
  draw: (ctx, _p, style) => {
    line(ctx, [[-40, 0], [-10, 0]], style.leadA);
    line(ctx, [[10, 0], [40, 0]], style.leadB);
    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.lineTo(-12, -8);
    ctx.arc(0, -8, 12, Math.PI, 0);
    ctx.lineTo(12, 6);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.lineTo(-6, -2);
    ctx.arc(0, -2, 6, Math.PI, 0);
    ctx.lineTo(6, 6);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
  },
};

export const ldrBoxLight: ComponentDefinition<"ldrBoxLight"> = {
  type: "ldrBoxLight",
  name: "LDR (kotak cahaya)",
  category: "Sensor",
  prefix: "LDR",
  description: "Fotoresistor kotak dengan panah cahaya: resistansi turun saat terang",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { darkResistance: 1e6, illuminatedResistance: 100, lightLevel: 50 },
  defaultRotation: 0,
  fields: [...LDR_FIELDS],
  summary: (p) => `${p.lightLevel}%`,
  draw: (ctx, _props, style) => {
    leads(ctx, style, 20);
    ctx.beginPath();
    ctx.rect(-20, -11, 40, 22);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-12, 0], [-4, -6], [4, 0]], style.ink);
    line(ctx, [[10, -20], [15, -14]], style.ink);
    line(ctx, [[16, -20], [21, -14]], style.ink);
  },
};

export const photodiodeCircleArrows: ComponentDefinition<"photodiodeCircleArrows"> = {
  type: "photodiodeCircleArrows",
  name: "Fotodioda (lingkaran panah)",
  category: "Dioda & LED",
  prefix: "PD",
  description: "Fotodioda dalam lingkaran dengan dua panah cahaya masuk",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda"),
  defaultProps: { forwardVoltage: 0.7, onResistance: 10, shortCircuitCurrent: 0.001, lightLevel: 100 },
  defaultRotation: 0,
  fields: [...PHOTODIODE_FIELDS],
  summary: (p) => formatSI(p.shortCircuitCurrent, "A"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 16);
    circleBody(ctx, style, 16);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(8, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
    line(ctx, [[8, -10], [8, 10]], style.ink);
    line(ctx, [[-14, -14], [-9, -9]], style.ink);
    line(ctx, [[-8, -16], [-3, -11]], style.ink);
  },
};

// ============================== GROUND VARIAN ==============================

const GROUND_PIN: readonly PinDefinition[] = [{ id: "g", name: "0V", offset: { x: 0, y: -1 } }];

function groundVariant<K extends ComponentType>(type: K, name: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Ground", prefix: "GND", description: "Node referensi 0 V (gaya simbol pustaka)",
    pins: GROUND_PIN,
    defaultProps: {}, defaultRotation: 0,
    fields: [],
    summary: () => "0 V",
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function groundStem(ctx: CanvasRenderingContext2D, s: SymbolStyle, toY: number): void {
  line(ctx, [[0, -20], [0, toY]], s.leadA);
}

export const groundAnsi = groundVariant("groundAnsi", "Ground (ANSI)", (ctx, s) => {
  groundStem(ctx, s, 0);
  groundHatch(ctx, s, 0, 0, [28, 20, 12, 5], 6);
});
export const groundTriangle = groundVariant("groundTriangle", "Ground (segitiga)", (ctx, s) => {
  groundStem(ctx, s, -2);
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(15, 0);
  ctx.lineTo(0, 16);
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const groundChassis = groundVariant("groundChassis", "Ground Chassis", (ctx, s) => {
  groundStem(ctx, s, -2);
  line(ctx, [[-16, 0], [-9, 12]], s.ink);
  line(ctx, [[-4, 0], [3, 12]], s.ink);
  line(ctx, [[8, 0], [15, 12]], s.ink);
});
export const groundDouble = groundVariant("groundDouble", "Ground (2 garis)", (ctx, s) => {
  groundStem(ctx, s, 0);
  groundHatch(ctx, s, 0, 0, [26, 26], 8);
});
export const groundTriple = groundVariant("groundTriple", "Ground (3 garis)", (ctx, s) => {
  groundStem(ctx, s, 0);
  groundHatch(ctx, s, 0, 0, [26, 26, 26], 7);
});
export const groundQuad = groundVariant("groundQuad", "Ground (4 garis)", (ctx, s) => {
  groundStem(ctx, s, 0);
  groundHatch(ctx, s, 0, 0, [26, 26, 26, 26], 6);
});
export const groundMany = groundVariant("groundMany", "Ground (banyak garis)", (ctx, s) => {
  groundStem(ctx, s, -4);
  groundHatch(ctx, s, 0, 0, [26, 26, 26, 26, 26, 26, 26, 26], 4);
});

// ============================== TERMINAL & KONEKTOR ==============================

function connectorShortVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn, category: ComponentCategory = "Konektor & Soket"): ComponentDefinition<K> {
  return {
    type, name, category, prefix: "J", description,
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: {}, defaultRotation: 0,
    fields: [],
    summary: () => "0 Ω (penghubung)",
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const connectorBowtie = connectorShortVariant("connectorBowtie", "Konektor (pita)", "Penghubung kupu-kupu dua arah", (ctx, s) => {
  line(ctx, [[-40, 0], [-18, 0]], s.leadA);
  line(ctx, [[18, 0], [40, 0]], s.leadB);
  ctx.beginPath();
  ctx.arc(-14, 0, 4, 0, Math.PI * 2);
  ctx.arc(14, 0, 4, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-14, 0], [14, 0]], s.ink);
  line(ctx, [[-10, -5], [10, 5]], s.ink);
  line(ctx, [[-10, 5], [10, -5]], s.ink);
});
export const connectorDots = connectorShortVariant("connectorDots", "Konektor (titik ganda)", "Dua titik kontak pada satu penghantar", (ctx, s) => {
  leads(ctx, s, 20);
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.arc(-8, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 0, 7, 0, Math.PI * 2);
  ctx.fill();
});
export const connectorBlock = connectorShortVariant("connectorBlock", "Konektor (blok)", "Blok penghubung inline", (ctx, s) => {
  leads(ctx, s, 18);
  rectStroke(ctx, s, -18, -9, 36, 18);
});
export const connectorFork = connectorShortVariant("connectorFork", "Terminal Garpu", "Terminal garpu (spade) penghubung", (ctx, s) => {
  line(ctx, [[-40, 0], [10, 0]], s.leadA);
  line(ctx, [[10, 0], [30, -9]], s.ink);
  line(ctx, [[10, 0], [30, 9]], s.ink);
  line(ctx, [[30, -9], [40, 0]], s.ink);
  line(ctx, [[30, 9], [40, 0]], s.ink);
}, "Terminal");
export const connectorBlade = connectorShortVariant("connectorBlade", "Terminal Pisau", "Terminal pisau penghubung", (ctx, s) => {
  line(ctx, [[-40, 0], [4, 0]], s.leadA);
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.rect(4, -5, 32, 10);
  ctx.fill();
}, "Terminal");
export const connectorRing = connectorShortVariant("connectorRing", "Konektor (cincin)", "Penghubung cincin tebal", (ctx, s) => {
  leads(ctx, s, 15);
  ctx.save();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.restore();
});
export const connectorPlugOval = connectorShortVariant("connectorPlugOval", "Steker Oval", "Steker oval dua kontak (penghubung)", (ctx, s) => {
  line(ctx, [[-40, 0], [-20, 0]], s.leadA);
  line(ctx, [[20, 0], [40, 0]], s.leadB);
  ctx.beginPath();
  ctx.rect(-20, -11, 40, 22);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  jointDot(ctx, -9, 0, s);
  jointDot(ctx, 9, 0, s);
});

const T_PINS_UP: readonly PinDefinition[] = [
  { id: "a", name: "Kiri", offset: { x: -2, y: 0 } },
  { id: "b", name: "Kanan", offset: { x: 2, y: 0 } },
  { id: "c", name: "Batang", offset: { x: 0, y: -1 } },
];
const T_PINS_DOWN: readonly PinDefinition[] = [
  { id: "a", name: "Kiri", offset: { x: -2, y: 0 } },
  { id: "b", name: "Kanan", offset: { x: 2, y: 0 } },
  { id: "c", name: "Batang", offset: { x: 0, y: 1 } },
];

function terminalTVariant<K extends ComponentType>(type: K, name: string, up: boolean): ComponentDefinition<K> {
  return {
    type, name, category: "Terminal", prefix: "T", description: "Terminal T: ketiga ujung terhubung (sambungan)",
    pins: up ? T_PINS_UP : T_PINS_DOWN,
    defaultProps: {}, defaultRotation: 0,
    fields: [],
    summary: () => "0 Ω (sambungan)",
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => {
      line(ctx, [[-40, 0], [40, 0]], style.ink);
      if (up) line(ctx, [[0, 0], [0, -20]], style.leadA);
      else line(ctx, [[0, 0], [0, 20]], style.leadB);
    },
  } as unknown as ComponentDefinition<K>;
}

export const terminalTUp = terminalTVariant("terminalTUp", "Terminal T Tegak", true);
export const terminalTDown = terminalTVariant("terminalTDown", "Terminal T Terbalik", false);

function jumperVariant<K extends ComponentType>(type: K, name: string, closed: boolean, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Konektor & Soket", prefix: "J", description: closed ? "Jumper tertutup: menghubung dua jalur (klik ganda untuk mengubah)" : "Jumper terputus: kedua jalur tidak terhubung (klik ganda untuk mengubah)",
    pins: [
      { id: "a", name: "Jalur 1", offset: { x: -2, y: 0 } },
      { id: "b", name: "Jalur 2", offset: { x: 2, y: 0 } },
    ],
    defaultProps: { closed },
    defaultRotation: 0,
    fields: [],
    summary: () => (closed ? "Tertutup" : "Terbuka"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function jumperDraw(linked: boolean): DrawFn {
  return (ctx, s) => {
    line(ctx, [[-40, 0], [-20, -12]], s.leadA);
    line(ctx, [[20, -12], [40, 0]], s.leadB);
    ctx.beginPath();
    ctx.arc(-20, -12, 6, 0, Math.PI * 2);
    ctx.arc(20, -12, 6, 0, Math.PI * 2);
    ctx.strokeStyle = s.ink;
    ctx.stroke();
    line(ctx, [[-14, -12], [14, -12]], s.ink);
    line(ctx, [[-20, -6], [-20, 12]], s.ink);
    line(ctx, [[20, -6], [20, 12]], s.ink);
    if (linked) {
      line(ctx, [[-20, 12], [20, 12]], s.ink);
      line(ctx, [[-4, -16], [4, -8]], s.ink);
      line(ctx, [[-4, -8], [4, -16]], s.ink);
    } else {
      line(ctx, [[-20, 12], [-4, 12]], s.ink);
      line(ctx, [[4, 12], [20, 12]], s.ink);
      line(ctx, [[-4, 12], [0, 16]], s.ink);
      line(ctx, [[4, 12], [0, 16]], s.ink);
    }
  };
}

export const connectorJumper = jumperVariant("connectorJumper", "Jumper Terhubung", true, jumperDraw(true));
export const connectorJumperOpen = jumperVariant("connectorJumperOpen", "Jumper Terputus", false, jumperDraw(false));

// Soket: pin-pin terisolasi (terikat sangat lemah ke pin pertama di solver)
function socketPins(count: number): readonly PinDefinition[] {
  if (count === 2) {
    return [
      { id: "a", name: "Kontak 1", offset: { x: -1, y: 1 } },
      { id: "b", name: "Kontak 2", offset: { x: 1, y: 1 } },
    ];
  }
  if (count === 3) {
    return [
      { id: "a", name: "Kontak 1", offset: { x: -1, y: 1 } },
      { id: "b", name: "Kontak 2", offset: { x: 0, y: 1 } },
      { id: "c", name: "Kontak 3", offset: { x: 1, y: 1 } },
    ];
  }
  return [
    { id: "a", name: "Kontak 1", offset: { x: 0, y: -1.5 } },
    { id: "b", name: "Kontak 2", offset: { x: 0, y: -0.5 } },
    { id: "c", name: "Kontak 3", offset: { x: 0, y: 0.5 } },
    { id: "d", name: "Kontak 4", offset: { x: 0, y: 1.5 } },
  ];
}

function socketVariant<K extends ComponentType>(type: K, name: string, pinCount: number, draw: DrawFn, category: ComponentCategory = "Konektor & Soket"): ComponentDefinition<K> {
  return {
    type, name, category, prefix: "X", description: "Soket/konektor fisik: kontak-kontaknya tersedia di palet untuk disambungkan",
    pins: socketPins(pinCount),
    defaultProps: {}, defaultRotation: 0,
    fields: [],
    summary: () => `${pinCount} kontak`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

function socketBase(ctx: CanvasRenderingContext2D, s: SymbolStyle): void {
  line(ctx, [[-20, 20], [-20, 12]], s.leadA);
  line(ctx, [[0, 20], [0, 20]], s.leadA);
  line(ctx, [[20, 20], [20, 12]], s.leadB);
}

export const socketUsb = socketVariant("socketUsb", "Soket USB", 2, (ctx, s) => {
  socketBase(ctx, s);
  rectStroke(ctx, s, -24, -8, 48, 16);
  rectStroke(ctx, s, -18, -4, 36, 8);
});
export const socketDsub = socketVariant("socketDsub", "Soket D-Sub", 2, (ctx, s) => {
  socketBase(ctx, s);
  rectStroke(ctx, s, -22, -14, 44, 26);
  ctx.beginPath();
  ctx.moveTo(-15, 6);
  ctx.lineTo(-10, -6);
  ctx.lineTo(10, -6);
  ctx.lineTo(15, 6);
  ctx.closePath();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketBottom = socketVariant("socketBottom", "Soket Bawah", 3, (ctx, s) => {
  line(ctx, [[-20, 20], [-20, 8]], s.leadA);
  line(ctx, [[0, 20], [0, 12]], s.leadA);
  line(ctx, [[20, 20], [20, 8]], s.leadB);
  ctx.beginPath();
  ctx.moveTo(-22, -12);
  ctx.lineTo(22, -12);
  ctx.lineTo(22, 6);
  ctx.lineTo(7, 6);
  ctx.lineTo(7, 12);
  ctx.lineTo(-7, 12);
  ctx.lineTo(-7, 6);
  ctx.lineTo(-22, 6);
  ctx.closePath();
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketStrip = socketVariant("socketStrip", "Soket Strip", 3, (ctx, s) => {
  socketBase(ctx, s);
  rectStroke(ctx, s, -26, -14, 52, 26);
  rectStroke(ctx, s, -20, -8, 8, 14);
  rectStroke(ctx, s, -3, -10, 6, 18);
  rectStroke(ctx, s, 12, -8, 8, 14);
});
function outletCircle(ctx: CanvasRenderingContext2D, s: SymbolStyle): void {
  line(ctx, [[-20, 20], [-20, 12]], s.leadA);
  line(ctx, [[0, 20], [0, 14]], s.leadB);
  line(ctx, [[20, 20], [20, 12]], s.leadB);
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
}
function slotRect(ctx: CanvasRenderingContext2D, s: SymbolStyle, x: number, y: number, w: number, h: number, rot = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  rectStroke(ctx, s, -w / 2, -h / 2, w, h);
  ctx.restore();
}
export const socketOutlet2 = socketVariant("socketOutlet2", "Soket Stopkontak (2)", 2, (ctx, s) => {
  outletCircle(ctx, s);
  slotRect(ctx, s, -8, -4, 7, 10);
  slotRect(ctx, s, 8, -4, 7, 10);
});
export const socketArc = socketVariant("socketArc", "Soket Busur", 2, (ctx, s) => {
  outletCircle(ctx, s);
  ctx.beginPath();
  ctx.arc(-9, 0, 6, Math.PI * 0.35, Math.PI * 1.65);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(9, 0, 6, -Math.PI * 0.65, Math.PI * 0.65);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketOutlet3 = socketVariant("socketOutlet3", "Soket Stopkontak (3)", 3, (ctx, s) => {
  outletCircle(ctx, s);
  slotRect(ctx, s, -8, -8, 7, 8);
  slotRect(ctx, s, 8, -8, 7, 8);
  ctx.beginPath();
  ctx.arc(0, 12, 5, Math.PI, 0);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketOutlet4 = socketVariant("socketOutlet4", "Soket Stopkontak (4)", 3, (ctx, s) => {
  outletCircle(ctx, s);
  slotRect(ctx, s, -9, -8, 7, 10, -0.5);
  slotRect(ctx, s, 9, -8, 7, 10, 0.5);
  slotRect(ctx, s, 0, 9, 8, 7);
});
export const socketOutlet5 = socketVariant("socketOutlet5", "Soket Stopkontak (5)", 3, (ctx, s) => {
  outletCircle(ctx, s);
  slotRect(ctx, s, -8, -9, 7, 8);
  slotRect(ctx, s, 8, -9, 7, 8);
  ctx.beginPath();
  ctx.arc(0, 13, 5, Math.PI, 0);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketOutlet6 = socketVariant("socketOutlet6", "Soket Stopkontak (6)", 3, (ctx, s) => {
  outletCircle(ctx, s);
  ctx.beginPath();
  ctx.arc(-9, -6, 6, Math.PI * 0.3, Math.PI * 1.2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(9, -6, 6, Math.PI * 1.8, Math.PI * 0.7);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 10, 6, Math.PI * 1.05, Math.PI * 1.95);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
});
export const socketOutlet7 = socketVariant("socketOutlet7", "Soket Stopkontak (7)", 3, (ctx, s) => {
  outletCircle(ctx, s);
  slotRect(ctx, s, -9, -8, 7, 9, -0.45);
  slotRect(ctx, s, 9, -8, 7, 9, 0.45);
  slotRect(ctx, s, 0, 10, 9, 6);
});
export const terminalBlock4 = socketVariant("terminalBlock4", "Blok Terminal (4)", 4, (ctx, s) => {
  rectStroke(ctx, s, -10, -38, 20, 76);
  for (const y of [-28, -9, 9, 28]) {
    line(ctx, [[-10, y], [10, y]], s.ink);
    jointDot(ctx, 0, y - 9, s);
  }
  line(ctx, [[-40, -30], [-10, -30]], s.leadA);
  line(ctx, [[10, -10], [40, -10]], s.leadA);
  line(ctx, [[-10, 10], [-40, 10]], s.leadB);
  line(ctx, [[10, 30], [40, 30]], s.leadB);
}, "Terminal");

// ============================== BEBAN LAIN ==============================

export const loadVariableBox: ComponentDefinition<"loadVariableBox"> = {
  type: "loadVariableBox",
  name: "Beban Variabel (kotak)",
  category: "Lampu, Display & Beban",
  prefix: "RL",
  description: "Beban kotak dengan hambatan zigzag dan penunjuk atur",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 100 },
  defaultRotation: 0,
  fields: [...LAMP_FIELDS],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 24);
    rectStroke(ctx, style, -24, -20, 48, 34);
    line(ctx, [[-18, -6], [-12, -16], [-6, 4], [0, -16], [6, 4], [12, -16], [18, -6]], style.ink);
    arrowDown(ctx, 0, 20, 6, style.ink);
  },
};

export const impedanceLoad: ComponentDefinition<"impedanceLoad"> = {
  type: "impedanceLoad",
  name: "Beban Impedansi (Z)",
  category: "Lampu, Display & Beban",
  prefix: "Z",
  description: "Beban impedansi umum (model RL: resistansi + induktansi)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 100, inductance: 0.01 },
  defaultRotation: 0,
  fields: [...RL_FIELDS],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style) => {
    leads(ctx, style, 22);
    rectStroke(ctx, style, -22, -22, 44, 44);
    symbolText(ctx, "Z", 0, 2, 26, style.ink);
  },
};


// ============================== IC VOLTAGE REGULATOR ==============================

const REGULATOR_FIELDS = [
  { key: "outputVoltage", label: "Tegangan output", unit: "V", min: 0.5, max: 37, scale: "log" },
] as const;

function regulatorDraw(tag: string, bottomLabel: string): DrawFn {
  return (ctx, s) => {
    ctx.beginPath();
    ctx.rect(-16, -12, 32, 26);
    ctx.fillStyle = s.paper;
    ctx.fill();
    ctx.strokeStyle = s.ink;
    ctx.stroke();
    line(ctx, [[-20, -20], [-9, -20], [-9, -12]], s.leadA);
    line(ctx, [[9, -12], [9, -20], [20, -20]], s.leadB);
    line(ctx, [[0, 14], [0, 20]], s.leadB);
    symbolText(ctx, "IN", -20, -25, 10, s.ink);
    symbolText(ctx, "OUT", 20, -25, 10, s.ink);
    symbolText(ctx, bottomLabel, 0, 30, 10, s.ink);
    symbolText(ctx, tag, 0, 4, 13, s.ink);
  };
}

function regulatorVariant<K extends ComponentType>(
  type: K, name: string, tag: string, description: string, bottomId: string, bottomName: string, bottomLabel: string, defaultVoltage: number, negative: boolean,
): ComponentDefinition<K> {
  return {
    type, name, category: "IC & Penguat", prefix: "IC", description,
    pins: [
      { id: "in", name: "Input", offset: { x: -1, y: -1 } },
      { id: "out", name: "Output", offset: { x: 1, y: -1 } },
      { id: bottomId, name: bottomName, offset: { x: 0, y: 1 } },
    ],
    defaultProps: { outputVoltage: defaultVoltage },
    defaultRotation: 0,
    // LM317 (adjustable): tegangan output dihitung dari R1 (OUT–ADJ) dan R2 (ADJ–GND), tidak diatur manual.
    fields: bottomId === "adj" ? [] : [...REGULATOR_FIELDS],
    summary: (p: { outputVoltage: number }) =>
      bottomId === "adj"
        ? "Vout = 1,25 × (1 + R2/R1)"
        : negative ? `−${formatSI(p.outputVoltage, "V")}` : formatSI(p.outputVoltage, "V"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => regulatorDraw(tag, bottomLabel)(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const voltageRegulator = regulatorVariant("voltageRegulator", "IC Voltage Regulator (Tetap)", "7805",
  "IC regulator tegangan tetap (mis. 7805): output dijaga pada tegangan pilihan selama Vin cukup; bila Vin kurang, output mengikuti Vin (dropout). Hubungkan pin GND ke ground",
  "gnd", "Ground", "GND", 5, false);
export const voltageRegulatorAdjustable = regulatorVariant("voltageRegulatorAdjustable", "IC Voltage Regulator (Adjustable)", "LM317",
  "IC regulator adjustable (LM317): Vout = 1,25 V × (1 + R2/R1). Pasang R1 antara OUT dan ADJ, lalu R2 (atau potensiometer) antara ADJ dan ground. Tanpa R1, output memakai 1,25 V",
  "adj", "Adjust", "ADJ", 1.25, false);
export const voltageRegulatorNegative = regulatorVariant("voltageRegulatorNegative", "IC Voltage Regulator (Negatif)", "79xx",
  "IC regulator tegangan negatif tetap (mis. 79xx): output negatif dijaga selama Vin cukup negatif. Hubungkan pin GND ke ground",
  "gnd", "Ground", "GND", 5, true);

export const VOLTAGE_REGULATOR_TYPES = new Set<string>([
  "voltageRegulator", "voltageRegulatorAdjustable", "voltageRegulatorNegative",
]);

// ============================== SET KELUARGA ==============================

export const VOLTAGE_SOURCE_VARIANT_TYPES = new Set<string>([
  "voltageSourcePlusMinus", "voltageSourceCirclePm", "voltageSourceDiamond",
  "voltageSourceDiamondPm", "voltageSourceBlock", "voltageSourceV",
]);
export const CURRENT_SOURCE_VARIANT_TYPES = new Set<string>([
  "currentSourceCircleArrow", "currentSourceCircleDown", "currentSourceDiamond",
]);
export const AC_SOURCE_VARIANT_TYPES = new Set<string>([
  "acSourceCircle", "acSourceSquareCircle", "acSourceTriangleCircle",
  "acSourceStepCircle", "acSourceStepDownCircle", "acSourcePulseCircle",
  "acSourcePulseDownCircle", "acSourceBlock", "acSourceInline", "functionGenerator",
]);
export const BATTERY_VARIANT_TYPES = new Set<string>([
  "batteryCell", "batteryStack", "batteryAdjustable", "batteryV", "batteryBlock",
]);
export const ANTENNA_TYPES = new Set<string>([
  "antennaY", "antennaDipole", "antennaLoop", "antennaDiamondLoop", "antennaMonopole", "antennaTerminal",
]);
export const AMMETER_VARIANT_TYPES = new Set<string>(["ammeterArrow", "ammeterNeedle"]);
export const VOLTMETER_VARIANT_TYPES = new Set<string>(["voltmeterHalf", "voltmeterStep"]);
export const THERMISTOR_CIRCLE_TYPES = new Set<string>(["thermistorCircle", "thermistorArrowCircle"]);
export const OPAMP_VARIANT_TYPES = new Set<string>([
  "opampAnsi", "opampComparator", "opampWide", "opampTrapezoid",
  "opampTrapezoidOut", "opampTrapezoidDots", "bufferBlock",
]);
export const CRYSTAL_VARIANT_TYPES = new Set<string>([
  "crystalBars", "crystalCircle", "crystalOval", "crystalHolder", "crystalSmall", "crystalTwin",
]);
export const FUSE_VARIANT_TYPES = new Set<string>(["fuseCaps", "fuseLong"]);
export const LAMP_VARIANT_TYPES = new Set<string>([
  "lampStar", "lampX", "lampXAlt", "lampArc", "lampBlank", "lampInline",
]);
export const SPEAKER_VARIANT_TYPES = new Set<string>([
  "speakerHorn", "headphones", "speakerD", "speakerDAlt", "speakerDAlt2",
]);
export const LED_DOME_TYPES = new Set<string>(["ledDome"]);
export const LDR_SOURCE_VARIANT_TYPES = new Set<string>(["ldrBoxLight"]);
export const PHOTODIODE_CIRCLE_TYPES = new Set<string>(["photodiodeCircleArrows"]);
export const GROUND_VARIANT_TYPES = new Set<string>([
  "groundAnsi", "groundTriangle", "groundChassis", "groundDouble",
  "groundTriple", "groundQuad", "groundMany",
]);
export const CONNECTOR_SHORT_TYPES = new Set<string>([
  "connectorBowtie", "connectorDots", "connectorBlock", "connectorFork",
  "connectorBlade", "connectorRing", "connectorPlugOval",
]);
export const TERMINAL_T_TYPES = new Set<string>(["terminalTUp", "terminalTDown"]);
export const CONNECTOR_SWITCH_TYPES = new Set<string>(["connectorJumper", "connectorJumperOpen"]);
export const SOCKET_TYPES = new Set<string>([
  "socketUsb", "socketDsub", "socketBottom", "socketStrip", "socketOutlet2",
  "socketArc", "socketOutlet3", "socketOutlet4", "socketOutlet5", "socketOutlet6",
  "socketOutlet7", "terminalBlock4",
]);
export const LOAD_BOX_TYPES = new Set<string>(["loadVariableBox"]);
export const IMPEDANCE_LOAD_TYPES = new Set<string>(["impedanceLoad"]);

import type { ComponentDefinition, ComponentReading, ComponentType, PinDefinition, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

/**
 * Varian semikonduktor dari pustaka komponen elektro: dioda & LED,
 * transistor/MOSFET gaya lain, tabung vakum, display seven-segment,
 * fototransistor dan LDR varian.
 */
type DrawFn = (ctx: CanvasRenderingContext2D, style: SymbolStyle) => void;
type DrawProp = (ctx: CanvasRenderingContext2D, props: unknown, style: SymbolStyle, reading?: ComponentReading) => void;

const DIODE_FIELDS = [
  { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 3, scale: "linear" },
  { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "maxCurrent", label: "Batas arus aman", unit: "A", min: 1e-4, max: 10, scale: "log" },
] as const;
const ZENER_FIELDS = [
  { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
  { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 100, scale: "log" },
  { key: "breakdownVoltage", label: "Tegangan breakdown (Vz)", unit: "V", min: 0.5, max: 100, scale: "linear" },
] as const;
const BJT_FIELDS = [
  { key: "thresholdVoltage", label: "Ambang V(B-E)", unit: "V", min: 0.1, max: 2, scale: "linear" },
  { key: "onResistance", label: "Resistansi C-E saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
] as const;
const MOS_FIELDS = [
  { key: "thresholdVoltage", label: "Tegangan ambang", unit: "V", min: 0.1, max: 10, scale: "linear" },
  { key: "onResistance", label: "Resistansi D-S saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
] as const;
const TRIODE_FIELDS = [
  { key: "thresholdVoltage", label: "Ambang V(grid−katoda)", unit: "V", min: 0, max: 30, scale: "linear" },
  { key: "onResistance", label: "Resistansi pelat-katoda (aktif)", unit: "Ω", min: 1, max: 1e6, scale: "log" },
] as const;
const PHOTODIODE_FIELDS = [
  { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
  { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  { key: "shortCircuitCurrent", label: "Arus hubung singkat (100%)", unit: "A", min: 1e-6, max: 0.1, scale: "log" },
  { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
] as const;
const PHOTOTRANS_FIELDS = [
  { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
  { key: "onResistance", label: "Resistansi C-E terang penuh", unit: "Ω", min: 1, max: 1e5, scale: "log" },
  { key: "offResistance", label: "Resistansi C-E gelap", unit: "Ω", min: 1e3, max: 1e9, scale: "log" },
] as const;
const LDR_FIELDS = [
  { key: "darkResistance", label: "Resistansi gelap", unit: "Ω", min: 1e3, max: 1e8, scale: "log" },
  { key: "illuminatedResistance", label: "Resistansi terang", unit: "Ω", min: 1, max: 1e5, scale: "log" },
  { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
] as const;
const SEVSEG_FIELDS = [
  { key: "segmentResistance", label: "Resistansi tiap segmen", unit: "Ω", min: 10, max: 1e5, scale: "log" },
] as const;

function diodeBody(ctx: CanvasRenderingContext2D, style: SymbolStyle, filled: boolean, bar: "plain" | "serif" | "double" | "hookL" | "hookR" | "tunnel"): void {
  leads(ctx, style, 10);
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(10, 0);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = style.ink;
    ctx.fill();
  } else {
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
  }
  const c = style.ink;
  if (bar === "plain") {
    line(ctx, [[10, -12], [10, 12]], c);
  } else if (bar === "serif") {
    line(ctx, [[10, -12], [10, 12]], c);
    line(ctx, [[10, -12], [5, -12]], c);
    line(ctx, [[10, 12], [5, 12]], c);
  } else if (bar === "double") {
    line(ctx, [[8, -12], [8, 12]], c);
    line(ctx, [[12, -12], [12, 12]], c);
  } else if (bar === "hookL") {
    line(ctx, [[10, -12], [10, 12]], c);
    line(ctx, [[10, -12], [4, -12]], c);
    line(ctx, [[4, -12], [4, -7]], c);
    line(ctx, [[10, 12], [4, 12]], c);
    line(ctx, [[4, 12], [4, 7]], c);
  } else if (bar === "hookR") {
    line(ctx, [[10, -12], [10, 12]], c);
    line(ctx, [[10, -12], [16, -12]], c);
    line(ctx, [[16, -12], [16, -7]], c);
    line(ctx, [[10, 12], [16, 12]], c);
    line(ctx, [[16, 12], [16, 7]], c);
  } else {
    // tunnel: bar miring berkait
    line(ctx, [[10, -12], [10, 12]], c);
    line(ctx, [[10, -12], [16, -16]], c);
    line(ctx, [[16, -16], [22, -10]], c);
  }
}

function lightArrows(ctx: CanvasRenderingContext2D, style: SymbolStyle, count: number): void {
  for (let i = 0; i < count; i++) {
    const x = -14 + i * 11;
    line(ctx, [[x - 5, -27], [x + 3, -16]], style.ink);
    line(ctx, [[x + 3, -16], [x - 2, -16]], style.ink);
    line(ctx, [[x + 3, -16], [x + 2, -20]], style.ink);
  }
}

function diodeVariant<K extends ComponentType>(
  type: K, name: string, prefix: string, description: string,
  draw: DrawFn, kind: "diode" | "zener" | "led" | "bidiode" | "bizener",
): ComponentDefinition<K> {
  const isZener = kind === "zener" || kind === "bizener";
  return {
    type, name, category: "Aktif & Semikonduktor", prefix, description,
    pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda"),
    defaultProps: isZener
      ? { forwardVoltage: 0.7, onResistance: 1, breakdownVoltage: 5.1 }
      : { forwardVoltage: kind === "led" ? 2 : 0.7, onResistance: kind === "led" ? 10 : 1, maxCurrent: kind === "led" ? 0.02 : 1 },
    defaultRotation: 0,
    fields: isZener ? [...ZENER_FIELDS] : [...DIODE_FIELDS],
    summary: (p: { forwardVoltage: number }) => `Vf ${formatSI(p.forwardVoltage, "V")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

// ============================== DIODA & LED ==============================

export const diodeFilled = diodeVariant("diodeFilled", "Dioda (terisi)", "D", "Dioda standar bergambar segitiga terisi", (ctx, s) => diodeBody(ctx, s, true, "plain"), "diode");
export const diodePlain = diodeVariant("diodePlain", "Dioda (garis)", "D", "Dioda standar bergambar garis", (ctx, s) => diodeBody(ctx, s, false, "plain"), "diode");
export const diodeSerif = diodeVariant("diodeSerif", "Dioda (berkait kecil)", "D", "Dioda dengan kait kecil pada katoda", (ctx, s) => diodeBody(ctx, s, true, "serif"), "diode");
export const diodeDoubleBar = diodeVariant("diodeDoubleBar", "Dioda (katoda ganda)", "D", "Dioda dengan katoda dua garis", (ctx, s) => diodeBody(ctx, s, true, "double"), "diode");
export const diodeTunnel = diodeVariant("diodeTunnel", "Dioda Terowongan", "D", "Dioda terowongan dengan katoda berkait miring (model dioda biasa)", (ctx, s) => diodeBody(ctx, s, true, "tunnel"), "diode");
export const zenerHookLeft = diodeVariant("zenerHookLeft", "Dioda Zener (kait kiri)", "D", "Zener dengan kait katoda ke kiri", (ctx, s) => diodeBody(ctx, s, true, "hookL"), "zener");
export const zenerHookRight = diodeVariant("zenerHookRight", "Dioda Zener (kait kanan)", "D", "Zener dengan kait katoda ke kanan", (ctx, s) => diodeBody(ctx, s, true, "hookR"), "zener");
export const zenerHookAlt = diodeVariant("zenerHookAlt", "Dioda Zener (serif)", "D", "Zener gaya serif", (ctx, s) => diodeBody(ctx, s, true, "serif"), "zener");

export const bidirectionalDiode = diodeVariant("bidirectionalDiode", "Dioda Dua Arah (DIAC)", "DIAC",
  "DIAC: dua dioda berlawanan arah; menghantar dua arah melewati Vf", (ctx, s) => {
    leads(ctx, s, 20);
    ctx.fillStyle = s.ink;
    ctx.beginPath();
    ctx.moveTo(-20, -12); ctx.lineTo(0, 0); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -12); ctx.lineTo(0, 0); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
  }, "bidiode");

export const bidirectionalDiodeAlt = diodeVariant("bidirectionalDiodeAlt", "Dioda Dua Arah (DIAC 2)", "DIAC",
  "DIAC gaya kedua dengan kait tengah", (ctx, s) => {
    leads(ctx, s, 20);
    ctx.fillStyle = s.ink;
    ctx.beginPath();
    ctx.moveTo(-20, -12); ctx.lineTo(-2, 0); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -12); ctx.lineTo(2, 0); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
    line(ctx, [[-2, -7], [2, -7]], s.ink);
    line(ctx, [[-2, 7], [2, 7]], s.ink);
  }, "bidiode");

export const bidirectionalZener = diodeVariant("bidirectionalZener", "Dioda Zener Dua Arah", "D",
  "Dua zener berlawanan arah (penekan transient dua arah)", (ctx, s) => {
    leads(ctx, s, 20);
    ctx.fillStyle = s.ink;
    ctx.beginPath();
    ctx.moveTo(-20, -12); ctx.lineTo(0, 0); ctx.lineTo(-20, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -12); ctx.lineTo(0, 0); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
    line(ctx, [[0, -12], [-5, -12]], s.ink);
    line(ctx, [[0, 12], [-5, 12]], s.ink);
    line(ctx, [[0, -12], [5, -12]], s.ink);
    line(ctx, [[0, 12], [5, 12]], s.ink);
  }, "bizener");

function ledVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn): ComponentDefinition<K> {
  return diodeVariant(type, name, "LED", description, draw, "led");
}

export const ledArrowSingle = ledVariant("ledArrowSingle", "LED (panah tunggal)", "LED dengan satu panah cahaya keluar", (ctx, s) => {
  diodeBody(ctx, s, false, "plain");
  lightArrows(ctx, s, 1);
});
export const ledArrowDouble = ledVariant("ledArrowDouble", "LED (panah ganda)", "LED dengan dua panah cahaya keluar", (ctx, s) => {
  diodeBody(ctx, s, false, "plain");
  lightArrows(ctx, s, 2);
});
export const ledArrowDoubleAlt = ledVariant("ledArrowDoubleAlt", "LED (panah ganda 2)", "LED gaya kedua dengan dua panah cahaya", (ctx, s) => {
  diodeBody(ctx, s, false, "plain");
  lightArrows(ctx, s, 2);
});
export const ledArrowsOut = ledVariant("ledArrowsOut", "LED (cahaya keluar)", "LED dengan panah cahaya menyebar", (ctx, s) => {
  diodeBody(ctx, s, false, "plain");
  line(ctx, [[12, -22], [20, -14]], s.ink);
  line(ctx, [[20, -14], [14, -14]], s.ink);
  line(ctx, [[20, -14], [19, -19]], s.ink);
  line(ctx, [[16, -24], [24, -16]], s.ink);
});
export const ledCircle = ledVariant("ledCircle", "LED (berlingkaran)", "LED dalam lingkaran", (ctx, s) => {
  leads(ctx, s, 18);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.moveTo(-11, -11); ctx.lineTo(11, 0); ctx.lineTo(-11, 11); ctx.closePath(); ctx.fill();
  line(ctx, [[11, -11], [11, 11]], s.ink);
});
export const ledHalfCircle = ledVariant("ledHalfCircle", "LED (setengah lingkaran)", "LED setengah lingkaran", (ctx, s) => {
  leads(ctx, s, 18);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(12, 0); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
  line(ctx, [[-10, -12], [-10, 12]], s.ink);
});

// ============================== TRANSISTOR VARIAN ==============================

function bjtVariantDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, pnp: boolean, circled: boolean): void {
  line(ctx, [[-40, 0], [-8, 0]], style.leadA);
  if (circled) {
    ctx.beginPath();
    ctx.arc(2, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
  }
  line(ctx, [[-8, -12], [-8, 12]], style.ink);
  line(ctx, [[-8, -7], [6, -15], [40, -20]], style.ink);
  line(ctx, [[-8, 7], [6, 15], [40, 20]], style.ink);
  ctx.fillStyle = style.ink;
  ctx.beginPath();
  if (!pnp) {
    ctx.moveTo(13, 21); ctx.lineTo(2, 17); ctx.lineTo(8, 10);
  } else {
    ctx.moveTo(-1, 2); ctx.lineTo(-10, 8); ctx.lineTo(-4, 14);
  }
  ctx.closePath();
  ctx.fill();
}

function bjtVariant<K extends ComponentType>(
  type: K, name: string, description: string, pnp: boolean, circled: boolean,
): ComponentDefinition<K> {
  return {
    type, name, category: "Aktif & Semikonduktor", prefix: "Q", description,
    pins: [
      { id: "b", name: "Basis", offset: { x: -2, y: 0 } },
      { id: "c", name: "Kolektor", offset: { x: 2, y: -1 } },
      { id: "e", name: "Emitor", offset: { x: 2, y: 1 } },
    ],
    defaultProps: { thresholdVoltage: 0.7, onResistance: 10 },
    defaultRotation: 0,
    fields: [...BJT_FIELDS],
    summary: (p: { thresholdVoltage: number }) => `Vbe ${formatSI(p.thresholdVoltage, "V")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => bjtVariantDraw(ctx, style, pnp, circled),
  } as unknown as ComponentDefinition<K>;
}

export const transistorNpnCircle = bjtVariant("transistorNpnCircle", "Transistor NPN (berlingkaran)", "NPN gaya berlingkaran", false, true);
export const transistorNpnPlain = bjtVariant("transistorNpnPlain", "Transistor NPN (plain)", "NPN gaya IEC tanpa lingkaran", false, false);
export const transistorPnpCircle = bjtVariant("transistorPnpCircle", "Transistor PNP (berlingkaran)", "PNP gaya berlingkaran", true, true);
export const transistorPnpPlain = bjtVariant("transistorPnpPlain", "Transistor PNP (plain)", "PNP gaya IEC tanpa lingkaran", true, false);

type MosArrow = "in" | "out" | "gate" | "none";

function mosfetCircledDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, arrow: MosArrow, doubleGate: boolean): void {
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[-40, 0], [-10, 0]], style.leadA);
  line(ctx, [[-10, -12], [-10, 12]], style.ink);
  line(ctx, [[-2, -13], [-2, 13]], style.ink);
  if (doubleGate) line(ctx, [[3, -13], [3, 13]], style.ink);
  const chX = doubleGate ? 3 : -2;
  for (const y of [-8, 0, 8]) line(ctx, [[-10, y], [chX, y]], style.ink);
  line(ctx, [[chX, -9], [16, -20], [40, -20]], style.ink);
  line(ctx, [[chX, 9], [16, 20], [40, 20]], style.ink);
  ctx.fillStyle = style.ink;
  ctx.beginPath();
  if (arrow === "in") {
    ctx.moveTo(2, 11); ctx.lineTo(-6, 14); ctx.lineTo(-4, 5);
  } else if (arrow === "out") {
    ctx.moveTo(-10, 11); ctx.lineTo(-2, 14); ctx.lineTo(-4, 5);
  } else if (arrow === "gate") {
    ctx.moveTo(4, -11); ctx.lineTo(-4, -14); ctx.lineTo(-6, -5);
  }
  if (arrow !== "none") {
    ctx.closePath();
    ctx.fill();
  }
}

function mosfetBarrierDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, pChannel: boolean): void {
  line(ctx, [[-40, 0], [-12, 0]], style.leadA);
  line(ctx, [[-12, -13], [-12, 13]], style.ink);
  line(ctx, [[-6, -13], [-6, 13]], style.ink);
  line(ctx, [[-6, -10], [6, -16], [40, -20]], style.ink);
  line(ctx, [[-6, 10], [6, 16], [40, 20]], style.ink);
  ctx.fillStyle = style.ink;
  ctx.beginPath();
  if (!pChannel) {
    ctx.moveTo(13, 21); ctx.lineTo(2, 17); ctx.lineTo(8, 10);
  } else {
    ctx.moveTo(-1, -5); ctx.lineTo(-10, -11); ctx.lineTo(-4, -17);
  }
  ctx.closePath();
  ctx.fill();
}

function mosfetChannelDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, pChannel: boolean, alt: boolean): void {
  line(ctx, [[-40, 0], [-14, 0]], style.leadA);
  ctx.fillStyle = style.ink;
  ctx.beginPath();
  ctx.rect(-14, -13, 5, 26);
  ctx.fill();
  ctx.beginPath();
  ctx.rect(-4, -13, 5, 26);
  ctx.fill();
  line(ctx, [[1, -10], [10, -20], [40, -20]], style.ink);
  line(ctx, [[1, 10], [10, 20], [40, 20]], style.ink);
  ctx.beginPath();
  if (!pChannel) {
    ctx.moveTo(16, 20); ctx.lineTo(4, 23); ctx.lineTo(6, 14);
  } else if (alt) {
    ctx.moveTo(4, -20); ctx.lineTo(16, -17); ctx.lineTo(14, -26);
  } else {
    ctx.moveTo(4, -20); ctx.lineTo(16, -23); ctx.lineTo(14, -14);
  }
  ctx.closePath();
  ctx.fill();
}

function mosfetVariant<K extends ComponentType>(
  type: K, name: string, description: string, _pChannel: boolean,
  draw: (ctx: CanvasRenderingContext2D, style: SymbolStyle) => void,
): ComponentDefinition<K> {
  return {
    type, name, category: "Aktif & Semikonduktor", prefix: "Q", description,
    pins: [
      { id: "g", name: "Gate", offset: { x: -2, y: 0 } },
      { id: "d", name: "Drain", offset: { x: 2, y: -1 } },
      { id: "s", name: "Source", offset: { x: 2, y: 1 } },
    ],
    defaultProps: { thresholdVoltage: 2, onResistance: 10 },
    defaultRotation: 0,
    fields: [...MOS_FIELDS],
    summary: (p: { thresholdVoltage: number }) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const mosfetNBarrier = mosfetVariant("mosfetNBarrier", "MOSFET-N (penghalang ganda)", "MOSFET-N tanpa lingkaran gaya penghalang ganda", false, (ctx, s) => mosfetBarrierDraw(ctx, s, false));
export const mosfetPBarrier = mosfetVariant("mosfetPBarrier", "MOSFET-P (penghalang ganda)", "MOSFET-P tanpa lingkaran gaya penghalang ganda", true, (ctx, s) => mosfetBarrierDraw(ctx, s, true));
export const mosfetCircleN1 = mosfetVariant("mosfetCircleN1", "MOSFET-N (lingkaran 1)", "MOSFET-N berlingkaran panah source masuk", false, (ctx, s) => mosfetCircledDraw(ctx, s, "in", false));
export const mosfetCircleP1 = mosfetVariant("mosfetCircleP1", "MOSFET-P (lingkaran)", "MOSFET-P berlingkaran panah source keluar", true, (ctx, s) => mosfetCircledDraw(ctx, s, "out", false));
export const mosfetCircleN2 = mosfetVariant("mosfetCircleN2", "MOSFET-N (lingkaran 2)", "MOSFET-N berlingkaran panah atas", false, (ctx, s) => mosfetCircledDraw(ctx, s, "gate", false));
export const mosfetCircleN3 = mosfetVariant("mosfetCircleN3", "MOSFET-N (lingkaran 3)", "MOSFET-N berlingkaran panah atas 2", false, (ctx, s) => mosfetCircledDraw(ctx, s, "gate", false));
export const mosfetCircleN4 = mosfetVariant("mosfetCircleN4", "MOSFET-N (lingkaran 4)", "MOSFET-N berlingkaran gerbang ganda", false, (ctx, s) => mosfetCircledDraw(ctx, s, "in", true));
export const mosfetCircleN5 = mosfetVariant("mosfetCircleN5", "MOSFET-N (lingkaran 5)", "MOSFET-N berlingkaran gaya kelima", false, (ctx, s) => mosfetCircledDraw(ctx, s, "in", false));
export const mosfetCircleN6 = mosfetVariant("mosfetCircleN6", "MOSFET-N (lingkaran 6)", "MOSFET-N berlingkaran tanpa panah", false, (ctx, s) => mosfetCircledDraw(ctx, s, "none", false));
export const mosfetCircleN7 = mosfetVariant("mosfetCircleN7", "MOSFET-N (lingkaran 7)", "MOSFET-N berlingkaran gerbang ganda tanpa panah", false, (ctx, s) => mosfetCircledDraw(ctx, s, "none", true));
export const mosfetCircleN8 = mosfetVariant("mosfetCircleN8", "MOSFET-N (lingkaran 8)", "MOSFET-N berlingkaran gaya kedelapan", false, (ctx, s) => mosfetCircledDraw(ctx, s, "in", true));
export const mosfetCircleN9 = mosfetVariant("mosfetCircleN9", "MOSFET-N (lingkaran 9)", "MOSFET-N berlingkaran gaya kesembilan", false, (ctx, s) => mosfetCircledDraw(ctx, s, "in", false));
export const mosfetNChannel = mosfetVariant("mosfetNChannel", "MOSFET-N (kanal tebal)", "MOSFET-N kanal tebal tanpa lingkaran", false, (ctx, s) => mosfetChannelDraw(ctx, s, false, false));
export const mosfetNChannelAlt = mosfetVariant("mosfetNChannelAlt", "MOSFET-N (kanal tebal 2)", "MOSFET-N kanal tebal gaya kedua", false, (ctx, s) => mosfetChannelDraw(ctx, s, false, true));
export const mosfetPChannel = mosfetVariant("mosfetPChannel", "MOSFET-P (kanal tebal)", "MOSFET-P kanal tebal tanpa lingkaran", true, (ctx, s) => mosfetChannelDraw(ctx, s, true, false));
export const mosfetPChannelAlt = mosfetVariant("mosfetPChannelAlt", "MOSFET-P (kanal tebal 2)", "MOSFET-P kanal tebal gaya kedua", true, (ctx, s) => mosfetChannelDraw(ctx, s, true, true));

// ============================== OPTO & SENSOR VARIAN ==============================

function photodiodeVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Aktif & Semikonduktor", prefix: "PD", description,
    pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda"),
    defaultProps: { forwardVoltage: 0.7, onResistance: 10, shortCircuitCurrent: 0.001, lightLevel: 100 },
    defaultRotation: 0,
    fields: [...PHOTODIODE_FIELDS],
    summary: (p: { shortCircuitCurrent: number }) => formatSI(p.shortCircuitCurrent, "A"),
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const photodiodeAlt = photodiodeVariant("photodiodeAlt", "Fotodioda (simbol T)", "Fotodioda dengan katoda T dan panah cahaya", (ctx, s) => {
  leads(ctx, s, 10);
  ctx.fillStyle = s.ink;
  ctx.beginPath();
  ctx.moveTo(-10, -12); ctx.lineTo(10, 0); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
  line(ctx, [[10, -14], [10, 14]], s.ink);
  line(ctx, [[4, -14], [16, -14]], s.ink);
  line(ctx, [[12, -24], [18, -17]], s.ink);
});

export const phototransistor: ComponentDefinition<"phototransistor"> = {
  type: "phototransistor",
  name: "Fototransistor",
  category: "Aktif & Semikonduktor",
  prefix: "Q",
  description: "Transistor NPN yang dikendalikan cahaya (basis dari cahaya). C-E makin menghantar pada cahaya penuh",
  pins: [
    { id: "c", name: "Kolektor", offset: { x: 2, y: -1 } },
    { id: "e", name: "Emitor", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { lightLevel: 100, onResistance: 100, offResistance: 1e6 },
  defaultRotation: 0,
  fields: [...PHOTOTRANS_FIELDS],
  summary: (p) => `${p.lightLevel}%`,
  draw: (ctx, _p, style) => {
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-8, -11], [-8, 11]], style.ink);
    line(ctx, [[-8, -6], [4, -14], [40, -20]], style.ink);
    line(ctx, [[-8, 6], [4, 14], [40, 20]], style.ink);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    ctx.moveTo(11, 20); ctx.lineTo(0, 16); ctx.lineTo(6, 9);
    ctx.closePath();
    ctx.fill();
    line(ctx, [[-20, -22], [-13, -15]], style.ink);
    line(ctx, [[-14, -24], [-7, -17]], style.ink);
  },
};

function ldrVariant<K extends ComponentType>(type: K, name: string, description: string, draw: DrawFn): ComponentDefinition<K> {
  return {
    type, name, category: "Sensor & Pengukur", prefix: "LDR", description,
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { darkResistance: 1e6, illuminatedResistance: 100, lightLevel: 50 },
    defaultRotation: 0,
    fields: [...LDR_FIELDS],
    summary: (p: { lightLevel: number }) => `${p.lightLevel}%`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const ldrCircle = ldrVariant("ldrCircle", "LDR (berlingkaran)", "Fotoresistor dalam lingkaran", (ctx, s) => {
  leads(ctx, s, 18);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-11, 0], [-7, -7], [-2, 7], [3, -7], [8, 7], [11, 0]], s.ink);
  line(ctx, [[10, -20], [15, -14]], s.ink);
  line(ctx, [[15, -20], [20, -14]], s.ink);
});
export const ldrBoxPosts = ldrVariant("ldrBoxPosts", "LDR (kotak berujung)", "Fotoresistor kotak dengan ujung atas", (ctx, s) => {
  leads(ctx, s, 20);
  ctx.beginPath();
  ctx.rect(-20, -11, 40, 22);
  ctx.fillStyle = s.paper;
  ctx.fill();
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-14, 11], [-14, 18]], s.ink);
  line(ctx, [[14, 11], [14, 18]], s.ink);
  line(ctx, [[10, -20], [15, -14]], s.ink);
});
export const ldrZigzagCircle = ldrVariant("ldrZigzagCircle", "LDR (zigzag lingkaran)", "Fotoresistor zigzag dalam lingkaran", (ctx, s) => {
  leads(ctx, s, 18);
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.strokeStyle = s.ink;
  ctx.stroke();
  line(ctx, [[-12, 0], [-8, -8], [-3, 8], [2, -8], [7, 8], [12, 0]], s.ink);
  line(ctx, [[8, -22], [13, -16]], s.ink);
  line(ctx, [[13, -22], [18, -16]], s.ink);
});

// ============================== TABUNG VAKUM ==============================

function tubeGlass(ctx: CanvasRenderingContext2D, style: SymbolStyle): void {
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}

function cathodeDome(ctx: CanvasRenderingContext2D, style: SymbolStyle, cx = 0): void {
  ctx.beginPath();
  ctx.moveTo(cx - 7, 20);
  ctx.lineTo(cx - 7, 13);
  ctx.arc(cx, 13, 7, Math.PI, 0);
  ctx.lineTo(cx + 7, 20);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}

function dashedLine(ctx: CanvasRenderingContext2D, style: SymbolStyle, y: number, half = 15): void {
  ctx.save();
  ctx.setLineDash([5, 3]);
  line(ctx, [[-half, y], [half, y]], style.ink);
  ctx.restore();
}

export const vacuumDiode: ComponentDefinition<"vacuumDiode"> = {
  type: "vacuumDiode",
  name: "Tabung Dioda",
  category: "Aktif & Semikonduktor",
  prefix: "V",
  description: "Tabung vakum dioda: menghantar dari pelat ke katoda bila pelat positif (model dioda)",
  pins: [
    { id: "plate", name: "Pelat (Anoda)", offset: { x: 0, y: -2 } },
    { id: "cathode", name: "Katoda", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { forwardVoltage: 1, onResistance: 100, maxCurrent: 1 },
  defaultRotation: 0,
  fields: [...DIODE_FIELDS],
  summary: (p) => `Vf ${formatSI(p.forwardVoltage, "V")}`,
  draw: (ctx, _p, style) => {
    tubeGlass(ctx, style);
    line(ctx, [[0, -40], [0, -13]], style.leadA);
    line(ctx, [[-9, -13], [9, -13]], style.ink);
    cathodeDome(ctx, style);
    line(ctx, [[0, 20], [0, 40]], style.leadB);
  },
};

export const vacuumDualTriode: ComponentDefinition<"vacuumDualTriode"> = {
  type: "vacuumDualTriode",
  name: "Tabung Trioda Ganda",
  category: "Aktif & Semikonduktor",
  prefix: "V",
  description: "Dua trioda dalam satu tabung berbagi katoda; tiap grid mengendalikan pelatnya",
  pins: [
    { id: "p1", name: "Pelat 1", offset: { x: -1, y: -2 } },
    { id: "p2", name: "Pelat 2", offset: { x: 1, y: -2 } },
    { id: "g1", name: "Grid 1", offset: { x: -2, y: 0 } },
    { id: "g2", name: "Grid 2", offset: { x: 2, y: 0 } },
    { id: "cathode", name: "Katoda (bersama)", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { thresholdVoltage: 2, onResistance: 1000 },
  defaultRotation: 0,
  fields: [...TRIODE_FIELDS],
  summary: (p) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
  draw: (ctx, _p, style) => {
    ctx.beginPath();
    ctx.rect(-24, -26, 48, 52);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-20, -40], [-20, -14]], style.leadA);
    line(ctx, [[20, -40], [20, -14]], style.leadB);
    line(ctx, [[-20, -14], [-4, -14]], style.ink);
    line(ctx, [[4, -14], [20, -14]], style.ink);
    line(ctx, [[-40, 0], [-18, 0]], style.leadA);
    line(ctx, [[18, 0], [40, 0]], style.leadB);
    dashedLine(ctx, style, 0, 18);
    cathodeDome(ctx, style, -11);
    cathodeDome(ctx, style, 11);
    line(ctx, [[0, 26], [0, 40]], style.leadB);
  },
};

function multigridTubeDraw(gridPins: readonly number[], gridYs: readonly number[]): DrawFn {
  return (ctx, style) => {
    tubeGlass(ctx, style);
    line(ctx, [[0, -40], [0, -13]], style.leadA);
    line(ctx, [[-9, -13], [9, -13]], style.ink);
    gridYs.forEach((y, i) => {
      dashedLine(ctx, style, y);
      line(ctx, [[-40, gridPins[i] * 20], [-15, y]], style.leadB);
    });
    cathodeDome(ctx, style);
    line(ctx, [[0, 20], [0, 40]], style.leadB);
  };
}

function multigridVariant<K extends ComponentType>(
  type: K, name: string, description: string, gridOffsets: readonly number[], draw: DrawFn,
): ComponentDefinition<K> {
  const pins: PinDefinition[] = [
    { id: "plate", name: "Pelat (Anoda)", offset: { x: 0, y: -2 } },
    ...gridOffsets.map((y, i) => ({ id: `g${i + 1}`, name: `Grid ${i + 1}`, offset: { x: -2, y } })),
    { id: "cathode", name: "Katoda", offset: { x: 0, y: 2 } },
  ];
  return {
    type, name, category: "Aktif & Semikonduktor", prefix: "V", description,
    pins,
    defaultProps: { thresholdVoltage: 2, onResistance: 1000 },
    defaultRotation: 0,
    fields: [...TRIODE_FIELDS],
    summary: (p: { thresholdVoltage: number }) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
    draw: (ctx: CanvasRenderingContext2D, _p: unknown, style: SymbolStyle) => draw(ctx, style),
  } as unknown as ComponentDefinition<K>;
}

export const vacuumTetrode = multigridVariant("vacuumTetrode", "Tabung Tetroda",
  "Tabung tetroda: grid-1 pengendali, grid-2 layar (model: grid-1 mengendalikan pelat-katoda)", [-1, 1], multigridTubeDraw([-1, 1], [-3, 5]));
export const vacuumPentode = multigridVariant("vacuumPentode", "Tabung Pentoda",
  "Tabung pentoda: tiga grid; grid-1 pengendali (model: grid-1 mengendalikan pelat-katoda)", [-1, 0, 1], multigridTubeDraw([-1, 0, 1], [-5, 1, 7]));
export const vacuumPentodeAlt = multigridVariant("vacuumPentodeAlt", "Tabung Pentoda (4 grid)", "Pentoda gaya kedua dengan empat garis grid", [-2, -1, 0, 1], multigridTubeDraw([-2, -1, 0, 1], [-7, -3, 1, 5]));

export const vacuumPhototube: ComponentDefinition<"vacuumPhototube"> = {
  type: "vacuumPhototube",
  name: "Tabung Foto",
  category: "Aktif & Semikonduktor",
  prefix: "V",
  description: "Tabung foto vakum: arus pelat timbul sebanding cahaya yang mengenai katoda",
  pins: [
    { id: "plate", name: "Pelat (Anoda)", offset: { x: 0, y: -2 } },
    { id: "cathode", name: "Katoda (peka cahaya)", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { forwardVoltage: 0.7, onResistance: 1000, shortCircuitCurrent: 0.001, lightLevel: 100 },
  defaultRotation: 0,
  fields: [...PHOTODIODE_FIELDS],
  summary: (p) => `${p.lightLevel}%`,
  draw: (ctx, _p, style) => {
    tubeGlass(ctx, style);
    line(ctx, [[0, -40], [0, -13]], style.leadA);
    line(ctx, [[-9, -13], [9, -13]], style.ink);
    cathodeDome(ctx, style);
    line(ctx, [[0, 20], [0, 40]], style.leadB);
    line(ctx, [[18, -26], [12, -19]], style.ink);
    line(ctx, [[24, -20], [18, -13]], style.ink);
  },
};

// ============================== SEVEN SEGMENT ==============================

const SEG_ORDER = ["a", "b", "c", "d", "e", "f", "g"] as const;

function sevsegPins(withDp: boolean): readonly PinDefinition[] {
  const pins: PinDefinition[] = [
    { id: "a", name: "Segmen A (atas)", offset: { x: -2, y: -2 } },
    { id: "f", name: "Segmen F (atas kiri)", offset: { x: -2, y: -1 } },
    { id: "g", name: "Segmen G (tengah)", offset: { x: -2, y: 0 } },
    { id: "e", name: "Segmen E (bawah kiri)", offset: { x: -2, y: 1 } },
    { id: "d", name: "Segmen D (bawah)", offset: { x: -2, y: 2 } },
    { id: "b", name: "Segmen B (atas kanan)", offset: { x: 2, y: -2 } },
    { id: "c", name: "Segmen C (bawah kanan)", offset: { x: 2, y: -1 } },
  ];
  if (withDp) pins.push({ id: "dp", name: "Titik desimal", offset: { x: 2, y: 1 } });
  pins.push({ id: "com", name: "Umum (COM)", offset: { x: 0, y: 2 } });
  return pins;
}

const SEG_LINES: Record<string, readonly [number, number, number, number]> = {
  a: [-12, -25, 12, -25],
  b: [15, -22, 15, -4],
  c: [15, 4, 15, 22],
  d: [-12, 25, 12, 25],
  e: [-15, 4, -15, 22],
  f: [-15, -22, -15, -4],
  g: [-12, 0, 12, 0],
};

const SEG_POLYS: Record<string, ReadonlyArray<readonly [number, number]>> = {
  a: [[-11, -26], [11, -26], [15, -22], [11, -18], [-11, -18], [-15, -22]],
  b: [[11, -22], [15, -22], [15, -3], [11, 1], [7, -3], [7, -18]],
  c: [[11, 3], [15, 3], [15, 22], [11, 26], [7, 22], [7, 7]],
  d: [[-11, 18], [11, 18], [15, 22], [11, 26], [-11, 26], [-15, 22]],
  e: [[-15, 3], [-11, 3], [-7, 7], [-7, 22], [-11, 26], [-15, 22]],
  f: [[-15, -22], [-11, -22], [-7, -18], [-7, -3], [-11, 1], [-15, -3]],
  g: [[-11, -4], [11, -4], [15, 0], [11, 4], [-11, 4], [-15, 0]],
};

function sevenSegDraw(withDp: boolean, polygon: boolean, slant: number): DrawProp {
  return (ctx, _props, style, reading) => {
    const pv = reading?.pinVoltages ?? {};
    const comV = pv["com"] ?? 0;
    const lit = (id: string) => Math.abs((pv[id] ?? 0) - comV) > 1;
    ctx.beginPath();
    ctx.rect(-26, -34, 52, 68);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    // Kaki segmen kiri/kanan ke kotak.
    for (const y of [-40, -20, 0, 20, 40]) {
      line(ctx, [[-40, y], [-26, y === 0 ? 0 : y * 0.85]], style.leadA);
    }
    for (const y of [-40, -20, 20]) {
      line(ctx, [[26, y * 0.85], [40, y]], style.leadB);
    }
    line(ctx, [[0, 34], [0, 40]], style.leadB);
    const on = "#d97706";
    const offColor = style.ink;
    const pt = (x: number, y: number): readonly [number, number] => [x + slant * (26 - y), y];
    if (polygon) {
      for (const id of SEG_ORDER) {
        const pts = SEG_POLYS[id].map(([x, y]) => pt(x, y));
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.closePath();
        if (lit(id)) {
          ctx.fillStyle = on;
          ctx.fill();
        } else {
          ctx.strokeStyle = offColor;
          ctx.stroke();
        }
      }
    } else {
      ctx.save();
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (const id of SEG_ORDER) {
        const [x0, y0, x1, y1] = SEG_LINES[id];
        const [sx0, sy0] = pt(x0, y0);
        const [sx1, sy1] = pt(x1, y1);
        line(ctx, [[sx0, sy0], [sx1, sy1]], lit(id) ? on : offColor);
      }
      ctx.restore();
    }
    if (withDp) {
      ctx.beginPath();
      const [dx, dy] = pt(21, 25);
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      if (lit("dp")) {
        ctx.fillStyle = on;
        ctx.fill();
      } else {
        ctx.strokeStyle = offColor;
        ctx.stroke();
      }
    }
  };
}

function sevsegVariant<K extends ComponentType>(
  type: K, name: string, description: string, withDp: boolean, polygon: boolean, slant: number,
): ComponentDefinition<K> {
  return {
    type, name, category: "Beban & Output", prefix: "DS", description,
    pins: sevsegPins(withDp),
    defaultProps: { segmentResistance: 1000 },
    defaultRotation: 0,
    fields: [...SEVSEG_FIELDS],
    summary: (p: { segmentResistance: number }) => formatSI(p.segmentResistance, "Ω"),
    draw: sevenSegDraw(withDp, polygon, slant) as ComponentDefinition<K>["draw"],
  } as unknown as ComponentDefinition<K>;
}

export const sevenSegment = sevsegVariant("sevenSegment", "Display Seven-Segment", "Digit tujuh segmen tanpa titik desimal; hubungkan COM ke ground dan beri 5V lewat resistor ke segmen yang ingin menyala", false, false, 0);
export const sevenSegmentDp = sevsegVariant("sevenSegmentDp", "Display 7-Segmen + Titik", "Digit tujuh segmen dengan titik desimal", true, false, 0);
export const sevenSegmentAlt = sevsegVariant("sevenSegmentAlt", "Display 7-Segmen (poligon)", "Digit tujuh segmen bergambar poligon segmen", true, true, 0);
export const sevenSegmentAlt2 = sevsegVariant("sevenSegmentAlt2", "Display 7-Segmen (miring)", "Digit tujuh segmen miring bergambar poligon", true, true, 0.12);

// ============================== SET KELUARGA ==============================

export const DIODE_VARIANT_TYPES = new Set<string>([
  "diodeFilled", "diodePlain", "diodeSerif", "diodeDoubleBar", "diodeTunnel",
  "ledArrowSingle", "ledArrowDouble", "ledArrowDoubleAlt", "ledArrowsOut", "ledCircle", "ledHalfCircle",
]);
export const ZENER_VARIANT_TYPES = new Set<string>(["zenerHookLeft", "zenerHookRight", "zenerHookAlt"]);
export const BIDIRECTIONAL_DIODE_TYPES = new Set<string>(["bidirectionalDiode", "bidirectionalDiodeAlt"]);
export const BIDIRECTIONAL_ZENER_TYPES = new Set<string>(["bidirectionalZener"]);
export const BJT_N_VARIANT_TYPES = new Set<string>(["transistorNpnCircle", "transistorNpnPlain"]);
export const BJT_P_VARIANT_TYPES = new Set<string>(["transistorPnpCircle", "transistorPnpPlain"]);
export const MOSFET_N_VARIANT_TYPES = new Set<string>([
  "mosfetNBarrier", "mosfetCircleN1", "mosfetCircleN2", "mosfetCircleN3", "mosfetCircleN4",
  "mosfetCircleN5", "mosfetCircleN6", "mosfetCircleN7", "mosfetCircleN8", "mosfetCircleN9",
  "mosfetNChannel", "mosfetNChannelAlt",
]);
export const MOSFET_P_VARIANT_TYPES = new Set<string>([
  "mosfetPBarrier", "mosfetCircleP1", "mosfetPChannel", "mosfetPChannelAlt",
]);
export const PHOTODIODE_VARIANT_TYPES = new Set<string>(["photodiodeAlt"]);
export const PHOTOTRANSISTOR_TYPES = new Set<string>(["phototransistor"]);
export const LDR_VARIANT_TYPES = new Set<string>(["ldrCircle", "ldrBoxPosts", "ldrZigzagCircle"]);
export const TUBE_DIODE_TYPES = new Set<string>(["vacuumDiode"]);
export const DUAL_TRIODE_TYPES = new Set<string>(["vacuumDualTriode"]);
export const MULTIGRID_TUBE_TYPES = new Set<string>(["vacuumTetrode", "vacuumPentode", "vacuumPentodeAlt"]);
export const PHOTOTUBE_TYPES = new Set<string>(["vacuumPhototube"]);
export const SEVSEG_TYPES = new Set<string>(["sevenSegment", "sevenSegmentDp", "sevenSegmentAlt", "sevenSegmentAlt2"]);


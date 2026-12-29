import type { ComponentDefinition, FlipFlopKind, LogicGateKind, PinDefinition, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { jointDot, line, symbolText } from "./symbolUtils";

type GateDraw = (ctx: CanvasRenderingContext2D, style: SymbolStyle, bubble: boolean) => void;

function bodyAnd(withBubble: boolean): GateDraw {
  return (ctx, style) => {
    line(ctx, [[-40, -20], [-16, -20]], style.leadA);
    line(ctx, [[-40, 20], [-16, 20]], style.leadB);
    ctx.beginPath();
    ctx.moveTo(-16, -18);
    ctx.lineTo(0, -18);
    ctx.arc(0, 0, 18, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(-16, 18);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    if (withBubble) {
      ctx.beginPath();
      ctx.arc(20, 0, 4, 0, Math.PI * 2);
      ctx.stroke();
      line(ctx, [[24, 0], [40, 0]], style.leadA);
    } else {
      line(ctx, [[18, 0], [40, 0]], style.leadA);
    }
    line(ctx, [[0, 18], [0, 40]], style.ink);
  };
}

function bodyOr(withBubble: boolean, extraCurve: boolean): GateDraw {
  return (ctx, style) => {
    line(ctx, [[-40, -20], [-14, -20]], style.leadA);
    line(ctx, [[-40, 20], [-14, 20]], style.leadB);
    ctx.beginPath();
    ctx.moveTo(-16, -18);
    ctx.quadraticCurveTo(34, 0, -16, 18);
    ctx.quadraticCurveTo(-7, 0, -16, -18);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    if (extraCurve) {
      ctx.beginPath();
      ctx.moveTo(-21, -18);
      ctx.quadraticCurveTo(29, 0, -21, 18);
      ctx.stroke();
    }
    if (withBubble) {
      ctx.beginPath();
      ctx.arc(14, 0, 4, 0, Math.PI * 2);
      ctx.stroke();
      line(ctx, [[18, 0], [40, 0]], style.leadA);
    } else {
      line(ctx, [[10, 0], [40, 0]], style.leadA);
    }
    line(ctx, [[0, 18], [0, 40]], style.ink);
  };
}

function bodyTriangle(withBubble: boolean): GateDraw {
  return (ctx, style) => {
    line(ctx, [[-40, 0], [-16, 0]], style.leadA);
    ctx.beginPath();
    ctx.moveTo(-16, -15);
    ctx.lineTo(14, 0);
    ctx.lineTo(-16, 15);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    if (withBubble) {
      jointDot(ctx, 18, 0, style);
      line(ctx, [[22, 0], [40, 0]], style.leadA);
    } else {
      line(ctx, [[14, 0], [40, 0]], style.leadA);
    }
    line(ctx, [[0, 15], [0, 40]], style.ink);
  };
}

const GATE_FIELDS = [
  { key: "outputVoltage", label: "Tegangan logika tinggi", unit: "V", min: 0, max: 24, scale: "linear" },
  { key: "thresholdVoltage", label: "Ambang input", unit: "V", min: 0.1, max: 24, scale: "linear" },
] as const;

function twoInputGate<K extends "andGate" | "orGate" | "nandGate" | "norGate" | "xorGate" | "xnorGate">(
  type: K,
  name: string,
  prefix: string,
  _gate: LogicGateKind,
  description: string,
  drawBody: GateDraw,
): ComponentDefinition<K> {
  return {
    type,
    name,
    category: "Logika Digital",
    prefix,
    description,
    pins: [
      { id: "a", name: "Input A", offset: { x: -2, y: -1 } },
      { id: "b", name: "Input B", offset: { x: -2, y: 1 } },
      { id: "out", name: "Output", offset: { x: 2, y: 0 } },
      { id: "ref", name: "REF (Ground)", offset: { x: 0, y: 2 } },
    ],
    defaultProps: { outputVoltage: 5, thresholdVoltage: 2.5 },
    defaultRotation: 0,
    fields: [...GATE_FIELDS],
    summary: (p) => formatSI(p.outputVoltage, "V"),
    draw: (ctx, _props, style) => drawBody(ctx, style, false),
  } as ComponentDefinition<K>;
}

function oneInputGate<K extends "notGate" | "bufferGate">(
  type: K,
  name: string,
  prefix: string,
  _gate: LogicGateKind,
  description: string,
  drawBody: GateDraw,
): ComponentDefinition<K> {
  return {
    type,
    name,
    category: "Logika Digital",
    prefix,
    description,
    pins: [
      { id: "a", name: "Input", offset: { x: -2, y: 0 } },
      { id: "out", name: "Output", offset: { x: 2, y: 0 } },
      { id: "ref", name: "REF (Ground)", offset: { x: 0, y: 2 } },
    ],
    defaultProps: { outputVoltage: 5, thresholdVoltage: 2.5 },
    defaultRotation: 0,
    fields: [...GATE_FIELDS],
    summary: (p) => formatSI(p.outputVoltage, "V"),
    draw: (ctx, _props, style) => drawBody(ctx, style, false),
  } as ComponentDefinition<K>;
}

export const andGate = twoInputGate("andGate", "Gerbang AND", "AND", "and", "Output tinggi hanya bila A dan B tinggi", bodyAnd(false));
export const orGate = twoInputGate("orGate", "Gerbang OR", "OR", "or", "Output tinggi bila A atau B (atau keduanya) tinggi", bodyOr(false, false));
export const nandGate = twoInputGate("nandGate", "Gerbang NAND", "NAND", "nand", "Kebalikan AND: output rendah hanya bila A dan B tinggi", bodyAnd(true));
export const norGate = twoInputGate("norGate", "Gerbang NOR", "NOR", "nor", "Kebalikan OR: output tinggi hanya bila A dan B rendah", bodyOr(true, false));
export const xorGate = twoInputGate("xorGate", "Gerbang XOR", "XOR", "xor", "Output tinggi bila A dan B berbeda", bodyOr(false, true));
export const xnorGate = twoInputGate("xnorGate", "Gerbang XNOR", "XNOR", "xnor", "Output tinggi bila A dan B sama", bodyOr(true, true));
export const notGate = oneInputGate("notGate", "Gerbang NOT", "NOT", "not", "Inverter: output adalah kebalikan input", bodyTriangle(true));
export const bufferGate = oneInputGate("bufferGate", "Buffer", "BUF", "buffer", "Menyalin level input ke output", bodyTriangle(false));

// Dipakai netlistBuilder untuk memetakan tipe komponen gerbang ke jenisnya.
export const GATE_KIND_BY_TYPE = {
  andGate: "and",
  orGate: "or",
  nandGate: "nand",
  norGate: "nor",
  xorGate: "xor",
  xnorGate: "xnor",
  notGate: "not",
  bufferGate: "buffer",
} as const satisfies Record<string, LogicGateKind>;

interface FlipFlopDrawConfig {
  /** Label input di sisi kiri kotak (y dalam piksel lokal). */
  leftLabels: ReadonlyArray<{ y: number; text: string }>;
  /** Posisi y segitiga clock di tepi kiri, bila ada. */
  clockY?: number;
}

function flipFlopBox(config: FlipFlopDrawConfig): ComponentDefinition<"dFlipFlop">["draw"] {
  return (ctx, _props, style) => {
    const leftYs = new Set(config.leftLabels.map((label) => label.y));
    if (config.clockY !== undefined) leftYs.add(config.clockY);
    for (const y of leftYs) {
      line(ctx, [[-40, y], [-18, y]], style.leadA);
    }
    // Kotak badan.
    ctx.beginPath();
    ctx.rect(-18, -24, 36, 48);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    // Segitiga clock di tepi kiri.
    if (config.clockY !== undefined) {
      ctx.beginPath();
      ctx.moveTo(-18, config.clockY - 5);
      ctx.lineTo(-12, config.clockY);
      ctx.lineTo(-18, config.clockY + 5);
      ctx.closePath();
      ctx.stroke();
    }
    for (const label of config.leftLabels) {
      symbolText(ctx, label.text, -11, label.y, 12, style.ink);
    }
    // Keluaran Q (atas) dan Q̅ (bawah, dengan gelembung inversi).
    line(ctx, [[18, -20], [40, -20]], style.leadA);
    ctx.beginPath();
    ctx.arc(22, 20, 4, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, [[26, 20], [40, 20]], style.leadB);
    symbolText(ctx, "Q", 11, -20, 12, style.ink);
    symbolText(ctx, "Q\u0304", 10, 20, 12, style.ink);
    // Pin referensi bawah seperti gerbang logika lain.
    line(ctx, [[0, 24], [0, 40]], style.ink);
  };
}

type FlipFlopType = "dFlipFlop" | "jkFlipFlop" | "srFlipFlop" | "tFlipFlop";

function flipFlop<K extends FlipFlopType>(
  type: K,
  name: string,
  prefix: string,
  description: string,
  pins: readonly PinDefinition[],
  drawConfig: FlipFlopDrawConfig,
): ComponentDefinition<K> {
  return {
    type,
    name,
    category: "Logika Digital",
    prefix,
    description,
    pins,
    defaultProps: { outputVoltage: 5, thresholdVoltage: 2.5 },
    defaultRotation: 0,
    fields: [...GATE_FIELDS],
    summary: (p) => formatSI(p.outputVoltage, "V"),
    draw: flipFlopBox(drawConfig),
  } as ComponentDefinition<K>;
}

const FF_OUTPUT_PINS: readonly PinDefinition[] = [
  { id: "q", name: "Output Q", offset: { x: 2, y: -1 } },
  { id: "qbar", name: "Output Q\u0304", offset: { x: 2, y: 1 } },
  { id: "ref", name: "REF (Ground)", offset: { x: 0, y: 2 } },
];

export const dFlipFlop = flipFlop(
  "dFlipFlop",
  "Flip-Flop D",
  "FF-D",
  "Menyimpan nilai D ke Q pada tepi naik clock; Q\u0304 adalah kebalikan Q. Hubungkan REF ke Ground",
  [
    { id: "d", name: "Input D", offset: { x: -2, y: -1 } },
    { id: "clk", name: "Clock", offset: { x: -2, y: 1 } },
    ...FF_OUTPUT_PINS,
  ],
  { leftLabels: [{ y: -20, text: "D" }], clockY: 20 },
);

export const jkFlipFlop = flipFlop(
  "jkFlipFlop",
  "Flip-Flop JK",
  "FF-JK",
  "Pada tepi naik clock: J=1 menyet Q, K=1 mereset Q, J=K=1 berarti toggle. Hubungkan REF ke Ground",
  [
    { id: "j", name: "Input J", offset: { x: -2, y: -1 } },
    { id: "clk", name: "Clock", offset: { x: -2, y: 0 } },
    { id: "k", name: "Input K", offset: { x: -2, y: 1 } },
    ...FF_OUTPUT_PINS,
  ],
  { leftLabels: [{ y: -20, text: "J" }, { y: 20, text: "K" }], clockY: 0 },
);

export const srFlipFlop = flipFlop(
  "srFlipFlop",
  "Flip-Flop SR",
  "FF-SR",
  "Latch peka level: S tinggi menyet Q, R tinggi mereset Q (S didahulukan bila keduanya tinggi). Hubungkan REF ke Ground",
  [
    { id: "s", name: "Input S (Set)", offset: { x: -2, y: -1 } },
    { id: "r", name: "Input R (Reset)", offset: { x: -2, y: 1 } },
    ...FF_OUTPUT_PINS,
  ],
  { leftLabels: [{ y: -20, text: "S" }, { y: 20, text: "R" }] },
);

export const tFlipFlop = flipFlop(
  "tFlipFlop",
  "Flip-Flop T",
  "FF-T",
  "Toggle: Q berubah pada setiap tepi naik clock bila T tinggi. Hubungkan REF ke Ground",
  [
    { id: "t", name: "Input T", offset: { x: -2, y: -1 } },
    { id: "clk", name: "Clock", offset: { x: -2, y: 1 } },
    ...FF_OUTPUT_PINS,
  ],
  { leftLabels: [{ y: -20, text: "T" }], clockY: 20 },
);

// Dipakai netlistBuilder untuk memetakan tipe komponen flip-flop ke jenisnya.
export const FLIPFLOP_KIND_BY_TYPE = {
  dFlipFlop: "d",
  jkFlipFlop: "jk",
  srFlipFlop: "sr",
  tFlipFlop: "t",
} as const satisfies Record<FlipFlopType, FlipFlopKind>;

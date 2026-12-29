import type { ComponentDefinition, LogicGateKind, SymbolStyle } from "../types";
import { formatSI } from "../utils";
import { jointDot, line } from "./symbolUtils";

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

function twoInputGate<K extends "andGate" | "orGate" | "nandGate" | "norGate" | "xorGate">(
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
export const notGate = oneInputGate("notGate", "Gerbang NOT", "NOT", "not", "Inverter: output adalah kebalikan input", bodyTriangle(true));
export const bufferGate = oneInputGate("bufferGate", "Buffer", "BUF", "buffer", "Menyalin level input ke output", bodyTriangle(false));

// Dipakai netlistBuilder untuk memetakan tipe komponen gerbang ke jenisnya.
export const GATE_KIND_BY_TYPE = {
  andGate: "and",
  orGate: "or",
  nandGate: "nand",
  norGate: "nor",
  xorGate: "xor",
  notGate: "not",
  bufferGate: "buffer",
} as const satisfies Record<string, LogicGateKind>;

import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, leads, line, symbolText } from "./symbolUtils";

function diodeBody(ctx: CanvasRenderingContext2D, style: import("../types").SymbolStyle): void {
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
}

export const zenerDiode: ComponentDefinition<"zenerDiode"> = {
  type: "zenerDiode",
  name: "Dioda Zener",
  category: "Aktif & Semikonduktor",
  prefix: "D",
  description: "Menghantar maju seperti dioda, dan menahan tegangan di breakdown saat dibias balik",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda", "a", "k"),
  defaultProps: { forwardVoltage: 0.7, onResistance: 1, breakdownVoltage: 5.1 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 100, scale: "log" },
    { key: "breakdownVoltage", label: "Tegangan breakdown (Vz)", unit: "V", min: 0.5, max: 50, scale: "linear" },
  ],
  summary: (p) => `Vz ${formatSI(p.breakdownVoltage, "V")}`,
  draw: (ctx, _props, style) => {
    diodeBody(ctx, style);
    // Bar katoda zener: garis vertikal dengan ujung menekuk ke arah anoda.
    line(ctx, [[10, -12], [10, 12]], style.ink);
    line(ctx, [[10, -12], [4, -12]], style.ink);
    line(ctx, [[10, 12], [4, 12]], style.ink);
  },
};

export const photodiode: ComponentDefinition<"photodiode"> = {
  type: "photodiode",
  name: "Fotodioda",
  category: "Aktif & Semikonduktor",
  prefix: "PD",
  description: "Menghasilkan arus (katoda → anoda) sebanding tingkat cahaya yang diterima",
  pins: TWO_PIN_HORIZONTAL("Anoda", "Katoda", "a", "k"),
  defaultProps: { forwardVoltage: 0.7, onResistance: 10, shortCircuitCurrent: 0.001, lightLevel: 100 },
  defaultRotation: 0,
  fields: [
    { key: "forwardVoltage", label: "Tegangan maju", unit: "V", min: 0.1, max: 1.5, scale: "linear" },
    { key: "onResistance", label: "Resistansi saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
    { key: "shortCircuitCurrent", label: "Arus hubung singkat (100%)", unit: "A", min: 1e-6, max: 0.1, scale: "log" },
    { key: "lightLevel", label: "Tingkat cahaya", unit: "%", min: 0, max: 100, scale: "linear" },
  ],
  summary: (p) => `${formatSI(p.shortCircuitCurrent, "A")} · ${p.lightLevel}%`,
  draw: (ctx, _props, style) => {
    diodeBody(ctx, style);
    line(ctx, [[10, -12], [10, 12]], style.ink);
    for (const x of [-12, -2]) {
      line(ctx, [[x - 6, -26], [x + 2, -15]], style.ink);
      line(ctx, [[x + 2, -15], [x - 3, -15]], style.ink);
      line(ctx, [[x + 2, -15], [x + 1, -19]], style.ink);
    }
  },
};

function bjtDraw(pnp: boolean): ComponentDefinition<"bjtNpn">["draw"] {
  return (ctx, _props, style) => {
    // Basis di kiri; kolektor kanan-atas, emitor kanan-bawah (dengan panah).
    line(ctx, [[-40, 0], [-8, 0]], style.leadA);
    line(ctx, [[-8, -12], [-8, 12]], style.ink);
    line(ctx, [[-8, -7], [4, -15], [40, -20]], style.ink);
    line(ctx, [[-8, 7], [4, 15], [40, 20]], style.ink);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    if (!pnp) {
      // NPN: panah emitor keluar (menjauhi basis).
      ctx.moveTo(11, 21);
      ctx.lineTo(0, 16);
      ctx.lineTo(6, 9);
    } else {
      // PNP: panah emitor masuk (menuju basis).
      ctx.moveTo(-1, 2);
      ctx.lineTo(-10, 8);
      ctx.lineTo(-4, 14);
    }
    ctx.closePath();
    ctx.fill();
  };
}

export const bjtNpn: ComponentDefinition<"bjtNpn"> = {
  type: "bjtNpn",
  name: "Transistor NPN",
  category: "Aktif & Semikonduktor",
  prefix: "Q",
  description: "Model ideal saklar: kolektor-emitor menghantar bila V(B-E) > ambang",
  pins: [
    { id: "b", name: "Basis", offset: { x: -2, y: 0 } },
    { id: "c", name: "Kolektor", offset: { x: 2, y: -1 } },
    { id: "e", name: "Emitor", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { thresholdVoltage: 0.7, onResistance: 10 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Ambang V(B-E)", unit: "V", min: 0.1, max: 2, scale: "linear" },
    { key: "onResistance", label: "Resistansi C-E saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  ],
  summary: (p) => `Vbe ${formatSI(p.thresholdVoltage, "V")}`,
  draw: bjtDraw(false),
};

export const bjtPnp: ComponentDefinition<"bjtPnp"> = {
  type: "bjtPnp",
  name: "Transistor PNP",
  category: "Aktif & Semikonduktor",
  prefix: "Q",
  description: "Model ideal saklar: kolektor-emitor menghantar bila V(E-B) > ambang",
  pins: [
    { id: "b", name: "Basis", offset: { x: -2, y: 0 } },
    { id: "c", name: "Kolektor", offset: { x: 2, y: -1 } },
    { id: "e", name: "Emitor", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { thresholdVoltage: 0.7, onResistance: 10 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Ambang V(E-B)", unit: "V", min: 0.1, max: 2, scale: "linear" },
    { key: "onResistance", label: "Resistansi C-E saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  ],
  summary: (p) => `Veb ${formatSI(p.thresholdVoltage, "V")}`,
  draw: bjtDraw(true) as ComponentDefinition<"bjtPnp">["draw"],
};

function mosfetDraw(pChannel: boolean): ComponentDefinition<"mosfetN">["draw"] {
  return (ctx, _props, style) => {
    // Gate di kiri (terisolasi), kanal di kanan; D atas, S bawah.
    line(ctx, [[-40, 0], [-12, 0]], style.leadA);
    line(ctx, [[-12, -12], [-12, 12]], style.ink);
    line(ctx, [[-4, -13], [-4, 13]], style.ink);
    line(ctx, [[-12, -8], [-4, -8]], style.ink);
    line(ctx, [[-12, 0], [-4, 0]], style.ink);
    line(ctx, [[-12, 8], [-4, 8]], style.ink);
    line(ctx, [[-4, -10], [6, -16], [40, -20]], style.ink);
    line(ctx, [[-4, 10], [6, 16], [40, 20]], style.ink);
    ctx.fillStyle = style.ink;
    ctx.beginPath();
    if (!pChannel) {
      // Kanal-N: panah source keluar.
      ctx.moveTo(13, 21);
      ctx.lineTo(2, 17);
      ctx.lineTo(8, 10);
    } else {
      // Kanal-P: panah source masuk ke kanal.
      ctx.moveTo(-1, 5);
      ctx.lineTo(-10, 11);
      ctx.lineTo(-4, 17);
    }
    ctx.closePath();
    ctx.fill();
  };
}

export const mosfetN: ComponentDefinition<"mosfetN"> = {
  type: "mosfetN",
  name: "MOSFET-N",
  category: "Aktif & Semikonduktor",
  prefix: "Q",
  description: "Model ideal saklar: drain-source menghantar bila V(G-S) > tegangan ambang",
  pins: [
    { id: "g", name: "Gate", offset: { x: -2, y: 0 } },
    { id: "d", name: "Drain", offset: { x: 2, y: -1 } },
    { id: "s", name: "Source", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { thresholdVoltage: 2, onResistance: 10 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Tegangan ambang", unit: "V", min: 0.1, max: 10, scale: "linear" },
    { key: "onResistance", label: "Resistansi D-S saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  ],
  summary: (p) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
  draw: mosfetDraw(false),
};

export const mosfetP: ComponentDefinition<"mosfetP"> = {
  type: "mosfetP",
  name: "MOSFET-P",
  category: "Aktif & Semikonduktor",
  prefix: "Q",
  description: "Model ideal saklar: drain-source menghantar bila V(S-G) > tegangan ambang",
  pins: [
    { id: "g", name: "Gate", offset: { x: -2, y: 0 } },
    { id: "d", name: "Drain", offset: { x: 2, y: -1 } },
    { id: "s", name: "Source", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { thresholdVoltage: 2, onResistance: 10 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Tegangan ambang", unit: "V", min: 0.1, max: 10, scale: "linear" },
    { key: "onResistance", label: "Resistansi D-S saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
  ],
  summary: (p) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
  draw: mosfetDraw(true) as ComponentDefinition<"mosfetP">["draw"],
};

export const opamp: ComponentDefinition<"opamp"> = {
  type: "opamp",
  name: "Op-Amp",
  category: "Aktif & Semikonduktor",
  prefix: "OP",
  description: "Penguat ideal: Vout = A×(V+ − V−) dibatasi ±Vsaturasi. REF hubungkan ke Ground",
  pins: [
    { id: "inp", name: "Non-inverting (+)", offset: { x: -2, y: -1 } },
    { id: "inn", name: "Inverting (−)", offset: { x: -2, y: 1 } },
    { id: "out", name: "Output", offset: { x: 2, y: 0 } },
    { id: "ref", name: "REF (Ground)", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { gain: 100000, saturationVoltage: 12 },
  defaultRotation: 0,
  fields: [
    { key: "gain", label: "Penguatan (A)", unit: "×", min: 10, max: 1e7, scale: "log" },
    { key: "saturationVoltage", label: "Batas saturasi (±)", unit: "V", min: 0.5, max: 24, scale: "linear" },
  ],
  summary: (p) => `A ${formatSI(p.gain, "×")}`,
  draw: (ctx, _props, style) => {
    // Standar IEC: input inverting (−) di atas, non-inverting (+) di bawah.
    line(ctx, [[-40, -20], [-16, -20]], style.leadB);
    line(ctx, [[-16, -20], [-16, -18]], style.leadB);
    line(ctx, [[-40, 20], [-16, 20]], style.leadA);
    line(ctx, [[-16, 20], [-16, 18]], style.leadA);
    line(ctx, [[16, 0], [40, 0]], style.leadA);
    line(ctx, [[0, 18], [0, 40]], style.ink);
    ctx.beginPath();
    ctx.moveTo(-16, -18);
    ctx.lineTo(16, 0);
    ctx.lineTo(-16, 18);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    symbolText(ctx, "−", -8, -9, 14, style.ink);
    symbolText(ctx, "+", -8, 10, 14, style.ink);
  },
};

export const optocoupler: ComponentDefinition<"optocoupler"> = {
  type: "optocoupler",
  name: "Optocoupler",
  category: "Aktif & Semikonduktor",
  prefix: "OC",
  description:
    "LED (kiri) mengendalikan transistor NPN (kanan) lewat cahaya tanpa sambungan listrik; sisi C-E aktif bila LED menyala. Pembacaan komponen = sisi LED",
  pins: [
    { id: "anode", name: "LED Anoda (+)", offset: { x: -2, y: -1 } },
    { id: "cathode", name: "LED Katoda (−)", offset: { x: -2, y: 1 } },
    { id: "collector", name: "Kolektor", offset: { x: 2, y: -1 } },
    { id: "emitter", name: "Emitor", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { ledForwardVoltage: 1.2, ledOnResistance: 10, onResistance: 100, maxLedCurrent: 0.05 },
  defaultRotation: 0,
  fields: [
    { key: "ledForwardVoltage", label: "Tegangan maju LED (Vf)", unit: "V", min: 0.5, max: 3, scale: "linear" },
    { key: "ledOnResistance", label: "Resistansi LED saat aktif", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
    { key: "maxLedCurrent", label: "Batas arus LED", unit: "A", min: 1e-4, max: 1, scale: "log" },
    { key: "onResistance", label: "Resistansi C-E saat aktif", unit: "Ω", min: 0.1, max: 1e5, scale: "log" },
  ],
  summary: (p) => `Vf ${formatSI(p.ledForwardVoltage, "V")}`,
  draw: (ctx, _props, style, reading) => {
    const ledOn = (reading?.current ?? 0) > 1e-4;
    // Badan kotak.
    ctx.beginPath();
    ctx.rect(-24, -26, 48, 52);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    // LED vertikal di kiri: segitiga menunjuk ke bawah ke bar katoda.
    line(ctx, [[-40, -20], [-13, -20], [-13, -6]], style.leadA);
    line(ctx, [[-40, 20], [-13, 20], [-13, 5]], style.leadB);
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-13, 3);
    ctx.closePath();
    if (ledOn) {
      ctx.fillStyle = "rgba(251, 191, 36, 0.4)";
      ctx.fill();
    }
    ctx.strokeStyle = ledOn ? "#d97706" : style.ink;
    ctx.stroke();
    line(ctx, [[-20, 5], [-6, 5]], ledOn ? "#d97706" : style.ink);
    // Panah cahaya dari LED ke transistor.
    const arrowColor = ledOn ? "#d97706" : style.ink;
    for (const y of [-2, 3]) {
      line(ctx, [[-2, y], [5, y]], arrowColor);
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(4, y - 2.5);
      ctx.lineTo(4, y + 2.5);
      ctx.closePath();
      ctx.fillStyle = arrowColor;
      ctx.fill();
    }
    // Fototransistor NPN di kanan (basis digambar sebagai garis vertikal).
    line(ctx, [[12, -12], [12, 12]], style.ink);
    line(ctx, [[12, -8], [24, -20], [40, -20]], style.leadA);
    line(ctx, [[12, 8], [24, 20]], style.ink);
    line(ctx, [[24, 20], [40, 20]], style.leadB);
    ctx.beginPath();
    ctx.moveTo(23, 19);
    ctx.lineTo(20.8, 11.2);
    ctx.lineTo(15.2, 16.8);
    ctx.closePath();
    ctx.fillStyle = style.ink;
    ctx.fill();
  },
};

export const triode: ComponentDefinition<"triode"> = {
  type: "triode",
  name: "Trioda (Tabung Vakum)",
  category: "Aktif & Semikonduktor",
  prefix: "V",
  description:
    "Tabung vakum 3 elektroda: pelat-katoda menghantar bila V(grid−katoda) mencapai ambang (model saklar sederhana)",
  pins: [
    { id: "plate", name: "Pelat (Anoda)", offset: { x: 0, y: -2 } },
    { id: "grid", name: "Grid", offset: { x: -2, y: 0 } },
    { id: "cathode", name: "Katoda (Filamen)", offset: { x: 0, y: 2 } },
  ],
  defaultProps: { thresholdVoltage: 2, onResistance: 1000 },
  defaultRotation: 0,
  fields: [
    { key: "thresholdVoltage", label: "Ambang V(grid−katoda)", unit: "V", min: 0, max: 30, scale: "linear" },
    { key: "onResistance", label: "Resistansi pelat-katoda (aktif)", unit: "Ω", min: 1, max: 1e6, scale: "log" },
  ],
  summary: (p) => `Vth ${formatSI(p.thresholdVoltage, "V")}`,
  draw: (ctx, _props, style) => {
    // Tabung: lingkaran badan terisi kertas.
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    // Pelat atas dan katoda bawah (vertikal), grid dari kiri.
    line(ctx, [[0, -40], [0, -13]], style.leadA);
    line(ctx, [[-40, 0], [-15, 0]], style.leadB);
    line(ctx, [[0, 20], [0, 40]], style.leadB);
    line(ctx, [[-9, -13], [9, -13]], style.ink);
    // Grid: garis putus-putus di tengah.
    ctx.save();
    ctx.setLineDash([4, 3]);
    line(ctx, [[-15, 0], [15, 0]], style.ink);
    ctx.restore();
    // Katoda: filamen berbentuk kubah terbalik (∩) di dasar tabung.
    ctx.beginPath();
    ctx.moveTo(-7, 20);
    ctx.lineTo(-7, 13);
    ctx.arc(0, 13, 7, Math.PI, 0);
    ctx.lineTo(7, 20);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
  },
};

import type { ComponentDefinition } from "../types";
import { formatSI } from "../utils";
import { TWO_PIN_HORIZONTAL, circleBody, jointDot, leads, line, symbolText } from "./symbolUtils";

export const spdtSwitch: ComponentDefinition<"spdtSwitch"> = {
  type: "spdtSwitch",
  name: "Saklar SPDT",
  category: "Saklar & Relai",
  prefix: "S",
  description: "Saklar tukar 3 terminal: COM terhubung ke NO atau NC",
  pins: [
    { id: "com", name: "COM", offset: { x: -2, y: 0 } },
    { id: "no", name: "NO", offset: { x: 2, y: -1 } },
    { id: "nc", name: "NC", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { position: "NO" },
  defaultRotation: 0,
  fields: [
    {
      key: "position",
      label: "Posisi (COM terhubung ke)",
      unit: "",
      min: 0,
      max: 1,
      scale: "linear",
      kind: "select",
      options: [
        { value: "NO", label: "NO (normally open)" },
        { value: "NC", label: "NC (normally closed)" },
      ],
    },
  ],
  summary: (p) => `→ ${p.position}`,
  draw: (ctx, props, style) => {
    line(ctx, [[-40, 0], [-14, 0]], style.leadA);
    line(ctx, [[16, -20], [40, -20]], style.leadA);
    line(ctx, [[16, 20], [40, 20]], style.leadB);
    jointDot(ctx, -14, 0, style);
    jointDot(ctx, 16, -20, style);
    jointDot(ctx, 16, 20, style);
    const targetY = props.position === "NO" ? -20 : 20;
    line(ctx, [[-14, 0], [13, targetY]], style.ink);
  },
};

export const relay: ComponentDefinition<"relay"> = {
  type: "relay",
  name: "Relai",
  category: "Saklar & Relai",
  prefix: "K",
  description: "Kontak COM-NO menutup bila tegangan kumparan mencapai tegangan kerja",
  pins: [
    { id: "a1", name: "Kumparan A1", offset: { x: -2, y: -1 } },
    { id: "a2", name: "Kumparan A2", offset: { x: -2, y: 1 } },
    { id: "com", name: "Kontak COM", offset: { x: 2, y: -1 } },
    { id: "no", name: "Kontak NO", offset: { x: 2, y: 1 } },
  ],
  defaultProps: { coilResistance: 400, operateVoltage: 5, contactResistance: 0.1 },
  defaultRotation: 0,
  fields: [
    { key: "coilResistance", label: "Resistansi kumparan", unit: "Ω", min: 1, max: 1e5, scale: "log" },
    { key: "operateVoltage", label: "Tegangan kerja", unit: "V", min: 0.5, max: 24, scale: "linear" },
    { key: "contactResistance", label: "Resistansi kontak (aktif)", unit: "Ω", min: 0.01, max: 100, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.operateVoltage, "V")} / ${formatSI(p.coilResistance, "Ω")}`,
  draw: (ctx, _props, style) => {
    // Kumparan kiri.
    line(ctx, [[-40, -20], [-22, -20]], style.leadA);
    line(ctx, [[-22, -20], [-22, -13]], style.leadA);
    line(ctx, [[-40, 20], [-22, 20]], style.leadB);
    line(ctx, [[-22, 20], [-22, 13]], style.leadB);
    ctx.beginPath();
    ctx.rect(-22, -13, 15, 26);
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[-22, -13], [-7, 13]], style.ink);
    // Hubungan mekanis (garis putus-putus).
    ctx.save();
    ctx.setLineDash([4, 4]);
    line(ctx, [[0, -18], [0, 18]], style.ink);
    ctx.restore();
    // Kontak kanan: COM atas, NO bawah.
    line(ctx, [[40, -20], [16, -20]], style.leadA);
    line(ctx, [[40, 20], [16, 20]], style.leadB);
    jointDot(ctx, 16, -20, style);
    jointDot(ctx, 16, 20, style);
    line(ctx, [[16, -20], [22, 18]], style.ink);
  },
};

export const buzzer: ComponentDefinition<"buzzer"> = {
  type: "buzzer",
  name: "Buzzer",
  category: "Beban & Output",
  prefix: "BZ",
  description: "Beban yang berbunyi bila dialiri arus (digambar dengan gelombang suara)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 100 },
  defaultRotation: 0,
  fields: [{ key: "resistance", label: "Resistansi", unit: "Ω", min: 1, max: 1e5, scale: "log" }],
  summary: (p) => formatSI(p.resistance, "Ω"),
  draw: (ctx, _props, style, reading) => {
    leads(ctx, style, 14);
    circleBody(ctx, style, 14);
    line(ctx, [[-5, -8], [-5, 8]], style.ink);
    const active = Math.abs(reading?.current ?? 0) > 1e-4;
    ctx.strokeStyle = active ? "#d97706" : style.ink;
    ctx.beginPath();
    ctx.arc(0, 0, 8, -0.9, 0.9);
    ctx.arc(0, 0, 12, -0.9, 0.9);
    ctx.stroke();
  },
};

export const speaker: ComponentDefinition<"speaker"> = {
  type: "speaker",
  name: "Speaker",
  category: "Beban & Output",
  prefix: "SPK",
  description: "Beban RL: membran bergetar mengikuti arus AC yang melewatinya",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 8, inductance: 0.001 },
  defaultRotation: 0,
  fields: [
    { key: "resistance", label: "Resistansi kumparan", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
    { key: "inductance", label: "Induktansi", unit: "H", min: 1e-6, max: 1, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.resistance, "Ω")} / ${formatSI(p.inductance, "H")}`,
  draw: (ctx, _props, style, reading) => {
    line(ctx, [[-40, 0], [-13, 0]], style.leadA);
    ctx.beginPath();
    ctx.moveTo(-13, -14);
    ctx.lineTo(3, -8);
    ctx.lineTo(3, 8);
    ctx.lineTo(-13, 14);
    ctx.closePath();
    ctx.fillStyle = style.paper;
    ctx.fill();
    ctx.strokeStyle = style.ink;
    ctx.stroke();
    line(ctx, [[3, 0], [40, 0]], style.leadB);
    const level = Math.min(1, Math.abs(reading?.current ?? 0) * 20);
    ctx.strokeStyle = level > 0.02 ? "#d97706" : style.ink;
    ctx.beginPath();
    ctx.arc(4, 0, 10, -0.7, 0.7);
    ctx.arc(4, 0, 16, -0.7, 0.7);
    ctx.stroke();
  },
};

export const dcMotor: ComponentDefinition<"dcMotor"> = {
  type: "dcMotor",
  name: "Motor DC",
  category: "Beban & Output",
  prefix: "M",
  description: "Beban RL: berputar makin cepat mengikuti arus yang melewatinya",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { resistance: 10, inductance: 0.01 },
  defaultRotation: 0,
  fields: [
    { key: "resistance", label: "Resistansi belitan", unit: "Ω", min: 0.1, max: 1000, scale: "log" },
    { key: "inductance", label: "Induktansi belitan", unit: "H", min: 1e-6, max: 10, scale: "log" },
  ],
  summary: (p) => `${formatSI(p.resistance, "Ω")} / ${formatSI(p.inductance, "H")}`,
  draw: (ctx, _props, style, reading) => {
    leads(ctx, style, 16);
    circleBody(ctx, style, 16);
    symbolText(ctx, "M", 0, 1, 20, style.ink);
    const active = Math.abs(reading?.current ?? 0) > 1e-4;
    const color = active ? "#2563eb" : style.ink;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 23, -2.5, -0.7);
    ctx.stroke();
    line(ctx, [[17, -17], [23, -14]], color);
    line(ctx, [[17, -17], [19, -9]], color);
  },
};

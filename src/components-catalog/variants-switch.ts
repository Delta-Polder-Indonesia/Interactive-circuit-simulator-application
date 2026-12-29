import type { ComponentDefinition, ComponentType, PinDefinition, SymbolStyle } from "../types";
import { TWO_PIN_HORIZONTAL, jointDot, line, symbolText } from "./symbolUtils";

/**
 * Varian simbol saklar dari pustaka komponen elektro (#95-#140):
 * SPST gaya pisau/tekan, SPDT, DPDT, dan pemutar (rotary selector).
 */
type SpstBody = (ctx: CanvasRenderingContext2D, style: SymbolStyle, closed: boolean) => void;
type SpdtBody = (ctx: CanvasRenderingContext2D, style: SymbolStyle, toNo: boolean) => void;
type RotaryBody = (ctx: CanvasRenderingContext2D, style: SymbolStyle, position: string) => void;

const SPDT_FIELDS = [
  {
    key: "position", label: "Posisi (COM terhubung ke)", unit: "", min: 0, max: 1, scale: "linear",
    kind: "select",
    options: [
      { value: "NO", label: "NO (normally open)" },
      { value: "NC", label: "NC (normally closed)" },
    ],
  },
] as const;

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, filled = false): void {
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

/** Rangka SPST standar: kaki kiri/kanan dengan titik pivot dan kontak. */
function frame(ctx: CanvasRenderingContext2D, style: SymbolStyle): void {
  line(ctx, [[-40, 0], [-18, 0]], style.leadA);
  line(ctx, [[18, 0], [40, 0]], style.leadB);
  dot(ctx, -18, 0, style.leadA);
  dot(ctx, 18, 0, style.leadB);
}

function blade(ctx: CanvasRenderingContext2D, style: SymbolStyle, closed: boolean): void {
  line(ctx, [[-18, 0], closed ? [18, 0] : [11, -14]], style.ink);
}

function spstVariant<K extends ComponentType>(
  type: K, name: string, description: string, body: SpstBody, customFrame = false,
): ComponentDefinition<K> {
  return {
    type, name, category: "Saklar & Relai", prefix: "S", description,
    pins: TWO_PIN_HORIZONTAL("A", "B"),
    defaultProps: { closed: false },
    defaultRotation: 0,
    fields: [],
    summary: (p: { closed: boolean }) => (p.closed ? "Tertutup" : "Terbuka"),
    draw: (ctx: CanvasRenderingContext2D, p: unknown, style: SymbolStyle) => {
      const closed = (p as { closed: boolean }).closed;
      if (!customFrame) frame(ctx, style);
      body(ctx, style, closed);
    },
  } as unknown as ComponentDefinition<K>;
}

const SPDT_PINS: readonly PinDefinition[] = [
  { id: "com", name: "COM", offset: { x: -2, y: 0 } },
  { id: "no", name: "NO", offset: { x: 2, y: -1 } },
  { id: "nc", name: "NC", offset: { x: 2, y: 1 } },
];

function spdtVariant<K extends ComponentType>(
  type: K, name: string, description: string, pins: readonly PinDefinition[], body: SpdtBody,
): ComponentDefinition<K> {
  return {
    type, name, category: "Saklar & Relai", prefix: "S", description,
    pins,
    defaultProps: { position: "NO" },
    defaultRotation: 0,
    fields: [...SPDT_FIELDS],
    summary: (p: { position: string }) => `→ ${p.position}`,
    draw: (ctx: CanvasRenderingContext2D, p: unknown, style: SymbolStyle) => {
      body(ctx, style, (p as { position: string }).position === "NO");
    },
  } as unknown as ComponentDefinition<K>;
}

const DPDT_PINS: readonly PinDefinition[] = [
  { id: "com1", name: "COM 1", offset: { x: -2, y: -1 } },
  { id: "com2", name: "COM 2", offset: { x: -2, y: 1 } },
  { id: "no1", name: "NO 1", offset: { x: 2, y: -2 } },
  { id: "nc1", name: "NC 1", offset: { x: 2, y: -1 } },
  { id: "no2", name: "NO 2", offset: { x: 2, y: 1 } },
  { id: "nc2", name: "NC 2", offset: { x: 2, y: 2 } },
];

function dpdtVariant<K extends ComponentType>(
  type: K, name: string, description: string, pins: readonly PinDefinition[], body: SpdtBody,
): ComponentDefinition<K> {
  return {
    type, name, category: "Saklar & Relai", prefix: "S", description,
    pins,
    defaultProps: { position: "NO" },
    defaultRotation: 0,
    fields: [...SPDT_FIELDS],
    summary: (p: { position: string }) => `→ ${p.position}`,
    draw: (ctx: CanvasRenderingContext2D, p: unknown, style: SymbolStyle) => {
      body(ctx, style, (p as { position: string }).position === "NO");
    },
  } as unknown as ComponentDefinition<K>;
}

function rotaryVariant<K extends ComponentType>(
  type: K, name: string, description: string, pins: readonly PinDefinition[],
  throwLabels: readonly string[], body: RotaryBody,
): ComponentDefinition<K> {
  const options = throwLabels.map((label, i) => ({ value: `t${i + 1}`, label }));
  return {
    type, name, category: "Saklar & Relai", prefix: "S", description,
    pins,
    defaultProps: { position: "t1" },
    defaultRotation: 0,
    fields: [
      {
        key: "position", label: "Posisi kontak", unit: "", min: 0, max: 1, scale: "linear",
        kind: "select", options,
      },
    ] as never,
    summary: (p: { position: string }) => {
      const idx = Number(p.position.slice(1));
      return `→ ${throwLabels[idx - 1] ?? p.position}`;
    },
    draw: (ctx: CanvasRenderingContext2D, p: unknown, style: SymbolStyle) => {
      body(ctx, style, (p as { position: string }).position);
    },
  } as unknown as ComponentDefinition<K>;
}

// ============================== SPST ==============================

export const switchPushButton = spstVariant("switchPushButton", "Sakelar Tekan (T)", "Sakelar tekan dengan tuas T; klik ganda mengubah keadaan", (ctx, style, closed) => {
  dot(ctx, -22, 0, style.leadA);
  dot(ctx, 22, 0, style.leadB);
  line(ctx, [[-22, 0], [22, 0]], closed ? style.ink : style.paper);
  line(ctx, [[0, -4], [0, -20]], style.ink);
  line(ctx, [[-10, -20], [10, -20]], style.ink);
}, true);

export const switchPushButtonAlt = spstVariant("switchPushButtonAlt", "Sakelar Tekan (T kecil)", "Varian sakelar tekan tuas T kecil", (ctx, style, closed) => {
  dot(ctx, -22, 0, style.leadA);
  dot(ctx, 22, 0, style.leadB);
  line(ctx, [[-22, 0], [22, 0]], closed ? style.ink : style.paper);
  line(ctx, [[-2, -3], [-2, -13]], style.ink);
  line(ctx, [[-8, -13], [4, -13]], style.ink);
}, true);

export const switchKnife = spstVariant("switchKnife", "Sakelar Pisau", "Sakelar pisau klasik", (ctx, style, closed) => {
  blade(ctx, style, closed);
});

export const switchBladeContact = spstVariant("switchBladeContact", "Sakelar Bilah", "Sakelar bilah ke kontak titik", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.arc(18, 0, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = style.ink;
  ctx.fill();
});

export const switchBreaker = spstVariant("switchBreaker", "Pemutus Sirkuit (miring)", "Simbol pemutus sirkuit miring bergaris", (ctx, style, closed) => {
  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.lineTo(14, -14);
  ctx.lineTo(20, 2);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[8, -13], [14, 3]], style.ink);
  blade(ctx, style, closed);
});

export const switchBreakerBox = spstVariant("switchBreakerBox", "Pemutus Sirkuit (kotak trip)", "Pemutus dengan kotak trip di atas poros", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.rect(-25, -25, 13, 13);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  dot(ctx, -18.5, -18.5, style.ink, true);
  line(ctx, [[-18, -12], [-18, 0]], style.ink);
});

export const switchBreakerBox2 = spstVariant("switchBreakerBox2", "Pemutus Sirkuit (kotak ganda)", "Pemutus dengan kotak trip bertingkat", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.rect(-25, -25, 13, 13);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(-21.5, -21.5, 6, 6);
  ctx.stroke();
  line(ctx, [[-18, -12], [-18, 0]], style.ink);
});

export const switchWedge = spstVariant("switchWedge", "Sakelar Baji", "Sakelar dengan pengunci baji di bawah poros", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-8, 12);
  ctx.closePath();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

export const switchDome = spstVariant("switchDome", "Sakelar Kubah", "Sakelar dengan kubah di bawah poros", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.arc(-18, 1, 8, 0, Math.PI);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[-26, 1], [-10, 1]], style.ink);
});

export const switchHook = spstVariant("switchHook", "Sakelar Kait", "Sakelar dengan kait pengunci di bawah poros", (ctx, style, closed) => {
  blade(ctx, style, closed);
  line(ctx, [[-18, 0], [-18, 10], [-11, 10]], style.ink);
});

export const switchTriangle = spstVariant("switchTriangle", "Sakelar Segitiga", "Sakelar baling segitiga", (ctx, style, closed) => {
  line(ctx, [[-40, 0], [-20, 0]], style.leadA);
  line(ctx, [[20, 0], [40, 0]], style.leadB);
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(0, 22);
  ctx.closePath();
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  dot(ctx, -20, 0, style.leadA);
  dot(ctx, 20, 0, style.leadB);
  if (!closed) line(ctx, [[-14, 0], [-2, 10]], style.ink);
}, true);

export const switchOval = spstVariant("switchOval", "Sakelar Oval", "Sakelar dengan oval penanda pada bilah", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.ellipse(1, -8, 7, 3.5, -0.4, 0, Math.PI * 2);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

export const switchClosed = spstVariant("switchClosed", "Sakelar Tertutup (simbol)", "Simbol sakelar tertutup dua titik", (ctx, style, closed) => {
  blade(ctx, style, closed);
});

export const switchMarker = spstVariant("switchMarker", "Sakelar Penanda", "Sakelar dengan segitiga penanda pada bilah", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.moveTo(2, -9);
  ctx.lineTo(9, -4);
  ctx.lineTo(2, -1);
  ctx.closePath();
  ctx.fillStyle = style.ink;
  ctx.fill();
});

export const switchCrossMark = spstVariant("switchCrossMark", "Sakelar Kontak Silang", "Sakelar dengan tanda × pada kontak", (ctx, style, closed) => {
  blade(ctx, style, closed);
  symbolText(ctx, "×", 27, 1, 14, style.ink);
});

export const switchEnclosed = spstVariant("switchEnclosed", "Sakelar Berkotak (belah ketupat)", "Sakelar dalam kotak belah ketupat", (ctx, style, closed) => {
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(26, 0);
  ctx.lineTo(0, 26);
  ctx.lineTo(-26, 0);
  ctx.closePath();
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  blade(ctx, style, closed);
});

export const switchDiagonal = spstVariant("switchDiagonal", "Sakelar Diagonal", "Sakelar bilah diagonal", (ctx, style, closed) => {
  blade(ctx, style, closed);
});

export const switchPushBar = spstVariant("switchPushBar", "Sakelar Tekan Batang", "Sakelar tekan batang: batang turun menutup kontak", (ctx, style, closed) => {
  const barY = closed ? 1 : 12;
  line(ctx, [[-40, 0], [-24, 0]], style.leadA);
  line(ctx, [[24, 0], [40, 0]], style.leadB);
  line(ctx, [[-24, 0], [-24, barY]], style.ink);
  line(ctx, [[24, 0], [24, barY]], style.ink);
  line(ctx, [[-24, barY], [24, barY]], style.ink);
  dot(ctx, -24, barY, style.leadA);
  dot(ctx, 24, barY, style.leadB);
  line(ctx, [[0, barY], [0, -32]], style.ink);
}, true);

export const switchPushHandle = spstVariant("switchPushHandle", "Sakelar Tekan Tuas", "Sakelar tekan dengan tuas T pada bilah", (ctx, style, closed) => {
  blade(ctx, style, closed);
  const topY = closed ? -13 : -19;
  line(ctx, [[0, -2], [0, topY]], style.ink);
  line(ctx, [[-9, topY], [9, topY]], style.ink);
});

export const switchPlain = spstVariant("switchPlain", "Sakelar Bilah (polos)", "Sakelar bilah polos", (ctx, style, closed) => {
  blade(ctx, style, closed);
});

export const switchStep = spstVariant("switchStep", "Sakelar Bertangga", "Sakelar bilah bertangga di dekat kontak", (ctx, style, closed) => {
  if (closed) line(ctx, [[-18, 0], [-4, -2], [0, -8], [18, -8], [18, 0]], style.ink);
  else line(ctx, [[-18, 0], [-4, -2], [0, -9], [10, -13]], style.ink);
});

export const switchArrowTip = spstVariant("switchArrowTip", "Sakelar Ujung Panah", "Sakelar dengan ujung panah penunjuk kontak", (ctx, style, closed) => {
  const end: readonly [number, number] = closed ? [18, 0] : [10, -13];
  line(ctx, [[-18, 0], end], style.ink);
  if (!closed) {
    ctx.beginPath();
    ctx.moveTo(17, -8);
    ctx.lineTo(9, -15);
    ctx.lineTo(15, -17);
    ctx.closePath();
    ctx.fillStyle = style.ink;
    ctx.fill();
  }
});

export const switchSag = spstVariant("switchSag", "Sakelar Kendur", "Sakelar dengan bilah kendur", (ctx, style, closed) => {
  if (closed) {
    blade(ctx, style, true);
  } else {
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(0, 11, 13, -3);
    ctx.strokeStyle = style.ink;
    ctx.stroke();
  }
});

export const switchDroop = spstVariant("switchDroop", "Sakelar Merayu", "Sakelar bilah merayu dengan segitiga bawah", (ctx, style, closed) => {
  line(ctx, [[-18, 0], closed ? [18, 0] : [14, 7]], style.ink);
  ctx.beginPath();
  ctx.moveTo(-2, 7);
  ctx.lineTo(7, 7);
  ctx.lineTo(2, 15);
  ctx.closePath();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

export const switchTriangleContact = spstVariant("switchTriangleContact", "Sakelar Kontak Segitiga", "Sakelar dengan kontak segitiga", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.moveTo(13, -7);
  ctx.lineTo(26, 0);
  ctx.lineTo(13, 7);
  ctx.closePath();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

export const switchBladeFilled = spstVariant("switchBladeFilled", "Sakelar Baling Segitiga (terisi)", "Baling segitiga terisi penuh", (ctx, style, closed) => {
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  if (closed) {
    ctx.lineTo(18, 0);
    ctx.lineTo(18, 12);
  } else {
    ctx.lineTo(12, -12);
    ctx.lineTo(18, 1);
  }
  ctx.closePath();
  ctx.fillStyle = style.ink;
  ctx.fill();
});

export const switchBladeOutline = spstVariant("switchBladeOutline", "Sakelar Baling Segitiga (garis)", "Baling segitiga bergaris tepi", (ctx, style, closed) => {
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  if (closed) {
    ctx.lineTo(18, 0);
    ctx.lineTo(18, 12);
  } else {
    ctx.lineTo(12, -12);
    ctx.lineTo(18, 1);
  }
  ctx.closePath();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

export const switchYActuator = spstVariant("switchYActuator", "Sakelar Aktuator Y", "Sakelar dengan aktuator garpu Y di bawah poros", (ctx, style, closed) => {
  blade(ctx, style, closed);
  line(ctx, [[-18, 2], [-25, 15]], style.ink);
  line(ctx, [[-18, 2], [-11, 15]], style.ink);
});

export const switchPushY = spstVariant("switchPushY", "Sakelar Tekan Garpu", "Sakelar tekan dengan garpu di bawah bilah", (ctx, style, closed) => {
  blade(ctx, style, closed);
  line(ctx, [[-4, 1], [-4, 13]], style.ink);
  line(ctx, [[-4, 13], [-11, 21]], style.ink);
  line(ctx, [[-4, 13], [3, 21]], style.ink);
});

export const switchKnifeStand = spstVariant("switchKnifeStand", "Sakelar Pisau (penyangga)", "Sakelar pisau di atas penyangga", (ctx, style, closed) => {
  blade(ctx, style, closed);
  ctx.beginPath();
  ctx.rect(0, 1, 15, 12);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[7, 13], [7, 18]], style.ink);
});

export const switchStepStand = spstVariant("switchStepStand", "Sakelar (penyangga tangga)", "Sakelar bertangga di atas penyangga", (ctx, style, closed) => {
  if (closed) line(ctx, [[-18, 0], [-2, -2], [4, -8], [18, -8], [18, 0]], style.ink);
  else line(ctx, [[-18, 0], [-2, -2], [4, -9], [12, -13]], style.ink);
  ctx.beginPath();
  ctx.rect(0, 1, 15, 12);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[7, 13], [7, 18]], style.ink);
});

export const switchTContact = spstVariant("switchTContact", "Sakelar Kontak T", "Sakelar dengan kontak batang T", (ctx, style, closed) => {
  line(ctx, [[-18, 0], closed ? [18, 0] : [10, -13]], style.ink);
  line(ctx, [[19, -8], [19, 8]], style.ink);
  line(ctx, [[19, 0], [24, 0]], style.ink);
});

export const switchStepUp = spstVariant("switchStepUp", "Sakelar Naik Bertangga", "Sakelar bilah naik bertangga ke kontak", (ctx, style, closed) => {
  if (closed) line(ctx, [[-18, 0], [2, -3], [8, -11], [18, -11], [18, 0]], style.ink);
  else line(ctx, [[-18, 0], [2, -3], [8, -11], [15, -14]], style.ink);
});

export const switchReed = spstVariant("switchReed", "Sakelar Reed", "Sakelar reed dalam kapsul kaca", (ctx, style, closed) => {
  line(ctx, [[-40, 0], [-26, 0]], style.leadA);
  line(ctx, [[26, 0], [40, 0]], style.leadB);
  ctx.beginPath();
  ctx.arc(-26, 0, 9, -Math.PI / 2, Math.PI / 2, true);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(26, 0, 9, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  line(ctx, [[-26, -9], [26, -9]], style.ink);
  line(ctx, [[-26, 9], [26, 9]], style.ink);
  line(ctx, [[-18, 0], closed ? [18, 0] : [10, -7]], style.ink);
}, true);

// ============================== SPDT ==============================

function spdtDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, toNo: boolean): void {
  line(ctx, [[-40, 0], [-18, 0]], style.leadA);
  line(ctx, [[18, -20], [40, -20]], style.leadA);
  line(ctx, [[18, 20], [40, 20]], style.leadB);
  dot(ctx, -18, 0, style.leadA);
  dot(ctx, 18, -20, style.leadA);
  dot(ctx, 18, 20, style.leadB);
  line(ctx, [[-18, 0], toNo ? [18, -20] : [18, 20]], style.ink);
}

export const switchChangeover = spdtVariant("switchChangeover", "Sakelar Tukar (SPDT)", "Sakelar tukar satu kutub dua arah", SPDT_PINS, spdtDraw);

export const switchTwoThrow = spdtVariant("switchTwoThrow", "Sakelar Dua Arah (garis)", "Sakelar dua arah digambar dua garis lempar", SPDT_PINS, (ctx, style, toNo) => {
  line(ctx, [[-40, 0], [-24, 0]], style.leadA);
  line(ctx, [[20, -20], [40, -20]], style.leadA);
  line(ctx, [[20, 20], [40, 20]], style.leadB);
  dot(ctx, -24, 0, style.leadA);
  line(ctx, [[-24, 0], toNo ? [20, -20] : [20, 20]], style.ink);
});

export const switchChangeoverAlt = spdtVariant("switchChangeoverAlt", "Sakelar Tukar (atas)", "Sakelar tukar dengan lempar di atas dan COM di bawah", [
  { id: "com", name: "COM", offset: { x: 0, y: 2 } },
  { id: "no", name: "NO", offset: { x: -2, y: -1 } },
  { id: "nc", name: "NC", offset: { x: 2, y: -1 } },
], (ctx, style, toNo) => {
  line(ctx, [[-40, -20], [-20, -20]], style.leadA);
  line(ctx, [[20, -20], [40, -20]], style.leadB);
  dot(ctx, -20, -20, style.leadA);
  dot(ctx, 20, -20, style.leadB);
  line(ctx, [[0, 40], [0, 22]], style.leadB);
  dot(ctx, 0, 22, style.leadB);
  line(ctx, [[0, 22], [0, -6]], style.ink);
  line(ctx, [[0, -6], toNo ? [-20, -20] : [20, -20]], style.ink);
});

export const switchPushChangeover = spdtVariant("switchPushChangeover", "Sakelar Tekan Tukar", "Sakelar tekan tukar dengan tuas atas", [
  { id: "com", name: "COM (tuas)", offset: { x: 0, y: -2 } },
  { id: "no", name: "NO", offset: { x: -1, y: 2 } },
  { id: "nc", name: "NC", offset: { x: 1, y: 2 } },
], (ctx, style, toNo) => {
  line(ctx, [[0, -40], [0, -14]], style.leadA);
  line(ctx, [[-13, -14], [13, -14]], style.ink);
  dot(ctx, -20, 28, style.leadA);
  dot(ctx, 20, 28, style.leadB);
  line(ctx, [[-20, 28], [-20, 40]], style.leadA);
  line(ctx, [[20, 28], [20, 40]], style.leadB);
  const sx = toNo ? -20 : 20;
  line(ctx, [[0, -14], [sx * 0.6, 8], [sx, 28]], style.ink);
});

// ============================== DPDT ==============================

function dpdtDraw(ctx: CanvasRenderingContext2D, style: SymbolStyle, toNo: boolean, filledDots: boolean): void {
  line(ctx, [[-40, -20], [-22, -20]], style.leadA);
  line(ctx, [[-40, 20], [-22, 20]], style.leadB);
  for (const y of [-40, -20, 20, 40]) {
    line(ctx, [[22, y], [40, y]], y < 0 ? style.leadA : style.leadB);
    dot(ctx, 22, y, y < 0 ? style.leadA : style.leadB, filledDots);
  }
  dot(ctx, -22, -20, style.leadA);
  dot(ctx, -22, 20, style.leadB);
  line(ctx, [[-22, -20], [22, toNo ? -40 : -20]], style.ink);
  line(ctx, [[-22, 20], [22, toNo ? 20 : 40]], style.ink);
  ctx.save();
  ctx.setLineDash([4, 4]);
  line(ctx, [[-14, -20], [-14, 20]], style.ink);
  ctx.restore();
}

export const switchDpdt = dpdtVariant("switchDpdt", "Sakelar DPDT", "Sakelar tukar kutub ganda terhubung mekanis", DPDT_PINS, (ctx, style, toNo) => {
  dpdtDraw(ctx, style, toNo, false);
});

export const switchDpdtAlt = dpdtVariant("switchDpdtAlt", "Sakelar DPDT (titik penuh)", "Sakelar DPDT dengan kontak titik penuh", DPDT_PINS, (ctx, style, toNo) => {
  dpdtDraw(ctx, style, toNo, true);
});

export const switchPushDpdt = dpdtVariant("switchPushDpdt", "Sakelar Tekan DPDT", "Sakelar tekan tukar kutub ganda", [
  { id: "com1", name: "COM 1 (tuas)", offset: { x: -1, y: -2 } },
  { id: "com2", name: "COM 2 (tuas)", offset: { x: 1, y: -2 } },
  { id: "no1", name: "NO 1", offset: { x: -1, y: 1 } },
  { id: "nc1", name: "NC 1", offset: { x: -1, y: 2 } },
  { id: "no2", name: "NO 2", offset: { x: 1, y: 1 } },
  { id: "nc2", name: "NC 2", offset: { x: 1, y: 2 } },
], (ctx, style, toNo) => {
  line(ctx, [[-20, -40], [-20, -16]], style.leadA);
  line(ctx, [[20, -40], [20, -16]], style.leadB);
  line(ctx, [[-28, -16], [28, -16]], style.ink);
  for (const [x, y, c] of [[-20, 20, style.leadA], [-20, 40, style.leadA], [20, 20, style.leadB], [20, 40, style.leadB]] as const) {
    dot(ctx, x, y, c);
  }
  line(ctx, [[-20, -16], [-20, toNo ? 20 : 40]], style.ink);
  line(ctx, [[20, -16], [20, toNo ? 20 : 40]], style.ink);
});

// ============================== ROTARY ==============================

const ROTARY4_PINS: readonly PinDefinition[] = [
  { id: "com", name: "COM", offset: { x: -2, y: 0 } },
  { id: "t1", name: "Kontak 1", offset: { x: 2, y: -2 } },
  { id: "t2", name: "Kontak 2", offset: { x: 2, y: -1 } },
  { id: "t3", name: "Kontak 3", offset: { x: 2, y: 1 } },
  { id: "t4", name: "Kontak 4", offset: { x: 2, y: 2 } },
];
const ROTARY4_Y: Record<string, number> = { t1: -40, t2: -20, t3: 20, t4: 40 };

export const rotarySwitch4 = rotaryVariant("rotarySwitch4", "Sakelar Pemutar 4 Kontak", "Sakelar pemutar memilih satu dari empat kontak", ROTARY4_PINS,
  ["Kontak 1", "Kontak 2", "Kontak 3", "Kontak 4"], (ctx, style, position) => {
    line(ctx, [[-40, 0], [-24, 0]], style.leadA);
    dot(ctx, -24, 0, style.leadA);
    for (const id of ["t1", "t2", "t3", "t4"]) {
      const y = ROTARY4_Y[id];
      line(ctx, [[24, y], [40, y]], style.leadB);
      dot(ctx, 24, y, style.leadB);
    }
    const selY = ROTARY4_Y[position] ?? -40;
    line(ctx, [[-24, 0], [24, selY]], style.ink);
    ctx.beginPath();
    ctx.arc(24, selY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = style.ink;
    ctx.fill();
  });

export const rotarySwitchDots = rotaryVariant("rotarySwitchDots", "Sakelar Pemutar (titik)", "Sakelar pemutar dengan kontak titik sejajar", ROTARY4_PINS,
  ["Kontak 1", "Kontak 2", "Kontak 3", "Kontak 4"], (ctx, style, position) => {
    line(ctx, [[-40, 0], [-24, 0]], style.leadA);
    dot(ctx, -24, 0, style.leadA);
    for (const id of ["t1", "t2", "t3", "t4"]) {
      const y = ROTARY4_Y[id];
      dot(ctx, 30, y, style.leadB);
      line(ctx, [[30, y], [40, y]], style.leadB);
    }
    const selY = ROTARY4_Y[position] ?? -40;
    line(ctx, [[-24, 0], [24, selY]], style.ink);
    ctx.beginPath();
    ctx.moveTo(30, selY);
    ctx.lineTo(21, selY - 4);
    ctx.lineTo(21, selY + 4);
    ctx.closePath();
    ctx.fillStyle = style.ink;
    ctx.fill();
  });

export const rotarySwitchY = rotaryVariant("rotarySwitchY", "Sakelar Pemutar Y", "Sakelar pemutar tiga arah bentuk Y", [
  { id: "com", name: "COM", offset: { x: 0, y: 2 } },
  { id: "t1", name: "Kontak 1", offset: { x: -2, y: 0 } },
  { id: "t2", name: "Kontak 2", offset: { x: 2, y: 0 } },
], ["Kontak kiri", "Kontak kanan"], (ctx, style, position) => {
  line(ctx, [[-40, 0], [-24, 0]], style.leadA);
  line(ctx, [[24, 0], [40, 0]], style.leadB);
  line(ctx, [[0, 12], [0, 40]], style.leadB);
  dot(ctx, -24, 0, style.leadA);
  dot(ctx, 24, 0, style.leadB);
  dot(ctx, 0, 26, style.leadB);
  const selX = position === "t2" ? 24 : -24;
  line(ctx, [[0, 2], [selX, 0]], style.ink);
  line(ctx, [[0, 2], [0, 26]], style.ink);
  ctx.beginPath();
  ctx.arc(14, -4, 13, -Math.PI * 0.9, -Math.PI * 0.15);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(27, -8);
  ctx.lineTo(20, -7);
  ctx.lineTo(24, -14);
  ctx.closePath();
  ctx.fillStyle = style.ink;
  ctx.fill();
});

export const rotarySwitchCircle = rotaryVariant("rotarySwitchCircle", "Sakelar Pemutar Busur", "Sakelar pemutar dengan busur kontak", [
  { id: "com", name: "COM", offset: { x: 2, y: 0 } },
  { id: "t1", name: "Kontak 1", offset: { x: -1, y: 2 } },
  { id: "t2", name: "Kontak 2", offset: { x: 1, y: -2 } },
], ["Kontak bawah", "Kontak atas"], (ctx, style, position) => {
  ctx.beginPath();
  ctx.arc(0, 0, 27, Math.PI * 0.78, -Math.PI * 0.28, true);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
  line(ctx, [[0, 0], [18, 0]], style.leadB);
  line(ctx, [[18, 0], [40, 0]], style.leadB);
  dot(ctx, 18, 0, style.leadB);
  const t1: readonly [number, number] = [-19, 19];
  const t2: readonly [number, number] = [19, -19];
  line(ctx, [[t1[0], t1[1]], [-20, 40]], style.leadA);
  line(ctx, [[t2[0], t2[1]], [20, -40]], style.leadB);
  dot(ctx, t1[0], t1[1], style.leadA);
  dot(ctx, t2[0], t2[1], style.leadB);
  const sel = position === "t2" ? t2 : t1;
  line(ctx, [[0, 0], sel], style.ink);
  jointDot(ctx, 0, 0, style);
});

export const rotarySwitchCross = rotaryVariant("rotarySwitchCross", "Sakelar Pemutar Silang", "Sakelar pemutar silang empat arah", [
  { id: "com", name: "COM", offset: { x: 0, y: 2 } },
  { id: "t1", name: "Kontak atas", offset: { x: 0, y: -2 } },
  { id: "t2", name: "Kontak kanan", offset: { x: 2, y: 0 } },
  { id: "t3", name: "Kontak kiri", offset: { x: -2, y: 0 } },
], ["Atas", "Kanan", "Kiri"], (ctx, style, position) => {
  line(ctx, [[0, -40], [0, -26]], style.leadA);
  line(ctx, [[26, 0], [40, 0]], style.leadB);
  line(ctx, [[-40, 0], [-26, 0]], style.leadA);
  line(ctx, [[0, 26], [0, 40]], style.leadB);
  dot(ctx, 0, -26, style.leadA);
  dot(ctx, 26, 0, style.leadB);
  dot(ctx, -26, 0, style.leadA);
  dot(ctx, 0, 26, style.leadB);
  const targets: Record<string, readonly [number, number]> = {
    t1: [0, -26], t2: [26, 0], t3: [-26, 0],
  };
  const sel = targets[position] ?? targets.t1;
  line(ctx, [[0, 0], sel], style.ink);
  line(ctx, [[0, 0], [0, 26]], style.ink);
  jointDot(ctx, 0, 0, style);
  ctx.beginPath();
  ctx.arc(-12, -12, 17, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = style.ink;
  ctx.stroke();
});

// ============================== SET KELUARGA ==============================

export const SWITCH_VARIANT_TYPES = new Set<string>([
  "switchPushButton", "switchPushButtonAlt", "switchKnife", "switchBladeContact", "switchBreaker",
  "switchBreakerBox", "switchBreakerBox2", "switchWedge", "switchDome", "switchHook", "switchTriangle",
  "switchOval", "switchClosed", "switchMarker", "switchCrossMark", "switchEnclosed", "switchDiagonal",
  "switchPushBar", "switchPushHandle", "switchPlain", "switchStep", "switchArrowTip", "switchSag",
  "switchDroop", "switchTriangleContact", "switchBladeFilled", "switchBladeOutline", "switchYActuator",
  "switchPushY", "switchKnifeStand", "switchStepStand", "switchTContact", "switchStepUp", "switchReed",
]);

export const SPDT_VARIANT_TYPES = new Set<string>([
  "switchChangeover", "switchChangeoverAlt", "switchTwoThrow", "switchPushChangeover",
]);

export const DPDT_VARIANT_TYPES = new Set<string>([
  "switchDpdt", "switchDpdtAlt", "switchPushDpdt",
]);

export const ROTARY_VARIANT_TYPES = new Set<string>([
  "rotarySwitch4", "rotarySwitchDots", "rotarySwitchY", "rotarySwitchCircle", "rotarySwitchCross",
]);


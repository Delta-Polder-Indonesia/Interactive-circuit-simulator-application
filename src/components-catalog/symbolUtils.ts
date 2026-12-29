import type { PinDefinition, SymbolStyle } from "../types";

export const TWO_PIN_HORIZONTAL = (nameA: string, nameB: string, idA = "a", idB = "b"): readonly PinDefinition[] => [
  { id: idA, name: nameA, offset: { x: -2, y: 0 } },
  { id: idB, name: nameB, offset: { x: 2, y: 0 } },
];

const FONT = "ui-sans-serif, system-ui, sans-serif";

export function line(ctx: CanvasRenderingContext2D, points: ReadonlyArray<readonly [number, number]>, color: string): void {
  ctx.strokeStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
}

/** Kaki komponen dari pin (±40) ke badan simbol (±inner). */
export function leads(ctx: CanvasRenderingContext2D, style: SymbolStyle, inner: number): void {
  line(ctx, [[-40, 0], [-inner, 0]], style.leadA);
  line(ctx, [[inner, 0], [40, 0]], style.leadB);
}

/** Lingkaran badan simbol (sumber, meter, motor) terisi kertas. */
export function circleBody(ctx: CanvasRenderingContext2D, style: SymbolStyle, radius: number): void {
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}

/** Teks tengah kecil di dalam simbol (huruf A/V/M, +/-, dsb). */
export function symbolText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Titik sambung kecil. */
export function jointDot(ctx: CanvasRenderingContext2D, x: number, y: number, style: SymbolStyle): void {
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = style.paper;
  ctx.fill();
  ctx.strokeStyle = style.ink;
  ctx.stroke();
}

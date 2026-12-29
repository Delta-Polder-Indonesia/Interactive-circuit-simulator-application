import type { PinDefinition, SymbolStyle } from "../types";

export const TWO_PIN_HORIZONTAL = (nameA: string, nameB: string, idA = "a", idB = "b"): readonly PinDefinition[] => [
  { id: idA, name: nameA, offset: { x: -2, y: 0 } },
  { id: idB, name: nameB, offset: { x: 2, y: 0 } },
];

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

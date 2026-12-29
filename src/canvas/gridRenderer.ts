import { GRID_SIZE } from "../components-catalog";
import type { Point } from "../types";

export interface Viewport {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface Size {
  width: number;
  height: number;
}

export const screenToWorld = (p: Point, v: Viewport): Point => ({
  x: (p.x - v.offsetX) / v.scale,
  y: (p.y - v.offsetY) / v.scale,
});

export const snapToGrid = (p: Point): Point => ({
  x: Math.round(p.x / GRID_SIZE) * GRID_SIZE,
  y: Math.round(p.y / GRID_SIZE) * GRID_SIZE,
});

/** Grid titik; garis tambahan tiap 5 petak. Digambar dalam koordinat dunia. */
export function drawGrid(ctx: CanvasRenderingContext2D, viewport: Viewport, size: Size): void {
  const start = snapToGrid(screenToWorld({ x: 0, y: 0 }, viewport));
  const end = screenToWorld({ x: size.width, y: size.height }, viewport);
  const major = GRID_SIZE * 5;

  ctx.lineWidth = 1 / viewport.scale;
  ctx.strokeStyle = "#eceef1";
  ctx.beginPath();
  for (let x = Math.floor(start.x / major) * major; x <= end.x; x += major) {
    ctx.moveTo(x, start.y - GRID_SIZE);
    ctx.lineTo(x, end.y);
  }
  for (let y = Math.floor(start.y / major) * major; y <= end.y; y += major) {
    ctx.moveTo(start.x - GRID_SIZE, y);
    ctx.lineTo(end.x, y);
  }
  ctx.stroke();

  if (viewport.scale < 0.6) return;
  ctx.fillStyle = "#c5c9d0";
  for (let x = start.x; x <= end.x; x += GRID_SIZE) {
    for (let y = start.y; y <= end.y; y += GRID_SIZE) ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
  }
}

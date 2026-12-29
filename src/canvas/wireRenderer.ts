import type { Point, WireBend } from "../types";

export const ZERO_COLOR = "#8b929c";
export const ACCENT_COLOR = "#c2410c";

type RGB = readonly [number, number, number];
const GRAY: RGB = [139, 146, 156];
const BLUE: RGB = [37, 99, 235];
const GREEN: RGB = [22, 163, 74];
const AMBER: RGB = [202, 138, 4];

const mix = (a: RGB, b: RGB, t: number) =>
  `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * t)).join(",")})`;

/** Biru = negatif, abu-abu = 0 V, hijau -> kuning = positif. */
export function voltageColor(voltage: number, fullScale: number): string {
  if (Math.abs(voltage) < 0.01) return ZERO_COLOR;
  const t = Math.min(1, Math.abs(voltage) / fullScale);
  if (voltage < 0) return mix(GRAY, BLUE, Math.sqrt(t));
  return t < 0.55 ? mix(GRAY, GREEN, Math.sqrt(t / 0.55)) : mix(GREEN, AMBER, (t - 0.55) / 0.45);
}

export function getWirePath(from: Point, to: Point, bend: WireBend): Point[] {
  if (from.x === to.x || from.y === to.y) return [from, to];
  const corner = bend === "hv" ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
  return [from, corner, to];
}

/** Rute dari daftar titik jangkar: tiap ruas dibuat siku-siku. Ruas pertama memakai `bend`, ruas berikutnya horizontal dulu. */
export function getRoutePath(anchors: Point[], bend: WireBend): Point[] {
  const path: Point[] = [anchors[0]];
  for (let i = 1; i < anchors.length; i++) {
    const segment = getWirePath(anchors[i - 1], anchors[i], i === 1 ? bend : "hv");
    path.push(...segment.slice(1));
  }
  return path;
}

export function drawWire(ctx: CanvasRenderingContext2D, path: Point[], color: string, selected: boolean): void {
  const trace = () => {
    ctx.beginPath();
    path.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (selected) {
    ctx.strokeStyle = "rgba(194, 65, 12, 0.3)";
    ctx.lineWidth = 9;
    trace();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  trace();
}

const DOT_SPACING = 18;
/** Kecepatan titik (piksel/detik) per miliampere. */
const SPEED_PER_MA = 8;
const MAX_SPEED = 140;
const MIN_CURRENT = 1e-6;

/** Menganimasikan titik arus; arah mengikuti tanda arus (from -> to positif). */
export class CurrentAnimator {
  private phases = new Map<string, number>();
  private retainedIds: string[] = [];

  retain(activeIds: readonly string[]): void {
    const unchanged =
      activeIds.length === this.retainedIds.length &&
      activeIds.every((id, index) => id === this.retainedIds[index]);
    if (unchanged) return;

    this.retainedIds = [...activeIds];
    const active = new Set(activeIds);
    for (const id of this.phases.keys()) {
      if (!active.has(id)) this.phases.delete(id);
    }
  }

  draw(ctx: CanvasRenderingContext2D, id: string, path: Point[], current: number, elapsed: number): void {
    if (Math.abs(current) < MIN_CURRENT) return;
    const speed = Math.sign(current) * Math.min(MAX_SPEED, Math.max(3, Math.abs(current) * 1000 * SPEED_PER_MA));
    const phase = ((((this.phases.get(id) ?? 0) + speed * elapsed) % DOT_SPACING) + DOT_SPACING) % DOT_SPACING;
    this.phases.set(id, phase);

    ctx.fillStyle = "#111827";
    let distance = phase;
    let covered = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      for (; distance <= covered + length; distance += DOT_SPACING) {
        const t = length === 0 ? 0 : (distance - covered) / length;
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      covered += length;
    }
  }
}

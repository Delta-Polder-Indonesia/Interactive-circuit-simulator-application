import { drawSymbol, getBounds, getPins, summarize } from "../components-catalog";
import type { CircuitComponent, ComponentReading, Point } from "../types";
import { formatSI } from "../utils";
import { ACCENT_COLOR, voltageColor, ZERO_COLOR } from "./wireRenderer";

export interface ComponentRenderOptions {
  pinVoltages: Record<string, number>;
  reading: ComponentReading | undefined;
  selected: boolean;
  fullScale: number;
}

const INK = "#1f2937";
const PAPER = "#ffffff";
const FONT = "ui-sans-serif, system-ui, sans-serif";

export function drawComponent(
  ctx: CanvasRenderingContext2D,
  component: CircuitComponent,
  options: ComponentRenderOptions,
): void {
  const pins = getPins(component);
  const colors = pins.map((pin) => voltageColor(options.pinVoltages[pin.key] ?? 0, options.fullScale));

  ctx.save();
  ctx.translate(component.position.x, component.position.y);
  ctx.rotate((component.rotation * Math.PI) / 180);
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  drawSymbol(
    ctx,
    component,
    { leadA: colors[0] ?? ZERO_COLOR, leadB: colors[1] ?? ZERO_COLOR, ink: INK, paper: PAPER },
    options.reading,
  );
  ctx.restore();

  drawLabels(ctx, component, options.reading);

  const overCurrent = options.reading?.overCurrent ?? false;
  if (options.selected || overCurrent) {
    const b = getBounds(component);
    ctx.save();
    ctx.strokeStyle = ACCENT_COLOR;
    ctx.lineWidth = overCurrent ? 2 : 1;
    ctx.setLineDash(overCurrent ? [] : [4, 3]);
    ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    ctx.restore();
  }

  ctx.lineWidth = 1.5;
  for (const pin of pins) {
    ctx.beginPath();
    ctx.arc(pin.position.x, pin.position.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = voltageColor(options.pinVoltages[pin.key] ?? 0, options.fullScale);
    ctx.stroke();
  }
}

function drawLabels(
  ctx: CanvasRenderingContext2D,
  component: CircuitComponent,
  reading: ComponentReading | undefined,
): void {
  if (component.type === "ground") return;
  const { x, y } = component.position;
  const horizontal = component.rotation === 0 || component.rotation === 180;
  const title = `${component.label}  ${summarize(component)}`;
  const live = reading
    ? `${formatSI(Math.abs(reading.voltage), "V")}  ${formatSI(Math.abs(reading.current), "A")}`
    : "";
  const isLed = component.type === "led";

  ctx.save();
  ctx.textAlign = horizontal ? "center" : "left";
  ctx.textBaseline = "middle";
  const textX = horizontal ? x : x + (isLed ? 36 : 26);
  const titleY = horizontal ? y - (isLed ? 38 : 26) : y - 8;
  const liveY = horizontal ? y + 28 : y + 8;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = INK;
  ctx.fillText(title, textX, titleY);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = "#6b7280";
  ctx.fillText(live, textX, liveY);
  if (reading?.overCurrent) {
    ctx.font = `700 11px ${FONT}`;
    ctx.fillStyle = ACCENT_COLOR;
    ctx.fillText("ARUS BERLEBIH", textX, liveY + 15);
  }
  ctx.restore();
}

/** Sorotan pin tujuan beserta tegangannya. */
export function drawPinHint(ctx: CanvasRenderingContext2D, position: Point, text: string): void {
  ctx.save();
  ctx.strokeStyle = ACCENT_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(position.x, position.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `11px ${FONT}`;
  const width = ctx.measureText(text).width + 12;
  ctx.fillStyle = "#111827";
  ctx.fillRect(position.x + 10, position.y - 28, width, 18);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.fillText(text, position.x + 16, position.y - 19);
  ctx.restore();
}

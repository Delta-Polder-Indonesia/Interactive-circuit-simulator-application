import { useEffect, useRef, useState } from "react";
import { pinKey } from "../../components-catalog";
import { getCircuitState, simulationSource } from "../../state";
import type { WaveformPoint } from "../../types";
import { formatSI } from "../../utils";
import { RingBuffer } from "./waveformBuffer";
import { PanelToggle } from "../toolbar/PanelIcon";

const WINDOWS = [1, 5, 20];
const SAMPLES_PER_WINDOW = 800;

interface Signal {
  title: string;
  unit: string;
  color: string;
  read: (p: WaveformPoint) => number | undefined;
}

/** Menentukan sinyal yang ditampilkan berdasarkan seleksi saat ini. */
function selectSignals(): Signal[] {
  const { selection, components, wires } = getCircuitState();
  const voltage = (title: string, read: Signal["read"]): Signal => ({ title, unit: "V", color: "#18181b", read });
  const current = (title: string, read: Signal["read"]): Signal => ({ title, unit: "A", color: "#c2410c", read });

  if (selection?.kind === "node") {
    const key = pinKey(selection.pin);
    const label = components.find((c) => c.id === selection.pin.componentId)?.label;
    return [voltage(`Tegangan node (pin ${label})`, (p) => p.pinVoltages[key])];
  }
  if (selection?.kind === "wire") {
    const wire = wires.find((w) => w.id === selection.id);
    if (!wire) return [];
    const key = pinKey(wire.from);
    return [
      voltage("Tegangan node kabel", (p) => p.pinVoltages[key]),
      current("Arus kabel", (p) => {
        const value = p.wireCurrents[wire.id];
        return value === undefined ? undefined : Math.abs(value);
      }),
    ];
  }
  const component = selection ? components.find((c) => c.id === selection.id) : undefined;
  if (!component) return [];
  if (component.type === "ground") {
    return [voltage("Tegangan Ground", (p) => p.pinVoltages[`${component.id}:g`])];
  }
  const sign = component.type === "voltageSource" ? -1 : 1;
  return [
    voltage(`Tegangan ${component.label}`, (p) => p.readings[component.id]?.voltage),
    current(`Arus ${component.label}`, (p) => {
      const reading = p.readings[component.id];
      return reading ? sign * reading.current : undefined;
    }),
  ];
}

function drawPlot(
  ctx: CanvasRenderingContext2D,
  signal: Signal,
  points: WaveformPoint[],
  box: { x: number; y: number; width: number; height: number },
  endTime: number,
  span: number,
): void {
  const values: Array<readonly [number, number]> = [];
  for (const point of points) {
    const value = signal.read(point);
    if (value !== undefined && point.time >= endTime - span) values.push([point.time, value]);
  }
  let min = 0;
  let max = 0;
  for (const [, v] of values) {
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  const floor = signal.unit === "V" ? 1 : 0.001;
  if (max - min < floor * 0.1) max = min + floor;
  const padding = (max - min) * 0.1;
  max += padding;
  if (min < 0) min -= padding;

  const left = box.x + 52;
  const width = box.width - 60;
  const top = box.y + 20;
  const height = box.height - 34;
  const toX = (t: number) => left + ((t - (endTime - span)) / span) * width;
  const toY = (v: number) => top + (1 - (v - min) / (max - min)) * height;

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) {
    const y = Math.round(top + (height * i) / 4) + 0.5;
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
  }
  for (let i = 0; i <= 10; i++) {
    const x = Math.round(left + (width * i) / 10) + 0.5;
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
  }
  ctx.stroke();
  ctx.strokeStyle = "#a1a1aa";
  ctx.beginPath();
  ctx.moveTo(left, toY(0));
  ctx.lineTo(left + width, toY(0));
  ctx.stroke();

  ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.fillStyle = "#71717a";
  ctx.fillText(formatSI(max, signal.unit), left - 4, top + 4);
  ctx.fillText(formatSI(min, signal.unit), left - 4, top + height - 4);
  ctx.fillText(`${(endTime - span).toFixed(1)}s`, left + 30, top + height + 9);
  ctx.fillText(`${endTime.toFixed(1)}s`, left + width, top + height + 9);

  const last = values.length > 0 ? values[values.length - 1][1] : undefined;
  ctx.textAlign = "left";
  ctx.fillStyle = signal.color;
  ctx.fillText(
    `${signal.title}: ${last === undefined ? "--" : formatSI(last, signal.unit)}`,
    left,
    box.y + 10,
  );

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top - 2, width, height + 4);
  ctx.clip();
  ctx.strokeStyle = signal.color;
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  values.forEach(([t, v], i) => (i === 0 ? ctx.moveTo(toX(t), toY(v)) : ctx.lineTo(toX(t), toY(v))));
  ctx.stroke();
  ctx.restore();
}

export function Oscilloscope({ onCollapse }: { onCollapse?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bufferRef = useRef(new RingBuffer<WaveformPoint>(1000));
  const [span, setSpan] = useState(5);
  const spanRef = useRef(span);
  spanRef.current = span;

  useEffect(() => {
    simulationSource.setSampleInterval(span / SAMPLES_PER_WINDOW);
  }, [span]);

  useEffect(() => {
    const buffer = bufferRef.current;
    const offSample = simulationSource.onSample((point) => buffer.push(point));
    const offReset = simulationSource.onReset(() => buffer.clear());
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;

    let frame = requestAnimationFrame(function draw() {
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const signals = selectSignals();
      if (signals.length === 0) {
        ctx.font = "12px ui-sans-serif, system-ui, sans-serif";
        ctx.fillStyle = "#71717a";
        ctx.textAlign = "center";
        ctx.fillText("Pilih komponen, kabel, atau pin untuk melihat grafik.", width / 2, height / 2);
      } else {
        const points = buffer.toArray();
        const currentSpan = spanRef.current;
        const endTime = Math.max(currentSpan, simulationSource.getState().time);
        const plotWidth = width / signals.length;
        signals.forEach((signal, i) =>
          drawPlot(ctx, signal, points, { x: i * plotWidth, y: 0, width: plotWidth, height }, endTime, currentSpan),
        );
      }
      frame = requestAnimationFrame(draw);
    });

    return () => {
      cancelAnimationFrame(frame);
      offSample();
      offReset();
    };
  }, []);

  return (
    <section aria-label="Osiloskop" className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-zinc-200 px-3 py-1">
        <div className="flex items-center gap-1">
          {onCollapse && <PanelToggle side="bottom" label="Sembunyikan panel osiloskop" onClick={onCollapse} />}
          <h2 className="text-xs font-semibold text-zinc-500">Osiloskop</h2>
        </div>
        <div className="flex">
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              aria-pressed={span === w}
              onClick={() => setSpan(w)}
              className={`-ml-px border px-2 py-0.5 text-[11px] ${
                span === w ? "relative border-orange-700 text-orange-700" : "border-zinc-300 text-zinc-600"
              }`}
            >
              {w} s
            </button>
          ))}
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </div>
    </section>
  );
}

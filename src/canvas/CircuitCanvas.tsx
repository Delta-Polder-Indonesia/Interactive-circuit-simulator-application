import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { createComponent, getPins } from "../components-catalog";
import { getCircuitState, simulationSource, useCircuitStore } from "../state";
import type { CircuitComponent, Point } from "../types";
import { formatSI } from "../utils";
import { CanvasInteraction, DRAG_MIME, wirePaths } from "./canvasInteraction";
import { drawComponent, drawPinHint } from "./componentRenderer";
import { drawGrid, snapToGrid, type Size } from "./gridRenderer";
import { CurrentAnimator, drawWire, getRoutePath, voltageColor, ACCENT_COLOR } from "./wireRenderer";

function renderScene(
  ctx: CanvasRenderingContext2D,
  size: Size,
  interaction: CanvasInteraction,
  animator: CurrentAnimator,
  elapsed: number,
): void {
  const ratio = window.devicePixelRatio || 1;
  const { components, wires, selection, running, speed, placing, placingRotation } = getCircuitState();
  const simulation = simulationSource.getState();
  const { viewport } = interaction;

  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.translate(viewport.offsetX, viewport.offsetY);
  ctx.scale(viewport.scale, viewport.scale);
  drawGrid(ctx, viewport, size);

  const fullScale = Math.min(24, Math.max(5, ...Object.values(simulation.pinVoltages).map(Math.abs)));
  const paths = wirePaths(components, wires);
  animator.retain(paths.map(({ wire }) => wire.id));
  for (const { wire, path } of paths) {
    const voltage = simulation.pinVoltages[`${wire.from.componentId}:${wire.from.pinId}`] ?? 0;
    drawWire(ctx, path, voltageColor(voltage, fullScale), selection?.kind === "wire" && selection.id === wire.id);
  }
  // Titik arus hanya bergerak saat simulasi berjalan.
  const motion = running ? elapsed * Math.min(1, Math.max(0.35, speed)) : 0;
  for (const { wire, path } of paths) {
    animator.draw(ctx, wire.id, path, simulation.wireCurrents[wire.id] ?? 0, motion);
  }

  for (const component of components) {
    drawComponent(ctx, component, {
      pinVoltages: simulation.pinVoltages,
      reading: simulation.readings[component.id],
      selected: selection?.kind === "component" && selection.id === component.id,
      fullScale,
    });
  }

  const hovered = interaction.hoveredPin;
  const draft = interaction.wireDraft;
  if (draft && interaction.pointer) {
    const end = hovered?.position ?? snapToGrid(interaction.pointer);
    ctx.setLineDash([6, 4]);
    drawWire(ctx, getRoutePath([draft.from.position, ...draft.points, end], draft.bend), ACCENT_COLOR, false);
    ctx.setLineDash([]);
    // Titik perantara yang sudah dipasang.
    ctx.fillStyle = ACCENT_COLOR;
    for (const point of draft.points) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (selection?.kind === "node") {
    const pin = components.flatMap(getPins).find(
      (p) => p.componentId === selection.pin.componentId && p.pinId === selection.pin.pinId,
    );
    if (pin) {
      ctx.strokeStyle = ACCENT_COLOR;
      ctx.lineWidth = 2;
      ctx.strokeRect(pin.position.x - 7, pin.position.y - 7, 14, 14);
    }
  }
  if (hovered && !placing) {
    drawPinHint(ctx, hovered.position, formatSI(simulation.pinVoltages[hovered.key] ?? 0, "V"));
  }

  if (placing && interaction.pointer) {
    const ghost = createComponent(
      placing, "ghost", "", snapToGrid(interaction.pointer), placingRotation,
    ) as CircuitComponent;
    ctx.globalAlpha = 0.45;
    drawComponent(ctx, ghost, { pinVoltages: {}, reading: undefined, selected: true, fullScale });
    ctx.globalAlpha = 1;
  }
}

export function CircuitCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const interactionRef = useRef(new CanvasInteraction());
  const sizeRef = useRef<Size>({ width: 0, height: 0 });
  const fitRequest = useCircuitStore((s) => s.fitRequest);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const interaction = interactionRef.current;
    const animator = new CurrentAnimator();

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const previous = sizeRef.current;
      sizeRef.current = { width, height };
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      if (previous.width !== width || previous.height !== height) interaction.fit(sizeRef.current);
    });
    observer.observe(canvas);

    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const elapsed = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      renderScene(ctx, sizeRef.current, interaction, animator, elapsed);
      frame = requestAnimationFrame(draw);
    });

    const onKeyDown = (event: KeyboardEvent) => interaction.keyDown(event);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      interaction.zoomAt(
        { x: event.clientX - rect.left, y: event.clientY - rect.top },
        Math.exp(-event.deltaY * 0.0015),
      );
    };
    window.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, []);

  useEffect(() => {
    interactionRef.current.fit(sizeRef.current);
  }, [fitRequest]);

  const toLocal = (event: PointerEvent | DragEvent): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Kanvas sirkuit"
        className={`absolute inset-0 h-full w-full touch-none select-none ${grabbing ? "cursor-grabbing" : "cursor-pointer"}`}
        onPointerDown={(e) => {
          (document.activeElement as HTMLElement | null)?.blur();
          e.currentTarget.setPointerCapture(e.pointerId);
          setGrabbing(true);
          interactionRef.current.pointerDown(toLocal(e), e.pointerId);
        }}
        onPointerMove={(e) => interactionRef.current.pointerMove(toLocal(e), e.pointerId)}
        onPointerUp={(e) => {
          setGrabbing(false);
          interactionRef.current.pointerUp(toLocal(e), e.pointerId);
        }}
        onPointerCancel={(e) => {
          setGrabbing(false);
          interactionRef.current.pointerUp(toLocal(e), e.pointerId);
        }}
        onPointerLeave={() => {
          setGrabbing(false);
          interactionRef.current.pointerLeave();
        }}
        onDoubleClick={() => interactionRef.current.doubleClick()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          interactionRef.current.drop(toLocal(e), e.dataTransfer.getData(DRAG_MIME));
        }}
      />
      <p className="pointer-events-none absolute bottom-1 left-2 hidden text-[11px] text-zinc-400 lg:block">
        Tarik pin ke pin untuk kabel · R putar · Del hapus · klik ganda: saklar / arah tikungan kabel · scroll zoom
      </p>
    </div>
  );
}

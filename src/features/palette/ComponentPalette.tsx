import { useEffect, useRef } from "react";
import { DRAG_MIME } from "../../canvas";
import { CATALOG, COMPONENT_CATEGORIES, createComponent, drawSymbol } from "../../components-catalog";
import { circuitActions, useCircuitStore } from "../../state";
import type { CircuitComponent, ComponentType } from "../../types";
import { cn } from "../../utils";

const ICON_W = 56;
const ICON_H = 30;

function SymbolIcon({ type }: { type: ComponentType }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = ICON_W * ratio;
    canvas.height = ICON_H * ratio;
    ctx.scale(ratio, ratio);
    ctx.translate(ICON_W / 2, ICON_H / 2 + (type === "ground" ? 4 : type === "led" ? 4 : 0));
    ctx.scale(0.65, 0.65);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const component = createComponent(type, "icon", "", { x: 0, y: 0 }) as CircuitComponent;
    const ink = "#27272a";
    drawSymbol(ctx, component, { leadA: ink, leadB: ink, ink, paper: "#ffffff" }, undefined);
  }, [type]);
  return <canvas ref={ref} style={{ width: ICON_W, height: ICON_H }} aria-hidden />;
}

export function ComponentPalette() {
  const placing = useCircuitStore((s) => s.placing);
  return (
    <section aria-label="Palet komponen" className="md:flex md:min-h-0 md:flex-1 md:flex-col">
      <h2 className="hidden border-b border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-500 md:block">
        Komponen
      </h2>
      <div className="flex gap-3 overflow-x-auto p-2 md:min-h-0 md:flex-1 md:block md:overflow-x-hidden md:overflow-y-auto">
        {COMPONENT_CATEGORIES.map((category) => (
          <section key={category.name} className="shrink-0 md:shrink" aria-label={category.name}>
            <h3 className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 uppercase">
              {category.name}
            </h3>
            <div className="flex gap-1 md:mb-2 md:grid md:grid-cols-2">
              {category.types.map((type) => (
                <button
                  key={type}
                  type="button"
                  draggable
                  title={`${CATALOG[type].name} — ${CATALOG[type].description}`}
                  onDragStart={(e) => e.dataTransfer.setData(DRAG_MIME, type)}
                  onClick={() => circuitActions.startPlacing(placing === type ? null : type)}
                  className={cn(
                    "flex w-20 shrink-0 cursor-grab flex-col items-center border bg-white py-1 text-[11px] text-zinc-700 md:w-auto",
                    placing === type ? "border-orange-700 bg-orange-50" : "border-zinc-200 hover:border-zinc-400",
                  )}
                >
                  <SymbolIcon type={type} />
                  {CATALOG[type].name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

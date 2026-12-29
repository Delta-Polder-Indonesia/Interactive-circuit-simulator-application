// Bagian palet yang dipakai bersama oleh tampilan HP dan PC.
// Ubah tampilan di folder `mobile/` atau `desktop/` saja; file ini hanya berisi logika dan ikon.
import { useEffect, useRef } from "react";
import { DRAG_MIME } from "../../canvas";
import { CATALOG, COMPONENT_CATEGORIES, createComponent, drawSymbol } from "../../components-catalog";
import { circuitActions, useCircuitStore } from "../../state";
import type { CircuitComponent, ComponentType } from "../../types";

export const ICON_W = 56;
export const ICON_H = 30;

export function SymbolIcon({ type }: { type: ComponentType }) {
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

/** Tombol satu komponen: bisa di-drag ke kanvas atau diklik untuk mulai menempatkan. */
export function PaletteButton({ type, className }: { type: ComponentType; className: string }) {
  const placing = useCircuitStore((s) => s.placing);
  const active = placing === type;
  return (
    <button
      type="button"
      draggable
      title={`${CATALOG[type].name} — ${CATALOG[type].description}`}
      onDragStart={(e) => e.dataTransfer.setData(DRAG_MIME, type)}
      onClick={() => circuitActions.startPlacing(active ? null : type)}
      className={className}
      data-active={active || undefined}
    >
      <SymbolIcon type={type} />
      {CATALOG[type].name}
    </button>
  );
}

function matchesQuery(type: ComponentType, groupName: string, query: string): boolean {
  const entry = CATALOG[type];
  const haystack = `${entry.name} ${entry.description} ${groupName} ${type}`.toLowerCase();
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

/** Daftar grup yang sudah disaring oleh kata kunci pencarian (kosong = semua). */
export function filterCategories(query: string) {
  const q = query.trim().toLowerCase();
  return COMPONENT_CATEGORIES.map((category) => ({
    name: category.name,
    types: q ? category.types.filter((type) => matchesQuery(type, category.name, q)) : category.types,
  })).filter((group) => group.types.length > 0);
}

/** Dipakai untuk memfokuskan kotak pencarian saat dibuka. */
export function useFocusOnOpen(open: boolean) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  return ref;
}

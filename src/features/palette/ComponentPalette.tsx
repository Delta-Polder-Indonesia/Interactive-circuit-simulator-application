import { useEffect, useMemo, useRef, useState } from "react";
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

function matchesQuery(type: ComponentType, groupName: string, query: string): boolean {
  const entry = CATALOG[type];
  const haystack = `${entry.name} ${entry.description} ${groupName} ${type}`.toLowerCase();
  return query.split(/\s+/).every((word) => haystack.includes(word));
}

export function ComponentPalette() {
  const placing = useCircuitStore((s) => s.placing);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const normalizedQuery = query.trim().toLowerCase();

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  // Hasil pencarian: grup yang berisi komponen cocok, dengan daftar komponen yang sudah disaring.
  const groups = useMemo(
    () =>
      COMPONENT_CATEGORIES.map((category) => ({
        name: category.name,
        types: normalizedQuery
          ? category.types.filter((type) => matchesQuery(type, category.name, normalizedQuery))
          : category.types,
      })).filter((group) => group.types.length > 0),
    [normalizedQuery],
  );

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
  }

  return (
    <section aria-label="Palet komponen" className="md:flex md:min-h-0 md:flex-1 md:flex-col">
      <h2 className="hidden border-b border-zinc-200 md:block">
        <button
          type="button"
          aria-expanded={searchOpen}
          aria-controls="component-search"
          onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
          title="Klik untuk mencari komponen"
          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold text-zinc-500 hover:text-zinc-800"
        >
          Komponen
          <span aria-hidden className="text-[10px] font-normal text-zinc-400">{searchOpen ? "tutup" : "cari"}</span>
        </button>
      </h2>
      {searchOpen && (
        <div id="component-search" className="hidden border-b border-zinc-200 p-2 md:block">
          <input
            ref={searchRef}
            type="search"
            aria-label="Cari komponen"
            placeholder="Cari komponen, mis. LM317, transistor, kapasitor"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && closeSearch()}
            className="w-full border border-zinc-300 px-2 py-1 text-xs outline-none focus:border-orange-700"
          />
          {normalizedQuery && groups.length === 0 && (
            <p className="px-1 pt-2 text-[11px] text-zinc-500">Tidak ada komponen yang cocok.</p>
          )}
        </div>
      )}
      <div className="flex gap-3 overflow-x-auto p-2 md:min-h-0 md:flex-1 md:block md:overflow-x-hidden md:overflow-y-auto">
        {groups.map((category) => (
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

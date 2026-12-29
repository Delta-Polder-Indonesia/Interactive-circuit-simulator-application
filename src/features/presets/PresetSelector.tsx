import { useEffect } from "react";
import { circuitActions, getCircuitState, useCircuitStore } from "../../state";
import { cn } from "../../utils";
import { PRESETS, type PresetCircuit } from "./presetCircuits";

function load(preset: PresetCircuit): void {
  circuitActions.loadCircuit(preset.build());
  circuitActions.select(preset.probe);
}

export function PresetSelector() {
  const active = useCircuitStore((s) =>
    PRESETS.find((p) => s.components.some((c) => c.id.startsWith(`${p.id}-`))),
  );

  useEffect(() => {
    if (getCircuitState().components.length === 0) load(PRESETS[0]);
  }, []);

  // Judul ditangani oleh tab di App; daftar sirkuit mengisi seluruh panel dan bisa digulir.
  return (
    <section aria-label="Sirkuit contoh" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex gap-1 overflow-x-auto px-2 pb-2 pt-2 md:flex-col">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => load(preset)}
              className={cn(
                "shrink-0 border px-2 py-1.5 text-left text-xs",
                active?.id === preset.id
                  ? "border-orange-700 bg-orange-50 text-orange-800"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
              )}
            >
              {preset.name}
            </button>
          ))}
        </div>
        {active && <p className="px-3 pb-2 text-xs leading-relaxed text-zinc-500">{active.lesson}</p>}
      </div>
    </section>
  );
}

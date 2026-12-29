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

  return (
    <section aria-label="Sirkuit contoh" className="flex shrink-0 flex-col md:max-h-[45%] md:min-h-0">
      {/* Judul tetap diam di atas — tidak ikut area scroll di bawahnya. */}
      <h2 className="hidden shrink-0 border-y border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-500 md:block">
        Sirkuit Contoh
      </h2>
      <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
        <div className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pt-2">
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

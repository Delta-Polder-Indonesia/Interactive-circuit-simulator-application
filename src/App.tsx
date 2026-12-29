import { CircuitCanvas } from "./canvas";
import { PropertyInspector } from "./features/inspector";
import { Oscilloscope } from "./features/oscilloscope";
import { ComponentPalette } from "./features/palette";
import { PresetSelector } from "./features/presets";
import { Toolbar } from "./features/toolbar";

export default function App() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-white text-zinc-900 md:grid md:grid-cols-[200px_minmax(0,1fr)_260px] md:grid-rows-[auto_minmax(0,1fr)_minmax(0,210px)]">
      <div className="min-w-0 md:col-span-3">
        <Toolbar />
      </div>
      <aside className="shrink-0 border-b border-zinc-300 md:row-span-2 md:flex md:min-h-0 md:flex-col md:border-r md:border-b-0">
        <ComponentPalette />
        <PresetSelector />
      </aside>
      <main className="min-h-0 min-w-0 flex-1">
        <CircuitCanvas />
      </main>
      <aside className="h-[22dvh] shrink-0 overflow-y-auto border-t border-zinc-300 md:row-span-2 md:h-auto md:min-h-0 md:border-t-0 md:border-l">
        <PropertyInspector />
      </aside>
      <div className="h-[20dvh] shrink-0 border-t border-zinc-300 md:col-start-2 md:row-start-3 md:h-auto md:min-h-0">
        <Oscilloscope />
      </div>
    </div>
  );
}

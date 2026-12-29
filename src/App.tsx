import { useState } from "react";
import { CircuitCanvas } from "./canvas";
import { PropertyInspector } from "./features/inspector";
import { Oscilloscope } from "./features/oscilloscope";
import { ComponentPalette } from "./features/palette";
import { PresetSelector } from "./features/presets";
import { Toolbar, type PanelSide } from "./features/toolbar";

export default function App() {
  // Panel bisa disembunyikan agar kanvas lebih luas. Panel yang disembunyikan tidak memakai ruang grid.
  const [panels, setPanels] = useState<Record<PanelSide, boolean>>({ left: true, right: true, bottom: true });
  const togglePanel = (side: PanelSide) => setPanels((current) => ({ ...current, [side]: !current[side] }));

  const columns = [panels.left && "200px", "minmax(0,1fr)", panels.right && "260px"].filter(Boolean).join(" ");
  const rows = ["auto", "minmax(0,1fr)", panels.bottom && "minmax(0,210px)"].filter(Boolean).join(" ");
  const mainColumn = panels.left ? 2 : 1;
  const rightColumn = panels.left ? 3 : 2;
  const sideRow = panels.bottom ? "2 / span 2" : "2";
  // Pada layar kecil (tanpa grid) properti grid di bawah diabaikan; tampilan HP tidak berubah.
  return (
    <div
      className="flex h-dvh flex-col overflow-hidden bg-white text-zinc-900 md:grid"
      style={{ gridTemplateColumns: columns, gridTemplateRows: rows }}
    >
      <div className="min-w-0" style={{ gridColumn: "1 / -1", gridRow: 1 }}>
        <Toolbar panels={panels} onTogglePanel={togglePanel} />
      </div>
      <aside
        className="shrink-0 border-b border-zinc-300 md:flex md:min-h-0 md:flex-col md:border-r md:border-b-0"
        style={{ display: panels.left ? undefined : "none", gridColumn: 1, gridRow: sideRow }}
      >
        <ComponentPalette />
        <PresetSelector />
      </aside>
      <main className="min-h-0 min-w-0 flex-1" style={{ gridColumn: mainColumn, gridRow: 2 }}>
        <CircuitCanvas />
      </main>
      <aside
        className="h-[22dvh] shrink-0 overflow-y-auto border-t border-zinc-300 md:h-auto md:min-h-0 md:border-t-0 md:border-l"
        style={{ display: panels.right ? undefined : "none", gridColumn: rightColumn, gridRow: sideRow }}
      >
        <PropertyInspector />
      </aside>
      <div
        className="h-[20dvh] shrink-0 border-t border-zinc-300 md:h-auto md:min-h-0"
        style={{ display: panels.bottom ? undefined : "none", gridColumn: mainColumn, gridRow: 3 }}
      >
        <Oscilloscope />
      </div>
    </div>
  );
}

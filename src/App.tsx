import { useState } from "react";
import { CircuitCanvas } from "./canvas";
import { PropertyInspector } from "./features/inspector";
import { Oscilloscope } from "./features/oscilloscope";
import { ComponentPalette } from "./features/palette";
import { useIsMobile } from "./features/palette/useIsMobile";
import { PresetSelector } from "./features/presets";
import { PanelIcon, PanelToggle, Toolbar, type PanelSide } from "./features/toolbar";
import { cn } from "./utils";

type Panels = Record<PanelSide, boolean>;

/** Tombol pengganti saat panel disembunyikan: ikon saja untuk panel samping, ikon + nama untuk osiloskop. */
function CollapsedStrip({ side, label, onOpen }: { side: PanelSide; label: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-full w-full items-center justify-center gap-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900",
        side === "bottom" && "text-xs font-semibold",
      )}
    >
      <PanelIcon side={side} />
      {side === "bottom" && "Osiloskop"}
    </button>
  );
}

type LeftTab = "komponen" | "contoh";

/** Tab di atas panel kiri: "Komponen" (klik lagi untuk cari) dan "Sirkuit Contoh", plus tombol sembunyikan di PC. */
function LeftTabs({
  tab,
  onTab,
  onKomponenClick,
  searchOpen,
  onCollapse,
}: {
  tab: LeftTab;
  onTab: (tab: LeftTab) => void;
  onKomponenClick: () => void;
  searchOpen: boolean;
  onCollapse: () => void;
}) {
  const tabClass = (active: boolean) =>
    cn(
      "flex-1 border-b-2 px-2 py-2 text-xs font-semibold",
      active ? "border-orange-700 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-800",
    );
  return (
    <div className="flex shrink-0 items-stretch border-b border-zinc-200" role="tablist">
      <button
        type="button"
        role="tab"
        aria-selected={tab === "komponen"}
        aria-expanded={tab === "komponen" ? searchOpen : undefined}
        title="Klik untuk mencari komponen"
        onClick={() => (tab === "komponen" ? onKomponenClick() : onTab("komponen"))}
        className={tabClass(tab === "komponen")}
      >
        Komponen
      </button>
      <button type="button" role="tab" aria-selected={tab === "contoh"} onClick={() => onTab("contoh")} className={tabClass(tab === "contoh")}>
        Sirkuit Contoh
      </button>
      <div className="hidden items-center pr-2 md:flex">
        <PanelToggle side="left" label="Sembunyikan panel komponen" onClick={onCollapse} />
      </div>
    </div>
  );
}

export default function App() {
  const isMobile = useIsMobile();
  const [panels, setPanels] = useState<Panels>({ left: true, right: true, bottom: true });
  const [leftTab, setLeftTab] = useState<LeftTab>("komponen");
  const [searchOpen, setSearchOpen] = useState(false);
  // Di HP panel selalu tampil; tombol buka-tutup hanya berlaku di layar lebar.
  const isOpen = (side: PanelSide) => isMobile || panels[side];
  const setOpen = (side: PanelSide, open: boolean) => setPanels((current) => ({ ...current, [side]: open }));

  const leftOpen = isOpen("left");
  const rightOpen = isOpen("right");
  const bottomOpen = isOpen("bottom");
  // Panel yang ditutup menyisakan strip tipis agar tetap bisa dibuka lagi.
  const columns = `${leftOpen ? "200px" : "36px"} minmax(0,1fr) ${rightOpen ? "260px" : "36px"}`;
  const rows = `auto minmax(0,1fr) ${bottomOpen ? "minmax(0,210px)" : "28px"}`;

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden bg-white text-zinc-900 md:grid"
      style={{ gridTemplateColumns: columns, gridTemplateRows: rows }}
    >
      <div className="min-w-0" style={{ gridColumn: "1 / -1", gridRow: 1 }}>
        <Toolbar />
      </div>
      <aside
        className="shrink-0 border-b border-zinc-300 md:flex md:min-h-0 md:flex-col md:border-r md:border-b-0"
        style={{ gridColumn: 1, gridRow: "2 / span 2" }}
      >
        {leftOpen ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <LeftTabs
              tab={leftTab}
              onTab={setLeftTab}
              onKomponenClick={() => setSearchOpen((open) => !open)}
              searchOpen={searchOpen}
              onCollapse={() => setOpen("left", false)}
            />
            {leftTab === "komponen" && (
              <ComponentPalette searchOpen={searchOpen} onSearchClose={() => setSearchOpen(false)} />
            )}
            {/* Tetap terpasang agar sirkuit contoh pertama tetap dimuat saat aplikasi dibuka. */}
            <div className={leftTab === "contoh" ? "flex min-h-0 flex-1 flex-col" : "hidden"}>
              <PresetSelector />
            </div>
          </div>
        ) : (
          <CollapsedStrip side="left" label="Tampilkan panel komponen" onOpen={() => setOpen("left", true)} />
        )}
      </aside>
      <main className="min-h-0 min-w-0 flex-1" style={{ gridColumn: 2, gridRow: 2 }}>
        <CircuitCanvas />
      </main>
      <aside
        className="h-[22dvh] shrink-0 overflow-y-auto border-t border-zinc-300 md:h-auto md:min-h-0 md:border-t-0 md:border-l"
        style={{ gridColumn: 3, gridRow: "2 / span 2" }}
      >
        {rightOpen ? (
          <PropertyInspector onCollapse={() => setOpen("right", false)} />
        ) : (
          <CollapsedStrip side="right" label="Tampilkan panel inspector" onOpen={() => setOpen("right", true)} />
        )}
      </aside>
      <div
        className="h-[20dvh] shrink-0 border-t border-zinc-300 md:h-auto md:min-h-0"
        style={{ gridColumn: 2, gridRow: 3 }}
      >
        {bottomOpen ? (
          <Oscilloscope onCollapse={() => setOpen("bottom", false)} />
        ) : (
          <CollapsedStrip side="bottom" label="Tampilkan panel osiloskop" onOpen={() => setOpen("bottom", true)} />
        )}
      </div>
    </div>
  );
}

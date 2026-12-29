import type { ReactNode } from "react";
import { circuitActions, simulationActions, useCircuitStore, useSimulationState } from "../../state";
import { cn } from "../../utils";
import { PanelIcon, type PanelSide } from "./PanelIcon";

const SPEEDS = [0.1, 0.25, 0.5, 1, 2, 5];
const TIME_STEPS: ReadonlyArray<readonly [number, string]> = [
  [0.0001, "0.1 ms"],
  [0.001, "1 ms"],
  [0.01, "10 ms"],
  [0.05, "50 ms"],
];

function Button(props: { onClick: () => void; children: ReactNode; primary?: boolean; disabled?: boolean; title?: string }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      title={props.title}
      className={cn(
        "h-8 shrink-0 border px-3 text-xs font-medium disabled:opacity-35",
        props.primary
          ? "w-20 border-orange-700 bg-orange-700 text-white hover:bg-orange-800"
          : "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100",
      )}
    >
      {props.children}
    </button>
  );
}

const selectClass = "h-8 border border-zinc-300 bg-white px-1 text-xs text-zinc-800";

const PANEL_LABELS: Record<PanelSide, string> = {
  left: "panel komponen (kiri)",
  right: "panel inspector (kanan)",
  bottom: "panel osiloskop (bawah)",
};

export function Toolbar({
  panels,
  onTogglePanel,
}: {
  panels: Record<PanelSide, boolean>;
  onTogglePanel: (side: PanelSide) => void;
}) {
  const running = useCircuitStore((s) => s.running);
  const speed = useCircuitStore((s) => s.speed);
  const timeStep = useCircuitStore((s) => s.timeStep);
  const selectionKind = useCircuitStore((s) => s.selection?.kind ?? null);
  const placing = useCircuitStore((s) => s.placing);
  const { time, error, warnings, nodeCount } = useSimulationState();
  const status = error ? `Galat: ${error}` : warnings[0]?.message;

  return (
    <header className="border-b border-zinc-300 bg-white">
      <div className="flex h-12 items-center gap-2 overflow-x-auto px-3 whitespace-nowrap">
        <h1 className="mr-2 shrink-0 text-sm font-semibold tracking-tight text-zinc-900">Lab Sirkuit</h1>
        <Button primary onClick={simulationActions.toggle} title="Spasi">
          {running ? "Pause" : "Play"}
        </Button>
        <Button onClick={simulationActions.step} title="Maju satu timestep">Step</Button>
        <Button onClick={simulationActions.reset} title="Kembalikan waktu dan muatan ke awal">Reset</Button>
        <label className="flex shrink-0 items-center gap-1 text-xs text-zinc-500">
          Kecepatan
          <select className={selectClass} value={speed} onChange={(e) => simulationActions.setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>{s}x</option>
            ))}
          </select>
        </label>
        <label className="flex shrink-0 items-center gap-1 text-xs text-zinc-500">
          Timestep
          <select className={selectClass} value={timeStep} onChange={(e) => simulationActions.setTimeStep(Number(e.target.value))}>
            {TIME_STEPS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <span className="mx-1 h-6 w-px shrink-0 bg-zinc-300" />
        <Button onClick={circuitActions.rotate} disabled={selectionKind !== "component" && !placing} title="Tombol R">
          Putar
        </Button>
        <Button
          onClick={circuitActions.deleteSelected}
          disabled={selectionKind !== "component" && selectionKind !== "wire"}
          title="Tombol Delete"
        >
          Hapus
        </Button>
        <Button onClick={circuitActions.requestFit}>Paskan</Button>
        <Button onClick={circuitActions.clear}>Kosongkan</Button>
        <span className="mx-1 h-6 w-px shrink-0 bg-zinc-300" />
        {(["left", "bottom", "right"] as const).map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={panels[side]}
            aria-label={`Tampilkan ${PANEL_LABELS[side]}`}
            title={`${panels[side] ? "Sembunyikan" : "Tampilkan"} ${PANEL_LABELS[side]}`}
            onClick={() => onTogglePanel(side)}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center border",
              panels[side]
                ? "border-zinc-400 bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
                : "border-zinc-300 bg-white text-zinc-400 hover:bg-zinc-100",
            )}
          >
            <PanelIcon side={side} />
          </button>
        ))}
        <span className="ml-auto shrink-0 pl-3 font-mono text-xs text-zinc-600">
          t = {time.toFixed(3)} s · {nodeCount} node
        </span>
      </div>
      <div
        role="status"
        className={cn(
          "truncate border-t border-zinc-200 px-3 py-1 text-xs",
          status ? "font-medium text-orange-700" : "text-zinc-500",
        )}
      >
        {placing
          ? "Klik pada kanvas untuk menempatkan komponen. R untuk memutar, Esc untuk batal."
          : (status ?? (running ? "Simulasi berjalan." : "Simulasi dijeda."))}
      </div>
    </header>
  );
}

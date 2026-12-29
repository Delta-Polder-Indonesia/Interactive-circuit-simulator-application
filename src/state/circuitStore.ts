import { useSyncExternalStore } from "react";
import { CATALOG, createComponent, pinKey } from "../components-catalog";
import { SWITCH_VARIANT_TYPES } from "../components-catalog/variants-switch";
import { SimulationEngine } from "../core";
import type {
  Circuit,
  CircuitComponent,
  ComponentPropsMap,
  ComponentType,
  PinRef,
  Point,
  Rotation,
  Selection,
  SimulationState,
  Wire,
  WireBend,
} from "../types";

export interface CircuitStoreState extends Circuit {
  selection: Selection;
  running: boolean;
  speed: number;
  timeStep: number;
  /** Jenis komponen yang sedang "dipegang" untuk ditempatkan. */
  placing: ComponentType | null;
  placingRotation: Rotation;
  /** Bertambah setiap kali kanvas diminta menyesuaikan tampilan. */
  fitRequest: number;
}

const engine = new SimulationEngine();

let state: CircuitStoreState = {
  components: [],
  wires: [],
  selection: null,
  running: false,
  speed: 1,
  timeStep: 0.001,
  placing: null,
  placingRotation: 0,
  fitRequest: 0,
};

const listeners = new Set<() => void>();
let idCounter = 0;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setState(patch: Partial<CircuitStoreState>, syncSimulation = true): void {
  const previous = state;
  state = { ...state, ...patch };
  if (syncSimulation && (previous.components !== state.components || previous.wires !== state.wires)) {
    engine.setCircuit(state.components, state.wires);
  }
  listeners.forEach((listener) => listener());
}

export const getCircuitState = (): CircuitStoreState => state;

/** Selector harus mengembalikan nilai primitif atau referensi yang stabil. */
export function useCircuitStore<T>(selector: (s: CircuitStoreState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

/** Hasil simulasi untuk UI (diperbarui sekitar 12 kali per detik). */
export function useSimulationState(): SimulationState {
  return useSyncExternalStore(engine.subscribe, engine.getState);
}

export const simulationSource = {
  getState: engine.getState,
  onSample: engine.onSample.bind(engine),
  onReset: engine.onReset.bind(engine),
  setSampleInterval: engine.setSampleInterval.bind(engine),
};

export const simulationActions = {
  play(): void {
    engine.play();
    setState({ running: true });
  },
  pause(): void {
    engine.pause();
    setState({ running: false });
  },
  toggle(): void {
    if (state.running) simulationActions.pause();
    else simulationActions.play();
  },
  step(): void {
    simulationActions.pause();
    engine.step();
  },
  reset(): void {
    engine.reset();
  },
  setSpeed(speed: number): void {
    engine.setSpeed(speed);
    setState({ speed });
  },
  setTimeStep(timeStep: number): void {
    engine.setTimeStep(timeStep);
    setState({ timeStep });
  },
};

function nextLabel(type: ComponentType): string {
  const prefix = CATALOG[type].prefix;
  const used = new Set(state.components.map((c) => c.label));
  let n = 1;
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

const replaceComponent = (id: string, update: (c: CircuitComponent) => CircuitComponent) =>
  state.components.map((c) => (c.id === id ? update(c) : c));

export const circuitActions = {
  addComponent(type: ComponentType, position: Point, rotation?: Rotation): void {
    const id = `${type}-u${++idCounter}`;
    const component = createComponent(type, id, nextLabel(type), position, rotation) as CircuitComponent;
    setState({
      components: [...state.components, component],
      selection: { kind: "component", id },
      placing: null,
    });
  },
  startPlacing(type: ComponentType | null): void {
    setState({ placing: type, placingRotation: type ? CATALOG[type].defaultRotation : 0 });
  },
  moveComponent(id: string, position: Point): void {
    const current = state.components.find((c) => c.id === id);
    if (!current || (current.position.x === position.x && current.position.y === position.y)) return;
    setState({ components: replaceComponent(id, (c) => ({ ...c, position })) }, false);
  },
  updateProps<K extends ComponentType>(id: string, patch: Partial<ComponentPropsMap[K]>): void {
    setState({
      components: replaceComponent(id, (c) => {
        const props = { ...c.props, ...patch } as Record<string, unknown>;
        // Transformator: rasio belitan disinkronkan dengan jumlah lilitan.
        // Mengubah Np/Ns menghitung ulang rasio; mengubah rasio memperbarui Ns.
        if ("primaryTurns" in props && "secondaryTurns" in props) {
          const primaryTurns = Math.max(1, Math.round(Number(props.primaryTurns) || 1));
          let secondaryTurns = Math.max(1, Math.round(Number(props.secondaryTurns) || 1));
          props.primaryTurns = primaryTurns;
          if ("primaryTurns" in patch || "secondaryTurns" in patch) {
            props.secondaryTurns = secondaryTurns;
            props.turnsRatio = secondaryTurns / primaryTurns;
          } else if ("turnsRatio" in patch) {
            secondaryTurns = Math.max(1, Math.round(Number(props.turnsRatio) * primaryTurns));
            props.secondaryTurns = secondaryTurns;
          }
        }
        return { ...c, props } as CircuitComponent;
      }),
    });
  },
  toggleSwitch(id: string): void {
    const target = state.components.find((c) => c.id === id);
    if (target && (target.type === "switch" || SWITCH_VARIANT_TYPES.has(target.type))) {
      const closed = (target.props as { closed: boolean }).closed;
      circuitActions.updateProps(id, { closed: !closed } as never);
    }
  },
  rotate(): void {
    if (state.placing) {
      setState({ placingRotation: ((state.placingRotation + 90) % 360) as Rotation });
      return;
    }
    const { selection } = state;
    if (selection?.kind !== "component") return;
    setState({
      components: replaceComponent(selection.id, (c) => ({ ...c, rotation: ((c.rotation + 90) % 360) as Rotation })),
    });
  },
  deleteSelected(): void {
    const { selection } = state;
    if (selection?.kind === "component") {
      setState({
        components: state.components.filter((c) => c.id !== selection.id),
        wires: state.wires.filter((w) => w.from.componentId !== selection.id && w.to.componentId !== selection.id),
        selection: null,
      });
    } else if (selection?.kind === "wire") {
      setState({ wires: state.wires.filter((w) => w.id !== selection.id), selection: null });
    }
  },
  addWire(from: PinRef, to: PinRef, bend: WireBend, points: Point[] = []): void {
    const a = pinKey(from);
    const b = pinKey(to);
    if (a === b) return;
    const exists = state.wires.some((w) => {
      const x = pinKey(w.from);
      const y = pinKey(w.to);
      return (x === a && y === b) || (x === b && y === a);
    });
    if (exists) return;
    const wire: Wire = { id: `w-u${++idCounter}`, from, to, bend, ...(points.length ? { points } : {}) };
    setState({ wires: [...state.wires, wire], selection: { kind: "wire", id: wire.id } });
  },
  flipWire(id: string): void {
    setState({
      wires: state.wires.map((w) => (w.id === id ? { ...w, bend: w.bend === "hv" ? "vh" : "hv" } : w)),
    });
  },
  select(selection: Selection): void {
    setState({ selection });
  },
  requestFit(): void {
    setState({ fitRequest: state.fitRequest + 1 });
  },
  loadCircuit(circuit: Circuit): void {
    setState({
      components: circuit.components,
      wires: circuit.wires,
      selection: null,
      placing: null,
      fitRequest: state.fitRequest + 1,
    });
    engine.reset();
    simulationActions.play();
  },
  clear(): void {
    setState({ components: [], wires: [], selection: null, placing: null, fitRequest: state.fitRequest + 1 });
    engine.reset();
  },
};

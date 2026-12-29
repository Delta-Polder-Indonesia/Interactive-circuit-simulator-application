import { getPins } from "../components-catalog";
import { GROUND_FAMILY } from "../components-catalog/ground";
import type {
  CircuitComponent,
  ControlledStates,
  DiodeStates,
  FuseStates,
  Netlist,
  ReactiveState,
  SimulationState,
  SimulationWarning,
  StepResult,
  WaveformPoint,
  Wire,
} from "../types";
import { solveStep } from "./mnaMatrix";
import { buildNetlist } from "./netlistBuilder";
import { commitFlipFlopState, commitReactiveState, createReactiveState } from "./transientModel";
import { computeWireCurrents } from "./wireCurrents";

type Listener = () => void;
type SampleListener = (point: WaveformPoint) => void;

/** dt sangat kecil: mengevaluasi kondisi sesaat tanpa memajukan waktu. */
const PROBE_DT = 1e-7;
const MAX_STEPS_PER_FRAME = 2000;
const UI_INTERVAL_MS = 80;

const EMPTY_STATE: SimulationState = {
  time: 0,
  error: null,
  pinVoltages: {},
  readings: {},
  wireCurrents: {},
  warnings: [],
  nodeCount: 0,
};

export class SimulationEngine {
  private netlist: Netlist = buildNetlist([], []);
  private wires: Wire[] = [];
  private groundPins = new Set<string>();
  private elementPins: Record<string, readonly [string, string]> = {};
  private componentPinIds: Record<string, string[]> = {};
  private reactive: ReactiveState = createReactiveState();
  private diodes: DiodeStates = {};
  private controlled: ControlledStates = {};
  private fuses: FuseStates = {};
  private time = 0;
  private dt = 0.001;
  private speed = 1;
  private frame: number | null = null;
  private lastFrameAt = 0;
  private lastUiAt = 0;
  private accumulator = 0;
  private sampleInterval = 0.01;
  private lastSampleTime = -Infinity;
  private state: SimulationState = EMPTY_STATE;
  private reportedError: string | null = null;
  private listeners = new Set<Listener>();
  private sampleListeners = new Set<SampleListener>();
  private resetListeners = new Set<Listener>();

  /** Keadaan terbaru (diperbarui tiap frame). */
  getState = (): SimulationState => this.state;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  onSample(listener: SampleListener): () => void {
    this.sampleListeners.add(listener);
    return () => this.sampleListeners.delete(listener);
  }

  onReset(listener: Listener): () => void {
    this.resetListeners.add(listener);
    return () => this.resetListeners.delete(listener);
  }

  setSampleInterval(seconds: number): void {
    this.sampleInterval = seconds;
  }

  setTimeStep(dt: number): void {
    this.dt = dt;
    this.accumulator = 0;
  }

  setSpeed(speed: number): void {
    this.speed = speed;
  }

  setCircuit(components: CircuitComponent[], wires: Wire[]): void {
    this.netlist = buildNetlist(components, wires);
    this.wires = wires;
    this.groundPins = new Set();
    this.elementPins = {};
    this.componentPinIds = {};
    for (const component of components) {
      const pins = getPins(component);
      this.componentPinIds[component.id] = pins.map((pin) => pin.pinId);
      if (GROUND_FAMILY.has(component.type)) this.groundPins.add(pins[0].key);
    }
    for (const element of this.netlist.elements) {
      this.elementPins[element.id] = [element.pinA, element.pinB];
    }
    const alive = new Set(this.netlist.elements.map((e) => e.id));
    for (const record of [
      this.reactive.capacitorVoltage,
      this.reactive.inductorCurrent,
      this.reactive.flipFlopState,
      this.diodes,
      this.controlled,
      this.fuses,
    ]) {
      for (const id of Object.keys(record)) if (!alive.has(id)) delete record[id];
    }
    this.evaluate();
  }

  play(): void {
    if (this.frame !== null) return;
    this.lastFrameAt = performance.now();
    this.frame = requestAnimationFrame(this.loop);
  }

  pause(): void {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.accumulator = 0;
    this.notify();
  }

  step(): void {
    const result = this.advance();
    this.publish(result);
    this.notify();
  }

  reset(): void {
    this.time = 0;
    this.accumulator = 0;
    this.reactive = createReactiveState();
    this.diodes = {};
    this.controlled = {};
    this.fuses = {};
    this.lastSampleTime = -Infinity;
    this.resetListeners.forEach((listener) => listener());
    this.evaluate();
    this.emitSample();
  }

  private loop = (now: number): void => {
    const elapsed = Math.min(0.05, Math.max(0, (now - this.lastFrameAt) / 1000));
    this.lastFrameAt = now;
    this.accumulator += elapsed * this.speed;
    const due = Math.floor(this.accumulator / this.dt);
    const steps = Math.min(due, MAX_STEPS_PER_FRAME);
    this.accumulator = due > steps ? 0 : this.accumulator - steps * this.dt;

    let result: StepResult | null = null;
    for (let i = 0; i < steps; i++) {
      result = this.advance();
      if (!result.ok) break;
    }
    if (result) this.publish(result);
    if (now - this.lastUiAt >= UI_INTERVAL_MS) {
      this.lastUiAt = now;
      this.notify();
    }
    this.frame = requestAnimationFrame(this.loop);
  };

  private advance(): StepResult {
    const result = solveStep(
      this.netlist,
      this.reactive,
      { diodes: this.diodes, controlled: this.controlled, fuses: this.fuses },
      this.dt,
      this.time,
    );
    if (!result.ok) return result;
    const currents = Object.fromEntries(Object.entries(result.readings).map(([id, r]) => [id, r.current]));
    commitReactiveState(this.netlist.elements, result.nodeVoltages, currents, this.reactive, this.dt);
    commitFlipFlopState(this.netlist.elements, result.nodeVoltages, this.reactive);
    this.diodes = result.switchStates.diodes;
    this.controlled = result.switchStates.controlled;
    this.fuses = result.switchStates.fuses;
    this.time += this.dt;
    if (this.time - this.lastSampleTime >= this.sampleInterval - 1e-9) {
      this.publish(result);
      this.emitSample();
    }
    return result;
  }

  private evaluate(): void {
    const result = solveStep(
      this.netlist,
      this.reactive,
      { diodes: this.diodes, controlled: this.controlled, fuses: this.fuses },
      PROBE_DT,
      this.time,
    );
    this.publish(result);
    // Probe ditampilkan langsung saat jeda (seperti gerbang logika): keadaan
    // flip-flop ikut disimpan agar latch menahan nilai dan tepi clock yang
    // sudah tampil saat jeda tidak terhitung dua kali ketika simulasi berjalan.
    if (result.ok) {
      // Probe saat jeda tetap harus menyimpan state diskrit hasil iterasi:
      // dioda, saklar terkendali, dan fuse tidak boleh kembali ke state awal
      // setiap kali rangkaian dievaluasi tanpa memajukan waktu.
      this.diodes = result.switchStates.diodes;
      this.controlled = result.switchStates.controlled;
      this.fuses = result.switchStates.fuses;
      commitFlipFlopState(this.netlist.elements, result.nodeVoltages, this.reactive);
    }
    this.notify();
  }

  private publish(result: StepResult): void {
    const nodeCount = this.netlist.nodes.length;
    if (!result.ok) {
      if (this.reportedError !== result.message) console.error(`[simulasi] ${result.message}`);
      this.reportedError = result.message;
      this.state = { ...EMPTY_STATE, time: this.time, error: result.message, nodeCount };
      return;
    }
    this.reportedError = null;
    const pinVoltages: Record<string, number> = {};
    for (const [key, node] of Object.entries(this.netlist.pinNode)) pinVoltages[key] = result.nodeVoltages[node];
    // Lampirkan tegangan per pin ke reading komponennya (untuk simbol display).
    const readings = { ...result.readings };
    for (const [compId, pinIds] of Object.entries(this.componentPinIds)) {
      // BJT/MOSFET diuraikan menjadi satu elemen internal dengan ID turunan.
      // Alias hanya bila tepat satu elemen; arus/power multi-cabang tidak tunggal.
      if (!readings[compId]) {
        const derived = this.netlist.elements.filter((element) => element.id.startsWith(compId + "-"));
        if (derived.length === 1) readings[compId] = readings[derived[0].id];
      }
      const reading = readings[compId];
      if (!reading) continue;
      const own: Record<string, number> = {};
      for (const pinId of pinIds) own[pinId] = pinVoltages[`${compId}:${pinId}`] ?? 0;
      readings[compId] = { ...reading, pinVoltages: own };
    }
    this.state = {
      time: this.time,
      error: null,
      pinVoltages,
      readings,
      wireCurrents: computeWireCurrents(
        this.netlist,
        this.wires,
        result.readings,
        this.groundPins,
        this.elementPins,
      ),
      warnings: this.collectWarnings(result),
      nodeCount,
    };
  }

  private collectWarnings(result: Extract<StepResult, { ok: true }>): SimulationWarning[] {
    const warnings: SimulationWarning[] = [];
    if (this.netlist.elements.length > 0 && !this.netlist.hasGround) {
      warnings.push({ componentId: null, message: "Belum ada Ground; referensi 0 V dipilih otomatis." });
    }
    if (!result.converged) {
      warnings.push({ componentId: null, message: "Status komponen tidak konvergen pada langkah ini." });
    }
    for (const element of this.netlist.elements) {
      const reading = result.readings[element.id];
      if (element.kind === "fuse" && reading.blown) {
        warnings.push({
          componentId: element.id,
          message: `${element.label}: sekring putus (arus melebihi ${element.rating} A). Tekan Reset untuk mengganti.`,
        });
      } else if (reading.overCurrent) {
        warnings.push({
          componentId: element.id,
          message: `${element.label}: arus melebihi batas aman. Tambahkan atau perbesar resistor seri.`,
        });
      } else if (Math.abs(reading.current) > 5) {
        warnings.push({ componentId: element.id, message: `${element.label}: arus sangat besar (hubung singkat?).` });
      }
    }
    return warnings;
  }

  private emitSample(): void {
    if (this.state.error) return;
    this.lastSampleTime = this.time;
    const { time, pinVoltages, readings, wireCurrents } = this.state;
    this.sampleListeners.forEach((listener) => listener({ time, pinVoltages, readings, wireCurrents }));
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}

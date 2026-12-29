import type { ComponentReading, DiodeStates, Netlist, NetlistElement, ReactiveState, StepResult } from "../types";
import { solveLinearSystem } from "./linearSolver";
import {
  capacitorCompanion,
  inductorCompanion,
  previousCapacitorVoltage,
  type CompanionModel,
} from "./transientModel";

/** Konduktansi kecil tiap node ke referensi agar node mengambang tetap terdefinisi. */
const GMIN = 1e-9;
const DIODE_OFF_CONDUCTANCE = 1e-9;
const SWITCH_ON_RESISTANCE = 1e-3;
const CURRENT_NOISE_FLOOR = 5e-8;
const MAX_DIODE_ITERATIONS = 40;

/** Model linear setiap elemen non-sumber untuk satu langkah waktu. */
function companionOf(
  element: Exclude<NetlistElement, { kind: "voltageSource" }>,
  state: ReactiveState,
  diodes: DiodeStates,
  dt: number,
): CompanionModel {
  switch (element.kind) {
    case "resistor":
      return { conductance: 1 / element.resistance, currentSource: 0 };
    case "switch":
      return { conductance: element.closed ? 1 / SWITCH_ON_RESISTANCE : 0, currentSource: 0 };
    case "capacitor":
      return capacitorCompanion(element.capacitance, previousCapacitorVoltage(element, state), dt);
    case "inductor":
      return inductorCompanion(element.inductance, state.inductorCurrent[element.id] ?? 0, dt);
    case "diode":
      return diodes[element.id]
        ? {
            conductance: 1 / element.onResistance,
            currentSource: -element.forwardVoltage / element.onResistance,
          }
        : { conductance: DIODE_OFF_CONDUCTANCE, currentSource: 0 };
  }
}

/** Indeks node 0 (referensi) tidak masuk matriks, karena itu digeser -1. */
function stampConductance(G: number[][], a: number, b: number, g: number): void {
  if (a > 0) G[a - 1][a - 1] += g;
  if (b > 0) G[b - 1][b - 1] += g;
  if (a > 0 && b > 0) {
    G[a - 1][b - 1] -= g;
    G[b - 1][a - 1] -= g;
  }
}

/** Sumber arus mengalir dari a ke b melalui elemen. */
function stampCurrent(rhs: number[], a: number, b: number, current: number): void {
  if (a > 0) rhs[a - 1] -= current;
  if (b > 0) rhs[b - 1] += current;
}

function stampVoltageSource(G: number[][], rhs: number[], row: number, a: number, b: number, voltage: number): void {
  if (a > 0) {
    G[a - 1][row] += 1;
    G[row][a - 1] += 1;
  }
  if (b > 0) {
    G[b - 1][row] -= 1;
    G[row][b - 1] -= 1;
  }
  rhs[row] = voltage;
}

/** Menyusun dan menyelesaikan G*x = I; status dioda diiterasi sampai konsisten. */
export function solveStep(
  netlist: Netlist,
  state: ReactiveState,
  initialDiodes: DiodeStates,
  dt: number,
): StepResult {
  const nodeUnknowns = Math.max(0, netlist.nodes.length - 1);
  const sources = netlist.elements.filter((e) => e.kind === "voltageSource");
  const size = nodeUnknowns + sources.length;
  const diodes: DiodeStates = { ...initialDiodes };

  for (let iteration = 0; ; iteration++) {
    const G = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const rhs = new Array<number>(size).fill(0);
    for (let i = 0; i < nodeUnknowns; i++) G[i][i] = GMIN;

    let sourceIndex = 0;
    for (const element of netlist.elements) {
      if (element.kind === "voltageSource") {
        stampVoltageSource(G, rhs, nodeUnknowns + sourceIndex++, element.a, element.b, element.voltage);
        continue;
      }
      const model = companionOf(element, state, diodes, dt);
      stampConductance(G, element.a, element.b, model.conductance);
      stampCurrent(rhs, element.a, element.b, model.currentSource);
    }

    const result = solveLinearSystem(G, rhs);
    if (!result.ok) return result;

    const nodeVoltages = [0, ...result.solution.slice(0, nodeUnknowns)];
    const across = (e: NetlistElement) => nodeVoltages[e.a] - nodeVoltages[e.b];

    const inconsistent = netlist.elements.filter(
      (e) => e.kind === "diode" && across(e) > e.forwardVoltage !== Boolean(diodes[e.id]),
    );
    if (inconsistent.length > 0 && iteration < MAX_DIODE_ITERATIONS) {
      // Setelah beberapa iterasi, balik satu per satu untuk mencegah osilasi.
      const flips = iteration < 6 ? inconsistent : inconsistent.slice(0, 1);
      for (const e of flips) diodes[e.id] = !diodes[e.id];
      continue;
    }

    const readings: Record<string, ComponentReading> = {};
    let next = nodeUnknowns;
    for (const element of netlist.elements) {
      const voltage = across(element);
      let current: number;
      if (element.kind === "voltageSource") {
        current = result.solution[next++];
      } else {
        const model = companionOf(element, state, diodes, dt);
        current = model.conductance * voltage + model.currentSource;
      }
      if (Math.abs(current) < CURRENT_NOISE_FLOOR) current = 0;
      // Saklar tertutup dianggap ideal: tegangan sisa dari resistansi 1 mΩ tidak ditampilkan.
      const shownVoltage =
        element.kind === "switch" && element.closed && Math.abs(voltage) < 0.01 ? 0 : voltage;
      readings[element.id] = {
        voltage: shownVoltage,
        current,
        power: shownVoltage * current,
        overCurrent: element.kind === "diode" && element.maxCurrent !== null && current > element.maxCurrent,
      };
    }

    return { ok: true, nodeVoltages, readings, diodeStates: diodes, converged: inconsistent.length === 0 };
  }
}

import type { FlipFlopKind, FlipFlopMemory, NetlistElement, ReactiveState } from "../types";

/** Model pendamping (companion): i(a->b) = conductance * v(a,b) + currentSource. */
export interface CompanionModel {
  conductance: number;
  currentSource: number;
}

/** Backward Euler: i[n] = C/dt * (v[n] - v[n-1]). */
export function capacitorCompanion(capacitance: number, previousVoltage: number, dt: number): CompanionModel {
  const conductance = capacitance / dt;
  return { conductance, currentSource: -conductance * previousVoltage };
}

/** Backward Euler: i[n] = i[n-1] + dt/L * v[n]. */
export function inductorCompanion(inductance: number, previousCurrent: number, dt: number): CompanionModel {
  return { conductance: dt / inductance, currentSource: previousCurrent };
}

/** Seri RL backward Euler: i[n] = (v[n] + (L/dt)·i[n-1]) / (R + L/dt). */
export function rlLoadCompanion(resistance: number, inductance: number, previousCurrent: number, dt: number): CompanionModel {
  const conductance = 1 / (resistance + inductance / dt);
  return { conductance, currentSource: conductance * (inductance / dt) * previousCurrent };
}

/**
 * Seri RLC backward Euler (kristal):
 * v = R·i + (L/dt)(i − i[n−1]) + vC[n−1] + (dt/C)·i
 * i[n] = g·v[n] + g·((L/dt)·i[n−1] − vC[n−1]),  g = 1/(R + L/dt + dt/C).
 */
export function crystalCompanion(
  resistance: number,
  inductance: number,
  capacitance: number,
  previousCurrent: number,
  previousCapacitorVoltage: number,
  dt: number,
): CompanionModel {
  const conductance = 1 / (resistance + inductance / dt + dt / capacitance);
  return {
    conductance,
    currentSource: conductance * ((inductance / dt) * previousCurrent - previousCapacitorVoltage),
  };
}

export function createReactiveState(): ReactiveState {
  return { capacitorVoltage: {}, inductorCurrent: {}, flipFlopState: {} };
}

/**
 * Nilai Q berikutnya dari sebuah flip-flop.
 * D/JK/T dipicu tepi naik clock (level clock saat ini vs memori langkah sebelumnya);
 * SR adalah latch level-sensitive: S = set, R = reset (S didahulukan bila keduanya tinggi).
 */
export function nextFlipFlopQ(
  ffKind: FlipFlopKind,
  dataLevels: boolean[],
  clockLevel: boolean,
  memory: FlipFlopMemory,
): boolean {
  switch (ffKind) {
    case "sr": {
      const [s, r] = dataLevels;
      if (s) return true;
      if (r) return false;
      return memory.q;
    }
    case "d": {
      return clockLevel && !memory.prevClock ? Boolean(dataLevels[0]) : memory.q;
    }
    case "t": {
      return clockLevel && !memory.prevClock ? !memory.q : memory.q;
    }
    case "jk": {
      if (!(clockLevel && !memory.prevClock)) return memory.q;
      const [j, k] = dataLevels;
      if (j && k) return !memory.q;
      if (j) return true;
      if (k) return false;
      return memory.q;
    }
  }
}

export function flipFlopInputsOf(
  element: Extract<NetlistElement, { kind: "flipFlop" }>,
  nodeVoltages: number[],
): { levels: boolean[]; clockLevel: boolean } {
  return {
    levels: element.inputs.map((node) => nodeVoltages[node] > element.threshold),
    clockLevel: element.clock !== null ? nodeVoltages[element.clock] > element.threshold : false,
  };
}

/** Menyimpan Q hasil langkah ini dan level clock saat ini untuk deteksi tepi langkah berikutnya. */
export function commitFlipFlopState(
  elements: NetlistElement[],
  nodeVoltages: number[],
  state: ReactiveState,
): void {
  for (const element of elements) {
    if (element.kind !== "flipFlop") continue;
    const memory = state.flipFlopState[element.id] ?? { q: false, prevClock: false };
    const { levels, clockLevel } = flipFlopInputsOf(element, nodeVoltages);
    state.flipFlopState[element.id] = {
      q: nextFlipFlopQ(element.ffKind, levels, clockLevel, memory),
      prevClock: clockLevel,
    };
  }
}

export function previousCapacitorVoltage(
  element: Extract<NetlistElement, { kind: "capacitor" }>,
  state: ReactiveState,
): number {
  return state.capacitorVoltage[element.id] ?? element.initialVoltage;
}

/** Menyimpan hasil langkah ini sebagai kondisi awal langkah berikutnya. */
export function commitReactiveState(
  elements: NetlistElement[],
  nodeVoltages: number[],
  currents: Record<string, number>,
  state: ReactiveState,
  dt: number,
): void {
  for (const element of elements) {
    if (element.kind === "capacitor") {
      state.capacitorVoltage[element.id] = nodeVoltages[element.a] - nodeVoltages[element.b];
    } else if (element.kind === "inductor" || element.kind === "rlLoad") {
      state.inductorCurrent[element.id] = currents[element.id];
    } else if (element.kind === "crystal") {
      const current = currents[element.id] ?? 0;
      state.inductorCurrent[element.id] = current;
      const previousVoltage = state.capacitorVoltage[element.id] ?? 0;
      state.capacitorVoltage[element.id] = previousVoltage + (dt / element.capacitance) * current;
    }
  }
}

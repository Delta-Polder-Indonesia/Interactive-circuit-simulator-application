import type { NetlistElement, ReactiveState } from "../types";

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
  return { capacitorVoltage: {}, inductorCurrent: {} };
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

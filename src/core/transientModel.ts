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
): void {
  for (const element of elements) {
    if (element.kind === "capacitor") {
      state.capacitorVoltage[element.id] = nodeVoltages[element.a] - nodeVoltages[element.b];
    } else if (element.kind === "inductor") {
      state.inductorCurrent[element.id] = currents[element.id];
    }
  }
}

import type {
  ComponentReading,
  LogicGateKind,
  Netlist,
  NetlistElement,
  ReactiveState,
  StepResult,
  SwitchStates,
  WaveformKind,
} from "../types";
import { solveLinearSystem } from "./linearSolver";
import {
  capacitorCompanion,
  crystalCompanion,
  flipFlopInputsOf,
  inductorCompanion,
  nextFlipFlopQ,
  previousCapacitorVoltage,
  rlLoadCompanion,
  type CompanionModel,
} from "./transientModel";

/** Konduktansi kecil tiap node ke referensi agar node mengambang tetap terdefinisi. */
const GMIN = 1e-9;
const DIODE_OFF_CONDUCTANCE = 1e-9;
const SWITCH_ON_RESISTANCE = 1e-3;
const CURRENT_NOISE_FLOOR = 5e-8;
const MAX_ITERATIONS = 60;

type BranchKind = "voltageSource" | "acVoltageSource" | "vcvs" | "logicSource" | "transformer" | "flipFlop";
type CompanionElement = Exclude<NetlistElement, { kind: BranchKind }>;

function isBranchElement(element: NetlistElement): element is Extract<NetlistElement, { kind: BranchKind }> {
  return (
    element.kind === "voltageSource" ||
    element.kind === "acVoltageSource" ||
    element.kind === "vcvs" ||
    element.kind === "logicSource" ||
    element.kind === "transformer" ||
    element.kind === "flipFlop"
  );
}

/** Nilai sesaat bentuk gelombang pada waktu t (detik). */
export function waveformValue(
  kind: WaveformKind,
  amplitude: number,
  frequency: number,
  offset: number,
  time: number,
): number {
  const phase = 2 * Math.PI * frequency * time;
  switch (kind) {
    case "square":
      return offset + amplitude * (Math.sin(phase) >= 0 ? 1 : -1);
    case "triangle":
      return offset + amplitude * (2 / Math.PI) * Math.asin(Math.sin(phase));
    default:
      return offset + amplitude * Math.sin(phase);
  }
}

/** Evaluasi fungsi logika dari level boolean input. */
export function evaluateLogic(gate: LogicGateKind, inputs: boolean[]): boolean {
  switch (gate) {
    case "and":
      return inputs.every(Boolean);
    case "or":
      return inputs.some(Boolean);
    case "nand":
      return !inputs.every(Boolean);
    case "nor":
      return !inputs.some(Boolean);
    case "xor":
      return inputs.filter(Boolean).length % 2 === 1;
    case "xnor":
      return inputs.filter(Boolean).length % 2 === 0;
    case "not":
      return !inputs[0];
    case "buffer":
      return Boolean(inputs[0]);
  }
}

/** Model linear setiap elemen non-sumber untuk satu langkah waktu. */
function companionOf(
  element: CompanionElement,
  state: ReactiveState,
  switches: SwitchStates,
  dt: number,
  time: number,
): CompanionModel {
  switch (element.kind) {
    case "resistor":
      return { conductance: 1 / element.resistance, currentSource: 0 };
    case "vccs":
      return { conductance: 0, currentSource: 0 };
    case "currentSource":
      return { conductance: 0, currentSource: element.current };
    case "acCurrentSource":
      return {
        conductance: 0,
        currentSource: waveformValue(element.waveform, element.amplitude, element.frequency, element.offset, time),
      };
    case "switch":
      return { conductance: element.closed ? 1 / SWITCH_ON_RESISTANCE : 0, currentSource: 0 };
    case "controlledSwitch":
      return {
        conductance: switches.controlled[element.id] ? 1 / element.onResistance : 0,
        currentSource: 0,
      };
    case "fuse":
      return switches.fuses[element.id]
        ? { conductance: 0, currentSource: 0 }
        : { conductance: 1 / element.resistance, currentSource: 0 };
    case "capacitor":
      return capacitorCompanion(element.capacitance, previousCapacitorVoltage(element, state), dt);
    case "inductor":
      return inductorCompanion(element.inductance, state.inductorCurrent[element.id] ?? 0, dt);
    case "rlLoad":
      return rlLoadCompanion(element.resistance, element.inductance, state.inductorCurrent[element.id] ?? 0, dt);
    case "crystal":
      return crystalCompanion(
        element.resistance,
        element.inductance,
        element.capacitance,
        state.inductorCurrent[element.id] ?? 0,
        state.capacitorVoltage[element.id] ?? 0,
        dt,
      );
    case "diode": {
      const diodeState = switches.diodes[element.id] ?? 0;
      if (diodeState === 1) {
        return {
          conductance: 1 / element.onResistance,
          currentSource: -element.forwardVoltage / element.onResistance,
        };
      }
      if (diodeState === 2 && element.breakdownVoltage != null) {
        return {
          conductance: 1 / element.onResistance,
          currentSource: element.breakdownVoltage / element.onResistance,
        };
      }
      return { conductance: DIODE_OFF_CONDUCTANCE, currentSource: 0 };
    }
    case "photodiode": {
      const on = (switches.diodes[element.id] ?? 0) === 1;
      return on
        ? {
            conductance: 1 / element.onResistance,
            currentSource: -element.forwardVoltage / element.onResistance - element.photoCurrent,
          }
        : { conductance: DIODE_OFF_CONDUCTANCE, currentSource: -element.photoCurrent };
    }
    case "solarCell": {
      const conductance = 1 / Math.max(element.seriesResistance, 1e-9);
      const openCircuit = (element.openCircuitVoltage * Math.min(100, Math.max(0, element.lightLevel))) / 100;
      return { conductance, currentSource: -openCircuit * conductance };
    }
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

/** Sumber tegangan: cabang dengan arus tak diketahui pada baris `row`. */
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

/** Sumber tegangan terkendali (op-amp linear): V(a,b) = gain × (V(cp) − V(cn)). */
function stampVCVSLinear(
  G: number[][],
  row: number,
  a: number,
  b: number,
  controlP: number,
  controlN: number,
  gain: number,
): void {
  if (a > 0) {
    G[a - 1][row] += 1;
    G[row][a - 1] += 1;
  }
  if (b > 0) {
    G[b - 1][row] -= 1;
    G[row][b - 1] -= 1;
  }
  if (controlP > 0) G[row][controlP - 1] -= gain;
  if (controlN > 0) G[row][controlN - 1] += gain;
}

/**
 * Transformator ideal dengan dua arus cabang Ip (primer) dan Is (sekunder),
 * keduanya terdefinisi masuk ke terminal bertanda titik (a dan c):
 * persamaan arus Ip + n·Is = 0 pada rowP, dan Vs − n·Vp = 0 pada rowS.
 */
function stampVCCS(
  G: number[][],
  a: number,
  b: number,
  controlP: number,
  controlN: number,
  transconductance: number,
): void {
  if (a > 0 && controlP > 0) G[a - 1][controlP - 1] += transconductance;
  if (a > 0 && controlN > 0) G[a - 1][controlN - 1] -= transconductance;
  if (b > 0 && controlP > 0) G[b - 1][controlP - 1] -= transconductance;
  if (b > 0 && controlN > 0) G[b - 1][controlN - 1] += transconductance;
}

function stampTransformer(
  G: number[][],
  rowP: number,
  rowS: number,
  a: number,
  b: number,
  c: number,
  d: number,
  turnsRatio: number,
  primaryResistance = 0,
  secondaryResistance = 0,
): void {
  if (a > 0) G[a - 1][rowP] += 1;
  if (b > 0) G[b - 1][rowP] -= 1;
  if (c > 0) G[c - 1][rowS] += 1;
  if (d > 0) G[d - 1][rowS] -= 1;
  G[rowP][rowP] += 1;
  G[rowP][rowS] += turnsRatio;
  if (c > 0) G[rowS][c - 1] += 1;
  if (d > 0) G[rowS][d - 1] -= 1;
  if (a > 0) G[rowS][a - 1] -= turnsRatio;
  if (b > 0) G[rowS][b - 1] += turnsRatio;
  // Resistansi lilitan: tegangan internal Vs' = n·Vp' dengan Vp' = Vp − Ip·Rp dan
  // Vs' = Vs − Is·Rs, sehingga persamaan sekunder menjadi
  // (Vc−Vd) − n(Va−Vb) + n·Rp·Ip − Rs·Is = 0. Nilai 0 Ω = model ideal lama.
  if (primaryResistance !== 0) G[rowS][rowP] += turnsRatio * primaryResistance;
  if (secondaryResistance !== 0) G[rowS][rowS] += -secondaryResistance;
}

/** Menyusun dan menyelesaikan G·x = I; keadaan komponen diiterasi sampai konsisten. */
export function solveStep(
  netlist: Netlist,
  state: ReactiveState,
  initialSwitches: SwitchStates,
  dt: number,
  time: number,
): StepResult {
  const nodeUnknowns = Math.max(0, netlist.nodes.length - 1);
  const branchElements = netlist.elements.filter(isBranchElement);

  const rowOf = new Map<string, number>();
  const secondaryRowOf = new Map<string, number>();
  let nextRow = nodeUnknowns;
  for (const element of branchElements) {
    rowOf.set(element.id, nextRow++);
    if (element.kind === "transformer" || element.kind === "flipFlop") {
      secondaryRowOf.set(element.id, nextRow++);
    }
  }
  const size = nextRow;

  const diodes = { ...initialSwitches.diodes };
  const controlled = { ...initialSwitches.controlled };
  const fuses = { ...initialSwitches.fuses };
  const logicValue: Record<string, number> = {};
  const ffQ: Record<string, boolean> = {};
  const vcvsSat: Record<string, -1 | 0 | 1> = {};

  let solution: number[] = [];
  let nodeVoltages: number[] = [0];
  let converged = false;
  const across = (e: NetlistElement) => nodeVoltages[e.a] - nodeVoltages[e.b];

  for (let iteration = 0; iteration <= MAX_ITERATIONS; iteration++) {
    const G = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    const rhs = new Array<number>(size).fill(0);
    for (let i = 0; i < nodeUnknowns; i++) G[i][i] = GMIN;

    for (const element of netlist.elements) {
      if (element.kind === "vccs") {
        stampVCCS(G, element.a, element.b, element.controlP, element.controlN, element.transconductance);
        continue;
      }
      if (isBranchElement(element)) {
        const row = rowOf.get(element.id)!;
        switch (element.kind) {
          case "voltageSource": {
            stampVoltageSource(G, rhs, row, element.a, element.b, element.voltage);
            if (element.internalResistance) G[row][row] += -element.internalResistance;
            break;
          }
          case "acVoltageSource":
            stampVoltageSource(
              G,
              rhs,
              row,
              element.a,
              element.b,
              waveformValue(element.waveform, element.amplitude, element.frequency, element.offset, time),
            );
            break;
          case "vcvs": {
            const saturation = vcvsSat[element.id] ?? 0;
            if (saturation !== 0) {
              stampVoltageSource(G, rhs, row, element.a, element.b, saturation * element.saturationVoltage);
            } else {
              stampVCVSLinear(G, row, element.a, element.b, element.controlP, element.controlN, element.gain);
            }
            break;
          }
          case "logicSource":
            stampVoltageSource(G, rhs, row, element.a, element.b, logicValue[element.id] ?? 0);
            break;
          case "transformer":
            stampTransformer(
              G,
              row,
              secondaryRowOf.get(element.id)!,
              element.a,
              element.b,
              element.c,
              element.d,
              element.turnsRatio,
              element.primaryResistance ?? 0,
              element.secondaryResistance ?? 0,
            );
            break;
          case "flipFlop": {
            // Dua sumber tegangan logika: Q pada baris utama, Q̅ pada baris sekunder.
            const q = ffQ[element.id] ?? state.flipFlopState[element.id]?.q ?? false;
            stampVoltageSource(G, rhs, row, element.a, element.b, q ? element.outputVoltage : 0);
            stampVoltageSource(
              G,
              rhs,
              secondaryRowOf.get(element.id)!,
              element.c,
              element.d,
              q ? 0 : element.outputVoltage,
            );
            break;
          }
        }
        continue;
      }
      const model = companionOf(element, state, { diodes, controlled, fuses }, dt, time);
      stampConductance(G, element.a, element.b, model.conductance);
      stampCurrent(rhs, element.a, element.b, model.currentSource);
    }

    const result = solveLinearSystem(G, rhs);
    if (!result.ok) return result;
    solution = result.solution;
    nodeVoltages = [0, ...solution.slice(0, nodeUnknowns)];

    // --- Keadaan yang diinginkan berdasarkan solusi iterasi ini ---
    const diodeFlips: Array<{ id: string; desired: number }> = [];
    const controlledFlips: Array<{ id: string; desired: boolean }> = [];
    const logicUpdates: Array<{ id: string; value: number }> = [];
    const ffUpdates: Array<{ id: string; q: boolean }> = [];
    const vcvsUpdates: Array<{ id: string; saturation: -1 | 0 | 1 }> = [];
    const fuseBlows: string[] = [];

    for (const element of netlist.elements) {
      if (element.kind === "diode" || element.kind === "photodiode") {
        const v = across(element);
        let desired = 0;
        if (element.kind === "diode" && element.breakdownVoltage != null && v < -element.breakdownVoltage) {
          desired = 2;
        } else if (v > element.forwardVoltage) {
          desired = 1;
        }
        if (desired !== (diodes[element.id] ?? 0)) diodeFlips.push({ id: element.id, desired });
      } else if (element.kind === "controlledSwitch") {
        const desired =
          nodeVoltages[element.controlA] - nodeVoltages[element.controlB] >= element.threshold - 1e-9;
        if (desired !== Boolean(controlled[element.id])) controlledFlips.push({ id: element.id, desired });
      } else if (element.kind === "logicSource") {
        const levels = element.inputs.map((node) => nodeVoltages[node] > element.threshold);
        const desiredValue = evaluateLogic(element.gate, levels) ? element.outputVoltage : 0;
        if (desiredValue !== (logicValue[element.id] ?? 0)) {
          logicUpdates.push({ id: element.id, value: desiredValue });
        }
      } else if (element.kind === "flipFlop") {
        const memory = state.flipFlopState[element.id] ?? { q: false, prevClock: false };
        const { levels, clockLevel } = flipFlopInputsOf(element, nodeVoltages);
        const desiredQ = nextFlipFlopQ(element.ffKind, levels, clockLevel, memory);
        if (desiredQ !== (ffQ[element.id] ?? memory.q)) ffUpdates.push({ id: element.id, q: desiredQ });
      } else if (element.kind === "vcvs") {
        const raw = element.gain * (nodeVoltages[element.controlP] - nodeVoltages[element.controlN]);
        const desiredSat: -1 | 0 | 1 =
          raw > element.saturationVoltage ? 1 : raw < -element.saturationVoltage ? -1 : 0;
        if (desiredSat !== (vcvsSat[element.id] ?? 0)) vcvsUpdates.push({ id: element.id, saturation: desiredSat });
      } else if (element.kind === "fuse") {
        if (!fuses[element.id] && Math.abs(across(element) / element.resistance) > element.rating) {
          fuseBlows.push(element.id);
        }
      }
    }

    const pending =
      diodeFlips.length +
      controlledFlips.length +
      logicUpdates.length +
      ffUpdates.length +
      vcvsUpdates.length +
      fuseBlows.length;
    if (pending === 0) {
      converged = true;
      break;
    }
    if (iteration >= MAX_ITERATIONS) break;

    // Setelah beberapa iterasi, balik dioda/saklar terkendali satu per satu untuk mencegah osilasi.
    const flipLimit = iteration < 6 ? Number.POSITIVE_INFINITY : 1;
    for (const flip of diodeFlips.slice(0, flipLimit)) diodes[flip.id] = flip.desired;
    for (const flip of controlledFlips.slice(0, flipLimit)) controlled[flip.id] = flip.desired;
    for (const update of logicUpdates) logicValue[update.id] = update.value;
    for (const update of ffUpdates) ffQ[update.id] = update.q;
    for (const update of vcvsUpdates) vcvsSat[update.id] = update.saturation;
    for (const id of fuseBlows) fuses[id] = true;
  }

  const readings: Record<string, ComponentReading> = {};
  for (const element of netlist.elements) {
    const voltage = across(element);
    let current: number;
    let extra: Partial<ComponentReading> = {};

    if (element.kind === "vccs") {
      current = element.transconductance * (nodeVoltages[element.controlP] - nodeVoltages[element.controlN]);
      if (Math.abs(current) < CURRENT_NOISE_FLOOR) current = 0;
      readings[element.id] = {
        voltage,
        current,
        power: voltage * current,
        overCurrent: false,
        pinCurrents: { [element.pinA]: current, [element.pinB]: -current },
      };
      continue;
    }
    if (element.kind === "transformer" || element.kind === "flipFlop") {
      const primaryCurrent = solution[rowOf.get(element.id)!] ?? 0;
      const secondaryCurrent = solution[secondaryRowOf.get(element.id)!] ?? 0;
      readings[element.id] = {
        voltage,
        current: Math.abs(primaryCurrent) < CURRENT_NOISE_FLOOR ? 0 : primaryCurrent,
        // Komponen dua-port: daya total adalah jumlah daya pada primer dan sekunder.
        power: voltage * primaryCurrent +
          (nodeVoltages[element.c] - nodeVoltages[element.d]) * secondaryCurrent,
        overCurrent: false,
        pinCurrents: (() => {
          const currents: Record<string, number> = {};
          const addPinCurrent = (pin: string, value: number) => {
            currents[pin] = (currents[pin] ?? 0) + value;
          };
          addPinCurrent(element.pinA, primaryCurrent);
          addPinCurrent(element.pinB, -primaryCurrent);
          addPinCurrent(element.pinC, secondaryCurrent);
          addPinCurrent(element.pinD, -secondaryCurrent);
          return currents;
        })(),
      };
      continue;
    }

    if (isBranchElement(element)) {
      current = solution[rowOf.get(element.id)!] ?? 0;
    } else {
      const model = companionOf(element, state, { diodes, controlled, fuses }, dt, time);
      current = model.conductance * voltage + model.currentSource;
    }
    if (Math.abs(current) < CURRENT_NOISE_FLOOR) current = 0;
    // Saklar ideal dianggap ideal: tegangan sisa dari resistansi 1 mΩ tidak ditampilkan.
    const shownVoltage =
      element.kind === "switch" && element.closed && Math.abs(voltage) < 0.01 ? 0 : voltage;
    if (element.kind === "fuse") extra = { blown: Boolean(fuses[element.id]) };
    if (
      element.kind === "capacitor" &&
      element.voltageRating != null &&
      Math.abs(voltage) > element.voltageRating
    ) {
      extra = { overVoltage: true };
    }
    readings[element.id] = {
      voltage: shownVoltage,
      current,
      power: shownVoltage * current,
      overCurrent: element.kind === "diode" && element.maxCurrent !== null && current > element.maxCurrent,
      ...extra,
    };
  }

  return {
    ok: true,
    nodeVoltages,
    readings,
    switchStates: { diodes, controlled, fuses },
    converged,
  };
}

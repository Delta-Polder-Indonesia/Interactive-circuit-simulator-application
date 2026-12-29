export interface ComponentReading {
  /** V(pin pertama) - V(pin kedua). */
  voltage: number;
  /** Arus melalui komponen dari pin pertama ke pin kedua. */
  current: number;
  /** Daya yang diserap (negatif berarti menyuplai daya). */
  power: number;
  overCurrent: boolean;
  /** Khusus sekring: true bila sudah putus. */
  blown?: boolean;
  /** Khusus kapasitor: true bila tegangan melebihi rating tegangan maksimumnya. */
  overVoltage?: boolean;
  /**
   * Arus yang masuk komponen pada tiap pin (kunci pin -> arus masuk).
   * Bila ada, dipakai untuk injeksi arus kabel per pin (mis. transformator).
   */
  pinCurrents?: Record<string, number>;
  /** Tegangan tiap pin komponen ini (kunci id pin) — untuk simbol display multi-pin. */
  pinVoltages?: Record<string, number>;
}

export type SolverResult =
  | { ok: true; solution: number[] }
  | { ok: false; message: string };

/** Memori flip-flop: nilai Q saat ini dan level clock pada langkah sebelumnya (deteksi tepi naik). */
export interface FlipFlopMemory {
  q: boolean;
  prevClock: boolean;
}

export interface ReactiveState {
  capacitorVoltage: Record<string, number>;
  inductorCurrent: Record<string, number>;
  flipFlopState: Record<string, FlipFlopMemory>;
}

/** Keadaan dioda: 0 = mati, 1 = maju, 2 = breakdown (zener). */
export type DiodeStates = Record<string, number>;

/** Keadaan saklar terkendali (transistor/relai): true = menghantar. */
export type ControlledStates = Record<string, boolean>;

/** Keadaan sekring: true = putus. */
export type FuseStates = Record<string, boolean>;

export interface SwitchStates {
  diodes: DiodeStates;
  controlled: ControlledStates;
  fuses: FuseStates;
}

export type StepResult =
  | {
      ok: true;
      nodeVoltages: number[];
      readings: Record<string, ComponentReading>;
      switchStates: SwitchStates;
      converged: boolean;
    }
  | { ok: false; message: string };

export interface SimulationWarning {
  componentId: string | null;
  message: string;
}

export interface SimulationState {
  time: number;
  error: string | null;
  pinVoltages: Record<string, number>;
  readings: Record<string, ComponentReading>;
  wireCurrents: Record<string, number>;
  warnings: SimulationWarning[];
  nodeCount: number;
}

export interface WaveformPoint {
  time: number;
  pinVoltages: Record<string, number>;
  readings: Record<string, ComponentReading>;
  wireCurrents: Record<string, number>;
}

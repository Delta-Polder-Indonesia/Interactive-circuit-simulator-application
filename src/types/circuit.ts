import type { ComponentReading } from "./simulation";

export interface Point {
  x: number;
  y: number;
}

export type Rotation = 0 | 90 | 180 | 270;

export interface ComponentPropsMap {
  resistor: { resistance: number };
  capacitor: { capacitance: number; initialVoltage: number };
  inductor: { inductance: number };
  voltageSource: { voltage: number };
  led: { forwardVoltage: number; onResistance: number; maxCurrent: number };
  diode: { forwardVoltage: number; onResistance: number };
  switch: { closed: boolean };
  ground: Record<string, never>;
}

export type ComponentType = keyof ComponentPropsMap;

/** Komponen dengan props yang terikat ke tipenya (discriminated union). */
export type ComponentOf<K extends ComponentType> = {
  [P in K]: {
    id: string;
    type: P;
    label: string;
    /** Posisi pusat dalam koordinat dunia (selalu kelipatan grid). */
    position: Point;
    rotation: Rotation;
    props: ComponentPropsMap[P];
  };
}[K];

export type CircuitComponent = ComponentOf<ComponentType>;

export interface PinDefinition {
  id: string;
  name: string;
  /** Offset dari pusat komponen dalam satuan grid, sebelum rotasi. */
  offset: Point;
}

export interface PinRef {
  componentId: string;
  pinId: string;
}

export interface Pin extends PinRef {
  key: string;
  position: Point;
}

/** Urutan tikungan kabel ortogonal: horizontal dulu atau vertikal dulu. */
export type WireBend = "hv" | "vh";

export interface Wire {
  id: string;
  from: PinRef;
  to: PinRef;
  bend: WireBend;
}

export interface CircuitNode {
  id: number;
  pinKeys: string[];
  isReference: boolean;
}

interface TwoTerminal {
  id: string;
  label: string;
  /** Node pin pertama (positif / anoda). */
  a: number;
  /** Node pin kedua (negatif / katoda). */
  b: number;
}

export type NetlistElement =
  | (TwoTerminal & { kind: "resistor"; resistance: number })
  | (TwoTerminal & { kind: "capacitor"; capacitance: number; initialVoltage: number })
  | (TwoTerminal & { kind: "inductor"; inductance: number })
  | (TwoTerminal & { kind: "voltageSource"; voltage: number })
  | (TwoTerminal & { kind: "diode"; forwardVoltage: number; onResistance: number; maxCurrent: number | null })
  | (TwoTerminal & { kind: "switch"; closed: boolean });

export interface Netlist {
  nodes: CircuitNode[];
  elements: NetlistElement[];
  pinNode: Record<string, number>;
  hasGround: boolean;
}

export interface PropertyField<K extends ComponentType> {
  key: keyof ComponentPropsMap[K] & string;
  label: string;
  unit: string;
  min: number;
  max: number;
  scale: "linear" | "log";
}

export interface SymbolStyle {
  leadA: string;
  leadB: string;
  ink: string;
  paper: string;
}

export interface ComponentDefinition<K extends ComponentType> {
  type: K;
  name: string;
  prefix: string;
  description: string;
  pins: readonly PinDefinition[];
  defaultProps: ComponentPropsMap[K];
  defaultRotation: Rotation;
  fields: readonly PropertyField<K>[];
  summary: (props: ComponentPropsMap[K]) => string;
  /** Menggambar simbol pada koordinat lokal (pusat = 0,0; belum dirotasi). */
  draw: (
    ctx: CanvasRenderingContext2D,
    props: ComponentPropsMap[K],
    style: SymbolStyle,
    reading: ComponentReading | undefined,
  ) => void;
}

export type Selection =
  | { kind: "component"; id: string }
  | { kind: "wire"; id: string }
  | { kind: "node"; pin: PinRef }
  | null;

export interface Circuit {
  components: CircuitComponent[];
  wires: Wire[];
}

import type { ComponentReading } from "./simulation";

export interface Point {
  x: number;
  y: number;
}

export type Rotation = 0 | 90 | 180 | 270;

export type WaveformKind = "sine" | "square" | "triangle";

export type LogicGateKind = "and" | "or" | "nand" | "nor" | "xor" | "xnor" | "not" | "buffer";

export type FlipFlopKind = "d" | "jk" | "sr" | "t";

export interface LogicGateProps {
  outputVoltage: number;
  thresholdVoltage: number;
}


export interface ResistorProps { resistance: number }
export interface VariableResistorProps { resistance: number }
export interface PotentiometerProps { totalResistance: number; position: number }
export interface TapChainProps { totalResistance: number }
export interface ThermistorProps { resistanceAt25: number; temperature: number; beta: number }
export interface CapacitorProps {
  capacitance: number;
  initialVoltage: number;
  /** Rating tegangan maksimum (V); tegangan melebihi nilai ini ditandai berlebih. */
  voltageRating: number;
}
export interface VariableCapacitorProps {
  capacitance: number;
  /** Rating tegangan maksimum (V); tegangan melebihi nilai ini ditandai berlebih. */
  voltageRating: number;
}
export interface InductorProps { inductance: number }
export interface VariableInductorProps { inductance: number }
export interface TransformerProps {
  /** Rasio belitan n = Ns/Np (disinkronkan dari primaryTurns/secondaryTurns). */
  turnsRatio: number;
  /** Jumlah lilitan primer Np (autotransformator: total lilitan p1–common). */
  primaryTurns: number;
  /** Jumlah lilitan sekunder Ns (autotransformator: lilitan tap–common). */
  secondaryTurns: number;
  /** Resistansi lilitan primer (Ω); 0 = ideal tanpa rugi tembaga. */
  primaryResistance: number;
  /** Resistansi lilitan sekunder (Ω); 0 = ideal tanpa rugi tembaga. */
  secondaryResistance: number;
}
export interface RlLoadProps { resistance: number; inductance: number }
export interface SwitchProps { closed: boolean }
export interface RotaryProps { position: string }
export interface SpdtProps { position: "NO" | "NC" }
export interface LampProps { resistance: number }
export interface FuseProps { rating: number; resistance: number }
export interface DiodeProps { forwardVoltage: number; onResistance: number; maxCurrent: number }
export interface ZenerProps { forwardVoltage: number; onResistance: number; breakdownVoltage: number }
export interface BjtProps { thresholdVoltage: number; onResistance: number }
export interface MosfetProps { thresholdVoltage: number; onResistance: number }
export interface TriodeProps { thresholdVoltage: number; onResistance: number }
export interface PhotodiodeProps { forwardVoltage: number; onResistance: number; shortCircuitCurrent: number; lightLevel: number }
export interface PhototransistorProps { lightLevel: number; onResistance: number; offResistance: number }
export interface LdrProps { darkResistance: number; illuminatedResistance: number; lightLevel: number }
export interface SevenSegmentProps { segmentResistance: number }
export interface DcVoltageProps { voltage: number }
export interface DcCurrentProps { current: number }
export interface AcSourceProps { amplitude: number; frequency: number; offset: number; waveform: WaveformKind }
export interface BatteryProps { voltage: number; internalResistance: number }
export interface AmmeterProps { resistance: number }
export interface VoltmeterProps { internalResistance: number }
export interface OpampProps { gain: number; saturationVoltage: number }
export interface CrystalProps { frequency: number; capacitance: number; resistance: number }
export interface VoltageRegulatorProps { outputVoltage: number }

export interface ComponentPropsMap {
  resistor: { resistance: number };
  capacitor: CapacitorProps;
  inductor: { inductance: number };
  voltageSource: { voltage: number };
  led: { forwardVoltage: number; onResistance: number; maxCurrent: number };
  diode: { forwardVoltage: number; onResistance: number };
  schottkyDiode: { forwardVoltage: number; onResistance: number; maxCurrent: number };
  tvsDiode: { forwardVoltage: number; onResistance: number; breakdownVoltage: number };
  vccs: { transconductance: number };
  jfetN: { pinchOffVoltage: number; onResistance: number };
  jfetP: { pinchOffVoltage: number; onResistance: number };
  igbtN: { thresholdVoltage: number; onResistance: number };
  switch: { closed: boolean };
  ground: Record<string, never>;
  acVoltageSource: { amplitude: number; frequency: number; offset: number; waveform: WaveformKind };
  battery: { voltage: number; internalResistance: number };
  dcCurrentSource: { current: number };
  acCurrentSource: { amplitude: number; frequency: number; offset: number; waveform: WaveformKind };
  solarCell: { lightLevel: number; openCircuitVoltage: number; seriesResistance: number };
  variableResistor: { resistance: number };
  potentiometer: { totalResistance: number; position: number };
  ldr: { darkResistance: number; illuminatedResistance: number; lightLevel: number };
  thermistor: { resistanceAt25: number; temperature: number; beta: number };
  fuse: { rating: number; resistance: number };
  ammeter: { resistance: number };
  voltmeter: { internalResistance: number };
  lamp: { resistance: number };
  variableCapacitor: VariableCapacitorProps;
  variableInductor: { inductance: number };
  crystal: { frequency: number; capacitance: number; resistance: number };
  transformer: TransformerProps;
  transformerAirCore: TransformerProps;
  transformerFerrite: TransformerProps;
  transformerToroidal: TransformerProps;
  autotransformer: TransformerProps;
  zenerDiode: { forwardVoltage: number; onResistance: number; breakdownVoltage: number };
  photodiode: { forwardVoltage: number; onResistance: number; shortCircuitCurrent: number; lightLevel: number };
  bjtNpn: { thresholdVoltage: number; onResistance: number };
  bjtPnp: { thresholdVoltage: number; onResistance: number };
  mosfetN: { thresholdVoltage: number; onResistance: number };
  mosfetP: { thresholdVoltage: number; onResistance: number };
  opamp: { gain: number; saturationVoltage: number };
  relay: { coilResistance: number; operateVoltage: number; contactResistance: number };
  spdtSwitch: { position: "NO" | "NC" };
  buzzer: { resistance: number };
  speaker: { resistance: number; inductance: number };
  dcMotor: { resistance: number; inductance: number };
  andGate: LogicGateProps;
  orGate: LogicGateProps;
  nandGate: LogicGateProps;
  norGate: LogicGateProps;
  xorGate: LogicGateProps;
  xnorGate: LogicGateProps;
  notGate: LogicGateProps;
  bufferGate: LogicGateProps;
  dFlipFlop: LogicGateProps;
  jkFlipFlop: LogicGateProps;
  srFlipFlop: LogicGateProps;
  tFlipFlop: LogicGateProps;
  optocoupler: {
    ledForwardVoltage: number;
    ledOnResistance: number;
    onResistance: number;
    maxLedCurrent: number;
  };
  triode: { thresholdVoltage: number; onResistance: number };
  // --- Varian pasif dari pustaka komponen elektro (Batch 1-3) ---
  resistorAnsi: ResistorProps;
  resistorIec: ResistorProps;
  resistorFusible: ResistorProps;
  resistorFilled: ResistorProps;
  resistorHeater: ResistorProps;
  linkDotted: ResistorProps;
  busbar: ResistorProps;
  railPair: ResistorProps;
  rheostatBox: VariableResistorProps;
  resistorTapArrow: VariableResistorProps;
  rheostatAnsi: VariableResistorProps;
  potentiometerSlide: VariableResistorProps;
  variableResistorIec: VariableResistorProps;
  variableResistorBox: VariableResistorProps;
  variableResistorZigzag: VariableResistorProps;
  variableResistorAlt: VariableResistorProps;
  variableResistorAlt2: VariableResistorProps;
  variableResistorCross: VariableResistorProps;
  resistorCenterTap: PotentiometerProps;
  resistorCenterPin: PotentiometerProps;
  resistorTapDown: PotentiometerProps;
  resistorTapChain: TapChainProps;
  thermistorBeads: ThermistorProps;
  capacitorCurved: CapacitorProps;
  capacitorPolarized: CapacitorProps;
  capacitorTwin: CapacitorProps;
  capacitorPolarizedAlt: CapacitorProps;
  capacitorFilled: CapacitorProps;
  capacitorFeedthrough: CapacitorProps;
  capacitorGanged: CapacitorProps;
  capacitorSeries: CapacitorProps;
  capacitorBipolar: CapacitorProps;
  capacitorBipolarAlt: CapacitorProps;
  variableCapacitorAlt: VariableCapacitorProps;
  variableCapacitorKnob: VariableCapacitorProps;
  variableElectrolytic: VariableCapacitorProps;
  variableCapacitorAlt2: VariableCapacitorProps;
  variableElectrolyticAlt: VariableCapacitorProps;
  inductorSmooth: InductorProps;
  inductorLoops: InductorProps;
  inductorBar: InductorProps;
  inductorFeet: InductorProps;
  inductorSide: InductorProps;
  inductorCoupled: InductorProps;
  inductorOverlapH: InductorProps;
  inductorOverlapV: InductorProps;
  inductorCore: InductorProps;
  inductorCoilsCircle: InductorProps;
  inductorSideCoils: InductorProps;
  inductorBumpsSmall: InductorProps;
  inductorTwinC: InductorProps;
  variableInductorAlt: VariableInductorProps;
  variableInductorOverlap: VariableInductorProps;
  variableInductorCircle: VariableInductorProps;
  rlMachine: RlLoadProps;
  transformerCore: TransformerProps;
  transformerLoops: TransformerProps;
  transformerArcs: TransformerProps;
  transformerPlain: TransformerProps;
  transformerVariable: TransformerProps;
  transformerTap: TransformerProps;
  transformerThreePhase: TransformerProps;
  transformerTripleCircle: TransformerProps;
  transformerTapBox: TransformerProps;
  switchPushButton: SwitchProps;
  switchPushButtonAlt: SwitchProps;
  switchKnife: SwitchProps;
  switchBladeContact: SwitchProps;
  switchBreaker: SwitchProps;
  switchBreakerBox: SwitchProps;
  switchBreakerBox2: SwitchProps;
  switchWedge: SwitchProps;
  switchDome: SwitchProps;
  switchHook: SwitchProps;
  switchTriangle: SwitchProps;
  switchOval: SwitchProps;
  switchClosed: SwitchProps;
  switchMarker: SwitchProps;
  switchCrossMark: SwitchProps;
  switchEnclosed: SwitchProps;
  switchDiagonal: SwitchProps;
  switchPushBar: SwitchProps;
  switchPushHandle: SwitchProps;
  switchPlain: SwitchProps;
  switchStep: SwitchProps;
  switchArrowTip: SwitchProps;
  switchSag: SwitchProps;
  switchDroop: SwitchProps;
  switchTriangleContact: SwitchProps;
  switchBladeFilled: SwitchProps;
  switchBladeOutline: SwitchProps;
  switchYActuator: SwitchProps;
  switchPushY: SwitchProps;
  switchKnifeStand: SwitchProps;
  switchStepStand: SwitchProps;
  switchTContact: SwitchProps;
  switchStepUp: SwitchProps;
  switchReed: SwitchProps;
  switchChangeover: SpdtProps;
  switchChangeoverAlt: SpdtProps;
  switchTwoThrow: SpdtProps;
  switchPushChangeover: SpdtProps;
  switchDpdt: SpdtProps;
  switchDpdtAlt: SpdtProps;
  switchPushDpdt: SpdtProps;
  rotarySwitch4: RotaryProps;
  rotarySwitchDots: RotaryProps;
  rotarySwitchY: RotaryProps;
  rotarySwitchCircle: RotaryProps;
  rotarySwitchCross: RotaryProps;
  diodeFilled: DiodeProps;
  diodePlain: DiodeProps;
  diodeSerif: DiodeProps;
  diodeDoubleBar: DiodeProps;
  diodeTunnel: DiodeProps;
  ledArrowSingle: DiodeProps;
  ledArrowDouble: DiodeProps;
  ledArrowDoubleAlt: DiodeProps;
  ledArrowsOut: DiodeProps;
  ledCircle: DiodeProps;
  ledHalfCircle: DiodeProps;
  bidirectionalDiode: DiodeProps;
  bidirectionalDiodeAlt: DiodeProps;
  vacuumDiode: DiodeProps;
  zenerHookLeft: ZenerProps;
  zenerHookRight: ZenerProps;
  zenerHookAlt: ZenerProps;
  bidirectionalZener: ZenerProps;
  transistorNpnCircle: BjtProps;
  transistorNpnPlain: BjtProps;
  transistorPnpCircle: BjtProps;
  transistorPnpPlain: BjtProps;
  mosfetNBarrier: MosfetProps;
  mosfetPBarrier: MosfetProps;
  mosfetCircleN1: MosfetProps;
  mosfetCircleN2: MosfetProps;
  mosfetCircleN3: MosfetProps;
  mosfetCircleN4: MosfetProps;
  mosfetCircleN5: MosfetProps;
  mosfetCircleN6: MosfetProps;
  mosfetCircleN7: MosfetProps;
  mosfetCircleN8: MosfetProps;
  mosfetCircleN9: MosfetProps;
  mosfetCircleP1: MosfetProps;
  mosfetNChannel: MosfetProps;
  mosfetNChannelAlt: MosfetProps;
  mosfetPChannel: MosfetProps;
  mosfetPChannelAlt: MosfetProps;
  photodiodeAlt: PhotodiodeProps;
  vacuumPhototube: PhotodiodeProps;
  phototransistor: PhototransistorProps;
  ldrCircle: LdrProps;
  ldrBoxPosts: LdrProps;
  ldrZigzagCircle: LdrProps;
  vacuumDualTriode: TriodeProps;
  vacuumTetrode: TriodeProps;
  vacuumPentode: TriodeProps;
  vacuumPentodeAlt: TriodeProps;
  sevenSegment: SevenSegmentProps;
  sevenSegmentDp: SevenSegmentProps;
  sevenSegmentAlt: SevenSegmentProps;
  sevenSegmentAlt2: SevenSegmentProps;
  voltageSourcePlusMinus: DcVoltageProps;
  voltageSourceCirclePm: DcVoltageProps;
  voltageSourceDiamond: DcVoltageProps;
  voltageSourceDiamondPm: DcVoltageProps;
  voltageSourceBlock: DcVoltageProps;
  voltageSourceV: DcVoltageProps;
  currentSourceCircleArrow: DcCurrentProps;
  currentSourceCircleDown: DcCurrentProps;
  currentSourceDiamond: DcCurrentProps;
  acSourceCircle: AcSourceProps;
  acSourceSquareCircle: AcSourceProps;
  acSourceTriangleCircle: AcSourceProps;
  acSourceStepCircle: AcSourceProps;
  acSourceStepDownCircle: AcSourceProps;
  acSourcePulseCircle: AcSourceProps;
  acSourcePulseDownCircle: AcSourceProps;
  acSourceBlock: AcSourceProps;
  acSourceInline: AcSourceProps;
  functionGenerator: AcSourceProps;
  batteryCell: BatteryProps;
  batteryStack: BatteryProps;
  batteryAdjustable: BatteryProps;
  batteryV: BatteryProps;
  batteryBlock: BatteryProps;
  antennaY: AcSourceProps;
  antennaDipole: AcSourceProps;
  antennaLoop: AcSourceProps;
  antennaDiamondLoop: AcSourceProps;
  antennaMonopole: AcSourceProps;
  antennaTerminal: AcSourceProps;
  ammeterArrow: AmmeterProps;
  ammeterNeedle: AmmeterProps;
  voltmeterHalf: VoltmeterProps;
  voltmeterStep: VoltmeterProps;
  thermistorCircle: ThermistorProps;
  thermistorArrowCircle: ThermistorProps;
  opampAnsi: OpampProps;
  opampComparator: OpampProps;
  opampWide: OpampProps;
  opampTrapezoid: OpampProps;
  opampTrapezoidOut: OpampProps;
  opampTrapezoidDots: OpampProps;
  bufferBlock: OpampProps;
  crystalBars: CrystalProps;
  crystalCircle: CrystalProps;
  crystalOval: CrystalProps;
  crystalHolder: CrystalProps;
  crystalSmall: CrystalProps;
  crystalTwin: CrystalProps;
  fuseCaps: FuseProps;
  fuseLong: FuseProps;
  lampStar: LampProps;
  lampX: LampProps;
  lampXAlt: LampProps;
  lampArc: LampProps;
  lampBlank: LampProps;
  lampInline: LampProps;
  speakerHorn: RlLoadProps;
  headphones: RlLoadProps;
  speakerD: RlLoadProps;
  speakerDAlt: RlLoadProps;
  speakerDAlt2: RlLoadProps;
  ledDome: DiodeProps;
  ldrBoxLight: LdrProps;
  photodiodeCircleArrows: PhotodiodeProps;
  groundAnsi: Record<string, never>;
  groundTriangle: Record<string, never>;
  groundChassis: Record<string, never>;
  groundDouble: Record<string, never>;
  groundTriple: Record<string, never>;
  groundQuad: Record<string, never>;
  groundMany: Record<string, never>;
  connectorBowtie: Record<string, never>;
  connectorDots: Record<string, never>;
  connectorBlock: Record<string, never>;
  connectorFork: Record<string, never>;
  connectorBlade: Record<string, never>;
  connectorRing: Record<string, never>;
  connectorPlugOval: Record<string, never>;
  terminalTUp: Record<string, never>;
  terminalTDown: Record<string, never>;
  connectorJumper: SwitchProps;
  connectorJumperOpen: SwitchProps;
  socketUsb: Record<string, never>;
  socketDsub: Record<string, never>;
  socketBottom: Record<string, never>;
  socketStrip: Record<string, never>;
  socketOutlet2: Record<string, never>;
  socketArc: Record<string, never>;
  socketOutlet3: Record<string, never>;
  socketOutlet4: Record<string, never>;
  socketOutlet5: Record<string, never>;
  socketOutlet6: Record<string, never>;
  socketOutlet7: Record<string, never>;
  terminalBlock4: Record<string, never>;
  loadVariableBox: LampProps;
  impedanceLoad: RlLoadProps;
  voltageRegulator: VoltageRegulatorProps;
  voltageRegulatorAdjustable: VoltageRegulatorProps;
  voltageRegulatorNegative: VoltageRegulatorProps;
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
  /** Titik perantara kabel (koordinat dunia, menempel ke grid). Kosong = jalur satu tikungan. */
  points?: Point[];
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
  /** Kunci pin pertama (untuk injeksi arus kabel). */
  pinA: string;
  /** Kunci pin kedua. */
  pinB: string;
}

export type NetlistElement =
  | (TwoTerminal & { kind: "resistor"; resistance: number })
  | (TwoTerminal & {
      kind: "capacitor";
      capacitance: number;
      initialVoltage: number;
      /** Rating tegangan maksimum (V); null = tanpa batas rating. */
      voltageRating: number | null;
    })
  | (TwoTerminal & { kind: "inductor"; inductance: number })
  | (TwoTerminal & { kind: "voltageSource"; voltage: number; internalResistance?: number })
  | (TwoTerminal & {
      kind: "acVoltageSource";
      amplitude: number;
      frequency: number;
      offset: number;
      waveform: WaveformKind;
    })
  | (TwoTerminal & { kind: "currentSource"; current: number })
  | (TwoTerminal & {
      kind: "acCurrentSource";
      amplitude: number;
      frequency: number;
      offset: number;
      waveform: WaveformKind;
    })
  | (TwoTerminal & {
      kind: "diode";
      forwardVoltage: number;
      onResistance: number;
      maxCurrent: number | null;
      breakdownVoltage?: number | null;
    })
  | (TwoTerminal & { kind: "vccs"; controlP: number; controlN: number; transconductance: number })
  | (TwoTerminal & { kind: "switch"; closed: boolean })
  | (TwoTerminal & { kind: "fuse"; resistance: number; rating: number })
  | (TwoTerminal & { kind: "photodiode"; forwardVoltage: number; onResistance: number; photoCurrent: number })
  | (TwoTerminal & { kind: "solarCell"; openCircuitVoltage: number; seriesResistance: number; lightLevel: number })
  | (TwoTerminal & { kind: "rlLoad"; resistance: number; inductance: number })
  | (TwoTerminal & { kind: "crystal"; resistance: number; inductance: number; capacitance: number })
  | (TwoTerminal & {
      kind: "controlledSwitch";
      controlA: number;
      controlB: number;
      threshold: number;
      onResistance: number;
    })
  | (TwoTerminal & {
      kind: "vcvs";
      controlP: number;
      controlN: number;
      gain: number;
      saturationVoltage: number;
    })
  | (TwoTerminal & {
      kind: "logicSource";
      gate: LogicGateKind;
      inputs: number[];
      outputVoltage: number;
      threshold: number;
    })
  | (TwoTerminal & {
      kind: "transformer";
      c: number;
      d: number;
      pinC: string;
      pinD: string;
      turnsRatio: number;
      /** Resistansi lilitan primer/sekunder (Ω); 0 = ideal. */
      primaryResistance: number;
      secondaryResistance: number;
    })
  | (TwoTerminal & {
      kind: "flipFlop";
      /** Node keluaran kedua (Q̅); d = node referensi yang sama dengan b. */
      c: number;
      d: number;
      pinC: string;
      pinD: string;
      ffKind: FlipFlopKind;
      /** Node input data (JK: [J,K]; SR: [S,R]; D/T: satu input). */
      inputs: number[];
      /** Node clock, null untuk latch SR (level-sensitive). */
      clock: number | null;
      outputVoltage: number;
      threshold: number;
    });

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
  /** Nilai satuan tampilan dalam satuan dasar (mis. µF = 1e-6 F). Nilai internal tetap satuan dasar. */
  unitFactor?: number;
  kind?: "number" | "select";
  options?: readonly { value: string; label: string }[];
}

export interface SymbolStyle {
  leadA: string;
  leadB: string;
  ink: string;
  paper: string;
}

export type ComponentCategory =
  | "Sumber Tegangan & Arus"
  | "Baterai & Sel Surya"
  | "Ground"
  | "Antena"
  | "Resistor & Potensiometer"
  | "Kapasitor"
  | "Induktor"
  | "Transformator"
  | "Kristal"
  | "Dioda & LED"
  | "Transistor & MOSFET"
  | "IC & Penguat"
  | "Tabung Vakum"
  | "Saklar"
  | "Relai & Sekering"
  | "Sensor"
  | "Meter & Pengukur"
  | "Lampu, Display & Beban"
  | "Audio & Motor"
  | "Logika Digital"
  | "Terminal"
  | "Konektor & Soket";

export interface ComponentDefinition<K extends ComponentType> {
  type: K;
  name: string;
  category: ComponentCategory;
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

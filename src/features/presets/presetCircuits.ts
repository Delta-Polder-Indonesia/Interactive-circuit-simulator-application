import { createComponent, GRID_SIZE } from "../../components-catalog";
import type {
  Circuit,
  ComponentPropsMap,
  ComponentType,
  CircuitComponent,
  Rotation,
  Selection,
  Wire,
  WireBend,
} from "../../types";

export interface PresetCircuit {
  id: string;
  name: string;
  lesson: string;
  /** Seleksi awal agar osiloskop langsung menampilkan sinyal. */
  probe: Selection;
  build: () => Circuit;
}

function builder(prefix: string) {
  const components: CircuitComponent[] = [];
  const wires: Wire[] = [];
  return {
    add<K extends ComponentType>(
      type: K,
      label: string,
      gx: number,
      gy: number,
      rotation: Rotation = 0,
      props: Partial<ComponentPropsMap[K]> = {},
    ) {
      components.push(
        createComponent(
          type,
          `${prefix}-${label}`,
          label,
          { x: gx * GRID_SIZE, y: gy * GRID_SIZE },
          rotation,
          props,
        ) as CircuitComponent,
      );
    },
    /** Titik ujung ditulis "Label.pin". */
    wire(from: string, to: string, bend: WireBend = "hv") {
      const ref = (text: string) => {
        const [label, pinId] = text.split(".");
        return { componentId: `${prefix}-${label}`, pinId };
      };
      wires.push({ id: `${prefix}-w${wires.length}`, from: ref(from), to: ref(to), bend });
    },
    circuit: (): Circuit => ({ components, wires }),
  };
}

export const PRESETS: readonly PresetCircuit[] = [
  {
    id: "divider",
    name: "Pembagi Tegangan",
    lesson:
      "Vout = Vin x R2 / (R1 + R2). Ubah R1 atau R2 dan amati tegangan di titik tengah (klik pin di antara keduanya).",
    probe: { kind: "node", pin: { componentId: "divider-R2", pinId: "a" } },
    build() {
      const b = builder("divider");
      b.add("voltageSource", "V1", 0, 0, 90);
      b.add("resistor", "R1", 10, -3, 90);
      b.add("resistor", "R2", 10, 3, 90);
      b.add("ground", "GND1", 0, 6);
      b.wire("V1.a", "R1.a", "vh");
      b.wire("R1.b", "R2.a");
      b.wire("V1.b", "GND1.g");
      b.wire("GND1.g", "R2.b");
      return b.circuit();
    },
  },
  {
    id: "led",
    name: "LED + Resistor",
    lesson:
      "Klik ganda saklar untuk mematikan LED. Kecilkan R1 di bawah sekitar 340 Ω untuk melihat peringatan arus berlebih.",
    probe: { kind: "component", id: "led-LED1" },
    build() {
      const b = builder("led");
      b.add("voltageSource", "V1", 0, 0, 90);
      b.add("switch", "S1", 5, -5, 0, { closed: true });
      b.add("resistor", "R1", 12, -5, 0, { resistance: 470 });
      b.add("led", "LED1", 17, 3, 90);
      b.add("ground", "GND1", 0, 6);
      b.wire("V1.a", "S1.a", "vh");
      b.wire("S1.b", "R1.a");
      b.wire("R1.b", "LED1.a");
      b.wire("V1.b", "GND1.g");
      b.wire("GND1.g", "LED1.k");
      return b.circuit();
    },
  },
  {
    id: "rc",
    name: "Pengisian / Pengosongan RC",
    lesson:
      "Tutup S1 (S2 terbuka) untuk mengisi C1. Buka S1 lalu tutup S2 untuk mengosongkan. Konstanta waktu: tau = R x C = 1 s.",
    probe: { kind: "component", id: "rc-C1" },
    build() {
      const b = builder("rc");
      b.add("voltageSource", "V1", 0, 0, 90, { voltage: 5 });
      b.add("switch", "S1", 5, -5, 0, { closed: true });
      b.add("resistor", "R1", 11, -5);
      b.add("capacitor", "C1", 15, 3, 90);
      b.add("switch", "S2", 21, -5);
      b.add("resistor", "R2", 26, 3, 90);
      b.add("ground", "GND1", 0, 6);
      b.wire("V1.a", "S1.a", "vh");
      b.wire("S1.b", "R1.a");
      b.wire("R1.b", "C1.a");
      b.wire("C1.a", "S2.a", "vh");
      b.wire("S2.b", "R2.a");
      b.wire("V1.b", "GND1.g");
      b.wire("GND1.g", "C1.b");
      b.wire("C1.b", "R2.b");
      return b.circuit();
    },
  },
  {
    id: "rl",
    name: "Transien RL + Dioda",
    lesson:
      "Arus induktor naik bertahap (tau = L / R = 1 s). Buka S1: arus tetap mengalir lewat dioda flyback D1 lalu meluruh.",
    probe: { kind: "component", id: "rl-L1" },
    build() {
      const b = builder("rl");
      b.add("voltageSource", "V1", 0, 0, 90, { voltage: 5 });
      b.add("switch", "S1", 4, -5, 0, { closed: true });
      b.add("diode", "D1", 8, 3, 270);
      b.add("resistor", "R1", 13, -5, 0, { resistance: 100 });
      b.add("inductor", "L1", 18, 3, 90, { inductance: 100 });
      b.add("ground", "GND1", 0, 6);
      b.wire("V1.a", "S1.a", "vh");
      b.wire("S1.b", "D1.k");
      b.wire("S1.b", "R1.a");
      b.wire("R1.b", "L1.a");
      b.wire("V1.b", "GND1.g");
      b.wire("GND1.g", "D1.a");
      b.wire("D1.a", "L1.b");
      return b.circuit();
    },
  },
  {
    id: "ac-rc",
    name: "Sumber AC + RC",
    lesson:
      "Tekan Play lalu amati osiloskop: tegangan C1 mengejar sumber AC dengan tau = R × C = 0,22 s pada f = 1 Hz. Ubah frekuensi/amplitudo VAC1 di Inspector.",
    probe: { kind: "component", id: "acrc-C1" },
    build() {
      const b = builder("acrc");
      b.add("acVoltageSource", "VAC1", 0, 0, 90, { amplitude: 5, frequency: 1 });
      b.add("resistor", "R1", 10, -3, 90, { resistance: 1000 });
      b.add("capacitor", "C1", 10, 3, 90, { capacitance: 220e-6 });
      b.add("ground", "GND1", 0, 6);
      b.wire("VAC1.a", "R1.a", "vh");
      b.wire("R1.b", "C1.a");
      b.wire("VAC1.b", "GND1.g");
      b.wire("GND1.g", "C1.b");
      return b.circuit();
    },
  },
  {
    id: "mosfet",
    name: "MOSFET sebagai Saklar",
    lesson:
      "Q1 menghantar bila tegangan gate V2 melebihi ambang (~2 V) sehingga LED menyala. Turunkan V2 ke 0 V untuk mematikan. Gate tidak menarik arus.",
    probe: { kind: "component", id: "mosfet-Q1" },
    build() {
      const b = builder("mosfet");
      b.add("voltageSource", "V1", 0, 0, 90, { voltage: 5 });
      b.add("resistor", "R1", 12, -5, 0, { resistance: 470 });
      b.add("led", "LED1", 17, 3, 90);
      b.add("mosfetN", "Q1", 20, 3, 0, { thresholdVoltage: 2, onResistance: 10 });
      b.add("voltageSource", "V2", 20, -6, 90, { voltage: 5 });
      b.add("ground", "GND1", 0, 6);
      b.add("ground", "GND2", 20, 8);
      b.wire("V1.a", "R1.a", "vh");
      b.wire("R1.b", "LED1.a");
      b.wire("LED1.k", "Q1.d", "vh");
      b.wire("Q1.s", "GND2.g");
      b.wire("Q1.g", "V2.a", "vh");
      b.wire("V1.b", "GND1.g");
      b.wire("V2.b", "GND2.g");
      return b.circuit();
    },
  },
  {
    id: "psu",
    name: "Power Supply Variabel (LM317)",
    lesson:
      "Trafo 220 V AC turun ke 12 V AC, disearahkan jembatan D1-D4, diratakan C1 1000 µF, lalu LM317 menghasilkan V Output = 1,25 V × (1 + R2/R1). Putar potensiometer R2 untuk mengubah tegangan output; tanpa R1 output 1,25 V.",
    probe: { kind: "node", pin: { componentId: "psu-U1", pinId: "out" } },
    build() {
      const b = builder("psu");
      // Input: 220 V AC (puncak 311 V, 50 Hz) → sekring F1 2 A → saklar S1.
      b.add("acVoltageSource", "VAC1", 0, -2, 90, { amplitude: 311, frequency: 50 });
      b.add("fuse", "F1", 6, -8, 0, { rating: 2 });
      b.add("switch", "S1", 12, -8, 0, { closed: true });
      // Trafo step-down 220:12 (primer kiri, sekunder kanan).
      b.add("transformer", "TR1", 20, 0, 0, { primaryTurns: 220, secondaryTurns: 12, turnsRatio: 12 / 220 });
      // Jembatan dioda: D1/D2 ke rel positif (kanan atas), D3/D4 dari rel negatif (kiri bawah).
      b.add("diode", "D1", 32, -4, 0);
      b.add("diode", "D2", 36, 0, 270);
      b.add("diode", "D3", 28, 0, 270);
      b.add("diode", "D4", 32, 4, 0);
      // Filter C1 1000 µF / 25 V (+ di atas).
      b.add("capacitor", "C1", 42, 0, 90, { capacitance: 1000e-6, voltageRating: 25 });
      // LM317: IN kiri atas, OUT kanan atas, ADJ bawah.
      b.add("voltageRegulatorAdjustable", "U1", 50, -2, 0);
      // R1 330 Ω dari OUT ke ADJ (vertikal di kanan).
      b.add("resistor", "R1", 56, -1, 90, { resistance: 330 });
      // R2: potensiometer 10 kΩ dari ADJ ke ground (vertikal).
      b.add("potentiometer", "R2", 50, 5, 90, { totalResistance: 10000, position: 20 });
      b.add("ground", "GND1", 9, 5);
      b.add("ground", "GND2", 40, 10);
      // Input AC ke primer, dan ground primer.
      b.wire("VAC1.a", "F1.a", "vh");
      b.wire("F1.b", "S1.a");
      b.wire("S1.b", "TR1.p1");
      b.wire("VAC1.b", "GND1.g");
      b.wire("TR1.p2", "GND1.g");
      // Sekunder 12 V AC ke sudut jembatan.
      b.wire("TR1.s1", "D1.a");
      b.wire("TR1.s1", "D3.k");
      b.wire("TR1.s2", "D2.a");
      b.wire("TR1.s2", "D4.k");
      // Rel positif (+) dan negatif (0 V DC).
      b.wire("D1.k", "D2.k");
      b.wire("D1.k", "C1.a");
      b.wire("C1.a", "U1.in");
      b.wire("D3.a", "GND2.g");
      b.wire("D4.a", "GND2.g");
      b.wire("C1.b", "GND2.g");
      // Regulator: OUT → R1 → ADJ, ADJ → R2 → ground.
      b.wire("U1.out", "R1.a");
      b.wire("R1.b", "U1.adj");
      b.wire("U1.adj", "R2.a");
      b.wire("R2.w", "GND2.g");
      b.wire("R2.b", "GND2.g");
      return b.circuit();
    },
  },
];

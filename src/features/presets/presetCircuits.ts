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
];

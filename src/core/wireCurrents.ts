import { pinKey } from "../components-catalog";
import type { ComponentReading, Netlist, Wire } from "../types";
import { solveLinearSystem } from "./linearSolver";
import { UnionFind } from "./unionFind";

/**
 * Kabel ideal tidak muncul di matriks MNA, jadi arusnya dihitung terpisah:
 * tiap gugus kabel diperlakukan sebagai jaringan resistor 1 ohm dengan injeksi
 * arus dari pin komponen (KCL). Simbol Ground menyerap arus sisa.
 */
export function computeWireCurrents(
  netlist: Netlist,
  wires: Wire[],
  readings: Record<string, ComponentReading>,
  groundPinKeys: ReadonlySet<string>,
  elementPinKeys: Record<string, readonly [string, string]>,
): Record<string, number> {
  const injection: Record<string, number> = {};
  const addInjection = (pin: string, value: number) => {
    injection[pin] = (injection[pin] ?? 0) + value;
  };
  for (const element of netlist.elements) {
    const reading = readings[element.id];
    if (reading.pinCurrents) {
      // Arus masuk per pin (mis. transformator): injeksi = -(arus masuk).
      for (const [pin, entering] of Object.entries(reading.pinCurrents)) addInjection(pin, -entering);
      continue;
    }
    const pair = elementPinKeys[element.id];
    if (!pair) continue;
    const [first, second] = pair;
    addInjection(first, -reading.current);
    addInjection(second, reading.current);
  }

  const groups = new UnionFind();
  for (const wire of wires) groups.union(pinKey(wire.from), pinKey(wire.to));
  const clusters = new Map<string, { pins: Set<string>; wires: Wire[] }>();
  for (const wire of wires) {
    const root = groups.find(pinKey(wire.from));
    const cluster = clusters.get(root) ?? { pins: new Set<string>(), wires: [] };
    cluster.pins.add(pinKey(wire.from)).add(pinKey(wire.to));
    cluster.wires.push(wire);
    clusters.set(root, cluster);
  }

  const currents: Record<string, number> = {};
  for (const cluster of clusters.values()) {
    const pins = [...cluster.pins];
    const index = new Map(pins.map((key, i) => [key, i]));
    const q = pins.map((key) => injection[key] ?? 0);
    const grounds = pins.filter((key) => groundPinKeys.has(key));
    const total = q.reduce((sum, value) => sum + value, 0);
    for (const key of grounds) q[index.get(key)!] = -total / grounds.length;

    // Laplacian graf dengan potensial pin pertama dikunci 0.
    const size = pins.length - 1;
    const L = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    for (const wire of cluster.wires) {
      const i = index.get(pinKey(wire.from))! - 1;
      const j = index.get(pinKey(wire.to))! - 1;
      if (i >= 0) L[i][i] += 1;
      if (j >= 0) L[j][j] += 1;
      if (i >= 0 && j >= 0) {
        L[i][j] -= 1;
        L[j][i] -= 1;
      }
    }
    const result = solveLinearSystem(L, q.slice(1));
    if (!result.ok) throw new Error(`Gagal menghitung arus kabel: ${result.message}`);
    const phi = [0, ...result.solution];
    for (const wire of cluster.wires) {
      const current = phi[index.get(pinKey(wire.from))!] - phi[index.get(pinKey(wire.to))!];
      currents[wire.id] = Math.abs(current) < 5e-8 ? 0 : current;
    }
  }
  return currents;
}

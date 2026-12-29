import { getPins, pinKey } from "../components-catalog";
import type { CircuitComponent, CircuitNode, Netlist, NetlistElement, Wire } from "../types";
import { UnionFind } from "./unionFind";

function toElement(component: CircuitComponent, a: number, b: number): NetlistElement | null {
  const base = { id: component.id, label: component.label, a, b };
  switch (component.type) {
    case "resistor":
      return { ...base, kind: "resistor", resistance: component.props.resistance };
    case "capacitor":
      return { ...base, kind: "capacitor", ...component.props };
    case "inductor":
      return { ...base, kind: "inductor", inductance: component.props.inductance };
    case "voltageSource":
      return { ...base, kind: "voltageSource", voltage: component.props.voltage };
    case "led":
      return { ...base, kind: "diode", ...component.props };
    case "diode":
      return { ...base, kind: "diode", ...component.props, maxCurrent: null };
    case "switch":
      return { ...base, kind: "switch", closed: component.props.closed };
    case "ground":
      return null;
  }
}

/** Mengubah graf kanvas (komponen + kabel) menjadi netlist bernomor node. */
export function buildNetlist(components: CircuitComponent[], wires: Wire[]): Netlist {
  const unionFind = new UnionFind();
  const pinsByComponent = components.map((component) => ({ component, pins: getPins(component) }));
  for (const { pins } of pinsByComponent) pins.forEach((pin) => unionFind.add(pin.key));
  for (const wire of wires) unionFind.union(pinKey(wire.from), pinKey(wire.to));

  const groundPins = pinsByComponent
    .filter(({ component }) => component.type === "ground")
    .map(({ pins }) => pins[0].key);
  for (const key of groundPins) unionFind.union(groundPins[0], key);

  // Tanpa Ground: terminal negatif sumber pertama (atau pin pertama) menjadi referensi.
  const source = pinsByComponent.find(({ component }) => component.type === "voltageSource");
  const referencePin = groundPins[0] ?? source?.pins[1].key ?? pinsByComponent[0]?.pins[0].key;

  const nodes: CircuitNode[] = [];
  const rootToNode = new Map<string, number>();
  const pinNode: Record<string, number> = {};
  const register = (key: string) => {
    const root = unionFind.find(key);
    let id = rootToNode.get(root);
    if (id === undefined) {
      id = nodes.length;
      rootToNode.set(root, id);
      nodes.push({ id, pinKeys: [], isReference: id === 0 });
    }
    return id;
  };
  if (referencePin) register(referencePin);
  for (const { pins } of pinsByComponent) {
    for (const pin of pins) {
      const id = register(pin.key);
      nodes[id].pinKeys.push(pin.key);
      pinNode[pin.key] = id;
    }
  }

  const elements: NetlistElement[] = [];
  for (const { component, pins } of pinsByComponent) {
    if (pins.length < 2) continue;
    const element = toElement(component, pinNode[pins[0].key], pinNode[pins[1].key]);
    if (element) elements.push(element);
  }

  return { nodes, elements, pinNode, hasGround: groundPins.length > 0 };
}

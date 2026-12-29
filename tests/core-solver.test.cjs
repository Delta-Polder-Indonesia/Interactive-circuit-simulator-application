const test = require("node:test");
const assert = require("node:assert/strict");
const { solveStep } = require("../.test-dist/core/mnaMatrix.js");
const { buildNetlist } = require("../.test-dist/core/netlistBuilder.js");
const { createComponent, getPins } = require("../.test-dist/components-catalog/index.js");
const { CATALOG, PIN_DEFINITIONS, COMPONENT_CATEGORIES } = require("../.test-dist/components-catalog/registry.js");
const { circuitActions, getCircuitState } = require("../.test-dist/state/circuitStore.js");
const { SimulationEngine } = require("../.test-dist/core/simulationEngine.js");

function solve(elements, nodeCount, controlled = {}, diodes = {}) {
  return solveStep(
    {
      nodes: Array.from({ length: nodeCount }, (_, id) => ({
        id,
        pinKeys: [],
        isReference: id === 0,
      })),
      elements,
      pinNode: {},
      hasGround: true,
    },
    { capacitorVoltage: {}, inductorCurrent: {}, flipFlopState: {} },
    { diodes, controlled, fuses: {} },
    1e-3,
    0,
  );
}

function netlistNode(_result, componentId, pinId, netlist) {
  return netlist.pinNode[`${componentId}:${pinId}`];
}

function near(actual, expected, tolerance = 1e-5) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

test("VCCS stamps transconductance with the correct output-current direction", () => {
  const result = solve([
    { id: "control", label: "Vctrl", kind: "voltageSource", a: 1, b: 0, pinA: "ctrl:p", pinB: "ctrl:n", voltage: 2 },
    { id: "load", label: "Rload", kind: "resistor", a: 2, b: 0, pinA: "load:a", pinB: "load:b", resistance: 10 },
    { id: "gm", label: "G1", kind: "vccs", a: 2, b: 0, pinA: "gm:outP", pinB: "gm:outN", controlP: 1, controlN: 0, transconductance: 0.5 },
  ], 3);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.converged, true);
  near(result.nodeVoltages[1], 2);
  near(result.nodeVoltages[2], -10);
  near(result.readings.gm.current, 1);
  near(result.readings.gm.power, -10);
  near(result.readings.gm.pinCurrents["gm:outP"], 1);
  near(result.readings.gm.pinCurrents["gm:outN"], -1);
});

test("TVS enters reverse breakdown and clamps near its breakdown voltage", () => {
  const result = solve([
    { id: "supply", label: "Vrev", kind: "voltageSource", a: 1, b: 0, pinA: "supply:p", pinB: "supply:n", voltage: -12 },
    { id: "series", label: "Rseries", kind: "resistor", a: 1, b: 2, pinA: "series:a", pinB: "series:b", resistance: 1000 },
    { id: "tvs", label: "TVS", kind: "diode", a: 2, b: 0, pinA: "tvs:a", pinB: "tvs:k", forwardVoltage: 0.7, onResistance: 0.1, maxCurrent: null, breakdownVoltage: 10 },
  ], 3);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.converged, true);
  assert.equal(result.switchStates.diodes.tvs, 2);
  near(result.nodeVoltages[2], -10, 2e-3);
  near(result.readings.tvs.current, -0.002, 2e-5);
});

test("ideal transformer preserves the turns ratio and power balance", () => {
  const result = solve([
    { id: "primary", label: "Vp", kind: "voltageSource", a: 1, b: 0, pinA: "vp:p", pinB: "vp:n", voltage: 10 },
    { id: "load", label: "Rs", kind: "resistor", a: 2, b: 0, pinA: "load:a", pinB: "load:b", resistance: 10 },
    { id: "tr", label: "TR", kind: "transformer", a: 1, b: 0, c: 2, d: 0, pinA: "tr:p1", pinB: "tr:p2", pinC: "tr:s1", pinD: "tr:s2", turnsRatio: 2, primaryResistance: 0, secondaryResistance: 0 },
  ], 3);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.converged, true);
  near(result.nodeVoltages[1], 10);
  near(result.nodeVoltages[2], 20);
  near(result.readings.tr.power, 0, 1e-5);
});

test("autotransformer common terminal sums primary and secondary pin currents", () => {
  const result = solve([
    { id: "primary", label: "Vp", kind: "voltageSource", a: 1, b: 0, pinA: "vp:p", pinB: "vp:n", voltage: 10 },
    { id: "load", label: "Rs", kind: "resistor", a: 2, b: 0, pinA: "load:a", pinB: "load:b", resistance: 10 },
    { id: "auto", label: "AT", kind: "transformer", a: 1, b: 0, c: 2, d: 0, pinA: "auto:p1", pinB: "auto:common", pinC: "auto:tap", pinD: "auto:common", turnsRatio: 0.5, primaryResistance: 0, secondaryResistance: 0 },
  ], 3);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.converged, true);
  near(result.nodeVoltages[1], 10);
  near(result.nodeVoltages[2], 5);
  const pins = result.readings.auto.pinCurrents;
  assert.ok(Object.hasOwn(pins, "auto:common"));
  near(pins["auto:common"], -result.readings.auto.current - pins["auto:tap"], 1e-7);
  near(Object.values(pins).reduce((sum, value) => sum + value, 0), 0, 1e-7);
  near(result.readings.auto.power, 0, 1e-5);
});

test("transformer winding resistance drops voltage and absorbs the copper loss", () => {
  const run = (primaryResistance, secondaryResistance) => solve([
    { id: "primary", label: "Vp", kind: "voltageSource", a: 1, b: 0, pinA: "vp:p", pinB: "vp:n", voltage: 10 },
    { id: "load", label: "Rs", kind: "resistor", a: 2, b: 0, pinA: "load:a", pinB: "load:b", resistance: 100 },
    { id: "tr", label: "TR", kind: "transformer", a: 1, b: 0, c: 2, d: 0, pinA: "tr:p1", pinB: "tr:p2", pinC: "tr:s1", pinD: "tr:s2", turnsRatio: 1, primaryResistance, secondaryResistance },
  ], 3);
  // Resistansi lilitan 100 Ω terhadap beban 100 Ω membagi tegangan menjadi dua;
  // daya yang diserap transformator = rugi tembaga I²R = 0,05² × 100 = 0,25 W.
  const byPrimary = run(100, 0);
  assert.equal(byPrimary.ok, true);
  if (!byPrimary.ok) return;
  near(byPrimary.nodeVoltages[2], 5, 1e-6);
  near(byPrimary.readings.tr.power, 0.25, 1e-6);

  const bySecondary = run(0, 100);
  assert.equal(bySecondary.ok, true);
  if (!bySecondary.ok) return;
  near(bySecondary.nodeVoltages[2], 5, 1e-6);
  near(bySecondary.readings.tr.power, 0.25, 1e-6);
});

test("normally-on N-channel JFET model cuts off below negative pinch-off", () => {
  const on = solve([
    { id: "gate", label: "Vg", kind: "voltageSource", a: 1, b: 0, pinA: "gate:p", pinB: "gate:n", voltage: 0 },
    { id: "supply", label: "Vd", kind: "voltageSource", a: 2, b: 0, pinA: "supply:p", pinB: "supply:n", voltage: 10 },
    { id: "load", label: "R", kind: "resistor", a: 2, b: 3, pinA: "load:a", pinB: "load:b", resistance: 100 },
    { id: "jfet", label: "J1", kind: "controlledSwitch", a: 3, b: 0, pinA: "jfet:d", pinB: "jfet:s", controlA: 1, controlB: 0, threshold: -2, onResistance: 10 },
  ], 4);
  assert.equal(on.ok, true);
  if (!on.ok) return;
  assert.equal(on.converged, true);
  assert.equal(on.switchStates.controlled.jfet, true);
  near(on.readings.jfet.current, 10 / 110, 1e-4);

  const off = solve([
    { id: "gate", label: "Vg", kind: "voltageSource", a: 1, b: 0, pinA: "gate:p", pinB: "gate:n", voltage: -3 },
    { id: "supply", label: "Vd", kind: "voltageSource", a: 2, b: 0, pinA: "supply:p", pinB: "supply:n", voltage: 10 },
    { id: "load", label: "R", kind: "resistor", a: 2, b: 3, pinA: "load:a", pinB: "load:b", resistance: 100 },
    { id: "jfet", label: "J1", kind: "controlledSwitch", a: 3, b: 0, pinA: "jfet:d", pinB: "jfet:s", controlA: 1, controlB: 0, threshold: -2, onResistance: 10 },
  ], 4);
  assert.equal(off.ok, true);
  if (!off.ok) return;
  assert.equal(off.converged, true);
  assert.equal(Boolean(off.switchStates.controlled.jfet), false);
  near(off.readings.jfet.current, 0, 1e-7);
});

test("new catalog components map to the intended electrical netlist models", () => {
  const component = (type, id, props = {}) =>
    createComponent(type, id, id, { x: 100, y: 100 }, 0, props);
  const one = (type, props) => {
    const netlist = buildNetlist([component(type, type, props)], []);
    assert.equal(netlist.elements.length, 1, `${type} should create exactly one netlist element`);
    return netlist.elements[0];
  };

  const schottky = one("schottkyDiode");
  assert.equal(schottky.kind, "diode");
  assert.ok(schottky.maxCurrent > 0);

  const tvs = one("tvsDiode");
  assert.equal(tvs.kind, "diode");
  assert.equal(tvs.breakdownVoltage, 12);
  assert.equal(tvs.maxCurrent, null);

  const vccs = one("vccs");
  assert.equal(vccs.kind, "vccs");
  assert.ok(Number.isInteger(vccs.controlP));
  assert.ok(Number.isInteger(vccs.controlN));
  assert.ok(vccs.transconductance > 0);

  for (const type of ["jfetN", "jfetP", "igbtN"]) {
    const instance = component(type, `${type}-instance`);
    const netlist = buildNetlist([instance], []);
    assert.equal(netlist.elements.length, 1);
    const device = netlist.elements[0];
    assert.equal(device.kind, "controlledSwitch");
    assert.ok(Number.isInteger(device.controlA));
    assert.ok(Number.isInteger(device.controlB));
    assert.ok(device.onResistance > 0);
    const pinNodes = Object.fromEntries(getPins(instance).map((pin) => [pin.pinId, netlist.pinNode[pin.key]]));
    if (type === "jfetN") {
      assert.equal(device.controlA, pinNodes.g);
      assert.equal(device.controlB, pinNodes.s);
      assert.equal(device.threshold, -instance.props.pinchOffVoltage);
    } else if (type === "jfetP") {
      assert.equal(device.controlA, pinNodes.s);
      assert.equal(device.controlB, pinNodes.g);
      assert.equal(device.threshold, -instance.props.pinchOffVoltage);
    } else {
      assert.equal(device.controlA, pinNodes.g);
      assert.equal(device.controlB, pinNodes.e);
      assert.equal(device.threshold, instance.props.thresholdVoltage);
    }
  }

  const transformerTypes = [
    "transformer", "transformerCore", "transformerLoops", "transformerArcs",
    "transformerPlain", "transformerVariable", "transformerTap", "transformerThreePhase",
    "transformerTripleCircle", "transformerTapBox", "transformerAirCore",
    "transformerFerrite", "transformerToroidal",
  ];
  for (const type of transformerTypes) {
    const transformer = one(type);
    assert.equal(transformer.kind, "transformer");
    assert.notEqual(transformer.a, transformer.b);
    assert.notEqual(transformer.c, transformer.d);
  }

  const autotransformer = one("autotransformer");
  assert.equal(autotransformer.kind, "transformer");
  assert.equal(autotransformer.b, autotransformer.d);
  assert.equal(autotransformer.pinB, autotransformer.pinD);
  assert.equal(autotransformer.turnsRatio, 0.5);
});

test("Schottky diode uses its low forward drop and current rating", () => {
  const result = solve([
    { id: "supply", label: "V", kind: "voltageSource", a: 1, b: 0, pinA: "supply:p", pinB: "supply:n", voltage: 1 },
    { id: "series", label: "R", kind: "resistor", a: 1, b: 2, pinA: "series:a", pinB: "series:b", resistance: 10 },
    { id: "schottky", label: "Dsch", kind: "diode", a: 2, b: 0, pinA: "schottky:a", pinB: "schottky:k", forwardVoltage: 0.3, onResistance: 0.5, maxCurrent: 2 },
  ], 3);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.converged, true);
  assert.equal(result.switchStates.diodes.schottky, 1);
  near(result.nodeVoltages[2], 1 / 3, 1e-4);
  near(result.readings.schottky.current, 1 / 15, 1e-4);
  assert.equal(result.readings.schottky.overCurrent, false);
});

test("normally-on P-channel JFET cuts off when its gate is positive to source", () => {
  const runP = (gateVoltage) => solve([
    { id: "gate", label: "Vg", kind: "voltageSource", a: 1, b: 0, pinA: "gate:p", pinB: "gate:n", voltage: gateVoltage },
    { id: "supply", label: "Vd", kind: "voltageSource", a: 2, b: 0, pinA: "supply:p", pinB: "supply:n", voltage: 10 },
    { id: "load", label: "R", kind: "resistor", a: 2, b: 3, pinA: "load:a", pinB: "load:b", resistance: 100 },
    { id: "jfetP", label: "Jp", kind: "controlledSwitch", a: 3, b: 0, pinA: "jfetP:d", pinB: "jfetP:s", controlA: 0, controlB: 1, threshold: -2, onResistance: 10 },
  ], 4);
  const on = runP(0);
  assert.equal(on.ok, true);
  if (!on.ok) return;
  assert.equal(on.converged, true);
  assert.equal(on.switchStates.controlled.jfetP, true);
  near(on.readings.jfetP.current, 10 / 110, 1e-4);

  const off = runP(3);
  assert.equal(off.ok, true);
  if (!off.ok) return;
  assert.equal(off.converged, true);
  assert.equal(Boolean(off.switchStates.controlled.jfetP), false);
  near(off.readings.jfetP.current, 0, 1e-7);
});

test("SPST variant toggle updates the selected component by its component ID", () => {
  circuitActions.addComponent("switchPushButton", { x: 0, y: 0 });
  const added = getCircuitState().components.at(-1);
  assert.ok(added);
  const initial = added.props.closed;

  circuitActions.toggleSwitch(added.id);
  const toggled = getCircuitState().components.find((item) => item.id === added.id);
  assert.equal(toggled.props.closed, !initial);

  circuitActions.toggleSwitch(added.id);
  const restored = getCircuitState().components.find((item) => item.id === added.id);
  assert.equal(restored.props.closed, initial);
});

test("transformer turns settings stay in sync with the turns ratio", () => {
  circuitActions.addComponent("transformer", { x: 0, y: 0 });
  const added = getCircuitState().components.at(-1);
  assert.ok(added);
  assert.equal(added.props.primaryTurns, 100);
  assert.equal(added.props.secondaryTurns, 50);
  assert.equal(added.props.turnsRatio, 0.5);

  circuitActions.updateProps(added.id, { secondaryTurns: 25 });
  let current = getCircuitState().components.find((item) => item.id === added.id);
  assert.equal(current.props.turnsRatio, 0.25);

  circuitActions.updateProps(added.id, { primaryTurns: 200 });
  current = getCircuitState().components.find((item) => item.id === added.id);
  assert.equal(current.props.turnsRatio, 0.125);

  circuitActions.updateProps(added.id, { turnsRatio: 2 });
  current = getCircuitState().components.find((item) => item.id === added.id);
  assert.equal(current.props.secondaryTurns, 400);
});

test("capacitor flags overVoltage only when its voltage exceeds the rating", () => {
  const run = (rating) =>
    solve([
      { id: "src", label: "V", kind: "voltageSource", a: 1, b: 0, pinA: "src:p", pinB: "src:n", voltage: 50 },
      { id: "cap", label: "C", kind: "capacitor", a: 1, b: 0, pinA: "cap:+", pinB: "cap:-", capacitance: 1e-3, initialVoltage: 0, voltageRating: rating },
    ], 2);
  const exceeded = run(25);
  assert.equal(exceeded.ok, true);
  if (!exceeded.ok) return;
  assert.equal(exceeded.readings.cap.overVoltage, true);

  const within = run(63);
  assert.equal(within.ok, true);
  if (!within.ok) return;
  assert.equal(within.readings.cap.overVoltage, undefined);
});

test("capacitance is shown in µF and voltage rating is configurable on every capacitor", () => {
  const capacitorTypes = Object.keys(CATALOG).filter((type) => CATALOG[type].category === "Kapasitor");
  assert.ok(capacitorTypes.length >= 17);
  for (const type of capacitorTypes) {
    const field = CATALOG[type].fields.find((item) => item.key === "capacitance");
    assert.ok(field, `${type} must expose capacitance`);
    assert.equal(field.unit, "µF", `${type} capacitance unit`);
    assert.equal(field.unitFactor, 1e-6, `${type} capacitance unitFactor`);
    const rating = CATALOG[type].fields.find((item) => item.key === "voltageRating");
    assert.ok(rating, `${type} must expose voltageRating`);
    assert.equal(rating.unit, "V", `${type} voltageRating unit`);
    assert.ok(CATALOG[type].defaultProps.voltageRating > 0, `${type} default voltageRating`);
  }
  assert.equal(CATALOG.capacitor.defaultProps.capacitance, 1e-3);
});

test("LM317 output follows Vout = 1.25 x (1 + R2/R1) with R1 from OUT to ADJ and R2 from ADJ to ground", () => {
  const { buildNetlist } = require("../.test-dist/core/netlistBuilder.js");
  const build = (position) => {
    const components = [
      createComponent("voltageSource", "V1", "V1", { x: 0, y: 0 }, 0, { voltage: 15 }),
      createComponent("voltageRegulatorAdjustable", "U1", "U1", { x: 0, y: 0 }, 0, {}),
      createComponent("resistor", "R1", "R1", { x: 0, y: 0 }, 0, { resistance: 330 }),
      createComponent("potentiometer", "POT", "POT", { x: 0, y: 0 }, 0, { totalResistance: 10000, position }),
      createComponent("ground", "GND1", "GND1", { x: 0, y: 0 }, 0),
    ];
    const ref = (componentId, pinId) => ({ componentId, pinId });
    const wires = [
      { id: "w1", from: ref("V1", "a"), to: ref("U1", "in"), bend: "hv" },
      { id: "w2", from: ref("V1", "b"), to: ref("GND1", "g"), bend: "hv" },
      { id: "w3", from: ref("U1", "out"), to: ref("R1", "a"), bend: "hv" },
      { id: "w4", from: ref("R1", "b"), to: ref("U1", "adj"), bend: "hv" },
      { id: "w5", from: ref("U1", "adj"), to: ref("POT", "a"), bend: "hv" },
      { id: "w6", from: ref("POT", "w"), to: ref("GND1", "g"), bend: "hv" },
      { id: "w7", from: ref("POT", "b"), to: ref("GND1", "g"), bend: "hv" },
    ];
    return buildNetlist(components, wires);
  };
  const run = (position) => {
    const netlist = build(position);
    const result = solveStep(netlist, { capacitorVoltage: {}, inductorCurrent: {}, flipFlopState: {} }, { diodes: {}, controlled: {}, fuses: {} }, 1e-3, 0);
    assert.equal(result.ok, true);
    if (!result.ok) return null;
    return result;
  };
  // Pot 20% = 2 kΩ dari ADJ ke ground: Vout = 1.25 × (1 + 2000/330) ≈ 8.819 V.
  const result = run(20);
  if (!result) return;
  const out = result.nodeVoltages[netlistNode(result, "U1", "out", build(20))];
  near(out, 1.25 * (1 + 2000 / 330), 1e-3);
  // Pot 0% = ADJ langsung ke ground: Vout = 1.25 V (tegangan referensi).
  const minimum = run(0);
  if (!minimum) return;
  near(minimum.nodeVoltages[netlistNode(minimum, "U1", "out", build(0))], 1.25, 1e-3);
});

test("wire waypoints route through grid points with orthogonal segments", () => {
  const { getRoutePath } = require("../.test-dist/canvas/wireRenderer.js");
  const path = getRoutePath([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 40 }], "hv");
  // Ruas pertama horizontal, lalu titik (40,0) → (40,40) vertikal; tanpa tikungan tambahan.
  assert.deepEqual(path, [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 40 }]);
  // Ruas diagonal dibuat siku-siku dengan urutan `bend`.
  const elbow = getRoutePath([{ x: 0, y: 0 }, { x: 40, y: 40 }], "vh");
  assert.deepEqual(elbow, [{ x: 0, y: 0 }, { x: 0, y: 40 }, { x: 40, y: 40 }]);
  // Titik perantara disimpan di kabel; kabel tanpa titik tetap tanpa field points.
  circuitActions.addComponent("resistor", { x: 0, y: 0 });
  circuitActions.addComponent("resistor", { x: 200, y: 0 });
  const [first, second] = getCircuitState().components.slice(-2);
  circuitActions.addWire({ componentId: first.id, pinId: "a" }, { componentId: second.id, pinId: "b" }, "hv", [{ x: 100, y: 0 }]);
  const wire = getCircuitState().wires.at(-1);
  assert.deepEqual(wire.points, [{ x: 100, y: 0 }]);
  circuitActions.addWire({ componentId: first.id, pinId: "b" }, { componentId: second.id, pinId: "a" }, "hv");
  assert.equal(getCircuitState().wires.at(-1).points, undefined);
});

test("SimulationEngine reset restores a fuse after the overcurrent condition is removed", () => {
  const engine = new SimulationEngine();
  const source = createComponent("voltageSource", "source", "V1", { x: 0, y: 0 }, 90, { voltage: 10 });
  const fuse = createComponent("fuse", "fuse", "F1", { x: 80, y: 0 }, 0, { rating: 0.5, resistance: 0.1 });
  const wires = [
    { id: "w1", from: { componentId: "source", pinId: "a" }, to: { componentId: "fuse", pinId: "a" }, bend: "hv" },
    { id: "w2", from: { componentId: "fuse", pinId: "b" }, to: { componentId: "source", pinId: "b" }, bend: "hv" },
  ];

  engine.setCircuit([source, fuse], wires);
  assert.equal(engine.getState().readings.fuse.blown, true);

  const safeSource = { ...source, props: { ...source.props, voltage: 0.01 } };
  engine.setCircuit([safeSource, fuse], wires);
  assert.equal(engine.getState().readings.fuse.blown, true);

  engine.reset();
  assert.equal(engine.getState().readings.fuse.blown, false);
});

test("all catalog entries have unique category and pin registrations", () => {
  const catalogTypes = Object.keys(CATALOG).sort();
  const pinTypes = Object.keys(PIN_DEFINITIONS).sort();
  const categoryTypes = COMPONENT_CATEGORIES.flatMap((group) => group.types);
  const uniqueCategoryTypes = [...new Set(categoryTypes)].sort();

  assert.equal(catalogTypes.length, 323);
  assert.deepEqual(pinTypes, catalogTypes);
  assert.equal(categoryTypes.length, uniqueCategoryTypes.length);
  assert.deepEqual(uniqueCategoryTypes, catalogTypes);

  for (const type of catalogTypes) {
    const group = COMPONENT_CATEGORIES.find((item) => item.types.includes(type));
    assert.ok(group, `${type} has no category`);
    assert.equal(CATALOG[type].category, group.name);
    assert.deepEqual(CATALOG[type].pins, PIN_DEFINITIONS[type]);
    assert.ok(CATALOG[type].defaultProps);
  }
});

import { getPins, pinKey } from "../components-catalog";
import { GROUND_FAMILY } from "../components-catalog/ground";
import { FLIPFLOP_KIND_BY_TYPE, GATE_KIND_BY_TYPE } from "../components-catalog/logic";
import {
  CAPACITOR_VARIANT_TYPES,
  INDUCTOR_FAMILY_TYPES,
  POTENTIOMETER_VARIANT_TYPES,
  RESISTOR_FAMILY_TYPES,
  RL_VARIANT_TYPES,
  TAP_CHAIN_TYPES,
  THERMISTOR_VARIANT_TYPES,
  TRANSFORMER_VARIANT_TYPES,
  AUTOTRANSFORMER_TYPES,
  VARIABLE_CAPACITOR_VARIANT_TYPES,
} from "../components-catalog/variants-passive";
import {
  DPDT_VARIANT_TYPES,
  ROTARY_VARIANT_TYPES,
  SPDT_VARIANT_TYPES,
  SWITCH_VARIANT_TYPES,
} from "../components-catalog/variants-switch";
import {
  BIDIRECTIONAL_DIODE_TYPES,
  BIDIRECTIONAL_ZENER_TYPES,
  BJT_N_VARIANT_TYPES,
  BJT_P_VARIANT_TYPES,
  DIODE_VARIANT_TYPES,
  DUAL_TRIODE_TYPES,
  LDR_VARIANT_TYPES,
  MOSFET_N_VARIANT_TYPES,
  MOSFET_P_VARIANT_TYPES,
  MULTIGRID_TUBE_TYPES,
  PHOTODIODE_VARIANT_TYPES,
  PHOTOTRANSISTOR_TYPES,
  PHOTOTUBE_TYPES,
  SEVSEG_TYPES,
  TUBE_DIODE_TYPES,
  ZENER_VARIANT_TYPES,
} from "../components-catalog/variants-semiconductor";
import {
  AC_SOURCE_VARIANT_TYPES,
  AMMETER_VARIANT_TYPES,
  ANTENNA_TYPES,
  BATTERY_VARIANT_TYPES,
  CONNECTOR_SHORT_TYPES,
  CONNECTOR_SWITCH_TYPES,
  CRYSTAL_VARIANT_TYPES,
  CURRENT_SOURCE_VARIANT_TYPES,
  FUSE_VARIANT_TYPES,
  GROUND_VARIANT_TYPES,
  IMPEDANCE_LOAD_TYPES,
  LAMP_VARIANT_TYPES,
  LED_DOME_TYPES,
  LDR_SOURCE_VARIANT_TYPES,
  LOAD_BOX_TYPES,
  OPAMP_VARIANT_TYPES,
  PHOTODIODE_CIRCLE_TYPES,
  SOCKET_TYPES,
  SPEAKER_VARIANT_TYPES,
  TERMINAL_T_TYPES,
  THERMISTOR_CIRCLE_TYPES,
  VOLTAGE_SOURCE_VARIANT_TYPES,
  VOLTMETER_VARIANT_TYPES,
  VOLTAGE_REGULATOR_TYPES,
} from "../components-catalog/variants-source";
import type {
  CircuitComponent,
  CircuitNode,
  Netlist,
  NetlistElement,
  Pin,
  Wire,
} from "../types";
import { UnionFind } from "./unionFind";

type PinNode = (pin: Pin) => number;

function clampResistance(r: number): number {
  return Math.min(1e12, Math.max(1e-3, r));
}

/**
 * Mengubah satu komponen kanvas menjadi satu atau lebih elemen jala.
 * Komponen multi-terminal (potensiometer, transistor, gerbang logika,
 * transformator, relai) diuraikan menjadi elemen dua terminal/helper.
 */
function toElements(component: CircuitComponent, pins: Pin[], nodeOf: PinNode): NetlistElement[] {
  const label = component.label;
  const two = (suffix: string, pinA: Pin, pinB: Pin, extra: Record<string, unknown>) => ({
    id: suffix ? `${component.id}-${suffix}` : component.id,
    label,
    a: nodeOf(pinA),
    b: nodeOf(pinB),
    pinA: pinA.key,
    pinB: pinB.key,
    ...extra,
  }) as NetlistElement;

  const byId = (id: string) => pins.find((p) => p.pinId === id)!;

  // Keluarga varian pasif dari pustaka komponen elektro (model sama dengan tipe
  // dasarnya; props diambil dengan bentuk yang sesuai keluarga).
  if (GROUND_FAMILY.has(component.type)) return [];
  if (RESISTOR_FAMILY_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: (component.props as { resistance: number }).resistance })];
  }
  if (POTENTIOMETER_VARIANT_TYPES.has(component.type)) {
    const { totalResistance, position } = component.props as { totalResistance: number; position: number };
    const fraction = Math.min(1, Math.max(0, position / 100));
    return [
      two("aw", byId("a"), byId("w"), { kind: "resistor", resistance: clampResistance(totalResistance * fraction) }),
      two("wb", byId("w"), byId("b"), { kind: "resistor", resistance: clampResistance(totalResistance * (1 - fraction)) }),
    ];
  }
  if (TAP_CHAIN_TYPES.has(component.type)) {
    const seg = clampResistance((component.props as { totalResistance: number }).totalResistance / 3);
    return [
      two("at1", byId("a"), byId("t1"), { kind: "resistor", resistance: seg }),
      two("t1t2", byId("t1"), byId("t2"), { kind: "resistor", resistance: seg }),
      two("t2b", byId("t2"), byId("b"), { kind: "resistor", resistance: seg }),
    ];
  }
  if (THERMISTOR_VARIANT_TYPES.has(component.type)) {
    const { resistanceAt25, temperature, beta } = component.props as { resistanceAt25: number; temperature: number; beta: number };
    const kelvin = temperature + 273.15;
    const resistance = resistanceAt25 * Math.exp(beta * (1 / kelvin - 1 / 298.15));
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
  }
  if (CAPACITOR_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { capacitance: number; initialVoltage: number; voltageRating?: number };
    return [two("", pins[0], pins[1], { kind: "capacitor", capacitance: p.capacitance, initialVoltage: p.initialVoltage, voltageRating: p.voltageRating ?? null })];
  }
  if (VARIABLE_CAPACITOR_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { capacitance: number; voltageRating?: number };
    return [two("", pins[0], pins[1], { kind: "capacitor", capacitance: p.capacitance, initialVoltage: 0, voltageRating: p.voltageRating ?? null })];
  }
  if (INDUCTOR_FAMILY_TYPES.has(component.type)) {
    const p = component.props as { inductance: number };
    return [two("", pins[0], pins[1], { kind: "inductor", inductance: p.inductance })];
  }
  if (RL_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { resistance: number; inductance: number };
    return [two("", pins[0], pins[1], { kind: "rlLoad", resistance: p.resistance, inductance: p.inductance })];
  }
  if (AUTOTRANSFORMER_TYPES.has(component.type)) {
    const p1 = byId("p1");
    const common = byId("common");
    const tap = byId("tap");
    return [{
      id: component.id,
      label,
      kind: "transformer",
      a: nodeOf(p1),
      b: nodeOf(common),
      c: nodeOf(tap),
      d: nodeOf(common),
      pinA: p1.key,
      pinB: common.key,
      pinC: tap.key,
      pinD: common.key,
      turnsRatio: (component.props as { turnsRatio: number }).turnsRatio,
      primaryResistance: (component.props as { primaryResistance?: number }).primaryResistance ?? 0,
      secondaryResistance: (component.props as { secondaryResistance?: number }).secondaryResistance ?? 0,
    } as NetlistElement];
  }
  if (TRANSFORMER_VARIANT_TYPES.has(component.type)) {
    const p1 = byId("p1");
    const p2 = byId("p2");
    const s1 = byId("s1");
    const s2 = byId("s2");
    return [
      {
        id: component.id,
        label,
        kind: "transformer",
        a: nodeOf(p1),
        b: nodeOf(p2),
        c: nodeOf(s1),
        d: nodeOf(s2),
        pinA: p1.key,
        pinB: p2.key,
        pinC: s1.key,
        pinD: s2.key,
        turnsRatio: (component.props as { turnsRatio: number }).turnsRatio,
        primaryResistance: (component.props as { primaryResistance?: number }).primaryResistance ?? 0,
        secondaryResistance: (component.props as { secondaryResistance?: number }).secondaryResistance ?? 0,
      } as NetlistElement,
    ];
  }
  if (SWITCH_VARIANT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "switch", closed: (component.props as { closed: boolean }).closed })];
  }
  if (SPDT_VARIANT_TYPES.has(component.type)) {
    const toNo = (component.props as { position: string }).position === "NO";
    return [
      two("no", byId("com"), byId("no"), { kind: "switch", closed: toNo }),
      two("nc", byId("com"), byId("nc"), { kind: "switch", closed: !toNo }),
    ];
  }
  if (DPDT_VARIANT_TYPES.has(component.type)) {
    const toNo = (component.props as { position: string }).position === "NO";
    return [
      two("no1", byId("com1"), byId("no1"), { kind: "switch", closed: toNo }),
      two("nc1", byId("com1"), byId("nc1"), { kind: "switch", closed: !toNo }),
      two("no2", byId("com2"), byId("no2"), { kind: "switch", closed: toNo }),
      two("nc2", byId("com2"), byId("nc2"), { kind: "switch", closed: !toNo }),
    ];
  }
  if (ROTARY_VARIANT_TYPES.has(component.type)) {
    const pos = (component.props as { position: string }).position;
    return pins
      .filter((pin) => pin.pinId !== "com")
      .map((pin) => two(`throw-${pin.pinId}`, byId("com"), pin, { kind: "switch", closed: pos === pin.pinId }));
  }
  if (DIODE_VARIANT_TYPES.has(component.type) || TUBE_DIODE_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; maxCurrent: number };
    return [two("", pins[0], pins[1], { kind: "diode", ...p })];
  }
  if (BIDIRECTIONAL_DIODE_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; maxCurrent: number };
    return [
      two("", pins[0], pins[1], { kind: "diode", ...p }),
      two("rev", pins[1], pins[0], { kind: "diode", ...p }),
    ];
  }
  if (ZENER_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; breakdownVoltage: number };
    return [two("", pins[0], pins[1], { kind: "diode", ...p, maxCurrent: null })];
  }
  if (BIDIRECTIONAL_ZENER_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; breakdownVoltage: number };
    return [
      two("", pins[0], pins[1], { kind: "diode", ...p, maxCurrent: null }),
      two("rev", pins[1], pins[0], { kind: "diode", ...p, maxCurrent: null }),
    ];
  }
  if (BJT_N_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    return [two("ce", byId("c"), byId("e"), { kind: "controlledSwitch", controlA: nodeOf(byId("b")), controlB: nodeOf(byId("e")), threshold: p.thresholdVoltage, onResistance: p.onResistance })];
  }
  if (BJT_P_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    return [two("ce", byId("c"), byId("e"), { kind: "controlledSwitch", controlA: nodeOf(byId("e")), controlB: nodeOf(byId("b")), threshold: p.thresholdVoltage, onResistance: p.onResistance })];
  }
  if (MOSFET_N_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    return [two("ds", byId("d"), byId("s"), { kind: "controlledSwitch", controlA: nodeOf(byId("g")), controlB: nodeOf(byId("s")), threshold: p.thresholdVoltage, onResistance: p.onResistance })];
  }
  if (MOSFET_P_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    return [two("ds", byId("d"), byId("s"), { kind: "controlledSwitch", controlA: nodeOf(byId("s")), controlB: nodeOf(byId("g")), threshold: p.thresholdVoltage, onResistance: p.onResistance })];
  }
  if (PHOTODIODE_VARIANT_TYPES.has(component.type) || PHOTOTUBE_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; shortCircuitCurrent: number; lightLevel: number };
    return [two("", pins[0], pins[1], { kind: "photodiode", forwardVoltage: p.forwardVoltage, onResistance: p.onResistance, photoCurrent: (p.shortCircuitCurrent * p.lightLevel) / 100 })];
  }
  if (LDR_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { darkResistance: number; illuminatedResistance: number; lightLevel: number };
    const t = Math.min(1, Math.max(0, p.lightLevel / 100));
    const resistance = Math.exp(Math.log(p.darkResistance) * (1 - t) + Math.log(p.illuminatedResistance) * t);
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
  }
  if (PHOTOTRANSISTOR_TYPES.has(component.type)) {
    const p = component.props as { lightLevel: number; onResistance: number; offResistance: number };
    const t = Math.min(1, Math.max(0, p.lightLevel / 100));
    const resistance = Math.exp(Math.log(p.offResistance) * (1 - t) + Math.log(p.onResistance) * t);
    return [two("", byId("c"), byId("e"), { kind: "resistor", resistance: clampResistance(resistance) })];
  }
  if (DUAL_TRIODE_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    const cathode = byId("cathode");
    return [
      two("", byId("p1"), cathode, { kind: "controlledSwitch", controlA: nodeOf(byId("g1")), controlB: nodeOf(cathode), threshold: p.thresholdVoltage, onResistance: p.onResistance }),
      two("2", byId("p2"), cathode, { kind: "controlledSwitch", controlA: nodeOf(byId("g2")), controlB: nodeOf(cathode), threshold: p.thresholdVoltage, onResistance: p.onResistance }),
    ];
  }
  if (MULTIGRID_TUBE_TYPES.has(component.type)) {
    const p = component.props as { thresholdVoltage: number; onResistance: number };
    const cathode = byId("cathode");
    const elements: NetlistElement[] = [
      two("", byId("plate"), cathode, { kind: "controlledSwitch", controlA: nodeOf(byId("g1")), controlB: nodeOf(cathode), threshold: p.thresholdVoltage, onResistance: p.onResistance }),
    ];
    for (const pin of pins) {
      if (pin.pinId.startsWith("g") && pin.pinId !== "g1") {
        elements.push(two(`r${pin.pinId}`, pin, cathode, { kind: "resistor", resistance: 1e6 }));
      }
    }
    return elements;
  }
  if (SEVSEG_TYPES.has(component.type)) {
    const resistance = (component.props as { segmentResistance: number }).segmentResistance;
    const common = byId("com");
    return pins
      .filter((pin) => pin.pinId !== "com")
      .map((pin, i) => two(i === 0 ? "" : `seg-${pin.pinId}`, common, pin, { kind: "resistor", resistance }));
  }
  if (VOLTAGE_SOURCE_VARIANT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "voltageSource", voltage: (component.props as { voltage: number }).voltage })];
  }
  if (CURRENT_SOURCE_VARIANT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "currentSource", current: (component.props as { current: number }).current })];
  }
  if (AC_SOURCE_VARIANT_TYPES.has(component.type) || ANTENNA_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "acVoltageSource", ...(component.props as object) })];
  }
  if (BATTERY_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { voltage: number; internalResistance: number };
    return [two("", pins[0], pins[1], { kind: "voltageSource", voltage: p.voltage, internalResistance: p.internalResistance })];
  }
  if (AMMETER_VARIANT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: (component.props as { resistance: number }).resistance })];
  }
  if (VOLTMETER_VARIANT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: (component.props as { internalResistance: number }).internalResistance })];
  }
  if (THERMISTOR_CIRCLE_TYPES.has(component.type)) {
    const p = component.props as { resistanceAt25: number; temperature: number; beta: number };
    const kelvin = p.temperature + 273.15;
    const resistance = p.resistanceAt25 * Math.exp(p.beta * (1 / kelvin - 1 / 298.15));
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
  }
  if (OPAMP_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { gain: number; saturationVoltage: number };
    return [two("", byId("out"), byId("ref"), { kind: "vcvs", controlP: nodeOf(byId("inp")), controlN: nodeOf(byId("inn")), gain: p.gain, saturationVoltage: p.saturationVoltage })];
  }
  if (CRYSTAL_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { frequency: number; capacitance: number; resistance: number };
    const inductance = 1 / ((2 * Math.PI * p.frequency) ** 2 * p.capacitance);
    return [two("", pins[0], pins[1], { kind: "crystal", resistance: p.resistance, inductance, capacitance: p.capacitance })];
  }
  if (FUSE_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { resistance: number; rating: number };
    return [two("", pins[0], pins[1], { kind: "fuse", resistance: p.resistance, rating: p.rating })];
  }
  if (LAMP_VARIANT_TYPES.has(component.type) || LOAD_BOX_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: (component.props as { resistance: number }).resistance })];
  }
  if (SPEAKER_VARIANT_TYPES.has(component.type) || IMPEDANCE_LOAD_TYPES.has(component.type)) {
    const p = component.props as { resistance: number; inductance: number };
    return [two("", pins[0], pins[1], { kind: "rlLoad", resistance: p.resistance, inductance: p.inductance })];
  }
  if (LED_DOME_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; maxCurrent: number };
    return [two("", pins[0], pins[1], { kind: "diode", ...p })];
  }
  if (PHOTODIODE_CIRCLE_TYPES.has(component.type)) {
    const p = component.props as { forwardVoltage: number; onResistance: number; shortCircuitCurrent: number; lightLevel: number };
    return [two("", pins[0], pins[1], { kind: "photodiode", forwardVoltage: p.forwardVoltage, onResistance: p.onResistance, photoCurrent: (p.shortCircuitCurrent * p.lightLevel) / 100 })];
  }
  if (LDR_SOURCE_VARIANT_TYPES.has(component.type)) {
    const p = component.props as { darkResistance: number; illuminatedResistance: number; lightLevel: number };
    const t = Math.min(1, Math.max(0, p.lightLevel / 100));
    const resistance = Math.exp(Math.log(p.darkResistance) * (1 - t) + Math.log(p.illuminatedResistance) * t);
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
  }
  if (VOLTAGE_REGULATOR_TYPES.has(component.type)) {
    const p = component.props as { outputVoltage: number };
    const negative = component.type === "voltageRegulatorNegative";
    const refPin = component.type === "voltageRegulatorAdjustable" ? byId("adj") : byId("gnd");
    return [two("", byId("out"), refPin, {
      kind: "vcvs",
      controlP: negative ? nodeOf(refPin) : nodeOf(byId("in")),
      controlN: negative ? nodeOf(byId("in")) : nodeOf(refPin),
      gain: negative ? -1 : 1,
      saturationVoltage: Math.abs(p.outputVoltage),
    })];
  }
  if (GROUND_VARIANT_TYPES.has(component.type)) {
    return [];
  }
  if (CONNECTOR_SHORT_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "resistor", resistance: 0.01 })];
  }
  if (TERMINAL_T_TYPES.has(component.type)) {
    return [
      two("", byId("a"), byId("b"), { kind: "resistor", resistance: 0.01 }),
      two("c", byId("a"), byId("c"), { kind: "resistor", resistance: 0.01 }),
    ];
  }
  if (CONNECTOR_SWITCH_TYPES.has(component.type)) {
    return [two("", pins[0], pins[1], { kind: "switch", closed: (component.props as { closed: boolean }).closed })];
  }
  if (SOCKET_TYPES.has(component.type)) {
    return pins.slice(1).map((pin, i) => two(i === 0 ? "" : `iso-${pin.pinId}`, pins[0], pin, { kind: "resistor", resistance: 1e9 }));
  }

  switch (component.type) {
    case "ground":
      return [];
    case "resistor":
    case "variableResistor":
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: component.props.resistance })];
    case "ammeter":
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: component.props.resistance })];
    case "voltmeter":
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: component.props.internalResistance })];
    case "lamp":
    case "buzzer":
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: component.props.resistance })];
    case "ldr": {
      const { darkResistance, illuminatedResistance, lightLevel } = component.props;
      const t = Math.min(1, Math.max(0, lightLevel / 100));
      const resistance = Math.exp(
        Math.log(darkResistance) * (1 - t) + Math.log(illuminatedResistance) * t,
      );
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
    }
    case "thermistor": {
      const { resistanceAt25, temperature, beta } = component.props;
      const kelvin = temperature + 273.15;
      const resistance = resistanceAt25 * Math.exp(beta * (1 / kelvin - 1 / 298.15));
      return [two("", pins[0], pins[1], { kind: "resistor", resistance: clampResistance(resistance) })];
    }
    case "fuse":
      return [two("", pins[0], pins[1], { kind: "fuse", resistance: component.props.resistance, rating: component.props.rating })];
    case "capacitor":
      return [two("", pins[0], pins[1], { kind: "capacitor", capacitance: component.props.capacitance, initialVoltage: component.props.initialVoltage, voltageRating: component.props.voltageRating ?? null })];
    case "variableCapacitor":
      return [two("", pins[0], pins[1], { kind: "capacitor", capacitance: component.props.capacitance, initialVoltage: 0, voltageRating: component.props.voltageRating ?? null })];
    case "inductor":
    case "variableInductor":
      return [two("", pins[0], pins[1], { kind: "inductor", inductance: component.props.inductance })];
    case "voltageSource":
      return [two("", pins[0], pins[1], { kind: "voltageSource", voltage: component.props.voltage })];
    case "battery":
      return [
        two("", pins[0], pins[1], {
          kind: "voltageSource",
          voltage: component.props.voltage,
          internalResistance: component.props.internalResistance,
        }),
      ];
    case "acVoltageSource":
      return [two("", pins[0], pins[1], { kind: "acVoltageSource", ...component.props })];
    case "dcCurrentSource":
      return [two("", pins[0], pins[1], { kind: "currentSource", current: component.props.current })];
    case "acCurrentSource":
      return [two("", pins[0], pins[1], { kind: "acCurrentSource", ...component.props })];
    case "solarCell":
      return [two("", pins[0], pins[1], { kind: "solarCell", ...component.props })];
    case "led":
      return [two("", pins[0], pins[1], { kind: "diode", ...component.props })];
    case "diode":
      return [two("", pins[0], pins[1], { kind: "diode", ...component.props, maxCurrent: null })];
    case "schottkyDiode":
      return [two("", pins[0], pins[1], { kind: "diode", ...component.props })];
    case "tvsDiode":
      return [two("", pins[0], pins[1], {
        kind: "diode",
        forwardVoltage: component.props.forwardVoltage,
        onResistance: component.props.onResistance,
        maxCurrent: null,
        breakdownVoltage: component.props.breakdownVoltage,
      })];
    case "vccs":
      return [two("", byId("outP"), byId("outN"), {
        kind: "vccs",
        controlP: nodeOf(byId("ctrlP")),
        controlN: nodeOf(byId("ctrlN")),
        transconductance: component.props.transconductance,
      })];
    case "zenerDiode":
      return [
        two("", pins[0], pins[1], {
          kind: "diode",
          forwardVoltage: component.props.forwardVoltage,
          onResistance: component.props.onResistance,
          maxCurrent: null,
          breakdownVoltage: component.props.breakdownVoltage,
        }),
      ];
    case "photodiode":
      return [
        two("", pins[0], pins[1], {
          kind: "photodiode",
          forwardVoltage: component.props.forwardVoltage,
          onResistance: component.props.onResistance,
          photoCurrent: (component.props.shortCircuitCurrent * component.props.lightLevel) / 100,
        }),
      ];
    case "switch":
      return [two("", pins[0], pins[1], { kind: "switch", closed: component.props.closed })];
    case "speaker":
    case "dcMotor":
      return [two("", pins[0], pins[1], { kind: "rlLoad", resistance: component.props.resistance, inductance: component.props.inductance })];
    case "crystal": {
      const { frequency, capacitance, resistance } = component.props;
      const inductance = 1 / ((2 * Math.PI * frequency) ** 2 * capacitance);
      return [two("", pins[0], pins[1], { kind: "crystal", resistance, inductance, capacitance })];
    }
    case "potentiometer": {
      const { totalResistance, position } = component.props;
      const fraction = Math.min(1, Math.max(0, position / 100));
      return [
        two("aw", byId("a"), byId("w"), {
          kind: "resistor",
          resistance: clampResistance(totalResistance * fraction),
        }),
        two("wb", byId("w"), byId("b"), {
          kind: "resistor",
          resistance: clampResistance(totalResistance * (1 - fraction)),
        }),
      ];
    }
    case "spdtSwitch": {
      const toNo = component.props.position === "NO";
      return [
        two("no", byId("com"), byId("no"), { kind: "switch", closed: toNo }),
        two("nc", byId("com"), byId("nc"), { kind: "switch", closed: !toNo }),
      ];
    }
    case "relay": {
      const a1 = byId("a1");
      const a2 = byId("a2");
      return [
        two("coil", a1, a2, { kind: "resistor", resistance: component.props.coilResistance }),
        two("contact", byId("com"), byId("no"), {
          kind: "controlledSwitch",
          controlA: nodeOf(a1),
          controlB: nodeOf(a2),
          threshold: component.props.operateVoltage,
          onResistance: component.props.contactResistance,
        }),
      ];
    }
    case "bjtNpn":
      return [
        two("ce", byId("c"), byId("e"), {
          kind: "controlledSwitch",
          controlA: nodeOf(byId("b")),
          controlB: nodeOf(byId("e")),
          threshold: component.props.thresholdVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    case "bjtPnp":
      return [
        two("ce", byId("c"), byId("e"), {
          kind: "controlledSwitch",
          controlA: nodeOf(byId("e")),
          controlB: nodeOf(byId("b")),
          threshold: component.props.thresholdVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    case "mosfetN":
      return [
        two("ds", byId("d"), byId("s"), {
          kind: "controlledSwitch",
          controlA: nodeOf(byId("g")),
          controlB: nodeOf(byId("s")),
          threshold: component.props.thresholdVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    case "jfetN":
      return [two("ds", byId("d"), byId("s"), {
        kind: "controlledSwitch",
        controlA: nodeOf(byId("g")),
        controlB: nodeOf(byId("s")),
        threshold: -component.props.pinchOffVoltage,
        onResistance: component.props.onResistance,
      })];
    case "jfetP":
      return [two("ds", byId("d"), byId("s"), {
        kind: "controlledSwitch",
        controlA: nodeOf(byId("s")),
        controlB: nodeOf(byId("g")),
        threshold: -component.props.pinchOffVoltage,
        onResistance: component.props.onResistance,
      })];
    case "igbtN":
      return [two("ce", byId("c"), byId("e"), {
        kind: "controlledSwitch",
        controlA: nodeOf(byId("g")),
        controlB: nodeOf(byId("e")),
        threshold: component.props.thresholdVoltage,
        onResistance: component.props.onResistance,
      })];
    case "mosfetP":
      return [
        two("ds", byId("d"), byId("s"), {
          kind: "controlledSwitch",
          controlA: nodeOf(byId("s")),
          controlB: nodeOf(byId("g")),
          threshold: component.props.thresholdVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    case "opamp":
      return [
        two("", byId("out"), byId("ref"), {
          kind: "vcvs",
          controlP: nodeOf(byId("inp")),
          controlN: nodeOf(byId("inn")),
          gain: component.props.gain,
          saturationVoltage: component.props.saturationVoltage,
        }),
      ];
    case "transformer": {
      const p1 = byId("p1");
      const p2 = byId("p2");
      const s1 = byId("s1");
      const s2 = byId("s2");
      return [
        {
          id: component.id,
          label,
          kind: "transformer",
          a: nodeOf(p1),
          b: nodeOf(p2),
          c: nodeOf(s1),
          d: nodeOf(s2),
          pinA: p1.key,
          pinB: p2.key,
          pinC: s1.key,
          pinD: s2.key,
          turnsRatio: component.props.turnsRatio,
          primaryResistance: component.props.primaryResistance ?? 0,
          secondaryResistance: component.props.secondaryResistance ?? 0,
        } as NetlistElement,
      ];
    }
    case "optocoupler": {
      // Sisi LED: dioda biasa (element id = id komponen agar reading komponen = sisi LED).
      // Sisi transistor: saklar terkendali C-E yang aktif bila tegangan LED mencapai Vf-nya.
      const anode = byId("anode");
      const cathode = byId("cathode");
      return [
        two("", anode, cathode, {
          kind: "diode",
          forwardVoltage: component.props.ledForwardVoltage,
          onResistance: component.props.ledOnResistance,
          maxCurrent: component.props.maxLedCurrent,
        }),
        two("ce", byId("collector"), byId("emitter"), {
          kind: "controlledSwitch",
          controlA: nodeOf(anode),
          controlB: nodeOf(cathode),
          threshold: component.props.ledForwardVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    }
    case "triode":
      return [
        two("", byId("plate"), byId("cathode"), {
          kind: "controlledSwitch",
          controlA: nodeOf(byId("grid")),
          controlB: nodeOf(byId("cathode")),
          threshold: component.props.thresholdVoltage,
          onResistance: component.props.onResistance,
        }),
      ];
    case "dFlipFlop":
    case "jkFlipFlop":
    case "srFlipFlop":
    case "tFlipFlop": {
      const ffKind = FLIPFLOP_KIND_BY_TYPE[component.type];
      const inputs =
        ffKind === "jk"
          ? [nodeOf(byId("j")), nodeOf(byId("k"))]
          : ffKind === "sr"
            ? [nodeOf(byId("s")), nodeOf(byId("r"))]
            : ffKind === "d"
              ? [nodeOf(byId("d"))]
              : [nodeOf(byId("t"))];
      const q = byId("q");
      const qbar = byId("qbar");
      const ref = byId("ref");
      return [
        {
          id: component.id,
          label,
          kind: "flipFlop",
          a: nodeOf(q),
          b: nodeOf(ref),
          c: nodeOf(qbar),
          d: nodeOf(ref),
          pinA: q.key,
          pinB: ref.key,
          pinC: qbar.key,
          pinD: ref.key,
          ffKind,
          inputs,
          clock: ffKind === "sr" ? null : nodeOf(byId("clk")),
          outputVoltage: component.props.outputVoltage,
          threshold: component.props.thresholdVoltage,
        } as NetlistElement,
      ];
    }
    case "andGate":
    case "orGate":
    case "nandGate":
    case "norGate":
    case "xorGate":
    case "xnorGate":
    case "notGate":
    case "bufferGate": {
      const isNot = component.type === "notGate" || component.type === "bufferGate";
      const gateProps = component.props;
      return [
        two("", byId("out"), byId("ref"), {
          kind: "logicSource",
          gate: GATE_KIND_BY_TYPE[component.type],
          inputs: isNot ? [nodeOf(byId("a"))] : [nodeOf(byId("a")), nodeOf(byId("b"))],
          outputVoltage: gateProps.outputVoltage,
          threshold: gateProps.thresholdVoltage,
        }),
      ];
    }
    default:
      return [];
  }
}

/** Mengubah graf kanvas (komponen + kabel) menjadi netlist bernomor node. */
export function buildNetlist(components: CircuitComponent[], wires: Wire[]): Netlist {
  const unionFind = new UnionFind();
  const pinsByComponent = components.map((component) => ({ component, pins: getPins(component) }));
  for (const { pins } of pinsByComponent) pins.forEach((pin) => unionFind.add(pin.key));
  for (const wire of wires) unionFind.union(pinKey(wire.from), pinKey(wire.to));

  const groundPins = pinsByComponent
    .filter(({ component }) => GROUND_FAMILY.has(component.type))
    .map(({ pins }) => pins[0].key);
  for (const key of groundPins) unionFind.union(groundPins[0], key);

  // Tanpa Ground: terminal negatif sumber pertama (atau pin pertama) menjadi referensi.
  const source = pinsByComponent.find(({ component }) =>
    ["voltageSource", "acVoltageSource", "battery"].includes(component.type),
  );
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

  const nodeOf: PinNode = (pin) => pinNode[pin.key];

  const elements: NetlistElement[] = [];
  for (const { component, pins } of pinsByComponent) {
    if (pins.length < 1) continue;
    elements.push(...toElements(component, pins, nodeOf));
  }

  resolveAdjustableRegulators(pinsByComponent.map((entry) => entry.component), elements, pinNode);

  return { nodes, elements, pinNode, hasGround: groundPins.length > 0 };
}

/** Tegangan referensi internal LM317 (V). */
const LM317_VREF = 1.25;

/** Resistansi paralel semua resistor langsung antara dua node (null bila tidak ada). */
function parallelResistance(elements: NetlistElement[], n1: number, n2: number): number | null {
  let conductance = 0;
  let found = false;
  for (const element of elements) {
    if (element.kind !== "resistor" || element.a === element.b) continue;
    if (!((element.a === n1 && element.b === n2) || (element.a === n2 && element.b === n1))) continue;
    conductance += 1 / element.resistance;
    found = true;
  }
  return found && conductance > 0 ? 1 / conductance : null;
}

/**
 * LM317 (adjustable): output dipasang antara OUT dan ground, dengan target
 * Vout = 1,25 × (1 + R2/R1). R1 adalah resistor antara OUT dan ADJ; R2 adalah
 * resistor antara ADJ dan ground (mis. bagian potensiometer). Arus ADJ diabaikan.
 * Tanpa R1, output memakai outputVoltage (1,25 V).
 */
function resolveAdjustableRegulators(components: CircuitComponent[], elements: NetlistElement[], pinNode: Record<string, number>): void {
  for (const component of components) {
    if (component.type !== "voltageRegulatorAdjustable") continue;
    const element = elements.find((e) => e.id === component.id);
    if (!element || element.kind !== "vcvs") continue;
    const outNode = pinNode[`${component.id}:out`];
    const adjNode = pinNode[`${component.id}:adj`];
    const r1 = parallelResistance(elements, outNode, adjNode);
    const r2 = adjNode === 0 ? 0 : parallelResistance(elements, adjNode, 0) ?? 0;
    // Sisi referensi adalah ground (node 0); pin ADJ tidak menarik arus dari regulator.
    element.b = 0;
    element.controlN = 0;
    element.pinB = `${component.id}:ref`;
    if (r1 !== null) element.saturationVoltage = LM317_VREF * (1 + r2 / r1);
  }
}

import type { ComponentCategory, ComponentDefinition, ComponentType, PinDefinition } from "../types";
import { capacitor } from "./capacitor";
import { diode } from "./diode";
import { ground } from "./ground";
import { inductor } from "./inductor";
import { led } from "./led";
import { resistor } from "./resistor";
import { switchComponent } from "./switch";
import { voltageSource } from "./voltageSource";
import {
  acCurrentSource,
  acVoltageSource,
  battery,
  dcCurrentSource,
  solarCell,
} from "./sources";
import {
  ammeter,
  fuse,
  lamp,
  ldr,
  potentiometer,
  thermistor,
  variableResistor,
  voltmeter,
} from "./resistive";
import { crystal, transformer, variableCapacitor, variableInductor } from "./reactive";
import {
  bjtNpn,
  bjtPnp,
  mosfetN,
  mosfetP,
  opamp,
  optocoupler,
  photodiode,
  triode,
  zenerDiode,
} from "./semiconductor";
import { buzzer, dcMotor, relay, spdtSwitch, speaker } from "./electromechanical";
import {
  andGate,
  bufferGate,
  dFlipFlop,
  jkFlipFlop,
  nandGate,
  norGate,
  notGate,
  orGate,
  srFlipFlop,
  tFlipFlop,
  xnorGate,
  xorGate,
} from "./logic";

export type Catalog = { [K in ComponentType]: ComponentDefinition<K> };

export const CATALOG: Catalog = {
  resistor,
  capacitor,
  inductor,
  voltageSource,
  led,
  diode,
  switch: switchComponent,
  ground,
  acVoltageSource,
  battery,
  dcCurrentSource,
  acCurrentSource,
  solarCell,
  variableResistor,
  potentiometer,
  ldr,
  thermistor,
  fuse,
  ammeter,
  voltmeter,
  lamp,
  variableCapacitor,
  variableInductor,
  crystal,
  transformer,
  zenerDiode,
  photodiode,
  bjtNpn,
  bjtPnp,
  mosfetN,
  mosfetP,
  opamp,
  optocoupler,
  triode,
  relay,
  spdtSwitch,
  buzzer,
  speaker,
  dcMotor,
  andGate,
  orGate,
  nandGate,
  norGate,
  xorGate,
  xnorGate,
  notGate,
  bufferGate,
  dFlipFlop,
  jkFlipFlop,
  srFlipFlop,
  tFlipFlop,
};

export const PIN_DEFINITIONS: Record<ComponentType, readonly PinDefinition[]> = {
  resistor: resistor.pins,
  capacitor: capacitor.pins,
  inductor: inductor.pins,
  voltageSource: voltageSource.pins,
  led: led.pins,
  diode: diode.pins,
  switch: switchComponent.pins,
  ground: ground.pins,
  acVoltageSource: acVoltageSource.pins,
  battery: battery.pins,
  dcCurrentSource: dcCurrentSource.pins,
  acCurrentSource: acCurrentSource.pins,
  solarCell: solarCell.pins,
  variableResistor: variableResistor.pins,
  potentiometer: potentiometer.pins,
  ldr: ldr.pins,
  thermistor: thermistor.pins,
  fuse: fuse.pins,
  ammeter: ammeter.pins,
  voltmeter: voltmeter.pins,
  lamp: lamp.pins,
  variableCapacitor: variableCapacitor.pins,
  variableInductor: variableInductor.pins,
  crystal: crystal.pins,
  transformer: transformer.pins,
  zenerDiode: zenerDiode.pins,
  photodiode: photodiode.pins,
  bjtNpn: bjtNpn.pins,
  bjtPnp: bjtPnp.pins,
  mosfetN: mosfetN.pins,
  mosfetP: mosfetP.pins,
  opamp: opamp.pins,
  optocoupler: optocoupler.pins,
  triode: triode.pins,
  relay: relay.pins,
  spdtSwitch: spdtSwitch.pins,
  buzzer: buzzer.pins,
  speaker: speaker.pins,
  dcMotor: dcMotor.pins,
  andGate: andGate.pins,
  orGate: orGate.pins,
  nandGate: nandGate.pins,
  norGate: norGate.pins,
  xorGate: xorGate.pins,
  xnorGate: xnorGate.pins,
  notGate: notGate.pins,
  bufferGate: bufferGate.pins,
  dFlipFlop: dFlipFlop.pins,
  jkFlipFlop: jkFlipFlop.pins,
  srFlipFlop: srFlipFlop.pins,
  tFlipFlop: tFlipFlop.pins,
};

export interface ComponentCategoryGroup {
  name: ComponentCategory;
  types: readonly ComponentType[];
}

/** Urutan kategori dan isi palet komponen. */
export const COMPONENT_CATEGORIES: readonly ComponentCategoryGroup[] = [
  {
    name: "Sumber & Daya",
    types: ["voltageSource", "acVoltageSource", "battery", "dcCurrentSource", "acCurrentSource", "solarCell", "ground"],
  },
  {
    name: "Pasif",
    types: [
      "resistor", "variableResistor", "potentiometer", "capacitor", "variableCapacitor",
      "inductor", "variableInductor", "crystal", "transformer",
    ],
  },
  {
    name: "Aktif & Semikonduktor",
    types: [
      "diode", "zenerDiode", "led", "photodiode", "bjtNpn", "bjtPnp",
      "mosfetN", "mosfetP", "opamp", "optocoupler", "triode",
    ],
  },
  {
    name: "Saklar & Relai",
    types: ["switch", "spdtSwitch", "relay", "fuse"],
  },
  {
    name: "Sensor & Pengukur",
    types: ["ldr", "thermistor", "ammeter", "voltmeter"],
  },
  {
    name: "Beban & Output",
    types: ["lamp", "buzzer", "speaker", "dcMotor"],
  },
  {
    name: "Logika Digital",
    types: [
      "andGate", "orGate", "nandGate", "norGate", "xorGate", "xnorGate",
      "notGate", "bufferGate", "dFlipFlop", "jkFlipFlop", "srFlipFlop", "tFlipFlop",
    ],
  },
];

export const COMPONENT_TYPES: readonly ComponentType[] =
  COMPONENT_CATEGORIES.flatMap((category) => category.types);

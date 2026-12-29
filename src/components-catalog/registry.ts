import type { ComponentDefinition, ComponentType, PinDefinition } from "../types";
import { capacitor } from "./capacitor";
import { diode } from "./diode";
import { ground } from "./ground";
import { inductor } from "./inductor";
import { led } from "./led";
import { resistor } from "./resistor";
import { switchComponent } from "./switch";
import { voltageSource } from "./voltageSource";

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
};

export const COMPONENT_TYPES: readonly ComponentType[] = [
  "voltageSource", "ground", "resistor", "capacitor", "inductor", "switch", "diode", "led",
];

import type { CircuitComponent, Pin, PinRef, Point, Rotation } from "../types";
import { PIN_DEFINITIONS } from "./registry";

export const GRID_SIZE = 20;

export function rotatePoint({ x, y }: Point, rotation: Rotation): Point {
  switch (rotation) {
    case 0:
      return { x, y };
    case 90:
      return { x: -y, y: x };
    case 180:
      return { x: -x, y: -y };
    case 270:
      return { x: y, y: -x };
  }
}

export function pinKey(ref: PinRef): string {
  return `${ref.componentId}:${ref.pinId}`;
}

export function getPins(component: CircuitComponent): Pin[] {
  return PIN_DEFINITIONS[component.type].map((definition) => {
    const offset = rotatePoint(definition.offset, component.rotation);
    const ref = { componentId: component.id, pinId: definition.id };
    return {
      ...ref,
      key: pinKey(ref),
      position: {
        x: component.position.x + offset.x * GRID_SIZE,
        y: component.position.y + offset.y * GRID_SIZE,
      },
    };
  });
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function getBounds(component: CircuitComponent): Bounds {
  const horizontal = component.rotation === 0 || component.rotation === 180;
  const isGround = component.type === "ground";
  const halfW = isGround ? 18 : horizontal ? 34 : 20;
  const halfH = isGround ? 18 : horizontal ? 20 : 34;
  const { x, y } = component.position;
  return { minX: x - halfW, minY: y - halfH, maxX: x + halfW, maxY: y + halfH };
}

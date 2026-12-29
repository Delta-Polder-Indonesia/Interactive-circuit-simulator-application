import type { ComponentOf, ComponentReading, ComponentType, Point, Rotation, SymbolStyle } from "../types";
import { CATALOG } from "./registry";

export { CATALOG, COMPONENT_TYPES, COMPONENT_CATEGORIES } from "./registry";
export type { Catalog, ComponentCategoryGroup } from "./registry";
export { GRID_SIZE, rotatePoint, pinKey, getPins, getBounds } from "./geometry";
export type { Bounds } from "./geometry";

export function drawSymbol<K extends ComponentType>(
  ctx: CanvasRenderingContext2D,
  component: ComponentOf<K>,
  style: SymbolStyle,
  reading: ComponentReading | undefined,
): void {
  CATALOG[component.type].draw(ctx, component.props, style, reading);
}

export function summarize<K extends ComponentType>(component: ComponentOf<K>): string {
  return CATALOG[component.type].summary(component.props);
}

export function createComponent<K extends ComponentType>(
  type: K,
  id: string,
  label: string,
  position: Point,
  rotation: Rotation = CATALOG[type].defaultRotation,
  props: Partial<ComponentOf<K>["props"]> = {},
): ComponentOf<K> {
  return {
    id,
    type,
    label,
    position,
    rotation,
    props: { ...CATALOG[type].defaultProps, ...props },
  } as ComponentOf<K>;
}

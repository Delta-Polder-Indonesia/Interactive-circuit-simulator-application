import type { ComponentDefinition } from "../types";
import { line } from "./symbolUtils";

export const ground: ComponentDefinition<"ground"> = {
  type: "ground",
  name: "Ground",
  category: "Sumber & Daya",
  prefix: "GND",
  description: "Node referensi 0 V",
  pins: [{ id: "g", name: "0V", offset: { x: 0, y: -1 } }],
  defaultProps: {},
  defaultRotation: 0,
  fields: [],
  summary: () => "0 V",
  draw: (ctx, _props, style) => {
    line(ctx, [[0, -20], [0, 0]], style.leadA);
    line(ctx, [[-14, 0], [14, 0]], style.ink);
    line(ctx, [[-9, 6], [9, 6]], style.ink);
    line(ctx, [[-4, 12], [4, 12]], style.ink);
  },
};

/** Semua tipe berwujud ground (termasuk varian pustaka) — dipakai netlistBuilder & engine. */
export const GROUND_FAMILY: ReadonlySet<string> = new Set([
  "ground",
  "groundAnsi", "groundTriangle", "groundChassis", "groundDouble",
  "groundTriple", "groundQuad", "groundMany",
]);

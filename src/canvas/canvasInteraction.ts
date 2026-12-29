import { COMPONENT_TYPES, getBounds, getPins } from "../components-catalog";
import { circuitActions, getCircuitState, simulationActions } from "../state";
import type { CircuitComponent, ComponentType, Pin, Point, Wire, WireBend } from "../types";
import { screenToWorld, snapToGrid, type Size, type Viewport } from "./gridRenderer";
import { getRoutePath } from "./wireRenderer";

export const DRAG_MIME = "application/x-circuit-component";

type Gesture =
  | { kind: "idle" }
  | { kind: "drag"; id: string; grab: Point }
  | { kind: "pan"; last: Point }
  | { kind: "pinch"; distance: number; center: Point };

const MIN_SCALE = 0.35;
const MAX_SCALE = 2.5;

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function allPins(components: CircuitComponent[]): Pin[] {
  return components.flatMap(getPins);
}

export function wirePaths(components: CircuitComponent[], wires: Wire[]): Array<{ wire: Wire; path: Point[] }> {
  const positions = new Map(allPins(components).map((pin) => [pin.key, pin.position]));
  return wires.map((wire) => ({
    wire,
    path: getRoutePath(
      [
        positions.get(`${wire.from.componentId}:${wire.from.pinId}`)!,
        ...(wire.points ?? []),
        positions.get(`${wire.to.componentId}:${wire.to.pinId}`)!,
      ],
      wire.bend,
    ),
  }));
}

/** Kabel yang sedang dirangkai: mulai dari pin, lalu titik perantara di grid, sampai pin tujuan. */
interface WireDraft {
  from: Pin;
  bend: WireBend;
  points: Point[];
}

/** Menyimpan keadaan gestur dan viewport kanvas, serta menerjemahkan input menjadi aksi store. */
export class CanvasInteraction {
  viewport: Viewport = { scale: 1, offsetX: 0, offsetY: 0 };
  /** Posisi pointer dalam koordinat dunia; null bila di luar kanvas. */
  pointer: Point | null = null;
  private gesture: Gesture = { kind: "idle" };
  private touches = new Map<number, Point>();
  private draft: WireDraft | null = null;
  /** True bila tombol ditekan di pin awal dan belum dilepas (seret kabel). */
  private draftDragging = false;

  get wireDraft(): WireDraft | null {
    return this.draft;
  }

  get hoveredPin(): Pin | null {
    if (!this.pointer) return null;
    const radius = Math.max(10, 12 / this.viewport.scale);
    let best: Pin | null = null;
    let bestDistance = radius;
    for (const pin of allPins(getCircuitState().components)) {
      const d = Math.hypot(pin.position.x - this.pointer.x, pin.position.y - this.pointer.y);
      if (d <= bestDistance) {
        best = pin;
        bestDistance = d;
      }
    }
    return best;
  }

  fit(size: Size): void {
    const { components } = getCircuitState();
    if (components.length === 0) {
      this.viewport = { scale: 1, offsetX: size.width / 2, offsetY: size.height / 2 };
      return;
    }
    const bounds = components.map(getBounds);
    const minX = Math.min(...bounds.map((b) => b.minX)) - 30;
    const minY = Math.min(...bounds.map((b) => b.minY)) - 40;
    const maxX = Math.max(...bounds.map((b) => b.maxX)) + 90;
    const maxY = Math.max(...bounds.map((b) => b.maxY)) + 30;
    const scale = Math.max(
      MIN_SCALE,
      Math.min(1.5, size.width / (maxX - minX), size.height / (maxY - minY)),
    );
    this.viewport = {
      scale,
      offsetX: size.width / 2 - ((minX + maxX) / 2) * scale,
      offsetY: size.height / 2 - ((minY + maxY) / 2) * scale,
    };
  }

  pointerDown(screen: Point, pointerId: number): void {
    this.touches.set(pointerId, screen);
    if (this.touches.size === 2) {
      this.gesture = { kind: "pinch", ...this.pinchMetrics() };
      return;
    }
    const world = screenToWorld(screen, this.viewport);
    this.pointer = world;
    const { placing, placingRotation, components, wires } = getCircuitState();

    if (placing) {
      circuitActions.addComponent(placing, snapToGrid(world), placingRotation);
      return;
    }

    // Sedang merangkai kabel: klik pin untuk menyelesaikan, klik kosong untuk menambah titik perantara.
    if (this.draft) {
      const target = this.hoveredPin;
      if (target) {
        if (target.key !== this.draft.from.key) this.finishDraft(target);
      } else {
        this.addDraftPoint(world);
      }
      return;
    }

    const pin = this.hoveredPin;
    if (pin) {
      const owner = components.find((c) => c.id === pin.componentId)!;
      const horizontal =
        Math.abs(pin.position.x - owner.position.x) > Math.abs(pin.position.y - owner.position.y);
      this.draft = { from: pin, bend: horizontal ? "hv" : "vh", points: [] };
      this.draftDragging = true;
      circuitActions.select({ kind: "node", pin: { componentId: pin.componentId, pinId: pin.pinId } });
      return;
    }

    const component = [...components].reverse().find((c) => {
      const b = getBounds(c);
      return world.x >= b.minX && world.x <= b.maxX && world.y >= b.minY && world.y <= b.maxY;
    });
    if (component) {
      circuitActions.select({ kind: "component", id: component.id });
      this.gesture = {
        kind: "drag",
        id: component.id,
        grab: { x: world.x - component.position.x, y: world.y - component.position.y },
      };
      return;
    }

    const tolerance = Math.max(7, 9 / this.viewport.scale);
    const hit = wirePaths(components, wires).find(({ path }) =>
      path.some((p, i) => i > 0 && distanceToSegment(world, path[i - 1], p) <= tolerance),
    );
    if (hit) {
      circuitActions.select({ kind: "wire", id: hit.wire.id });
      return;
    }

    circuitActions.select(null);
    this.gesture = { kind: "pan", last: screen };
  }

  pointerMove(screen: Point, pointerId: number): void {
    if (this.touches.has(pointerId)) this.touches.set(pointerId, screen);
    this.pointer = screenToWorld(screen, this.viewport);
    const gesture = this.gesture;
    if (gesture.kind === "drag") {
      circuitActions.moveComponent(
        gesture.id,
        snapToGrid({ x: this.pointer.x - gesture.grab.x, y: this.pointer.y - gesture.grab.y }),
      );
    } else if (gesture.kind === "pan") {
      this.viewport.offsetX += screen.x - gesture.last.x;
      this.viewport.offsetY += screen.y - gesture.last.y;
      gesture.last = screen;
    } else if (gesture.kind === "pinch" && this.touches.size === 2) {
      const next = this.pinchMetrics();
      this.viewport.offsetX += next.center.x - gesture.center.x;
      this.viewport.offsetY += next.center.y - gesture.center.y;
      this.zoomAt(next.center, next.distance / gesture.distance);
      this.gesture = { kind: "pinch", ...next };
    }
  }

  pointerUp(screen: Point, pointerId: number): void {
    this.touches.delete(pointerId);
    this.pointer = screenToWorld(screen, this.viewport);
    if (this.draft && this.draftDragging) {
      // Seret dari pin: lepas di pin lain menyelesaikan kabel; lepas di kosong menambah titik.
      this.draftDragging = false;
      const target = this.hoveredPin;
      if (target) {
        if (target.key !== this.draft.from.key) this.finishDraft(target);
      } else {
        this.addDraftPoint(this.pointer);
      }
    }
    this.gesture = { kind: "idle" };
  }

  private addDraftPoint(world: Point): void {
    if (!this.draft) return;
    const point = snapToGrid(world);
    const last = this.draft.points.at(-1);
    if (last && last.x === point.x && last.y === point.y) return;
    this.draft.points.push(point);
  }

  private finishDraft(target: Pin): void {
    if (!this.draft) return;
    const { from, bend, points } = this.draft;
    circuitActions.addWire(
      { componentId: from.componentId, pinId: from.pinId },
      { componentId: target.componentId, pinId: target.pinId },
      bend,
      points,
    );
    this.draft = null;
    this.draftDragging = false;
  }

  pointerLeave(): void {
    if (this.gesture.kind === "idle") this.pointer = null;
  }

  doubleClick(): void {
    const { selection } = getCircuitState();
    if (selection?.kind === "component") circuitActions.toggleSwitch(selection.id);
    else if (selection?.kind === "wire") circuitActions.flipWire(selection.id);
  }

  zoomAt(screen: Point, factor: number): void {
    const before = screenToWorld(screen, this.viewport);
    const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, this.viewport.scale * factor));
    this.viewport = { scale, offsetX: screen.x - before.x * scale, offsetY: screen.y - before.y * scale };
  }

  drop(screen: Point, data: string): void {
    const type = COMPONENT_TYPES.find((t): t is ComponentType => t === data);
    if (type) circuitActions.addComponent(type, snapToGrid(screenToWorld(screen, this.viewport)));
  }

  keyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest("input, select, textarea")) return;
    const key = event.key.toLowerCase();
    if (key === "r" && !event.ctrlKey && !event.metaKey) circuitActions.rotate();
    else if (key === "delete" || key === "backspace") {
      event.preventDefault();
      circuitActions.deleteSelected();
    } else if (key === "escape") {
      this.gesture = { kind: "idle" };
      this.draft = null;
      this.draftDragging = false;
      circuitActions.startPlacing(null);
      circuitActions.select(null);
    } else if (key === " " && !target.closest("button")) {
      event.preventDefault();
      simulationActions.toggle();
    }
  }

  private pinchMetrics(): { distance: number; center: Point } {
    const [a, b] = [...this.touches.values()];
    return {
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }
}

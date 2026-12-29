import type { ComponentDefinition } from "../types";
import { TWO_PIN_HORIZONTAL, leads, line } from "./symbolUtils";

export const switchComponent: ComponentDefinition<"switch"> = {
  type: "switch",
  name: "Saklar",
  category: "Saklar & Relai",
  prefix: "S",
  description: "Membuka atau menutup jalur (klik ganda untuk mengubah)",
  pins: TWO_PIN_HORIZONTAL("A", "B"),
  defaultProps: { closed: false },
  defaultRotation: 0,
  fields: [],
  summary: (p) => (p.closed ? "Tertutup" : "Terbuka"),
  draw: (ctx, props, style) => {
    leads(ctx, style, 16);
    line(ctx, [[-16, 0], props.closed ? [16, 0] : [13, -15]], style.ink);
    for (const [x, color] of [[-16, style.leadA], [16, style.leadB]] as const) {
      ctx.beginPath();
      ctx.arc(x, 0, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = style.paper;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  },
};

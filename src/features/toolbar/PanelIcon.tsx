// Ikon buka/tutup panel: kotak dengan garis pemisah di sisi panel yang dikendalikan.
export type PanelSide = "left" | "right" | "bottom";

const TRANSFORM: Record<PanelSide, string | undefined> = {
  left: undefined,
  right: "scale(-1, 1)",
  bottom: "rotate(-90deg)",
};

export function PanelIcon({ side }: { side: PanelSide }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <g style={{ transform: TRANSFORM[side], transformOrigin: "12px 12px" }} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 21L5 21C3.89543 21 3 20.1046 3 19L3 5C3 3.89543 3.89543 3 5 3L19 3C20.1046 3 21 3.89543 21 5L21 19C21 20.1046 20.1046 21 19 21Z" />
        <path d="M9.5 21V3" />
        <path d="M5.5 10L7.25 12L5.5 14" />
      </g>
    </svg>
  );
}

/** Tombol kecil di samping judul panel untuk menyembunyikan panel. */
export function PanelToggle({ side, label, onClick }: { side: PanelSide; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-6 w-6 shrink-0 items-center justify-center text-zinc-500 hover:text-zinc-900"
    >
      <PanelIcon side={side} />
    </button>
  );
}

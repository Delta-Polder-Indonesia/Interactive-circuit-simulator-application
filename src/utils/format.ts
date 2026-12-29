const PREFIXES: ReadonlyArray<readonly [number, string]> = [
  [1e9, "G"],
  [1e6, "M"],
  [1e3, "k"],
  [1, ""],
  [1e-3, "m"],
  [1e-6, "µ"],
  [1e-9, "n"],
  [1e-12, "p"],
];

export function formatSI(value: number, unit: string): string {
  if (!Number.isFinite(value)) return `-- ${unit}`;
  const abs = Math.abs(value);
  if (abs < 1e-12) return `0 ${unit}`;
  const [factor, prefix] = PREFIXES.find(([f]) => abs >= f * 0.9995) ?? PREFIXES[PREFIXES.length - 1];
  return `${Number((value / factor).toPrecision(3))} ${prefix}${unit}`;
}

/** Menerima "4.7k", "100u", "2,2M", "-5". Mengembalikan null bila tidak valid. */
export function parseSI(text: string): number | null {
  const match = text.trim().replace(",", ".").match(/^(-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)\s*([pnuµmkMG]?)/);
  if (!match) return null;
  const multipliers: Record<string, number> = {
    "": 1, p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, m: 1e-3, k: 1e3, M: 1e6, G: 1e9,
  };
  const rest = text.trim().slice(match[0].length).trim();
  if (rest && !/^(Ω|ohm|F|H|V|A|s)$/i.test(rest)) return null;
  return Number(match[1]) * multipliers[match[2]];
}

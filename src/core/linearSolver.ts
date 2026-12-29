import type { SolverResult } from "../types";

const PIVOT_EPSILON = 1e-14;

/** Eliminasi Gauss dengan partial pivoting (setara dekomposisi LU). Input tidak diubah. */
export function solveLinearSystem(matrix: number[][], rhs: number[]): SolverResult {
  const n = rhs.length;
  const a = matrix.map((row, i) => [...row, rhs[i]]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    if (Math.abs(a[pivot][col]) < PIVOT_EPSILON) {
      return {
        ok: false,
        message: "Matriks singular: sumber tegangan terhubung singkat atau dipasang paralel.",
      };
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / a[col][col];
      if (factor === 0) continue;
      for (let k = col; k <= n; k++) a[row][k] -= factor * a[col][k];
    }
  }

  const solution = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = a[row][n];
    for (let k = row + 1; k < n; k++) sum -= a[row][k] * solution[k];
    solution[row] = sum / a[row][row];
  }
  return { ok: true, solution };
}

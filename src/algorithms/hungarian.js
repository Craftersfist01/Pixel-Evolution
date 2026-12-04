import { SwapAlgorithm } from "./base.js";
import { assignmentCost } from "../core/objective.js";
import { createIdentityMapping } from "../core/mapping.js";

// Optional exact rectangular assignment for bounded working grids.
export class HungarianAssignment extends SwapAlgorithm {
  constructor(options) {
    super(options);
    this.applied = false;
  }
  step() {
    if (this.applied) return;
    this.applied = true;
    const n = this.mapping.length;
    if (n > 1600) {
      for (let i = 0; i < Math.min(n, 2000); i++) this.trySwap(this.randomIndex(), this.randomIndex());
      return;
    }
    const u = new Float64Array(n + 1);
    const v = new Float64Array(n + 1);
    const p = new Uint32Array(n + 1);
    const way = new Uint32Array(n + 1);
    for (let i = 1; i <= n; i++) {
      p[0] = i;
      let j0 = 0;
      const minv = new Float64Array(n + 1);
      minv.fill(Infinity);
      const used = new Uint8Array(n + 1);
      do {
        used[j0] = 1;
        const i0 = p[j0];
        let delta = Infinity, j1 = 0;
        for (let j = 1; j <= n; j++) {
          if (used[j]) continue;
          const cur = assignmentCost(this.source, this.target, i0 - 1, j - 1, this.width, this.height) - u[i0] - v[j];
          if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (let j = 0; j <= n; j++) {
          if (used[j]) { u[p[j]] += delta; v[j] -= delta; }
          else if (j) minv[j] -= delta;
        }
        j0 = j1;
      } while (p[j0] !== 0);
      do {
        const j1 = way[j0];
        p[j0] = p[j1];
        j0 = j1;
      } while (j0);
    }
    const next = createIdentityMapping(n);
    for (let j = 1; j <= n; j++) next[j - 1] = p[j] - 1;
    this.mapping.set(next);
    this.error = assignmentCost(this.source, this.target, 0, 0, this.width, this.height) * 0;
    let total = 0;
    for (let dest = 0; dest < n; dest++) total += assignmentCost(this.source, this.target, this.mapping[dest], dest, this.width, this.height);
    this.error = total / n;
    this.attempts++;
    this.accepted++;
  }
}

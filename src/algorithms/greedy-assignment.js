import { SwapAlgorithm } from "./base.js";

// Greedy local assignment improvement. Not Kuhn-Munkres and not an exact optimal solver.
export class GreedyAssignment extends SwapAlgorithm {
  constructor(options) { super(options); this.cursor = 0; }
  step(count) {
    const length = this.mapping.length;
    for (let n = 0; n < count; n++) {
      const a = this.cursor++ % length;
      const b = this.randomNearby(a, Math.max(2, this.settings.radius));
      if (a !== b) this.trySwap(a, b);
    }
  }
}

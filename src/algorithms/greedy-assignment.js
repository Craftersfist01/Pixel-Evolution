import { SwapAlgorithm } from "./base.js";
import { swapDelta } from "../core/objective.js";
import { swapMapping } from "../core/mapping.js";

// Greedy local assignment improvement. Not Kuhn-Munkres and not an exact optimal solver.
export class GreedyAssignment extends SwapAlgorithm {
  constructor(options) { super(options); this.cursor = 0; }
  step(count) {
    const length = this.mapping.length;
    for (let n = 0; n < count; n++) {
      const a = this.cursor++ % length;
      const b = this.randomNearby(a, Math.max(2, this.settings.radius));
      this.attempts++;
      if (a !== b && swapDelta(this.source, this.target, this.mapping, a, b, this.width, this.height) < 0) {
        swapMapping(this.mapping, a, b); this.accepted++;
      }
    }
  }
}

import { SwapAlgorithm } from "./base.js";
import { swapDelta } from "../core/objective.js";
import { swapMapping } from "../core/mapping.js";

export class RandomSwap extends SwapAlgorithm {
  step(count) {
    for (let n = 0; n < count; n++) {
      const a = this.randomIndex(), b = this.randomIndex();
      this.attempts++;
      if (swapDelta(this.source, this.target, this.mapping, a, b, this.width, this.height) < 0) {
        swapMapping(this.mapping, a, b); this.accepted++;
      }
    }
  }
}

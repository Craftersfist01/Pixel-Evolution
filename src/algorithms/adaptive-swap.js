import { SwapAlgorithm } from "./base.js";
import { swapDelta } from "../core/objective.js";
import { swapMapping } from "../core/mapping.js";

export class AdaptiveSwap extends SwapAlgorithm {
  constructor(options) { super(options); this.radius = options.settings.radius; this.stagnation = 0; }
  step(count) {
    for (let n = 0; n < count; n++) {
      const a = this.randomIndex(), b = this.randomNearby(a, this.radius);
      this.attempts++;
      if (a !== b && swapDelta(this.source, this.target, this.mapping, a, b, this.width, this.height) < 0) {
        swapMapping(this.mapping, a, b); this.accepted++; this.stagnation = 0;
      } else this.stagnation++;
      if (this.stagnation > 5000) {
        this.radius = Math.max(2, this.radius * 0.85);
        this.stagnation = 0;
      }
    }
  }
}

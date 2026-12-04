import { SwapAlgorithm } from "./base.js";

export class AdaptiveSwap extends SwapAlgorithm {
  constructor(options) { super(options); this.radius = options.settings.radius; this.stagnation = 0; }
  step(count) {
    for (let n = 0; n < count; n++) {
      const a = this.randomIndex(), b = this.randomNearby(a, this.radius);
      if (a !== b && this.trySwap(a, b)) this.stagnation = 0;
      else this.stagnation++;
      if (this.stagnation > 5000) {
        this.radius = Math.max(2, this.radius * 0.85);
        this.stagnation = 0;
      }
    }
  }
}

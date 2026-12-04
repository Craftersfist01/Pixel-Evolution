import { SwapAlgorithm } from "./base.js";

export class RandomSwap extends SwapAlgorithm {
  step(count) {
    for (let n = 0; n < count; n++) {
      const a = this.randomIndex(), b = this.randomIndex();
      this.trySwap(a, b);
    }
  }
}

import { SwapAlgorithm } from "./base.js";
import { swapDelta } from "../core/objective.js";
import { swapMapping } from "../core/mapping.js";

// Genetic-style hill-climber: localized candidate swaps, progressively reduced radius.
// This is an independent approximation, not a source-code port of Obamify Genetic.
export class GeneticSwap extends SwapAlgorithm {
  constructor(options) { super(options); this.radius = options.settings.radius; this.generation = 0; }
  step(count) {
    for (let n = 0; n < count; n++) {
      const a = this.randomIndex();
      const b = this.randomNearby(a, this.radius);
      this.attempts++;
      if (a !== b && swapDelta(this.source, this.target, this.mapping, a, b, this.width, this.height) < 0) {
        swapMapping(this.mapping, a, b); this.accepted++;
      }
      if (this.attempts % Math.max(1, this.mapping.length * 8) === 0) {
        this.generation++;
        this.radius = Math.max(2, this.radius * 0.96);
      }
    }
  }
}

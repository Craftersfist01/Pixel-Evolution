import { createIdentityMapping } from "./mapping.js";
import { RandomSwap } from "../algorithms/random-swap.js";
import { AdaptiveSwap } from "../algorithms/adaptive-swap.js";
import { GeneticSwap } from "../algorithms/genetic-swap.js";
import { GreedyAssignment } from "../algorithms/greedy-assignment.js";
import { HungarianAssignment } from "../algorithms/hungarian.js";
import { mappingError } from "./objective.js";

const strategies = { random: RandomSwap, adaptive: AdaptiveSwap, genetic: GeneticSwap, greedy: GreedyAssignment, hungarian: HungarianAssignment };

export class PixelEngine {
  constructor(source, target, width, height, settings = {}) {
    this.source = source; this.target = target; this.width = width; this.height = height;
    this.mapping = createIdentityMapping(width * height);
    this.settings = { radius: 32, ...settings };
    this.algorithmName = settings.algorithm || "adaptive";
    this.algorithm = new strategies[this.algorithmName]({
      source, target, mapping: this.mapping, width, height, settings: this.settings
    });
  }
  step(iterations) { this.algorithm.step(iterations); }
  get stats() {
    return {
      attempts: this.algorithm.attempts,
      accepted: this.algorithm.accepted,
      error: this.algorithm.error
    };
  }
  reset() {
    this.mapping.fill(0);
    for (let i = 0; i < this.mapping.length; i++) this.mapping[i] = i;
    this.algorithm = new strategies[this.algorithmName]({
      source: this.source, target: this.target, mapping: this.mapping,
      width: this.width, height: this.height, settings: this.settings
    });
  }
}

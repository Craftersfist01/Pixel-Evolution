import { mappingError, swapDelta } from "../core/objective.js";
import { swapMapping } from "../core/mapping.js";

export class SwapAlgorithm {
  constructor({ source, target, mapping, width, height, settings, random = Math.random }) {
    this.source = source; this.target = target; this.mapping = mapping;
    this.width = width; this.height = height; this.settings = settings;
    this.random = random; this.attempts = 0; this.accepted = 0;
    this.error = mappingError(source, target, mapping, width, height);
  }
  randomIndex() { return Math.floor(this.random() * this.mapping.length); }
  randomNearby(index, radius) {
    const x = index % this.width, y = Math.floor(index / this.width);
    const angle = this.random() * Math.PI * 2;
    const distance = this.random() * radius;
    const nx = Math.max(0, Math.min(this.width - 1, Math.round(x + Math.cos(angle) * distance)));
    const ny = Math.max(0, Math.min(this.height - 1, Math.round(y + Math.sin(angle) * distance)));
    return ny * this.width + nx;
  }
  trySwap(a, b) {
    if (a === b) return false;
    this.attempts++;
    const delta = swapDelta(this.source, this.target, this.mapping, a, b, this.width, this.height);
    if (delta >= 0) return false;
    swapMapping(this.mapping, a, b);
    this.error += delta / Math.max(1, this.mapping.length);
    this.accepted++;
    return true;
  }
  step() { throw new Error("step() must be implemented"); }
}

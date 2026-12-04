import { PixelEngine } from "./engine.js";

let engine = null;

self.addEventListener("message", event => {
  const message = event.data;
  if (message.type === "init") {
    engine = new PixelEngine(
      new Uint8ClampedArray(message.source),
      new Uint8ClampedArray(message.target),
      message.width,
      message.height,
      message.settings
    );
    self.postMessage({ type: "ready" });
  } else if (message.type === "step") {
    if (!engine) return;
    engine.step(message.iterations);
    const stats = engine.stats;
    self.postMessage({
      type: "update",
      mapping: engine.mapping.slice(),
      attempts: stats.attempts,
      accepted: stats.accepted,
      error: stats.error
    });
  } else if (message.type === "reset") {
    engine?.reset();
    if (engine) self.postMessage({ type: "update", mapping: engine.mapping.slice(), attempts: 0, accepted: 0, error: engine.stats.error });
  }
});

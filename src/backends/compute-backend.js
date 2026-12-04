/**
 * Compute backend selection. Pixel Evolution's current swap engine remains
 * in the browser; Linux is an optional tool/runtime backend, not an assumed
 * faster replacement for WebGPU.
 */
export class BrowserBackend {
  constructor() { this.kind = "browser"; }
  get webgpuSupported() { return Boolean(globalThis.navigator?.gpu); }
  get webcodecsSupported() { return typeof globalThis.VideoEncoder !== "undefined"; }
}

export function createComputeBackends(options = {}) {
  return {
    browser: new BrowserBackend(),
    unkernel: options.unkernel ?? null
  };
}

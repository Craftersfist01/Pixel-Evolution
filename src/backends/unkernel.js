/**
 * Optional Unkernel runtime adapter.
 *
 * The kernel WASM is provided by the npm package. A compatible distro EROFS
 * image must be supplied separately at /assets/linux/alpine.erofs.
 */
export class UnkernelBackend {
  constructor({ distroUrl = "/assets/linux/alpine.erofs", memoryMiB = 1024, log = () => {} } = {}) {
    this.distroUrl = distroUrl;
    this.memoryMiB = memoryMiB;
    this.log = log;
    this.vm = null;
    this.state = "stopped";
    this.listeners = new Set();
  }
  onState(listener) {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }
  setState(state, detail = null) {
    this.state = state;
    for (const listener of this.listeners) listener(state, detail);
  }
  async start() {
    if (this.vm) return this.vm;
    if (typeof Worker === "undefined") throw new Error("Web Worker werden nicht unterstützt.");
    this.setState("loading");
    const response = await fetch(this.distroUrl, { method: "HEAD" });
    if (!response.ok) {
      const error = new Error("Linux-Distro-Image fehlt: " + this.distroUrl + ". Lege ein Unkernel-kompatibles EROFS-Image dort ab.");
      this.setState("error", error);
      throw error;
    }
    const acceptsRanges = response.headers.get("accept-ranges");
    if (acceptsRanges && acceptsRanges.toLowerCase() !== "bytes") {
      const error = new Error("Das Distro-Image unterstützt keine Byte-Range-Anfragen.");
      this.setState("error", error);
      throw error;
    }
    try {
      const { checkSupport, createKernel } = await import("unkernel/web");
      const support = await checkSupport();
      if (!support.ok) {
        throw new Error("Dieser Browser unterstützt Unkernel nicht vollständig: " + support.problems.join("; "));
      }
      this.setState("booting");
      this.vm = await createKernel({
        distro: this.distroUrl,
        worker: true,
        compileInWorker: true,
        memoryMiB: this.memoryMiB,
        memoryFallbackMiB: [768, 512],
        jit: true,
        vsock: true,
        shm: true,
        // No net option: guest networking is disabled, including in offline mode.
        onProgress: progress => this.log({ type: "progress", progress }),
        log: message => this.log({ type: "guest-log", message })
      });
      this.vm.onOutput(bytes => this.log({ type: "console-output", text: new TextDecoder().decode(bytes) }));
      this.vm.exited.then(result => {
        this.vm = null;
        this.setState("stopped", result);
      }).catch(error => {
        this.vm = null;
        this.setState("error", error);
      });
      this.setState("ready", { memoryMiB: this.vm.memoryMiB, distro: this.vm.distro });
      return this.vm;
    } catch (error) {
      this.vm = null;
      this.setState("error", error);
      throw error;
    }
  }
  async run(command, args = [], options = {}) {
    if (!this.vm) throw new Error("Unkernel läuft nicht.");
    return this.vm.exec(command, args, options);
  }
  async stop() {
    if (!this.vm) return;
    const vm = this.vm;
    this.vm = null;
    this.setState("stopping");
    try {
      await vm.stop({ code: 0, reason: "Pixel Evolution shutdown" });
      this.setState("stopped");
    } catch (error) {
      this.setState("error", error);
      throw error;
    }
  }
  async sync() {
    return this.vm ? this.vm.sync({ timeout: 10000 }) : false;
  }
  get available() {
    return Boolean(this.vm);
  }
}

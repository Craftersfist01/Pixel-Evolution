/**
 * Optional Unkernel runtime adapter.
 *
 * The kernel WASM is provided by the npm package. A compatible distro EROFS
 * image must be prepared locally at /assets/linux/alpine.erofs.
 */
export class UnkernelBackend {
  constructor({ distroUrl = "/assets/linux/alpine.erofs", memoryMiB = 1024, log = () => {} } = {}) {
    this.distroUrl = distroUrl;
    this.memoryMiB = memoryMiB;
    this.log = log;
    this.vm = null;
    this.state = "stopped";
    this.listeners = new Set();
    this.startPromise = null;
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
    if (this.startPromise) return this.startPromise;

    this.startPromise = this.#boot();
    try {
      return await this.startPromise;
    } finally {
      this.startPromise = null;
    }
  }

  async #boot() {
    this.setState("loading");
    try {
      if (typeof Worker === "undefined") {
        throw new Error("Dieser Browser unterstützt keine Web Worker.");
      }

      const response = await fetch(this.distroUrl, { method: "HEAD" });
      if (!response.ok) {
        throw new Error(
          "Linux-Distro-Image fehlt. Führe im Projektordner zuerst `npm run setup:linux` aus."
        );
      }
      const rangeProbe = await fetch(this.distroUrl, {
        method: "GET",
        headers: { Range: "bytes=0-0" }
      });
      if (rangeProbe.status !== 206) {
        throw new Error("Der Server unterstützt keine Byte-Range-Anfragen für das Distro-Image.");
      }

      const { checkSupport, createKernel } = await import("unkernel/web");
      const support = await checkSupport();
      if (!support.ok) {
        throw new Error("Dieser Browser unterstützt Unkernel nicht vollständig: " + support.problems.join("; "));
      }

      this.setState("booting");
      const vm = await createKernel({
        distro: this.distroUrl,
        worker: true,
        compileInWorker: true,
        memoryMiB: this.memoryMiB,
        memoryFallbackMiB: [768, 512, 256],
        jit: true,
        vsock: true,
        shm: false,
        cpus: 1,
        // No net option: guest networking is disabled by default.
        onProgress: progress => this.log({ type: "progress", progress }),
        log: message => this.log({ type: "guest-log", message })
      });

      this.vm = vm;
      vm.onOutput(bytes => this.log({
        type: "console-output",
        text: new TextDecoder().decode(bytes)
      }));
      vm.exited.then(result => {
        if (this.vm === vm) this.vm = null;
        this.setState("stopped", result);
      }).catch(error => {
        if (this.vm === vm) this.vm = null;
        this.setState("error", error);
      });

      const result = {
        memoryMiB: vm.memoryMiB,
        distro: vm.distro,
        transport: vm.transport,
        cpus: vm.stats().cpus
      };
      this.setState("ready", result);
      return vm;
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
    if (this.startPromise) {
      try { await this.startPromise; } catch { return; }
    }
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

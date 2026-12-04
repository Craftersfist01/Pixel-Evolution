/**
 * Optional Unkernel runtime adapter.
 *
 * The app remains usable without the Linux runtime. The distro image must
 * be served locally at /assets/linux/alpine.erofs (or configured by caller).
 * Unkernel's browser SDK ships its own kernel WASM; distro images are separate.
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

  setState(state, detail = "") {
    this.state = state;
    for (const listener of this.listeners) listener(state, detail);
  }

  async start() {
    if (this.vm) return this.vm;
    if (!("WebAssembly" in globalThis)) throw new Error("WebAssembly wird von diesem Browser nicht unterstützt.");
    if (!("Worker" in globalThis)) throw new Error("Web Worker werden von diesem Browser nicht unterstützt.");

    this.setState("loading");
    try {
      // Lazy import keeps the initial browser bundle independent of Unkernel.
      const { createKernel } = await import("unkernel/web");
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
        net: undefined, // no guest network: local/offline by default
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

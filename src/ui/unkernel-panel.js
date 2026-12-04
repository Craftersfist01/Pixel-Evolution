import { UnkernelBackend } from "../backends/unkernel.js";

const STATUS = {
  stopped: "NICHT GESTARTET",
  loading: "SDK WIRD GELADEN",
  booting: "LINUX STARTET",
  ready: "LINUX BEREIT",
  stopping: "WIRD BEENDET",
  error: "FEHLER"
};

export function mountUnkernelPanel() {
  const panel = document.getElementById("linuxStatus");
  const button = document.getElementById("linuxToggle");
  const detail = document.getElementById("linuxDetail");
  if (!panel || !button || !detail) return null;

  const backend = new UnkernelBackend({
    distroUrl: new URL(document.documentElement.dataset.unkernelDistro || "./assets/linux/alpine.erofs", document.baseURI).href,
    log(entry) {
      if (entry?.type === "progress") {
        detail.textContent = "Linux: " + entry.progress.stage;
      } else if (entry?.type === "guest-log") {
        console.debug("[Unkernel]", entry.message);
      } else if (entry?.type === "console-output") {
        console.debug("[Unkernel guest]", entry.text);
      }
    }
  });

  backend.onState((state, value) => {
    panel.dataset.state = state;
    panel.querySelector("[data-status]").textContent = STATUS[state] || state.toUpperCase();
    button.textContent = state === "ready" ? "LINUX BEENDEN" : state === "loading" || state === "booting" ? "STARTET …" : "LINUX STARTEN";
    button.disabled = state === "loading" || state === "booting" || state === "stopping";
    if (state === "ready") {
      const distro = value?.distro?.distro || value?.distro?.name || "Linux";
      const transport = value?.transport ? " · " + value.transport : "";
      const cpus = value?.cpus ? " · " + value.cpus + " CPU" : "";
      detail.textContent = distro + " · " + (value?.memoryMiB || "?") + " MiB" + cpus + transport;
    } else if (state === "error") {
      detail.textContent = value?.message || "Start fehlgeschlagen. Distro-Image und Browser-Unterstützung prüfen.";
    } else if (state === "stopped") {
      detail.textContent = "Keine Linux-Prozesse aktiv. Pixel Evolution funktioniert weiterhin im Browser.";
    }
  });

  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      if (backend.available) await backend.stop();
      else await backend.start();
    } catch (error) {
      console.error("Unkernel:", error);
      detail.textContent = error?.message || String(error);
    } finally {
      button.disabled = false;
    }
  });
  return backend;
}

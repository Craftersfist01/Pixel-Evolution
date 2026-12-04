import { PixelEngine } from "../core/engine.js";
import { drawMapped, renderExport } from "../rendering/canvas.js";
import { mountUnkernelPanel } from "./unkernel-panel.js";
import { exportWithUnkernel, exportWithMediaRecorder, VideoExportError } from "../backends/video-export.js";

const $ = id => document.getElementById(id);
const canvas = $("canvas"), ctx = canvas.getContext("2d");
let source = null, target = null, engine = null, sourceOriginal = null;
let sourceOriginalSize = null, running = false, raf = 0, fpsFrames = 0, fpsTime = 0;
let workingWidth = 0, workingHeight = 0;
let pixelWorker = null;
const canUseWorker = typeof Worker !== "undefined";

const unkernel = mountUnkernelPanel();

function startPixelWorker() {
  if (!canUseWorker || !source || !target) return;
  pixelWorker?.terminate();
  pixelWorker = new Worker(new URL("../core/pixel-worker.js", import.meta.url), { type: "module" });
  pixelWorker.addEventListener("message", event => {
    const message = event.data;
    if (message.type === "update") {
      engine.mapping.set(message.mapping);
      engine.algorithm.attempts = message.attempts;
      engine.algorithm.accepted = message.accepted;
      engine.algorithm.error = message.error;
      updateView();
    }
  });
  pixelWorker.postMessage({
    type: "init",
    source: source.data.slice(),
    target: target.data.slice(),
    width: workingWidth,
    height: workingHeight,
    settings: settings()
  });
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Bild konnte nicht geladen werden")); };
    image.src = url;
  });
}
function sampleImage(image, width, height) {
  const c = document.createElement("canvas"); c.width = width; c.height = height;
  const cctx = c.getContext("2d", { willReadFrequently: true });
  cctx.imageSmoothingEnabled = true; cctx.drawImage(image, 0, 0, width, height);
  return cctx.getImageData(0, 0, width, height);
}
function fitDimensions(a, b) {
  const maxSide = 180, ratio = Math.min(1, maxSide / Math.max(a.width, a.height, b.width, b.height));
  return [Math.max(8, Math.round(a.width * ratio)), Math.max(8, Math.round(a.height * ratio))];
}
async function loadFiles() {
  const af = $("sourceFile").files[0], bf = $("targetFile").files[0];
  if (!af || !bf) return;
  stop();
  try {
    const [a, b] = await Promise.all([readImage(af), readImage(bf)]);
    sourceOriginalSize = { width: a.width, height: a.height };
    [workingWidth, workingHeight] = fitDimensions(a, b);
    source = sampleImage(a, workingWidth, workingHeight);
    target = sampleImage(b, workingWidth, workingHeight);
    sourceOriginal = sampleImage(a, a.width, a.height);
    engine = new PixelEngine(source.data, target.data, workingWidth, workingHeight, settings());
    startPixelWorker();
    $("sourceName").textContent = af.name; $("targetName").textContent = bf.name;
    $("resolution").textContent = a.width + " × " + a.height;
    $("empty").classList.add("hidden");
    $("start").disabled = false; $("export").disabled = false; $("pause").disabled = true; $("stop").disabled = true;
    updateView(); setStatus("BEREIT");
  } catch (error) { alert(error.message); }
}
function settings() {
  return { radius: Number($("radius").value), algorithm: $("algorithm").value };
}
function setStatus(value) { $("status").textContent = value; $("modeLabel").textContent = value; }
function updateView() {
  if (!engine) return;
  drawMapped(ctx, source, engine.mapping, workingWidth, workingHeight, canvas.width, canvas.height);
  const stats = engine.stats;
  $("attempts").textContent = stats.attempts.toLocaleString("de-DE");
  $("accepted").textContent = stats.accepted.toLocaleString("de-DE");
  $("error").textContent = Math.round(stats.error).toLocaleString("de-DE");
  $("progress").textContent = stats.attempts ? Math.min(99, Math.floor(stats.accepted / Math.max(1, stats.attempts) * 100)) + "%" : "0%";
  $("progressBar").style.width = $("progress").textContent;
}
function frame(time) {
  if (!running) return;
  const count = Number($("batch").value) * Number($("speed").value);
  if (pixelWorker) pixelWorker.postMessage({ type: "step", iterations: count });
  else {
    engine.step(count);
    updateView();
  }
  fpsFrames++;
  if (time - fpsTime > 500) { $("fps").textContent = Math.round(fpsFrames * 1000 / (time - fpsTime)) + " FPS"; fpsTime = time; fpsFrames = 0; }
  raf = requestAnimationFrame(frame);
}
function start() {
  if (!engine || running) return;
  running = true; fpsTime = performance.now(); fpsFrames = 0;
  $("start").disabled = true; $("pause").disabled = false; $("stop").disabled = false; setStatus("OPTIMIZING");
  raf = requestAnimationFrame(frame);
}
function pause() {
  running = false; cancelAnimationFrame(raf);
  $("start").disabled = false; $("pause").disabled = true;
  setStatus("PAUSED");
}
function stop() {
  running = false; cancelAnimationFrame(raf);
  if (engine) { $("start").disabled = false; $("pause").disabled = true; $("stop").disabled = true; }
  setStatus(engine ? "STOPPED" : "BEREIT");
}
function reset() {
  stop();
  if (!engine) return;
  if (pixelWorker) pixelWorker.postMessage({ type: "reset" });
  else { engine.reset(); updateView(); }
  setStatus("RESET");
}
function setCollapsed(collapsed) {
  $("settings").classList.toggle("collapsed", collapsed);
  $("settingsToggle").setAttribute("aria-expanded", String(!collapsed));
  $("toggleGlyph").textContent = collapsed ? "+" : "−";
}
$("sourceFile").addEventListener("change", loadFiles);
$("targetFile").addEventListener("change", loadFiles);
$("loadStart").addEventListener("click", () => $("sourceFile").click());
$("start").addEventListener("click", start);
$("pause").addEventListener("click", pause);
$("stop").addEventListener("click", stop);
$("reset").addEventListener("click", reset);
$("settingsToggle").addEventListener("click", () => setCollapsed(!$("settings").classList.contains("collapsed")));
$("fullscreen").addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
$("export").addEventListener("click", () => {
  if (!engine || !sourceOriginal) return;
  const output = renderExport(sourceOriginal, engine.mapping, workingWidth, workingHeight, sourceOriginalSize.width, sourceOriginalSize.height);
  const link = document.createElement("a"); link.download = "pixel-evolution.png"; link.href = output.toDataURL("image/png"); link.click();
});
let videoAbort = null;
let videoUrl = null;

function getVideoFrame() {
  const canvas = document.createElement("canvas");
  canvas.width = workingWidth;
  canvas.height = workingHeight;
  const ctx = canvas.getContext("2d");
  drawMapped(ctx, source, engine.mapping, workingWidth, workingHeight, workingWidth, workingHeight);
  return ctx.getImageData(0, 0, workingWidth, workingHeight).data;
}

function scaleFrame(frame, width, height) {
  if ($("videoResolution").value !== "original") return { rgba: frame, width, height };
  const sourceCanvas = document.createElement("canvas");
  sourceCanvas.width = width; sourceCanvas.height = height;
  sourceCanvas.getContext("2d").putImageData(new ImageData(frame, width, height), 0, 0);
  const output = document.createElement("canvas");
  output.width = sourceOriginalSize.width;
  output.height = sourceOriginalSize.height;
  const ctx = output.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sourceCanvas, 0, 0, output.width, output.height);
  return { rgba: ctx.getImageData(0, 0, output.width, output.height).data, width: output.width, height: output.height };
}

$("videoExport").addEventListener("click", async () => {
  if (!engine || !source || !sourceOriginal) return;
  if (videoAbort) { videoAbort.abort(); videoAbort = null; return; }
  pause();
  videoAbort = new AbortController();
  const abort = videoAbort;
  const format = $("videoFormat").value;
  const fps = Number($("videoFps").value);
  const frameCount = Number($("videoFrames").value);
  const quality = $("videoQuality").value;
  const perFrame = Math.max(100, Number($("batch").value) * Number($("speed").value));
  $("videoExport").textContent = "■ VIDEO ABBRECHEN";
  $("videoStatus").textContent = "Bereite Frames vor …";

  const frameProvider = async frame => {
    if (frame > 0) engine.step(perFrame);
    updateView();
    await new Promise(resolve => setTimeout(resolve, 0));
    return scaleFrame(getVideoFrame(), workingWidth, workingHeight);
  };

  try {
    let result;
    if (format === "mp4" || unkernel?.available) {
      const frameProviderUnkernel = async frame => {
        const scaled = await frameProvider(frame);
        return scaled.rgba;
      };
      const first = await frameProvider(0);
      result = await exportWithUnkernel({
        backend: unkernel,
        frameCount,
        frameProvider: frameProviderUnkernel,
        fps,
        width: first.width,
        height: first.height,
        format,
        quality,
        signal: abort.signal,
        onProgress: ({ frame, total }) => { $("videoStatus").textContent = `FFmpeg: Frame ${frame} / ${total}`; }
      });
    } else {
      const first = await frameProvider(0);
      result = await exportWithMediaRecorder({
        frameCount,
        fps,
        width: first.width,
        height: first.height,
        signal: abort.signal,
        onProgress: ({ frame, total }) => { $("videoStatus").textContent = `WebM: Frame ${frame} / ${total}`; },
        frameProvider: async frame => (await frameProvider(frame)).rgba
      });
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    videoUrl = URL.createObjectURL(result);
    $("videoPreview").src = videoUrl;
    $("videoPreview").className = "";
    const download = document.createElement("a");
    download.href = videoUrl;
    download.download = `pixel-evolution.${format === "mp4" ? "mp4" : "webm"}`;
    download.className = "text-button";
    download.textContent = "VIDEODATEI HERUNTERLADEN";
    download.style.display = "block";
    $("videoStatus").replaceChildren(document.createTextNode("Export fertig. "), download);
  } catch (error) {
    if (error?.name === "AbortError") $("videoStatus").textContent = "Videoexport abgebrochen.";
    else {
      const message = error instanceof VideoExportError ? error.message : (error?.message || "Videoexport fehlgeschlagen.");
      $("videoStatus").textContent = message;
    }
  } finally {
    if (videoAbort === abort) videoAbort = null;
    $("videoExport").textContent = "VIDEO EXPORTIEREN ↗";
  }
});
$("algorithm").addEventListener("change", () => {
  const hints = {
    random: "Zufällige Pixelpaare werden nur übernommen, wenn sie den Fehler verringern.",
    adaptive: "Ein lokaler Suchradius schrumpft bei Stagnation automatisch.",
    genetic: "Generationenbasierte lokale Suche mit schrittweise kleinerem Suchradius. Eigenständige Näherung.",
    greedy: "Greedy-lokale Zuweisungsverbesserung. Kein exakter Kuhn-Munkres-Solver.",
    hungarian: "Exakte Rechteckzuordnung bis 1600 Arbeits-Pixel; darüber wird auf einen lokaleren Algorithmus ausgewichen."
  };
  $("algorithmHint").textContent = hints[$("algorithm").value];
  if (source && target) { stop(); engine = new PixelEngine(source.data, target.data, workingWidth, workingHeight, settings()); startPixelWorker(); updateView(); }
});
for (const [id, out, suffix] of [["radius","radiusValue"," px"],["batch","batchValue",""],["speed","speedValue","×"],["videoFps","videoFpsValue"," FPS"],["videoFrames","videoFramesValue",""]]) {
  $(id).addEventListener("input", () => $(out).textContent = $(id).value + suffix);
}
window.addEventListener("keydown", event => {
  if (event.code === "Space" && !["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault(); running ? pause() : start();
  }
  if (event.key.toLowerCase() === "f" && !event.ctrlKey) $("fullscreen").click();
});
window.addEventListener("pagehide", () => {
  cancelAnimationFrame(raf);
  void unkernel?.stop();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(new URL("./sw.js", document.baseURI)).catch(error => console.warn("Service Worker nicht registriert:", error));
  });
}

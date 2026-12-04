import { PixelEngine } from "../core/engine.js";
import { drawMapped, renderExport } from "../rendering/canvas.js";
import { mountUnkernelPanel } from "./unkernel-panel.js";

const $ = id => document.getElementById(id);
const canvas = $("canvas"), ctx = canvas.getContext("2d");
let source = null, target = null, engine = null, sourceOriginal = null;
let sourceOriginalSize = null, running = false, raf = 0, fpsFrames = 0, fpsTime = 0;
let workingWidth = 0, workingHeight = 0;

const unkernel = mountUnkernelPanel();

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
  engine.step(count);
  updateView();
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
  engine.reset(); updateView(); setStatus("RESET");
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
$("algorithm").addEventListener("change", () => {
  const hints = {
    random: "Zufällige Pixelpaare werden nur übernommen, wenn sie den Fehler verringern.",
    adaptive: "Ein lokaler Suchradius schrumpft bei Stagnation automatisch.",
    genetic: "Generationenbasierte lokale Suche mit schrittweise kleinerem Suchradius. Eigenständige Näherung.",
    greedy: "Greedy-lokale Zuweisungsverbesserung. Kein exakter Kuhn-Munkres-Solver."
  };
  $("algorithmHint").textContent = hints[$("algorithm").value];
  if (source && target) { stop(); engine = new PixelEngine(source.data, target.data, workingWidth, workingHeight, settings()); updateView(); }
});
for (const [id, out, suffix] of [["radius","radiusValue"," px"],["batch","batchValue",""],["speed","speedValue","×"]]) {
  $(id).addEventListener("input", () => $(out).textContent = $(id).value + suffix);
}
window.addEventListener("keydown", event => {
  if (event.code === "Space" && !["INPUT","SELECT","TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault(); running ? pause() : start();
  }
  if (event.key.toLowerCase() === "f" && !event.ctrlKey) $("fullscreen").click();
});
window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(raf);
  void unkernel?.sync();
});

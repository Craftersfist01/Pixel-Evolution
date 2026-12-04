export class VideoExportError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "VideoExportError";
    this.retry = options.retry || null;
  }
}

function ppmFrame(rgba, width, height) {
  const header = `P6\n${width} ${height}\n255\n`;
  const headerBytes = new TextEncoder().encode(header);
  const rgb = new Uint8Array(width * height * 3);
  for (let pixel = 0, out = 0; pixel < rgba.length; pixel += 4, out += 3) {
    rgb[out] = rgba[pixel];
    rgb[out + 1] = rgba[pixel + 1];
    rgb[out + 2] = rgba[pixel + 2];
  }
  const frame = new Uint8Array(headerBytes.length + rgb.length);
  frame.set(headerBytes);
  frame.set(rgb, headerBytes.length);
  return frame;
}

async function readStream(stream, chunks, onData) {
  const reader = stream.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value?.length) {
        chunks.push(value.slice());
        onData?.(value.length);
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function exportWithUnkernel({ backend, frameCount, frameProvider, fps = 12, width, height, format = "webm", quality = "medium", onProgress, signal }) {
  if (!backend?.available) throw new VideoExportError("Unkernel ist nicht gestartet.");
  const vm = backend.vm;
  const ffmpeg = await vm.exec("sh", ["-c", "command -v ffmpeg"], { timeout: 10000, encoding: "utf8", signal });
  if (ffmpeg.exitCode !== 0 || !ffmpeg.stdout.trim()) {
    throw new VideoExportError("FFmpeg ist in dieser Alpine-Umgebung nicht verfügbar.");
  }

  const crf = quality === "high" ? "18" : quality === "low" ? "32" : "24";
  const args = [
    "-hide_banner", "-loglevel", "error", "-y",
    "-f", "image2pipe", "-vcodec", "ppm", "-framerate", String(fps), "-i", "pipe:0",
    "-an"
  ];
  if (format === "mp4") {
    args.push("-c:v", "mpeg4", "-q:v", quality === "high" ? "3" : quality === "low" ? "8" : "5", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "pipe:1");
  } else {
    args.push("-c:v", "libvpx", "-crf", crf, "-b:v", "0", "-deadline", "realtime", "pipe:1");
  }

  const subprocess = await vm.spawn("ffmpeg", args, { pty: false, signal, timeout: 1000 });
  const stdoutChunks = [];
  const stderrChunks = [];
  const stdoutTask = readStream(subprocess.stdout, stdoutChunks);
  const stderrTask = readStream(subprocess.stderr, stderrChunks);
  let cancelled = false;
  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    subprocess.kill("SIGTERM");
  };
  signal?.addEventListener("abort", cancel, { once: true });

  try {
    const writer = subprocess.stdin.getWriter();
    for (let frame = 0; frame < frameCount; frame++) {
      if (signal?.aborted) throw new DOMException("Export abgebrochen", "AbortError");
      const rgba = await frameProvider(frame);
      await writer.write(ppmFrame(rgba, width, height));
      onProgress?.({ frame: frame + 1, total: frameCount });
    }
    await writer.close();
    const end = await subprocess.ended;
    await Promise.all([stdoutTask, stderrTask]);
    if (cancelled || signal?.aborted) throw new DOMException("Export abgebrochen", "AbortError");
    if (end.type !== "exit" || end.code !== 0) {
      const stderr = new TextDecoder().decode(stderrChunks.reduce((n, chunk) => {
        n.set(chunk, n.length); return n;
      }, new Uint8Array(stderrChunks.reduce((sum, chunk) => sum + chunk.length, 0))));
      throw new VideoExportError("FFmpeg konnte das Video nicht erzeugen: " + (stderr || "unbekannter Prozessfehler"));
    }
    const mime = format === "mp4" ? "video/mp4" : "video/webm";
    return new Blob(stdoutChunks, { type: mime });
  } finally {
    signal?.removeEventListener("abort", cancel);
  }
}

export async function exportWithMediaRecorder({ frameProvider, frameCount, fps = 12, width, height, onProgress, signal }) {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) {
    throw new VideoExportError("Dieser Browser unterstützt keinen lokalen Videoexport.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  const stream = canvas.captureStream(fps);
  const preferred = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
  const recorder = new MediaRecorder(stream, { mimeType: preferred, videoBitsPerSecond: 4_000_000 });
  const chunks = [];
  recorder.addEventListener("dataavailable", event => { if (event.data.size) chunks.push(event.data); });
  const stopped = new Promise(resolve => recorder.addEventListener("stop", resolve, { once: true }));
  const cancel = () => recorder.state !== "inactive" && recorder.stop();
  signal?.addEventListener("abort", cancel, { once: true });
  recorder.start(100);

  const interval = 1000 / fps;
  for (let frame = 0; frame < frameCount; frame++) {
    if (signal?.aborted) throw new DOMException("Export abgebrochen", "AbortError");
    const rgba = await frameProvider(frame);
    const image = new ImageData(rgba, width, height);
    context.putImageData(image, 0, 0);
    onProgress?.({ frame: frame + 1, total: frameCount });
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  recorder.stop();
  await stopped;
  signal?.removeEventListener("abort", cancel);
  return new Blob(chunks, { type: "video/webm" });
}

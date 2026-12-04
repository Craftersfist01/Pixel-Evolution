export function drawMapped(context, imageData, mapping, width, height, canvasWidth, canvasHeight) {
  const output = context.createImageData(width, height);
  const source = imageData.data;
  for (let dest = 0; dest < mapping.length; dest++) {
    const from = mapping[dest], si = from * 4, di = dest * 4;
    output.data[di] = source[si];
    output.data[di + 1] = source[si + 1];
    output.data[di + 2] = source[si + 2];
    output.data[di + 3] = source[si + 3];
  }
  const offscreen = document.createElement("canvas");
  offscreen.width = width; offscreen.height = height;
  offscreen.getContext("2d").putImageData(output, 0, 0);
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, canvasWidth, canvasHeight);
  context.drawImage(offscreen, 0, 0, canvasWidth, canvasHeight);
}

// Enlargement is nearest-neighbor from the optimized grid. It preserves the
// exact optimized working-grid color palette but cannot restore discarded detail.
export function renderExport(sourceImageData, mapping, width, height, originalWidth, originalHeight) {
  const canvas = document.createElement("canvas");
  canvas.width = originalWidth; canvas.height = originalHeight;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const workingCanvas = document.createElement("canvas");
  workingCanvas.width = width; workingCanvas.height = height;
  const workingCtx = workingCanvas.getContext("2d");
  const remapped = workingCtx.createImageData(width, height);
  for (let dest = 0; dest < mapping.length; dest++) {
    const from = mapping[dest], si = from * 4, di = dest * 4;
    remapped.data.set(sourceImageData.data.subarray(si, si + 4), di);
  }
  workingCtx.putImageData(remapped, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(workingCanvas, 0, 0, originalWidth, originalHeight);
  return canvas;
}

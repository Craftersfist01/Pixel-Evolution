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

export function renderExport(sourceImageData, mapping, width, height, originalWidth, originalHeight) {
  const canvas = document.createElement("canvas");
  canvas.width = originalWidth; canvas.height = originalHeight;
  const ctx = canvas.getContext("2d");
  const out = ctx.createImageData(originalWidth, originalHeight);
  const src = sourceImageData.data;
  for (let y = 0; y < originalHeight; y++) {
    for (let x = 0; x < originalWidth; x++) {
      const destSmall = Math.min(height - 1, Math.floor(y / originalHeight * height)) * width
        + Math.min(width - 1, Math.floor(x / originalWidth * width));
      const fromSmall = mapping[destSmall];
      const sx = fromSmall % width, sy = Math.floor(fromSmall / width);
      const sourceIndex = (Math.min(originalHeight - 1, Math.floor(sy / height * originalHeight)) * originalWidth
        + Math.min(originalWidth - 1, Math.floor(sx / width * originalWidth))) * 4;
      const targetIndex = (y * originalWidth + x) * 4;
      out.data[targetIndex] = src[sourceIndex];
      out.data[targetIndex + 1] = src[sourceIndex + 1];
      out.data[targetIndex + 2] = src[sourceIndex + 2];
      out.data[targetIndex + 3] = src[sourceIndex + 3];
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

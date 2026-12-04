export function pixelCost(a, b, x, y, width, height, spatialWeight = 0.0008) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  const color = dr * dr + dg * dg + db * db;
  const dx = x[0] - y[0], dy = x[1] - y[1];
  return color + (dx * dx + dy * dy) * spatialWeight;
}

export function assignmentCost(source, target, sourcePos, targetPos, width, height) {
  const i = sourcePos * 4, j = targetPos * 4;
  const a = [source[i], source[i + 1], source[i + 2]];
  const b = [target[j], target[j + 1], target[j + 2]];
  const x = [sourcePos % width, Math.floor(sourcePos / width)];
  const y = [targetPos % width, Math.floor(targetPos / width)];
  return pixelCost(a, b, x, y, width, height);
}

export function mappingError(source, target, mapping, width, height) {
  let total = 0;
  for (let dest = 0; dest < mapping.length; dest++) {
    total += assignmentCost(source, target, mapping[dest], dest, width, height);
  }
  return total / Math.max(1, mapping.length);
}

export function swapDelta(source, target, mapping, a, b, width, height) {
  if (a === b) return 0;
  const ma = mapping[a] * 4, mb = mapping[b] * 4;
  const ta = a * 4, tb = b * 4;
  const maSourceX = mapping[a] % width, maSourceY = Math.floor(mapping[a] / width);
  const mbSourceX = mapping[b] % width, mbSourceY = Math.floor(mapping[b] / width);
  const ax = a % width, ay = Math.floor(a / width);
  const bx = b % width, by = Math.floor(b / width);
  const oldCost =
    colorDistance(source, ma, target, ta) + spatialDistance(maSourceX, maSourceY, ax, ay) +
    colorDistance(source, mb, target, tb) + spatialDistance(mbSourceX, mbSourceY, bx, by);
  const newCost =
    colorDistance(source, mb, target, ta) + spatialDistance(mbSourceX, mbSourceY, ax, ay) +
    colorDistance(source, ma, target, tb) + spatialDistance(maSourceX, maSourceY, bx, by);
  return newCost - oldCost;
}

function colorDistance(source, si, target, ti) {
  const dr = source[si] - target[ti];
  const dg = source[si + 1] - target[ti + 1];
  const db = source[si + 2] - target[ti + 2];
  return dr * dr + dg * dg + db * db;
}

function spatialDistance(sourceX, sourceY, destX, destY) {
  const dx = sourceX - destX;
  const dy = sourceY - destY;
  return (dx * dx + dy * dy) * 0.0008;
}

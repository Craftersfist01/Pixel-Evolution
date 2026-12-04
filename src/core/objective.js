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
  const oldCost = assignmentCost(source, target, mapping[a], a, width, height)
    + assignmentCost(source, target, mapping[b], b, width, height);
  const newCost = assignmentCost(source, target, mapping[b], a, width, height)
    + assignmentCost(source, target, mapping[a], b, width, height);
  return newCost - oldCost;
}

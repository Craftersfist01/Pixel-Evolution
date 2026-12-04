export function createIdentityMapping(length) {
  return Uint32Array.from({ length }, (_, i) => i);
}

export function swapMapping(mapping, a, b) {
  const temp = mapping[a];
  mapping[a] = mapping[b];
  mapping[b] = temp;
}

export function cloneMapping(mapping) {
  return new Uint32Array(mapping);
}

export function assertPermutation(mapping) {
  const seen = new Uint8Array(mapping.length);
  for (const value of mapping) {
    if (value >= mapping.length || seen[value]) return false;
    seen[value] = 1;
  }
  return true;
}

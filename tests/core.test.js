import test from "node:test";
import assert from "node:assert/strict";
import { createIdentityMapping, swapMapping, assertPermutation } from "../src/core/mapping.js";
import { swapDelta, mappingError } from "../src/core/objective.js";
import { HungarianAssignment } from "../src/algorithms/hungarian.js";

test("identity mapping is a permutation", () => {
  const map = createIdentityMapping(100);
  assert.equal(assertPermutation(map), true);
});
test("swap keeps mapping a permutation", () => {
  const map = createIdentityMapping(20);
  swapMapping(map, 2, 17);
  assert.equal(assertPermutation(map), true);
});
test("swap delta equals full objective difference", () => {
  const src = new Uint8ClampedArray(4 * 4 * 4);
  const dst = new Uint8ClampedArray(4 * 4 * 4);
  for (let i = 0; i < 16; i++) {
    src.set([i * 10, i * 5, 255 - i * 7, 255], i * 4);
    dst.set([255 - i * 9, i * 3, i * 11, 255], i * 4);
  }
  const map = createIdentityMapping(16);
  const before = mappingError(src, dst, map, 4, 4);
  const delta = swapDelta(src, dst, map, 3, 12, 4, 4);
  swapMapping(map, 3, 12);
  const after = mappingError(src, dst, map, 4, 4);
  assert.ok(Math.abs((after - before) * 16 - delta) < 1e-6);
});
test("mapping uses each source pixel exactly once", () => {
  const map = createIdentityMapping(64);
  for (let i = 0; i < 200; i++) swapMapping(map, (i * 7) % 64, (i * 13 + 3) % 64);
  assert.equal(assertPermutation(map), true);
});

test("hungarian assignment keeps a permutation and improves or preserves the objective", () => {
  const size = 16;
  const source = new Uint8ClampedArray(size * 4);
  const target = new Uint8ClampedArray(size * 4);
  for (let i = 0; i < size; i++) {
    source.set([i * 12, i * 5, 255 - i * 8, 255], i * 4);
    target.set([255 - i * 8, i * 7, i * 12, 255], i * 4);
  }
  const mapping = createIdentityMapping(size);
  const before = mappingError(source, target, mapping, 4, 4);
  const algorithm = new HungarianAssignment({
    source,
    target,
    mapping,
    width: 4,
    height: 4,
    settings: { radius: 32 }
  });
  algorithm.step(1);
  assert.equal(assertPermutation(mapping), true);
  assert.ok(mappingError(source, target, mapping, 4, 4) <= before + 1e-6);
});

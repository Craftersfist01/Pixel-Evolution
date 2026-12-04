#!/usr/bin/env node
/**
 * Fetch the Alpine EROFS image published for the pinned Unkernel SDK release.
 * The file is intentionally downloaded during setup, not committed to Git.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = resolve(root, "public/assets/linux/alpine.erofs");
const releaseTag = "v0.3.0-261202-b033dc7";
const expectedSha256 = "2826402c876e22d1ac0fa07d9324eb66273234aaaf8e81b8b8521db517e3c395";
const downloadUrl = `https://github.com/pithings/unkernel/releases/download/${releaseTag}/alpine.erofs`;

async function main() {
  try {
    const existing = await readFile(output);
    const digest = createHash("sha256").update(existing).digest("hex");
    if (digest === expectedSha256) {
      console.log("Unkernel Alpine image already present and verified.");
      return;
    }
  } catch {}

  console.log("Downloading the official Unkernel Alpine image (~4 MB)...");
  const response = await fetch(downloadUrl, { redirect: "follow" });
  if (!response.ok) throw new Error(`Download failed: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== expectedSha256) {
    throw new Error(`Checksum mismatch. Expected ${expectedSha256}, got ${digest}`);
  }

  await mkdir(dirname(output), { recursive: true });
  const temporary = output + ".download";
  try {
    await writeFile(temporary, bytes);
    await rename(temporary, output);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  console.log(`Verified Alpine image saved to ${output}`);
}

main().catch(error => {
  console.error("Could not prepare Unkernel's Alpine image:", error.message);
  process.exitCode = 1;
});

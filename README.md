# Pixel Evolution

Pixel Evolution rearranges the pixels of a source image (A) to approximate a target image (B). The source image's pixel values are never recolored or synthesized: swap algorithms only permute pixel positions.

## Run

```sh
npm install
npm run setup:linux
npm run dev
```

Open the local Vite URL shown in the terminal. The Vite dev and preview servers add the cross-origin isolation headers needed for Unkernel's worker/shared-memory mode.

## Unkernel integration

Pixel Evolution can optionally boot [Unkernel](https://github.com/pithings/unkernel) as a background Linux environment. It does not open a terminal or desktop: the only visible interface remains Pixel Evolution.

- The Unkernel SDK is loaded lazily from `unkernel/web` when you press **LINUX STARTEN**.
- The kernel runs in a module Web Worker.
- Guest networking is disabled by default; no guest network adapter is created.
- Vsock is enabled for Linux process execution; guest shared memory is enabled.
- Linux status and boot progress are shown in the small local Linux panel. Console output stays in developer diagnostics, not a second UI.
- Pixel optimization remains on the existing browser engine. Unkernel is an optional Linux tools backend and is not assumed to be faster than WebGPU.

### Required distro image

The browser SDK bundles the Unkernel kernel WASM, but distro images are separate. Prepare the official Alpine image with:

```sh
npm run setup:linux
```

This downloads the pinned official Unkernel release image (~4 MB), verifies its SHA-256 checksum, and stores it at `public/assets/linux/alpine.erofs`. The image is intentionally not committed to Git. The local Vite server serves it with byte-range support for lazy loading. Keep this file in the deployed static assets if you want the Linux runtime to work after deployment.

For an offline deployment, run the setup command while online and bundle the downloaded image with the app/PWA cache. The current application still needs an online first-time setup to install npm dependencies and fetch the image.

You may select a different compatible local image by changing `data-unkernel-distro` on the `html` element in `index.html`.

### Browser requirements

Use a modern browser with WebAssembly JSPI support. Unkernel worker mode is experimental. Cross-origin isolation (COOP: `same-origin`, COEP: `require-corp`) is configured for Vite dev/preview; production hosting must send the same headers. The browser may fall back from shared worker transport when cross-origin isolation is unavailable.

## Included

- Load source and target images.
- Four optimization modes: Random Swap, Adaptive Swap, Genetic-style Swap, and an assignment-inspired greedy mode.
- Exact source-pixel preservation for swap algorithms.
- Adjustable search radius, iterations per frame, and animation speed.
- Pause/resume, reset, progress counters, PNG export.
- Optional Unkernel Linux runtime in a background worker.

## Important limitation

A swap-only transformation preserves the exact color histogram of image A. If A and B have different color distributions, B cannot be reproduced exactly. The optimizer finds a spatial arrangement of A's original pixels that best approximates B.

The current browser implementation uses a downscaled working grid for interactive performance. PNG export renders the rearranged source pixels at the original source dimensions using nearest-neighbor mapping. No new colors are introduced.

## Architecture

```
src/
  backends/   browser and optional Unkernel backends
  core/       pixel mapping, objective function, engine
  algorithms/ algorithm strategies
  ui/         controls and app orchestration
  rendering/  canvas preview and export
public/
  assets/linux/  locally supplied distro image
tests/        browser-independent core tests
```

## Upstream and attribution

- [pithings/unkernel](https://github.com/pithings/unkernel): Linux kernel compiled to WebAssembly, TypeScript SDK is MIT-licensed. This project depends on the published `unkernel` package rather than copying its source.
- [Spu7Nix/obamify](https://github.com/Spu7Nix/obamify): conceptual reference for pixel reassignment and optimization. This project does not copy its source.

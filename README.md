# Pixel Evolution

Pixel Evolution rearranges the pixels of a source image (A) to approximate a target image (B). Every swap keeps the exact source pixels; no new colors are generated.

## Local use

```sh
npm install
npm run setup:linux
npm run dev
```

Open the Vite URL shown in the terminal. The Vite dev and preview servers add COOP/COEP headers for environments that support shared memory.

## Unkernel

The optional [Unkernel](https://github.com/pithings/unkernel) runtime is loaded only when **LINUX STARTEN** is used. It runs in a module Web Worker; Pixel Evolution remains the only visible application and guest networking stays disabled.

- Browser and Unkernel use separate compute backends.
- Worker mode and message transport work without `SharedArrayBuffer`.
- Cross-origin isolation enables optional shared-memory optimizations.
- Vsock is enabled for controlled guest process execution.
- Shared memory is not required and is not enabled by the application fallback.
- Linux status, transport, memory, CPUs and errors are visible in the existing settings panel.

The browser SDK bundles kernel WASM, but the distro image is separate:

```sh
npm run setup:linux
```

This downloads the pinned official Unkernel release image (~4 MB), verifies its SHA-256 checksum and stores it at `public/assets/linux/alpine.erofs`. The file is not committed. Unkernel requires HTTP Range request support.

## Hosting modes

### GitHub Pages

The repository workflow builds with `PAGES_BASE_PATH=/Pixel-Evolution/`, uploads `dist/`, and deploys the site through GitHub Pages. Project-page asset and worker paths use the deployed base.

Enable Pages in **Settings -> Pages -> Source: GitHub Actions**. GitHub Pages does not provide custom COOP/COEP headers, so the application uses normal workers, message transport and browser WebAssembly; it does not require `SharedArrayBuffer`.

GitHub Pages must return `206 Partial Content` for range requests if Unkernel is to load the Alpine image. If Range requests are unavailable, host the image on an object store/CDN that supports them or provide a compatible prepared image at the asset URL.

### Cloudflare Pages / COOP-COEP hosting

Add headers for all routes:

```text
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The application detects cross-origin isolation and `SharedArrayBuffer`. Shared memory is optional; without it Unkernel uses message transport.

## Browser requirements

The normal pixel transformation engine needs modern JavaScript, Canvas and Web Workers. Unkernel additionally needs WebAssembly JSPI support. Chromium and Firefox need browser-specific manual verification for worker and kernel behavior.

WebM export uses MediaRecorder where supported. MP4 export requires FFmpeg inside the successfully booted Unkernel guest.

## Video export

The video exporter creates an evolving sequence from the current optimization state. It streams PPM frames to guest FFmpeg through a bounded pipe and collects the returned encoded bytes in bounded chunks. FFmpeg output, errors, exit codes and cancellation are handled by the backend.

- WebM is available through browser MediaRecorder even when Unkernel is unavailable.
- MP4 is attempted through guest FFmpeg using a standard MPEG-4 encoder.
- Framerate, frame count, quality and working/original-sized resolution are configurable.
- Cancel sends a process cancellation signal and revokes preview/object URLs.

FFmpeg support depends on the guest image. The application verifies `ffmpeg` is present and reports a clear error otherwise. It does not claim FFmpeg export works until a real guest process produces a downloadable file.

## Offline and PWA behavior

The application includes a cache-first shell service worker and web manifest. App assets may be reused after the initial successful visit.

- The first npm setup and Linux-image download require internet access.
- The Linux image must be downloaded separately and is only usable from a host supporting Range requests.
- The browser fallback remains usable while Unkernel is unavailable.
- IndexedDB/OPFS persistence for Linux overlays is not enabled in this UI.

## Included algorithms

- Random Swap
- Adaptive Swap
- Genetic-style Swap
- Greedy Assignment
- Optional Hungarian assignment for working grids up to 1600 pixels

The Hungarian mode falls back to bounded local swaps on larger grids.

## Pixel and export limitations

The interactive working grid is downscaled. PNG and video export from it use nearest-neighbor enlargement and do not restore discarded detail. The swap-only engine preserves the source histogram exactly. If the target has a different color distribution, it cannot be reproduced exactly.

## Architecture

```text
src/
  backends/       browser and optional Unkernel backends
  core/           mapping, objective, engine and optimization worker
  algorithms/     optimization strategies
  ui/             application and Linux settings panel
  rendering/      canvas preview and export
public/
  assets/linux/   locally supplied distro image
tests/            browser-independent core tests
```

## Upstream and attribution

- [pithings/unkernel](https://github.com/pithings/unkernel): MIT AND GPL-2.0-only; the project uses the published npm package and pinned Alpine image.
- [Spu7Nix/obamify](https://github.com/Spu7Nix/obamify): conceptual reference only. No Obamify source code is copied.

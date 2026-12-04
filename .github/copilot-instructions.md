# Pixel Evolution: Copilot instructions

## Product intent

Pixel Evolution is a browser application for rearranging source-image pixels toward a target image. The visible Pixel Evolution interface is the product. Unkernel is an optional, invisible background Linux runtime for native tools and media processing.

Do not add a Linux desktop, terminal window, shell UI, or a second visible application. Linux status may appear in the existing settings panel, but command output belongs in internal diagnostics only.

## Core image invariants

- Pixel swaps must preserve the exact source pixel values and the source color histogram.
- Do not silently synthesize or recolor pixels.
- The current interactive grid is downscaled; do not claim that export restores discarded detail.
- Keep the existing browser engine usable when Unkernel is unsupported, disabled, or unavailable.

## Architecture

- Keep runtime adapters in `src/backends/`.
- Keep UI wiring in `src/ui/`.
- Keep optimization logic in `src/core/` and `src/algorithms/`.
- Load Unkernel lazily. It must run in a Web Worker and must not block the main UI thread.
- Use the published `unkernel` SDK APIs and current upstream documentation. Do not invent SDK methods or options.
- Guest networking is off unless a clearly documented feature explicitly needs it and the user enables it.
- Treat Unkernel as a tools/runtime backend, not an automatic performance improvement over WebGPU.

## Video export requirements

- Implement streaming or bounded-buffer frame transfer. Do not convert an entire video into giant Base64 strings.
- Handle backpressure, process exit codes, stderr, timeouts, cancellation, temporary files, and cleanup.
- Verify FFmpeg is present before invoking it. Do not assume Alpine includes it.
- Prefer reproducible setup or a compatible prepared guest image over an undocumented one-time shell installation.
- Return the encoded video to the existing browser UI and provide a normal download/playback flow.
- Never claim video export works until a real browser integration test produces a playable file.

## Quality and safety

- Run `npm test` and `npm run build` for changes.
- Add focused tests for runtime lifecycle, failures, and media-pipeline behavior.
- Do not commit generated distro images, large binaries, secrets, or credentials.
- Verify external downloads with pinned versions and cryptographic hashes.
- Keep third-party notices and license requirements accurate.
- Update README when setup, browser support, deployment, or offline behavior changes.
- Report anything not tested. Do not describe unverified code as production-ready.

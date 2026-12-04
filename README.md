# Pixel Evolution

Pixel Evolution rearranges the pixels of a source image (A) to approximate a target image (B). The source image's pixel values are never recolored or synthesized: swap algorithms only permute pixel positions.

## Run

Open `index.html` in a modern browser. No build step, server, dependencies, or API key is required. For best browser compatibility, serving the folder locally is recommended.

## Included in this first playable version

- Load source and target images.
- Live full-screen-style workspace with collapsible settings.
- Four optimization modes: Random Swap, Adaptive Swap, Genetic-style local swap, and an assignment-inspired greedy mode.
- Exact source-pixel preservation for swap algorithms.
- Adjustable search radius, iterations per frame, and animation speed.
- Pause/resume, reset, progress counters, PNG export.
- Unit tests for mapping permutation and pixel-value preservation.

## Important limitation

A swap-only transformation preserves the exact color histogram of image A. If A and B have different color distributions, B cannot be reproduced exactly. The optimizer finds a spatial arrangement of A's original pixels that best approximates B.

The current browser implementation uses a downscaled working grid for interactive performance. PNG export renders the rearranged source pixels at the original source dimensions using nearest-neighbor mapping. No new colors are introduced.

## Architecture

```
src/
  core/       pixel mapping, objective function, engine
  algorithms/ algorithm strategies
  ui/         controls and app orchestration
  rendering/  canvas preview and export
tests/        browser-independent core tests
```

## Upstream reference and attribution

Algorithm and rendering concepts are informed by [Spu7Nix/obamify](https://github.com/Spu7Nix/obamify). Its upstream implementation is Rust/WASM with WGPU and includes optimal-assignment and genetic optimization approaches. This initial playable implementation is an independent JavaScript implementation, not a copied port of Obamify source code.

The upstream repository declares the MIT License and includes the notice `Copyright (c) 2025 Spu7Nix`. If upstream source code is copied or adapted in a future implementation, preserve its full license and copyright notice in this repository and identify adapted files. See the upstream repository for its license: https://github.com/Spu7Nix/obamify/blob/main/LICENSE

## Roadmap

- [ ] Port/reference Obamify's actual genetic and Kuhn–Munkres implementations with a verified adapter.
- [ ] Rust/WASM compute backend and GPU renderer.
- [ ] Worker-based calculation queue and buffered operation streaming.
- [ ] Performance profiling on large images.
- [ ] Offline PWA cache.

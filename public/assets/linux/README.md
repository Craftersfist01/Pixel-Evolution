# Unkernel-Distro-Image

Put the Unkernel-compatible Alpine or Debian EROFS image here as:

- `alpine.erofs` (default), or
- configure another local URL with `data-unkernel-distro` on the root HTML element.

The image is deliberately not copied from the upstream project or fetched
automatically at runtime. Unkernel's browser SDK expects the browser app to
host a distro image itself, served with HTTP Range support. For a fully
offline installation, bundle this image with the app/PWA cache.

No distro image is committed in this repository.

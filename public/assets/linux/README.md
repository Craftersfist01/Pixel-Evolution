# Unkernel Alpine image

Run `npm run setup:linux` from the repository root.

The script downloads the Alpine EROFS image from the pinned official Unkernel release and verifies its SHA-256 checksum before writing `alpine.erofs` here. The binary is excluded from Git; do not commit it.

The Vite dev server serves the image locally. Keep the image in the deployed static assets (or PWA cache) if the app should boot Linux after deployment.

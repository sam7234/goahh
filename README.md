# HH Goa 2026 Builder ID Card Generator — Vanilla

Pure HTML/CSS/JavaScript. No React, no Node, no build step.

## Run

Just open `index.html` in a modern browser.

For a hosted version, upload the three files to any static host.

## Files

- `index.html` — page markup and CDN dependency declarations
- `styles.css` — responsive Goa/event visual design
- `app.js` — upload, HEIC conversion, cropper, title generation, Canvas rendering, download and X sharing

## Dependencies

Loaded from jsDelivr in the browser:

- `heic2any` for client-side HEIC/HEIF conversion
- `cropperjs` for drag/zoom crop controls

No package manager is required.

## Vercel / Netlify

Because this is static:

### Netlify
Drag the folder into Netlify Drop, or connect the Git repository. No build command or publish directory is required if the root is used.

### Vercel
Import the repository and use:
- Framework: Other
- Build command: leave empty
- Output directory: `.`

## X sharing

The generated PNG is local to the browser. X's Web Intent cannot attach a local file automatically, so the Share button opens X with the caption and `#FrameInGoa`. The UI tells the user to download and attach the PNG.

To support a true OG preview from a public share link, a backend/serverless image-hosting route would need to be added later. That is intentionally outside this zero-backend version.

## HEIC caveat

HEIC conversion requires the `heic2any` CDN script. The actual photo is still processed client-side and is never uploaded by this app.

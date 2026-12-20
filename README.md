# DiscRing

An in-browser circular photo-ring collage studio crafted for optical disc surface etching ([Disc Image Studio](https://github.com/JiaFeiMiao-K-Cat/DiscImageStudio)) and printable CD / DVD / Blu-ray artwork.

Arrange regular square or rectangular photos into an overlapping circular wreath around the disc center hole — with zero server uploads and full high-resolution export.

## Features

- **Stacked Photo Ring Layouts**: 5 instant presets (**Stacked Ring**, **Polaroid Wreath**, **Radial Fan**, **Double Ring**, **Organic Scatter**) with fine-grained controls for photo size, ring radius, aspect ratio, orientation, and organic angle/radius jitter.
- **Seamless Cyclic Weave**: Tucks the last photo naturally beneath the first so the ring closes with no visual seam.
- **Direct On-Canvas Editing**: Click any photo to drag/reposition, drag the top knob to tilt, double-click (or toggle Crop mode) to pan & zoom inside its frame, reorder via drag-and-drop, and undo/redo freely.
- **Optical Disc Presets & Etching Preview**: Built-in millimeter geometry matching Disc Image Studio (`CD-R/RW`, `DVD±R/RW`, `BD-R/RE`, `80 mm Mini Disc`, `Full Printable`, and `Custom`), live laser-etch reflectance & rainbow diffraction preview (`CD-R`, `DVD-R`, `Blu-ray`, `Monochrome`), turntable spin preview, and optional grayscale/contrast/brightness/gamma prep.
- **Framing & Inner Hub Text**: Print border, Polaroid, hairline, or frameless cards with customizable drop shadows, transparent/solid/radial disc backdrops, and curved inner-hub ring typography.
- **High-Resolution Static Export**: Export `1024` / `2048` / `3000` / `4096 px` PNG (with optional transparent outside/center hole), WebP, or JPEG, or copy directly to clipboard.
- **Trilingual & Material 3 Expressive UI**: Full **简体中文 / 日本語 / English** i18n, **Light / Dark / System** themes with circular view transitions, and 6 dynamic Material 3 accent seed colors.

## Tech Stack

- Vite + React + TypeScript
- `@material/material-color-utilities` for dynamic Material 3 tonal palettes
- Pure Canvas 2D rendering — outputs a 100% static website (`dist/`)

## Development

```bash
npm install
npm run dev
```

## Production Build (Static Site)

```bash
npm run build
npm run preview
```

The static build is emitted to `dist/` with relative asset paths (`base: './'`), ready to deploy to GitHub Pages, Cloudflare Pages, Netlify, or any static file server.

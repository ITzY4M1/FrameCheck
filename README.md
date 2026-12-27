# FrameCheck
https://frame-check-nine.vercel.app/

A privacy-focused visual regression testing tool for comparing website screenshots, detecting UI changes, and generating difference heatmaps — entirely in your browser.

## Features

- **Before / After comparison** with an interactive drag slider.
- **Overlay mode** with adjustable opacity.
- **Difference heatmap** to highlight changed pixels.
- **Sensitivity control** to tune pixel-difference detection.
- **Comparison statistics** including changed pixels, difference percentage, and average color distance.
- **Export** the generated heatmap as a PNG.
- **Broad image format support** — browser-native formats such as PNG, JPEG, WEBP, GIF, BMP, SVG, AVIF, and ICO, plus HEIC/HEIF and TIFF conversion. Animated images are compared as a still frame.\n- **Local processing** — images are decoded and compared in the browser. No image uploads, account, API key, or database required.

## Getting started

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production

```bash
npm run build
npm start
```

You can deploy this repository to Vercel with the default Next.js settings. No environment variables are required.

## How it works

FrameCheck decodes supported images locally, converts HEIC/HEIF and TIFF files to PNG in the browser, then draws both images to an HTML Canvas at a shared comparison size. It calculates per-pixel RGB distance and creates a heatmap from pixels that exceed the selected sensitivity threshold. Animated formats are compared using the browser-decoded frame. Camera RAW and other specialist formats are not guaranteed; support depends on the browser decoder.

## Privacy

Images are processed locally in the user's browser. FrameCheck does not send screenshots to a remote service. The current version does not include accounts, analytics, or a remote database.

## Tech stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS v4
- HTML Canvas API

## License

MIT

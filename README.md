# PixelNeX

PixelNeX is a friendly, local-first desktop app for shrinking image libraries while keeping control over format, dimensions, quality, and output. It is built for Windows first, with a portable codebase for macOS and Linux.

Your files stay on your computer. PixelNeX does not upload images or connect to WooCommerce. Original files are left in place, and optimized copies go to a separate output folder.

## Highlights

- Add images by dragging them in, selecting files, or scanning folders recursively.
- Export JPEG, PNG, WebP, or AVIF with adjustable quality and lossless options.
- Resize by width and height, choose a fit mode, and optionally sharpen resized images.
- Choose whether to retain image metadata and set a best-effort target file size.
- Review image dimensions, preview the source, track job progress, and see storage savings.
- Detect identical files in the current queue and avoid replacing existing output files.

## Get started

### Requirements

- Node.js 20 or newer
- npm

### Run from source

```powershell
npm install
npm start
```

### Build a desktop app

```powershell
npm run dist
```

The Windows build produces a portable executable. The build configuration also targets a macOS DMG and Linux AppImage when run on those platforms.

## Notes

Target file size is best effort: PixelNeX searches encoder quality settings but cannot guarantee an exact size or a particular visual-quality threshold. Supported inputs depend on the bundled image-processing library. Animated images are processed as a still image.

## Contributing

Issues and pull requests are welcome. Please include clear reproduction steps for bug reports and describe the expected behavior for feature requests.

## Security and privacy

PixelNeX processes images on-device and makes no network requests. The renderer runs with Node.js integration disabled, a restricted preload API, a Content Security Policy that blocks network connections, and main-process checks on IPC senders. Image metadata is stripped by default; retaining metadata is an explicit option.

Please report security issues privately to the repository owner instead of posting exploit details in a public issue.

## License

PixelNeX is available under the BSD 3-Clause License. See [LICENSE](LICENSE) for details.

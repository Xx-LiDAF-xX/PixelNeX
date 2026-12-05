# PixelNeX

PixelNeX makes it easy to shrink a batch of images and keep the settings in your hands. Add a few files or a whole folder, choose how they should look, and save the optimized copies to a folder of your choice. Your originals stay put.

## What you can do

- Add images with drag and drop, file picker, or a recursive folder scan.
- Save as JPEG, PNG, WebP, or AVIF.
- Adjust image size, quality, fit, sharpening, and metadata options.
- Try a preset or set a target file size (the target is best effort).
- Preview the original image and follow progress and space saved as the batch runs.

## Try it out

Install [Node.js](https://nodejs.org/) 20 or newer, then run these commands from the project folder:

```sh
npm install
npm start
```

## Build the app

```sh
npm run dist
```

On Windows, this creates a portable app. Builds for macOS and Linux are configured too; build on the platform you want to use.

## Working on PixelNeX

The app uses Electron for its desktop window and Sharp for image processing. The main process lives in `src/main.cjs`, the secure bridge in `src/preload.cjs`, and the interface in `src/`.

To make a change, install the dependencies, run `npm start`, and open a pull request when you’re ready. Bug reports with steps to reproduce and feature ideas with a little context are always welcome.

## A couple of handy notes

- Everything runs on your computer, and image metadata is removed unless you choose to keep it.
- Target size is a best effort; exact file size and visual quality can vary by image and format.
- Animated images are processed as still images.

## License

PixelNeX is open source under the [BSD 3-Clause License](LICENSE).

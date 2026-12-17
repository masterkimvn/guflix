# GUFLIX animation showcase

## Stories

### The Planet No One Could See

[![Mina, Gio and the observatory lamp in a silent preview.](docs/media/demos/exoplanets-loop.webp)](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4)

**[Watch with sound · 18.8 seconds](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4)**. Mina reaches for the lamp. Gio arrives, they change their viewpoint, and the lamp becomes a star. A custom GUWHAT opening with 2D acting and a moving 3D character. English dialogue and captions. The loop above is a silent, shorter cut.

### A Christmas Pause

[![Two small characters approach to pass a lantern in a stylized winter field.](docs/media/demos/christmas-pause.webp)](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/christmas-truce.mp4)

**[Watch · 21 seconds](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/christmas-truce.mp4)**. One character carries the light into the shot. The other takes it, and the warm pool of light moves with the prop. Watch the hands and faces, not how many figures are in the background. The lantern exchange is an imagined action, not a documented incident. Unofficial local truces did occur in parts of the Western Front at Christmas 1914. [National Army Museum timeline](https://ww1.nam.ac.uk/timeline/christmas-truce/). No archival footage.

## Motion Lab

**[The Two Banners · 21 seconds](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/two-banners.mp4)** is a fictional, non-graphic crowd-motion study, not a historical reconstruction. Watch the groups enter, make brief contact, recoil and separate, with cloth and camera following different rhythms. This is the technical sample, not the lead story.

All three are **16:9 showcase clips**; the bundled GUFLIX template workflow still renders **9:16**. The Christmas and Banners scenes are editable custom Three.js examples, with synthesized original instrumental beds. The GUWHAT opening is export-only.

## Run the two custom 3D scenes

Use the normal [GUFLIX setup](README.md#quick-start) first, including Chromium, Node, FFmpeg and npm dependencies. The optional Three.js dependency installs under ignored `local/`. On Linux from the repository root:

```sh
npm install --prefix local --ignore-scripts --no-audit --no-fund three@0.187.0
NODE_PATH="$PWD/local/node_modules" ./node_modules/.bin/esbuild examples/animation/stage.mjs --bundle --format=iife --outfile=examples/animation/bundle.js
node examples/animation/render.mjs truce local/animation/christmas-truce.mp4
node examples/animation/render.mjs banners local/animation/two-banners.mp4
```

Requires Python 3 for original procedural audio. Use the stock Chromium sandbox; only use `STUDIO_CONTAINER=1` inside a trusted isolated container that lacks suitable sandbox support. The source scenes use original primitive-built characters and sets, no model download, paid API, or remote request at render time. The bundle is generated locally and should not be committed. The GUWHAT opener is an export-only example; the private character/brand source kit is not distributed with it.

Try a larger change after one shot works: change the camera path in `stage.mjs`, swap lighting, or stage a new prop action. Read [Start with Dot](DOT.md) and [ten use cases](USE_CASES.md) to draft a fresh story instead of copying a film. Different stories can reuse the same cast and sets; there aren't hundreds of pre-rendered films in the repo.

## Grow the library together

- **Star:** Open [GUFLIX on GitHub](https://github.com/masterkimvn/guflix) and press **Star** if you'd like to follow the project.
- **Share:** Send the [gallery link](https://github.com/masterkimvn/guflix/blob/main/DEMOS.md) to a teacher, creator, developer, or animation club that could use it.
- **Build:** Pick one reusable character move, a slow camera reveal, a set or a new story prompt. Follow [CONTRIBUTING.md](CONTRIBUTING.md), add a clean example, state the rights and dependencies, and show one before/after or a reproducible preview command. Use the [three PR outlines](SHOWCASE.md#three-useful-pull-request-outlines) if you want a starting point.

The open-source license applies to the first-party code and original neutral examples. Reserved GUSHORT/GUWHAT marks and the Gio character in the GUWHAT video remain the owners' property; the public cut does not distribute the source model, private portrait, or owner soundtrack. See [LICENSE](LICENSE) and [NOTICE](NOTICE.md).

## Sound design lab

[Watch *The Dropped Part* (5.5 s)](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/sfx/workshop-contact.mp4): a hand slides, a metal part falls, and it rattles. No narration or music. Use [the audio guide](SOUND_EFFECTS.md#hear-a-scene) for the three audible location demos and their editable cue sheets.

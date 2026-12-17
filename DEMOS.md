# GUFLIX animation showcase

Three short exports to show what moves, not just what a template looks like. Clip links point to the versioned MP4 files in this public repository.

| Demo | Watch | Type |
| --- | --- | --- |
| **The Planet No One Could See** | [18.8 s · MP4](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4) | GUWHAT story opening: a 2D girl troubleshoots a lamp, a 3D guide arrives, and the lamp becomes a star. Public cut has spoken English and English captions. |
| **A Christmas Pause** | [21 s · MP4](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/christmas-truce.mp4) | Historical dramatization. Independently made, stylized 3D scene; no archive footage. In parts of the Western Front, unofficial local truces took place at Christmas 1914, not a front-wide armistice. [National Army Museum timeline](https://ww1.nam.ac.uk/timeline/christmas-truce/). |
| **The Two Banners** | [21 s · MP4](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/two-banners.mp4) | Entirely fictional, non-graphic miniature clash. Procedural characters, animated banners, camera changes, and dust. No real army, battle map, or tactical reconstruction. |

![Rendered stills from the three short animation demos.](docs/media/demos/showcase.webp)

The two 21-second studies include a synthesized original instrumental bed. All three are **16:9 showcase clips**. The default GUFLIX template CLI still renders **9:16** videos. The two editable landscape scenes use a separate local Three.js example; they don't imply that the standard JSON brief renders skeletal animation or full films automatically.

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

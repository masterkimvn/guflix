# Authoring contract

Use npm run studio -- help to see commands. Use npm run studio -- list followed by a search term such as data, sports, route, photo, entertainment, evidence, news, science, comparison, process or maps. The starter command accepts a preset name without a prefix.

    npm run studio -- new my-window lens
    npm run studio -- new my-stat dial
    npm run studio -- new my-route relay
    npm run studio -- new my-stage clapper

## Start with a video profile

See the [ten genre playbooks](docs/video/README.md) and run `npm run studio -- profiles plan history` for a shot sequence and compatible model IDs. The [profile catalog](video-profiles.json) references registered layouts; it does not add paint code or loosen the brief schema. Optional model stills only feed photo slots. Reference map layers are not render inputs.

## Folder and timing

Each new folder under local holds starter.json, encore.json, a templates directory and an owned sample image. The command refuses existing directories. Names are lowercase, start with a letter and take 2–32 letters, digits or hyphens. A scene with layout "custom:my-window" loads templates/my-window.json relative to its brief. The same file can serve many briefs. Use "board:prism" for a registered design without customizing it.

A template is plain JSON, version 1. No executable expressions, imports, remote media or unknown keys. This is a valid lens template.

    {
      "version": 1,
      "preset": "lens",
      "shape": "diamond",
      "direction": "left",
      "zoom": 18,
      "enter": 36,
      "hold": 34,
      "easing": "smooth"
    }

The timeline runs at 30 fps. Enter sets the movement duration in frames (12–90). Hold reserves a minimum stable reading interval (12–120). The answer fades in over nine frames after entry. Scene frames must cover enter + 9 + hold. Extra time extends the hold. Direction is left or right. Smooth eases both ends, out slows toward the landing. Each seek calculates from absolute frame time.

| Preset | Extra settings | Brief slots |
|---|---|---|
| lens | shape circle or diamond, zoom 0–30 percent | image, context, credit, rights |
| relay | bend 0–170 pixels | left, right |
| dial | rings 1–4 | integer value 0–100, unit |
| board | design from the first-party list | See below |

All boards use the same timing contract. Data boards need integer value 0–100. Other boards require left and right strings up to 18 characters. Some use only part of the supplied pair. Photo boards also need the four image fields. Direct boards use 36 entry and 18 hold frames. The gallery shows their actual crop. Short labels work best. A decorative graphic is not a measurement. Inspect geometry before using it to make a quantitative claim.

Use an image filename only, stored beside the brief. Images are limited to 32 MiB. Symlinks, paths, remote URLs, unsupported extensions and invalid signatures are rejected. Use trusted local media and a supported JPEG, PNG or WebP. File signatures do not guarantee safe decoding. Cite public HTTPS evidence in url for every production scene. Links are metadata. Check permissions separately. Never put keys in files. Only use trusted checkouts for rendering.

## Contribution path

1. Start with an example and an editorial purpose. A new named preset must introduce a meaningfully different composition or action. Supply two different briefs and a small owned sample.
2. Keep creator contributions to JSON under a reviewed examples folder. Adding an engine-level painter is a separate code review in src/boards.js. Register a unique id with a purpose. Never evaluate user code or inject supplied HTML. Do not vendor media or load a network image.
3. Run npm test, npm run gallery and a full preview. Check phone crops, motion direction, quiet holds, source visibility and replay. Document before/after frames and the situations where the design would mislead. The gallery verifies three sampled stage crops and repeated middle-frame seeks. It cannot establish editorial quality or licensing.
4. Keep generated media local. For a new example explicitly update the audit allowlist after rights review. Never bypass the scan. Keep a motion log in local with project, release, test command, visual result, reuse notes and limitations.

The starter is usable without a model or paid API. See [contributing](CONTRIBUTING.md) and [notices](NOTICE.md) before sharing changes.

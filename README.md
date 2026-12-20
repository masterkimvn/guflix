# GUFLIX

[![Mina notices a shadow, Gio helps her change angles, and the desk lamp match-cuts into a star. Watch the full opening with sound.](docs/media/demos/exoplanets-loop.webp)](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4)

**From a story idea to an animated scene. Render locally, no paid API.**

**[▶ Watch the opening with sound](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4) · [Try with Dot](DOT.md#copy-this-into-your-dot-chat) · [Star on GitHub](https://github.com/masterkimvn/guflix)**

**[Find assets](#find-an-asset-before-rendering) · [AI agent playbook](AGENT_PLAYBOOK.md) · [Developer guide](DEVELOPING.md) · [Demos](DEMOS.md)**

**[GUFLIX 1.0.1 distribution](RELEASE.md) · [Changelog](CHANGELOG.md)**

**[Dated maintenance history](CHANGELOG.md#maintenance-history) · [Build the 27-second Two Lights demo](HARBOR.md) · [Maintenance plan](MAINTENANCE.md)**

### Narrated scenes in 1.0.1

**Choosing a checkout.** Use `v1.0.1` below for stable behavior. For [unreleased features](CHANGELOG.md#unreleased), substitute `--branch main` in the clone command. Both report `1.0.1`. Run `node scripts/cli.js scene help` and look for `--sounds`, `--gaps`, `--sources` and `--dimensions` on main.

[Download the 1.0.1 archive and checksum](https://github.com/masterkimvn/guflix/releases/tag/v1.0.1) or use the tagged source below. This version adds `scene`, `cues` and `qa` to the 1.0.0 CLI. With Node.js 22+ and a POSIX shell, check for the specific render options before running the [scene walkthrough](SCENES.md).

```sh
git clone --branch v1.0.1 https://github.com/masterkimvn/guflix.git guflix-101
cd guflix-101
help_text=$(node scripts/cli.js scene help) &&
  printf '%s\n' "$help_text" | grep -F -- 'render DIR [--scene ID] [--portrait]'
```

If the check fails or prints no matching line, verify your checkout. The walkthrough assembles an existing 3D clip with narration. Creating 3D animation is a [separate workflow](DEMOS.md). The demo requires a manually supplied Earthrise photo, ffprobe and FFmpeg with libx264 and Flite voices awb and slt.

### Prompt → brief → MP4

Copy this into your dot chat:

```text
Read DOT.md and AGENTS.md at https://github.com/masterkimvn/guflix.
Use the science profile for a short vertical video about why a shadow
moves. Give me the script and shot list first. If a render computer
is available, show me a local preview. Don't publish it.
```

[Pick a profile and get an editable brief](DOT.md#what-runs-where) → [Preview your MP4 with the local renderer](#quick-start). New briefs start with replaceable demo content. The featured 16:9 opener above is a custom production export; this quick start makes a separate **9:16** clip.

**[MIT](LICENSE) · 214 motion choices · 10 playbooks · [3,107 optional 3D models](ASSETS.md) · [218-sound SFX v2 pack](SOUND_EFFECTS.md#download-the-full-guflix-sfx-v2-pack)**
Reuse layouts and assets across hundreds of possible stories. No GUFLIX subscription, paid API key or forced watermark.

## Animation showcase

**Stories.** [The Planet No One Could See](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/exoplanets-opener.mp4) follows Mina and Gio from a desk lamp to a star. [A Christmas Pause](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/christmas-truce.mp4) tells a 21-second story around one lantern passed from one character to another.

**[Motion Lab](DEMOS.md#motion-lab).** [The Two Banners](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/demos/two-banners.mp4) is a 21-second fictional crowd study, with animated cloth, camera movement, and non-graphic contact. [Run the editable Three.js scenes](DEMOS.md#run-the-two-custom-3d-scenes) to test a camera, a prop handoff or a crowd on your own computer.

[See all clips and credits](DEMOS.md) · [Share with another maker](https://github.com/masterkimvn/guflix/blob/main/DEMOS.md) · [Contribute a scene or a test](CONTRIBUTING.md)

## Start with Dot

Give your dot [this repo](https://github.com/masterkimvn/guflix) and one idea. Ask for a short script and shot list first; if a render computer is available, ask it to build one scene you can watch. No GUFLIX subscription or paid API is required.

**[Copy the starter prompt](DOT.md#copy-this-into-your-dot-chat) · [See ten use cases](USE_CASES.md) · [Share a demo or contribute](SHOWCASE.md)**

GUFLIX renders vertical motion-layout videos locally. Optional 3D models can become illustrated stills in the cut; a fully animated 3D film needs a separate rig and render workflow. Access and limits for your dot and its computer are separate.

## Video production skills

[Choose a practical skill](docs/skills/README.md) for storyboarding, hand contact, camera moves, asset research, sound or phone review. Try the six-second ferry exercise with a silent preview or your own scratch narration.
See [local review tools](REVIEW.md) for cue validation, SRT, media QA, paired lantern views and catalog license filters. The [unreleased captions command](REVIEW.md#check-existing-subtitles) checks imported SRT files and exports WebVTT offline.
Try the [33-second scene workflow](SCENES.md) to compile a draft, prepare credited visuals, bind WAV takes and export a mixed film.

## Quick start

Use Linux with Node 24, npm, Chromium, FFmpeg 7 with ffprobe and H.264/AAC support, and a system font such as Liberation Sans. Rendering uses two CPU workers. No discrete GPU or paid service is required.

```sh
git clone https://github.com/masterkimvn/guflix.git
cd guflix
npm ci --ignore-scripts --no-audit --no-fund
npm start
```

Open `dist/episode.mp4` and `dist/review.png`. Copy them before rendering again. Each run replaces both files.

**What you’ll see** — [Night at the observatory](docs/media/demo.gif) follows a fictional visit in eight shots. The linked GIF is a silent, reduced-size preview of the full 22.1 seconds. The local MP4 plays at 30 fps with synthesized chimes. Compare [the brief](examples/showcase.json) with [eight exported frames](docs/showcase.png).

<details>
<summary>Setup and troubleshooting</summary>

Run `npm run setup` to check installed programs. Set `HYPERFRAMES_BROWSER_PATH` if Chromium is outside PATH. Use a writable home directory and npm cache. Installation needs registry access or a populated cache. The scoped package targets GitHub Packages.

Linux is the tested platform. Minimum hardware requirements and other operating systems remain unverified. Allow memory for Chromium and disk space for temporary frames. Only in an isolated, trusted container without Chromium sandbox support, `STUDIO_CONTAINER=1` disables the sandbox for gallery and seek tests.

</details>

## Browse templates

![Eight gallery crops showing prism, speed-gauge, gear-train, city-block, proof-sheet, popcorn, base-steal and dna-ladder.](docs/media/sampler.webp)

Generate a searchable gallery with three sampled frames per choice.

```sh
npm run gallery
```

Open `dist/gallery.html` locally. Search for a purpose such as **sports**. Use **First**, **Mid** and **Last** to compare the motion. Select **Add to cut** on 2–40 boards in playback order. The gallery writes a command you can copy into your terminal.

![Screenshot of the offline scene picker filtered to sports. Finish line and formation are selected, with the generated mix command above them.](docs/media/gallery.webp)

Try the two boards selected above.

```sh
npm run studio -- mix my-cut finish-line formation
npm run studio -- preview local/my-cut/cut.json
```

Edit the placeholder questions, answers and labels in `local/my-cut/cut.json`. Choose a fresh folder name to assemble a different sequence. For terminal search, try `npm run studio -- list evidence`.

<details>
<summary>How the 214 choices are counted</summary>

| Board family | Choices | Examples |
|---|---:|---|
| Evidence | 20 | Transcript, redaction |
| Comparison | 20 | Tradeoff, equal areas |
| Data | 20 | Seat plan, speed gauge |
| Process | 20 | Conveyor, decision gate |
| Photo | 20 | Proof sheet, jigsaw |
| Sports | 20 | Relay baton, court arc |
| Entertainment | 20 | Projection, ticket tear |
| Science | 20 | Prism, crystal |
| News | 10 | Dateline, dispatch |
| Travel | 10 | Switchback, metro |
| Maps | 10 | City block, inset map |
| Timeline | 10 | Interval, deadline |

The 200 boards share a drawing engine. Three configurable presets (lens, relay and dial) and 11 native layouts in [the sampler](examples/demo.json) bring the total to 214. The [catalog](catalog.json) lists another 22 reference ideas outside that count.

On Linux, all 214 choices passed sampled-frame and backward replay checks. Full MP4 tests cover representative compositions only.

</details>

## Design a template

A template controls how a shot moves. An episode supplies what it says. Change the opening shape once and use the same reveal in several stories.

![Four real frame crops from the lens preset at scene frames 6, 16, 26 and 57. A diamond opens onto the observatory illustration and settles into a full image.](docs/media/frames.webp)

Create a reusable lens and render its first episode.

```sh
npm run studio -- new night-lens lens
npm run studio -- preview local/night-lens/starter.json
```

In `local/night-lens/templates/night-lens.json`, change `shape` to `"diamond"`, `direction` to `"left"` and `zoom` to `24`. Keep the remaining fields. Render the second brief with the first as a history check.

```sh
npm run studio -- preview local/night-lens/encore.json local/night-lens/starter.json
```

![Workflow diagram showing the changed lens settings, the preview command and a vertical frame from the rendered workshop episode.](docs/media/workflow.webp)

The diagram shows a settings excerpt and the shorter command without history checking. Use the [authoring guide](TEMPLATES.md) for timing, allowed fields and additional presets.

## Bring your own story

- **Evidence** — Remove demo mode for factual episodes. Provide a public HTTPS citation per scene and verify the claim yourself. Treat maps and explanatory diagrams as schematic.
- **Images** — Store a cleared image beside the brief. Include credit, context and rights. The sample [observatory drawing](examples/dome.svg) is original artwork.
- **Narration** — Point `VOICE_PATH` to a trusted WAV, M4A, MP3 or FLAC that fits the cut. Time the pauses to scene lengths and add optional captions manually.
- **Playback** — Canvas computes each pose from the absolute frame. HyperFrames captures Chromium frames and FFmpeg assembles the MP4. Review cuts, timing, credits and legibility on a phone.

## Contribute

Have a story that needs a different visual explanation? [Propose a scene](CONTRIBUTING.md) with two example briefs, or [report a reproducible issue](.github/ISSUE_TEMPLATE/bug.md). Run `npm run ci` for validation, template reuse, ordered assembly and browser gallery tests. Run `CHECK_SEEK=1 npm start` to check timeline replay. See the [maintenance checklist](READINESS.md).

## Credits and licenses

Built by [GUSHORT](https://gushort.com) · Created by [Master Kim](https://masterkim.io.vn) · [@masterkimdp](https://x.com/masterkimdp)

The [MIT license](LICENSE) covers first-party code, templates, documentation and original examples. The [GUFLIX logo](docs/media/guflix.svg) and GUSHORT tile appear here with permission from their respective owners. Both marks, including their use in the cover, are excluded from the MIT grant. Ownership remains with the respective owners. No logo or backlink is required in your videos. See [third-party notices](NOTICE.md).

## Find an asset before rendering

One offline index spans profiles, layouts, optional 3D models, maps, sounds, and sound-scene demos.

```sh
npm run discover -- search apple --kind model
npm run discover -- search "mưa" --kind sound --json
npm run discover -- show profile space
npm run sfx -- browse
```

No setup beyond Node and a clone for these commands. Optional models still need their verified packs. See the [AI agent playbook](AGENT_PLAYBOOK.md) for exact-ID handoff and the [developer guide](DEVELOPING.md) to extend the studio.

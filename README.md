# GUFLIX

**Turn a question, a source and a few lines of JSON into a vertical video.**

[Project website](https://gushort.com) · Created by [Master Kim](https://masterkim.io.vn) · [@masterkimdp](https://x.com/masterkimdp)

Free, open-source toolkit for creating vertical videos with reusable motion templates. Create your own templates and render 9:16 MP4s locally. No subscriptions, API keys, or paid APIs. Built by GUSHORT.

[MIT license](LICENSE) for first-party work · [Third-party notices](NOTICE.md) · [Maintainer checklist](READINESS.md)

![Eight frames from a fictional observatory visit showing the venue, a street route, opening hours, a ticket, a prism, a seating chart, a constellation and a snow plan](docs/showcase.png)

The [showcase brief](examples/showcase.json) uses an original illustration, synthetic chimes and fictional data. Its eight shots run for 22.1 seconds. Swap the content or bring your own local narration and photos. The renderer adds no watermark, author credit or backlink.

## Render your first cut

Clone this repository or extract its source archive. Run the commands from the directory containing package.json.

```sh
git clone https://github.com/masterkimvn/guflix.git
cd guflix
```

For Linux development, use Node 24 with npm, Chromium, FFmpeg 7 with ffprobe and H.264/AAC support, and a sans-serif system font such as Liberation Sans. The renderer uses two local workers and CPU capture. Allow memory for Chromium and disk space for intermediate files. No discrete GPU is required. Linux is the tested platform. Other systems and minimum hardware limits remain unverified.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm start
```

Open [the MP4](dist/episode.mp4) and [the review sheet](dist/review.png) locally after rendering. Each run replaces these outputs. Copy them before the next run. The npm private flag prevents accidental registry publication. It does not restrict use of this source. Run `npm run setup` to diagnose missing programs. Set HYPERFRAMES_BROWSER_PATH if Chromium is outside PATH. Use a writable home directory and npm cache. Installation needs registry access or a populated cache. In an isolated container that cannot launch the Chromium sandbox, STUDIO_CONTAINER=1 disables it for gallery and seek tests. Use only trusted local files.

## Pick a sequence visually

```sh
npm run gallery
```

Open [dist/gallery.html](dist/gallery.html) locally after generation. Search a purpose, switch between First, Mid and Last, then tick **Add to cut** on 2–40 boards in playback order. Copy the displayed command. For example, try a photo reveal, directions and a seating plan.

```sh
npm run studio -- mix my-cut proof-sheet city-block seat-plan
npm run studio -- preview local/my-cut/cut.json
```

The mix command creates a working draft with placeholder questions and the sample drawing. Edit the brief to tell your story. Choose a fresh folder name for a different sequence. The gallery runs from disk, makes no uploads and uses the original example illustration.

## Choose among 214 runnable layouts

| Board family | Choices | Examples |
|---|---:|---|
| Evidence | 20 | Transcript, redaction |
| Comparison | 20 | Tradeoff, shared area |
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

The 200 boards share a drawing engine. Three configurable motion presets (lens, relay, dial) and 11 native layouts in [the sampler](examples/demo.json) bring the total to 214. On Linux, all 214 choices passed three sampled stage frames and a backward replay check. Full MP4 tests cover representative compositions only. The [catalog](catalog.json) also lists 22 reference-only ideas. Zero external registry scenes count toward the total. The adapted accent is a separate component.

## Make a reusable template

```sh
npm run studio -- list evidence
npm run studio -- new night-lens lens
npm run studio -- preview local/night-lens/starter.json
```

Change shape to "diamond", direction to "left" and zoom to 24 in local/night-lens/templates/night-lens.json. The next episode reads that same definition with a new story.

```sh
npm run studio -- preview local/night-lens/encore.json local/night-lens/starter.json
npm run studio -- new my-prism prism
npm run studio -- preview local/my-prism/starter.json
```

Use [the authoring contract](TEMPLATES.md) for timing and slots. For a factual episode remove demo mode and supply public HTTPS citations. Check each source yourself. Provide a local image beside the brief with credit, context and rights. Add an optional caption per scene. Set VOICE_PATH to a trusted WAV, M4A, MP3 or FLAC that fits the cut. Place pauses in the audio to match the scene frames. No automatic transcription or speech generation is included.

## How it works

The CLI validates the brief and local files. Handwritten Canvas painters calculate poses from the absolute frame. A small local clock exposes absolute time to HyperFrames, which captures Chromium frames and FFmpeg assembles the final audio and picture. The verifier checks stream timing and generates a review sheet. Inspect text, cuts, data interpretation and audio before use. Schematic maps and illustrative diagrams do not establish real measurements.

Run `npm run ci` for local validation, template round trips, ordered assembly and browser gallery tests. Use `CHECK_SEEK=1 npm start` for an additional timeline replay check. See [contributing](CONTRIBUTING.md), [the issue form](.github/ISSUE_TEMPLATE/bug.md) and [maintenance checklist](READINESS.md).

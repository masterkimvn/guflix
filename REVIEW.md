# From a scratch read to a render check

Run from an initialized project. The installed CLI equivalents are `guflix cues` and `guflix qa`. Both print JSON and exit nonzero on failure. Use local trusted inputs. Media checks require FFmpeg and ffprobe on PATH.

## Time the fictional ferry story

```sh
mkdir -p local
sample=docs/skills/narrator-first
npm run -s cues -- "$sample/brief.json" "$sample/cues.json" --srt local/ferry.srt
```

Use a new SRT filename on each run. The [sheet](docs/skills/narrator-first/cues.json) contains fps 30 and a nonempty cues array. Each cue needs absolute integer start (inclusive) and end (exclusive), the matching scene layout, spoken line, picture action, camera direction and asset description. Optional sound and sfx are strings. Keep text single-line without angle brackets. Gaps and multiple phrases per scene are fine. Split at scene boundaries. The JSON handoff preserves frame numbers while SRT rounds to milliseconds. These are editorial instructions. Only the brief drives rendering.

Record both lines in local/scratch.wav from timeline zero, second line starting at 3 seconds, ending by 6 seconds. Review the read with picture before adding music.

```sh
npm run -s cues -- "$sample/brief.json" "$sample/cues.json" --voice local/scratch.wav
VOICE_PATH=local/scratch.wav CHECK_SEEK=1 npm run studio -- preview "$sample/brief.json"
npm run -s qa -- dist/episode.mp4 --aspect 9:16 --duration 6 --frames 180 --voice local/scratch.wav
```

The sheet check requires the stem to extend past the last cue start and fit the timeline within 10 ms. Listen for the word “pier” before the change to the timetable. A padded tail can pass duration checks even if a line is missing.

## Check existing subtitles

On `main`, inspect a UTF-8 SRT from any editor without uploading it or modifying the original. Supply the final video duration in seconds if known:

```sh
node scripts/cli.js captions local/episode.srt --duration 29.6 --vtt local/episode.vtt
```

The command returns JSON. It fails on broken timings, overlap, out-of-order cues, missing text or timestamps past the supplied duration. It warns when a cue exceeds 20 characters per second, a line exceeds 42 characters, or there are more than two lines. Adjust the first two thresholds with `--max-cps` and `--max-line`; characters are counted as visible Unicode clusters, including spaces. Warnings do not block export. The optional WebVTT export removes basic SRT style tags, escapes literal markup, and never overwrites a file. This does not align text to speech, measure pixel widths, detect faces, or burn captions into the video. Review actual placement and sync on a phone before posting.

#### Adjust one cue after listening

```sh
guflix captions original.srt --duration 12.5 --retime 2:2150:3400 --srt revised.srt
```

This sets the second cue's start and end on the SRT timeline in milliseconds.
Use cue position (one-based, in file order), not the printed SRT number.
The command reports the previous and new timing and validates the whole result:
no output is created for overlaps, invalid ranges or cues past a supplied
duration. Originals and existing destinations are never overwritten. The
export keeps authored numbering, dialogue and markup and normalizes newlines
and cue separators. Review again, then use a separate call for VTT or MP4.

## Attach soft subtitles to an MP4

```sh
guflix captions approved.srt --video input.mp4 --mux captioned.mp4
```

Uses local FFmpeg and ffprobe. Copies the first video and all existing audio streams without re-encoding; creates a selectable MP4 subtitle track from the validated SRT. It does not burn captions into the picture or preserve existing subtitle/data tracks. The chosen video track must start at zero and have a known duration. The output must not exist. Not every player or upload platform displays embedded subtitles; verify playback where you will use it or export a sidecar.

## Interpret QA

QA decodes the first video and first audio stream if present. Expected display aspect allows 0.1% relative error, video duration allows one average frame, and decoded frame count must match exactly when specified. Supply --require-audio to reject missing or quiet program audio. With --voice the program and separate audio-only stem must both peak above −60 dBFS and the stem must fit within one frame of overrun. Without either switch silent animation is valid. Each probe or decode has a five-minute timeout. Use known frame counts for constant-rate exports.

A click or music alone can pass the signal test. Listen to the exported mix for masking, missing words and clipping. Verify sync and subtitle readability on the intended device. Run `npm run test:media` for synthetic tone, silence and invalid-input checks.

## Inspect the lantern

Build the optional Three.js bundle following [DEMOS](DEMOS.md) after editing the stage. Use a fresh prefix because review files are replaced.

```sh
node examples/animation/render.mjs truce local/lantern contact
node examples/animation/render.mjs truce local/detail contact 13.68,13.99,14.01,14.32
npm run test:contact
```

Contact mode writes paired JPEGs plus a JSON report instead of a movie. Default samples span 13.60–14.40 s at 0.20 s intervals. Supply up to 60 increasing times in [0,21) seconds. Compare the moving production camera with a fixed side view. Check the fingers and silhouette as the light changes hands. The report measures the prop origin against both authored anchors in scene units and rechecks the first pose after seeking back. Zero endpoint distance does not establish continuous mesh contact. No IK, rig generation or lip-sync is performed.

## Review a follow camera in both aspect ratios

After rebuilding the optional demo bundle, try the same transfer from a separate camera that follows the prop through the handoff:

```sh
node examples/animation/render.mjs truce local/follow camera 13.6,13.8,14,14.2,14.4
```

This writes a landscape and a portrait still for each requested time plus a JSON report with the prop and hand anchors projected into the frame. The separate `-framing.json` report checks projected bounds for the lantern and both hand meshes at every 24 fps frame of the follow arc, including the adjacent frames. The test allows ±0.8 in normalized screen coordinates and checks that the bounds are between the near and far planes. This is a margin for this shot, not a platform safe-area guarantee. The camera follows a short, continuous arc, and reacquiring a frame after a seek must reproduce the original still. The follow view also previews an authored look down at the lantern and a glance toward the other figure after transfer; the report includes both heads’ turns. Use the existing fixed side view to inspect contact; keeping the anchors in frame does not verify finger contact or occlusion. Camera mode previews stills only and does not change existing movie exports.

## Narrow a local search

```sh
npm run -s discover -- search --kind model --license CC0-1.0 --limit 3 --json
npm run -s discover -- search --kind sound --license CC0-1.0 --limit 3 --json
```

License IDs match exactly ignoring case before ranking. Missing license fields are excluded. Verify rights at source and check optional packs locally.

## Design decisions

- [Three.js AnimationMixer.setTime](https://github.com/mrdoob/three.js/blob/dev/src/animation/AnimationMixer.js) resets action time before evaluating a seek. Keep absolute seconds for reproducible comparisons. The sample uses procedural transforms so adding clip playback would introduce a second clock.
- The [doorlessai camera example](https://github.com/doorlessai/explainer-video/blob/main/styles/geopolitics-chokepoint/demo/index.html) keeps attention on a spatial anchor during moves. Keep the handoff as the reference point and add a locked angle to expose occlusion. No upstream runtime or artwork is needed.
- [ffprobe stream fields](https://ffmpeg.org/ffprobe.html#Main-options) describe metadata. Count frames through decode to catch mismatches. [FFmpeg volumedetect](https://ffmpeg.org/ffmpeg-filters.html#volumedetect) measures sample levels at 16-bit precision. Keep speech review manual because peak levels contain no linguistic information.

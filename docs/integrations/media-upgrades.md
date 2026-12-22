# GUFLIX media production upgrades

Status: accepted backlog. Items marked Planned/Lab are not shipping capabilities. Keep any required dependency, format or default change off main until regression checks pass. Do not publish a release, enable a hosted service or start a recurring job as part of this work.

## Phase 1: playback, audio and review

| ID | Status | Deliverable | Acceptance |
| --- | --- | --- | --- |
| BASE | Planned | Evaluate [HyperFrames 0.10.58](https://github.com/heygen-com/hyperframes/releases/tag/v0.10.58) against the version pinned in GUFLIX. Update the exact pin and shrinkwrap only if the comparison passes. | Same example renders and duration; no cue regressions; compare frame count, audio stream and text placement. Test actual iOS seeking separately; do not call Chromium emulation Safari. |
| A0 | Caption mux and source-audio opt-in implemented on this branch | Preserve the original audio bitstream for caption-only muxing when compatible; add explicit opt-in to retain selected MP4 source audio in the environment bus. | Test a clip with known audio and a silent clip. Caption-only keeps compressed packets for the passthrough case; the scene path honors in-point and boundaries, defaults to current behavior and never doubles narration. |
| A1 | Local waveform/video seek, cue looping and separate CLI retiming tested | Read-only browser player: select a matching MP4 and click the waveform to seek. A selected subtitle cue can loop. Adjust an exact cue with `guflix captions --retime`, then reload the revised SRT. | New SRT (or VTT in a second call), before/after timing, no overwrite, and standalone review without CDN. Editing directly in the player remains planned. |
| A2 | WAV report and level-matched listening previews tested | Separate dialogue, music, Foley and environment analysis using [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html); report loudness and peaks and provide a level-matched A/B. | Test silent and clipped fixtures; never rewrite input or auto-apply a mix from the report. |
| A3 | Offline cue handoff, duration/license search and reviewed onset tested | Search/play the optional SFX pack in the scene workflow. Pick by material, action, length and license; align a manually reviewed source sample to a scene frame. | One bundled and one installed optional-pack sound play at the selected scene frame and retain provenance. Missing pack produces actionable guidance without implicit download. |
| A4 | Local English runner and file adapter tested; draft ASR planned | Separate reviewed-script alignment ([audio.cpp](https://github.com/0xShug0/audio.cpp)) from draft transcription without a script ([whisper.cpp](https://github.com/ggml-org/whisper.cpp)). Import a reviewed result first; keep engine invocation opt-in. | Unknown words stay marked for review; test monotonic timestamps and language support on a known clip. Review model-weight licenses, not only code licenses. Original WAV and script are immutable. |
| A5 | Local reference/profile binding tested; voice synthesis remains external | Voice profiles with project-local sample, voice identifier, speed and pronunciation notes. | A missing voice or changed settings are visible before render; never fall back to a different voice silently. Public fixtures use original or cleared samples only. |

### Keep a character voice consistent

For a used character in `voices.json`, retain the existing approved
`engine`, `model`, `preset` and `provenance` fields. Optionally add
`"reference": {"voiceId":"local-host","speed":1.05,"sample":"host-ref.wav","consent":true,"pronunciation":[]}`.
Use a project-local PCM WAV up to 30 seconds with permission. The scene
plan shows the resolved settings. The build binds those settings and a
fingerprint of the sample to approved takes; replacing the sample or
changing settings makes the old approvals stale. GUFLIX does not clone
voices, contact a service, or verify that a rendered take matches the
sample. Listen and approve each take, and do not distribute private
voice samples or unreviewed project metadata.

## Measure a rendered mix without changing it

Pass the output directory from `scene render` (a full build or a scene preview):

```sh
guflix scene mix-report BUILD_DIR
guflix scene mix-report BUILD_DIR --waveform > mix-waveform.svg
guflix scene mix-report BUILD_DIR --player > mix-review.html
guflix scene mix-report BUILD_DIR --player --captions INPUT.srt > cue-review.html
guflix scene mix-report BUILD_DIR --window 295 305 > mix-detail.svg
```

The JSON report measures dialogue, music, Foley, environment and the final **WAV**
mix separately using local FFmpeg. It reports integrated LUFS, sample peak (dBFS)
and true peak (dBTP). A silent signal has no finite peak; `null` integrated
loudness alone does not mean silence (short or gated audio may not have a
measurement). Peak warnings are review prompts, not proof of audible clipping.
This command does not alter levels or measure the encoded AAC export.

For A/B listening, run `guflix scene mix-compare BUILD_A BUILD_B NEW_DIR`.
Use two exports of the same cut. GUFLIX checks equally long 48 kHz mono PCM
mixes but cannot establish that their pictures or edits are identical. It
attenuates only as needed, checks the resulting WAV loudness and true peaks,
and writes separate A/B WAV previews plus a JSON report. Keep the player
volume fixed while switching. Inputs are unchanged; silent, mismatched and
unmeasurable mixes are rejected. AAC is not measured.

Open the optional SVG in a browser to compare dialogue, music, Foley,
environment, and the mix on one timeline and one amplitude scale. It reports
sample min/max per column, so a brief hit is not averaged away and a short
stem is not stretched. It expects mono 48 kHz rendered PCM up to 30 minutes;
the CLI writes only to standard output. For picture review, open the HTML
locally and choose the MP4 from that same build: nothing is uploaded. Click
the waveform or use the keyboard-accessible slider; the cursor follows
playback. The page rejects a noticeably different duration but cannot
identify whether two files of the same duration belong together. It does
not edit subtitles, write media or download an external player. Optionally
supply a UTF-8 SRT from that same export to jump directly to a cue. The SRT
must use times relative to the chosen render, not a full-film SRT dropped
into a single-scene preview. The HTML includes subtitle text, so review
what it contains before sharing it. Select a cue, then click **Loop selected
cue** to replay it. Click again to stop repeating, or seek using the waveform
or slider. The loop is for listening review, not frame-accurate editing;
it requires at least 100 ms of video in the cue.

For tight edits, generate a fresh SVG with `--window START END` (seconds, up
to three decimal places, maximum 30 seconds). This recomputes the samples,
rather than magnifying the overview's columns. Labels use time on the
selected build's output timeline; for a single-scene preview, add the
scene's original film start time when comparing with the full film. The
SVG is read-only, and it neither checks MP4 identity nor changes cues.

### Try the source-audio opt-in

An MP4 animation is silent by default. To mix approved location or prop audio into
the environment stem, add `sourceAudio` to that scene's `visual` in `draft.json`:

```json
{
  "track": 0,
  "db": -12,
  "rights": {
    "creator": "Example Studio",
    "source": "https://example.com/source",
    "date": "2026-12-21",
    "license": "Original",
    "verified": true
  }
}
```

Replace the sample rights with the actual audio clearance. Track numbers are
zero-based among audio tracks, not overall stream numbers. The container and
picture must start at zero; the selected audio may start later. GUFLIX trims
against the picture in-point at 30 fps, pads missing time with silence, and
mixes the selected track to mono in the environment stem. It does not copy
the source bitstream in this scene workflow or isolate voices from the clip.
Choose an ambience-only track or leave the setting off to avoid double narration.
After changing the selection, gain, rights or file, recompile and review/rebind
the takes before rendering. A selected track is shown in scene review and credits.

`node scripts/sourceaudiotest.js` renders a synthetic two-track fixture without
network access or an external model.

### Use an installed V2 effect in a scene

Install the pinned ZIP as documented in [Sound Effects](../../SOUND_EFFECTS.md),
then audition a candidate with `guflix sfx pack browse` or find its ID with
`guflix sfx pack search metal --json`. To shortlist sounds that fit a cut,
combine `--category`, `--min-seconds`, `--max-seconds` and `--license`:
`guflix sfx pack search bell --category bells-alerts --max-seconds 1.5 --license CC0-1.0 --json`.
The duration bounds are inclusive; a license filter matches the catalog
identifier and does not replace checking the source and intended use.
After reviewing its source and license,
run (replace the example date with your own review date):

```sh
guflix sfx pack cue impact-sounds_impactBell_heavy_002 ./my-scene \
  --bus foley --at 6 --db -6 --reviewed-date 2026-12-21
```

This checks the installed effect against the local catalog checksum, writes a
new 48 kHz mono PCM WAV into the project and prints the standard scene sound
object with original credit and license. Paste the object into the scene's
`sounds` list and recompile/rebind. By default the frame sets the **clip start**. If you identify the intended hit in
the decoded 48 kHz clip, add `--onset-sample N`: the hit then lands on
`--at`, with the preceding samples intact. For example, sample 5,761 at
frame 6 starts the clip at sample 3,839 (frame 6 is sample 9,600). The marker
must be inside the clip, and the lead-in must fit in the scene; the command
does not guess the hit or clip a negative start. The command
does not download a pack, overwrite a WAV or edit `draft.json`. After installing
the pack, `node scripts/sfxcuetest.js` checks the end-to-end offline workflow.

### Check word timestamps against an approved take

Run `guflix scene word-timing DIR WORDS.json` after compiling the project and
binding its reviewed takes. The sidecar must be a plain JSON filename inside
the project. Fields: `version: 1`, `sampleRate: 48000`, `scene` (scene ID),
`audioSha256` (from the bound take in `takes.json`), `line` (exact scene script),
and `words` (one row per whitespace-delimited script token, punctuation and
Unicode unchanged). Rows use `text`, `startSample` and `endSample`. Sample ranges
are relative to the take on a 48 kHz grid, start-inclusive and end-exclusive;
set both bounds to `null` for any unknown token. Other tokenizers must map
their output to the reviewed script before supplying it here.

The report maps times to the film clock, flags missing rows and rejects stale
takes, text changes, overlaps and times outside the take. It does not run
ASR, verify what was spoken, approve alignment or alter subtitles or project files.

### Import an offline audio.cpp alignment for review

Run the optional Qwen3 forced aligner from
[audio.cpp v0.9.8](https://github.com/0xShug0/audio.cpp/blob/423d43fc58b0ba993bbf23348b1bf2176c6f9c26/docs/models/qwen3_forced_aligner.md)
separately with the exact bound WAV and approved script. Record the WAV's
SHA-256 before running; keep the original sample rate, and save
`--words-out` as a new project-local JSON file. Inspect upstream
diagnostics before importing, and review model and tokenizer licenses
separately. The import command does not run or download this engine or its weights.

```sh
guflix scene import-alignment PROJECT shot raw.json review-words.json --take-sha256 SHA256
guflix scene word-timing PROJECT review-words.json
```

The adapter reads the sample rate of the approved WAV, converts the
upstream sample offsets to 48 kHz and checks the exact film offset.
It allows case, Unicode normalization and exterior punctuation
differences only. For changed word counts, script segmentation or
mismatches, review and author the sidecar manually; it does not guess
word pairings. The hash is supplied by the operator, not by the upstream
JSON; it prevents a stale approved take but does not prove the JSON's
origin. The output needs human review and does not replace subtitles.
The CLI test uses a synthetic 16 kHz take and the tagged JSON schema,
not a model inference run or an accuracy benchmark.

#### Run the reviewed local English aligner from GUFLIX

On Linux, install and review audio.cpp v0.9.8, its adjacent runtime libraries,
and the Qwen3 forced-aligner model separately. Run the command in a disposable,
network-disabled workspace with only the files needed for the project. GUFLIX
does not sandbox the executable; file hashes check the specified executable and
model, not their libraries. Use installation paths you control, not executables
or models supplied by a downloaded project.

```sh
guflix scene align-local PROJECT shot new-words.json \
  /absolute/path/audiocpp_cli ENGINE_SHA256 \
  /absolute/path/aligner.gguf MODEL_SHA256 --trusted-local
guflix scene word-timing PROJECT new-words.json
```

The command checks the approved WAV, invokes the exact CPU alignment task for
English, and validates the result with the same importer. It uses no shell and
does not look up an executable or model from project settings. The model and
binary are never downloaded. The unmodified WAV is copied into a temporary
working directory, then removed along with the raw result. Input limits are
120 seconds and 32 MiB. No output overwrites an existing file, approves words,
edits subtitles, or performs draft transcription. Review the proposed timing
before use. Use manual import for another reviewed alignment workflow.

#### Reproduce the CPU model smoke test (English)

This test used the official [audio.cpp v0.9.8 Ubuntu x64 CPU portable
archive](https://github.com/0xShug0/audio.cpp/releases/tag/v0.9.8)
(SHA-256 `40e5535ba091ddb4f9e7daaa9ea46eea95d7c6b05b1f70634e34770d080a0bca`),
and the upstream [Q8_0 model package](https://huggingface.co/audio-cpp/audio.cpp-gguf/tree/3992b70f14da9eea86d85097c0105619177096c2/Qwen3-ForcedAligner-0.6B-GGUF)
(SHA-256 `d37d7be5f34ee71a495fe7f391267f1cab88e91b7b7b257df07061eecdea936e`).
Verify both before use. The [upstream model card](https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B)
lists Apache-2.0 and 11 alignment languages. English is tested here;
Vietnamese is not listed for this aligner. Its ASR sibling has different
language coverage and does not turn this into a Vietnamese alignment test.

From a disposable local workspace with an approved 16 kHz WAV named
`shot.wav` that says “The lantern is ready.”, run the reviewed CLI
separately, with networking disabled. Then import the JSON as above.

```sh
audiocpp_cli --task align --family qwen3_forced_aligner --backend cpu --threads 4 \
  --model /path/to/qwen3-forced-aligner-0.6b-q8_0.gguf --audio shot.wav \
  --text 'The lantern is ready.' --language English \
  --request-option clamp_timestamps_to_audio=true --words-out raw.json
```

On an original Flite take, all four words imported in order and
remapped to the GUFLIX timeline with a nine-frame dialogue offset.
When 400 ms of leading silence was added to a fresh take, six of
eight boundaries shifted by 400 ms and two by 480 ms. This checks
response to a known shift, not word-level accuracy on natural speech.
Nothing downloads automatically, and neither the CLI nor the model
is bundled with GUFLIX.

## Phase 2: 3D character performance and asset readiness

| ID | Status | Deliverable | Acceptance |
| --- | --- | --- | --- |
| B1 | Procedural acting, same-rig crossfade and restricted rotation retarget tested | Reuse [acting beats](../../src/acting.js) for gaze and prop handoff or [clipBlend](../../src/clipblend.js) for two compatible Three.js clips on one skeleton. | Verify a quaternion midpoint, continuous wrist path and identical forward/reverse samples. Transfer rotation-only keys through a one-to-one map; inspect real rigs for foot-slide, penetration and camera framing separately. |
| B2 | Reusable orbit sampler; optional Three.js demo tested | Continuous follow path in the optional [lantern example](../../REVIEW.md#review-a-follow-camera-in-both-aspect-ratios). Import `orbitPath` from `src/camerapath.js` with ordered time/value keys for angle (radians), positive distance and height; call it with absolute time and the current world-space subject position. Not a default renderer feature. | The prop and both hand meshes stay within the tested margin at every 24 fps frame of the follow arc in 9:16 and 16:9; the first still must replay after a seek. |
| B3 | GLB preflight, lossless local repack and rigid fixture playback tested; general optimizer planned | GLB intake and lightweight derivative using [glTF Transform](https://github.com/donmccurdy/glTF-Transform): bounds, clips, skeleton, orientation, textures and extensions. | Keep the source; compare supported animation playback before and after optimization; show which asset version is rendered. |
| B4 | One searchable, verified Fox action card; visual cards planned | Animated asset cards with thumbnail or turntable, actions, rig compatibility, size and license. | Search by a real action and identify static versus animated assets before downloading. |
| B5 | Procedural form-refinement preview reached the scene workflow; material and AssetFurnace gates remain open | [AssetFurnace 0.7.0](https://github.com/Bingeljell/image-to-3dlab/releases/tag/v0.7.0) for one reference-based GLB; [img2threejs](https://github.com/img2threejs/img2threejs/releases/tag/v2.5.0) for an editable procedural prop. | Use original generic reference art. Inspect generated asset license and embedded reference data. No promise of a production-grade character rig. |
| B6 | Built-in Blender, standalone Physika and the rigid extension handoff verified; Blender MCP read handlers probed without transport | [Blender rigid-body MP4 handoff](blender.md#reproduce-the-reference-handoff) and [Physika rigid GLB handoff](blender.md#reproduce-the-independent-physika-glb-handoff). | The [Physika extension handoff](blender.md#reproduce-the-physika-blender-extension-handoff) checks contact and both aspect ratios. The [read-only upstream probe](blender.md#probe-the-blender-mcp-add-on-without-opening-a-server) checks handlers, not a live MCP session. |

### Blend two clips on one Three.js rig

Use [clipBlend](../../src/clipblend.js) with the caller's Three.js runtime
and two distinct clips authored for the same skeleton. Validate that the rig
actually binds both clips before production use. The adapter accepts normal,
linear 3D vector and quaternion tracks with identical bindings, not additive,
cubic spline or different-skeleton clips. It owns a mixer for those bindings;
do not drive the same properties with another mixer at the same time.

```js
const blend = clipBlend(THREE, character, anticipate, reach, { start: 0.5, end: 1 })
blend.sample(frame / fps) // Absolute time; from starts at 0, to starts at 0.5.
blend.dispose()          // When done with the shot; restores the original bindings.
```

Each clip holds its last pose after its own duration. Blending is eased and
can be sampled in either direction without accumulating playback state.
With a reviewed local Three.js 0.187.0 installation, run
`node scripts/clipblendtest.js /path/to/three/build/three.module.js`.
The test uses an original two-bone fixture, not a third-party character.
This is an optional authoring helper, not a default scene-renderer feature,
retargeting on its own, foot locking or inverse kinematics.

### Transfer rotations between two compatible rigs

```js
const reachForTarget = retargetRotations(THREE, reach, sourceAtRest, targetAtRest,
  new Map([['A_arm', 'B_arm'], ['A_wrist', 'B_wrist']]))
```

Use [retargetRotations](../../src/retarget.js) for clips authored on a
different but axis-compatible skeleton. Supply both rigs in rest pose
and map each animated bone and its bone ancestors explicitly. It checks
unique names and parent relationships, then copies local rotation deltas
onto the target's rest orientation. It preserves target bone lengths and
does not modify the input rigs or clip. It cannot infer joint axes:
compare the source and target axes and inspect the new pose before use.
Only linearly interpolated quaternion tracks are accepted; other tracks
fail rather than disappearing. No root motion, scaling, foot locking, IK,
automatic humanoid mapping or renderer integration is provided.

Run `node scripts/retargettest.js /path/to/three/build/three.module.js`
with the same reviewed Three.js 0.187.0 runtime. The original fixture uses
different names, rest orientations and forearm lengths, then crossfades
two transferred clips on the target and compares 61 forward/reverse
samples. It is not a claim about animations imported from arbitrary GLBs.

## Phase 3: images, motion and editorial interchange

| ID | Status | Deliverable | Acceptance |
| --- | --- | --- | --- |
| C1 | Offline framing, guides, color and rectangular grade mask tested | Image preparation uses the existing FFmpeg scene framing for now; compare 9:16 and 16:9 crops, subject and text-safe zones, and controlled color/mask changes. | Input stays unchanged; review both crops on a portrait and landscape sample. |
| C2 | Offline parallax plate and optional PNG overlay tested | [Local dotLottie overlay lab](#run-the-local-dotlottie-overlay-lab) verifies transparent overlay seeking. The standalone parallax CLI produces a silent MP4 from two prepared PNG layers. Direct timeline fields are still planned. | Test reusable placement and margins on real approved assets before enabling it in the default renderer. Keep documentary images accurately labeled. |
| C3 | Lab | [ComfyUI/Wan2.2 Animate](https://docs.comfy.org/tutorials/video/wan/wan2-2-animate) as an external optional clip generator. | Short fictional sample with cleared references, explicit GPU requirements and reviewed model terms. Ingest rendered video, not an editable rig. |
| C4 | Cut-level export checked with OTIO 0.18.1; editor import pending | [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO) export for media references, timed cuts and supported tracks. | Open in a target editor; compare start, duration, cut offsets and media links. List unsupported effects explicitly. |
| C5 | Explicit picture-only scene reuse, audio/captions freshly rebuilt | Reuse matching approved picture plates from a prior local build in the same project. Key covers input bytes, frame count, framing, encoding arguments, FFmpeg version and renderer source. | Validate the copied plate digest; a changed profile or altered plate falls back to rendering. No shared cache. |

## Pilot and release gate

Use a 15-second portrait clip and a landscape render of the same take. Keep source audio, align the approved dialogue, and show a simple contact shot with one overlay, a reviewed Foley cue and caption safe areas. Compare baseline and candidate at normal speed and frame by frame. Use a generic public character for a repo fixture; a brand-specific take stays private. Record pass/fail and outstanding checks for each item. The [synthetic 15-second handoff](blender.md#run-a-15-second-end-to-end-acceptance-fixture) verifies the combined CLI workflow in both ratios. A guide, fixture or prototype is not implementation completion, and technical smoke does not replace editorial/rights review.

### Inspect a GLB before import

`guflix scene asset-inspect MODEL.glb` checks the [GLB container](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#glb-file-format-specification)
and reports declared mesh-local bounds, animation and skin counts, image
storage, and extensions. It reads no external resources and prints no
resource URLs or embedded payloads. Mesh-local bounds are not posed or
world-space bounds. This is an intake check, not a full glTF validator,
renderer, optimizer, or clearance to publish; inspect any embedded
references and confirm asset rights separately.

For the original [Physika rigid fixture](blender.md#reproduce-the-independent-physika-glb-handoff),
`node scripts/glbplaytest.js FIXTURE_DIR LOCAL_THREE_ROOT [DERIVATIVE.glb]`
uses a reviewed local Three.js 0.187.0 installation. It compares all 42 sampled
ball positions to the physics trace, seeks backward through every tick, and
checks the first contact frame. A derivative can be checked against the
original's ball positions and file size. This comparison does not verify
materials, appearance, skinning, or general GLB compatibility. No optimizer
has been integrated for materials, texture or mesh compression, and the
default scene renderer still takes MP4.

`guflix scene asset-compact INPUT.glb NEW.glb` is the offline, lossless repack
for a narrow subset (one embedded buffer, no textures, extensions, custom
metadata or sparse accessors, input up to 32 MiB). It drops unused buffer
views and padding gaps while preserving the referenced bytes; it writes a
separate file only if smaller. It does not decimate geometry, quantize motion
or clear assets for redistribution. The rigid fixture repacked from 16,136 to
16,092 bytes and passed the Three.js 42-tick comparison. On an already packed
asset, savings may be zero. Review any derivative in your target renderer.
External glTF Transform workflows remain optional and are not bundled.


### Compare still images before building a scene

`guflix scene image-frame PHOTO.jpg NEW.png --portrait --fit crop --x 0.75 --guides`
uses the same crop/contain framing as the renderer. Omit `--portrait` for
16:9. For crop, zero anchors to the left/top edge and one to the right/bottom.
Omit `--guides` to create a clean derivative. Guides are baked into review
PNGs and indicate a conservative house text margin, not a guarantee for
any platform UI. The original image is never overwritten.

For conventional image adjustments, add `--brightness=0.08 --contrast=1.1
--saturation=0.85`. Defaults are 0, 1 and 1. Allowed ranges are −0.25 to
0.25, 0.5 to 1.5 and 0 to 2, respectively. Use an equals sign for negative
values (for example, `--brightness=-0.1`). These local RGB adjustments apply
to the image, not the padding or guides, and preserve the sampled PNG alpha.
They are not generative edits, a color-managed mastering workflow or a
change to the default renderer.

To grade only an area, add `--grade-rect 0.25,0.25,0.75,0.75` with a non-neutral
adjustment. Coordinates are left, top, right, bottom in the final frame after
crop or contain, normalized from zero to one. Boundaries round to output
pixels; left/top are included and right/bottom are excluded. This is a hard
rectangular mask, not a feathered mask or automatic subject detection.


## Capture an editable prop preview as a local video

This workflow starts after you have reviewed a local, bundled Three.js
preview. It is not an image-to-mesh generator. GUFLIX does not install or
run [img2threejs v2.5.0](https://github.com/img2threejs/img2threejs/tree/v2.5.0)
on a project automatically. Its optional procedural path lets an author
build an editable factory from measured reference features and inferred
geometry. Use your own licensed input and inspect the code and all views
before making a plate.

Pass a self-contained JavaScript browser bundle under 8 MiB that draws on
a 512 × 512 canvas and exposes `window.renderProp(angleInRadians)`. Use
absolute angles, no realtime clock, no external resources and no lazy
asset loading. At frame zero the object should face the viewer; one
revolution is sampled over 72 frames. Set
`HYPERFRAMES_BROWSER_PATH` to your reviewed local Chromium executable and run:

```sh
node scripts/propturntable.js /path/to/reviewed-prop.js new-prop-plate --reviewed-local
```

Run on a disposable, offline workspace. The browser aborts page resource
requests, but this command is not a sandbox for untrusted code. Do not
run unknown bundles. It creates a new directory with PNG frames and one
silent H.264 MP4; it refuses an obvious static or broken export. Keep the
original geometry and approval evidence separate. Copy the MP4 into an
approved scene project, set the visual to `animation` with `fit: "contain"`,
review rights, bind the scene, then render in either aspect ratio.

The original asymmetrical lantern fixture exercised img2threejs
v2.5.0's strict spec, blockout, structure and form-refinement stages. The
front silhouette matched the drawn reference (IoU 0.99, versus 0.57 for
the same geometry against a mirrored reference). The form-refinement
plate played through both 960 × 540 and 540 × 960 GUFLIX renders, each
with 72 frames at 30 fps. The next upstream build stage required
textured material evidence that the flat-color illustration could not
supply; we did not force that gate or certify the factory as complete.
This is not validation of AssetFurnace, GLB export, character likeness,
or hidden surfaces.

## Run the local dotLottie overlay lab

Use an existing Chromium executable and the `dist` directory of the exact
[@lottiefiles/dotlottie-web 0.80.0 release](https://github.com/LottieFiles/dotlottie-web/releases/tag/%40lottiefiles%2Fdotlottie-web%400.80.0)
from the npm registry. Review its license before redistribution; GUFLIX does not
bundle the runtime or WASM. The lab accepts only the reviewed JavaScript/WASM
pair and checks their bytes before serving either file.

```sh
HYPERFRAMES_BROWSER_PATH=/path/to/chromium node scripts/lottielab.js /path/to/package/dist
```

The lab uses an original moving dot (no supplied animation or external media).
It samples exact frames at 30 fps and compares repeated and backward seeks in
both 960×540 and 540×960, verifies transparent corners and visible motion, and
repeats with a missing WASM file to check that loading fails. It rejects page
requests outside its temporary loopback server. The upstream fix for explicit
WASM URLs is included in this exact release. This is a Chromium lab, not a
renderer feature or a test of Safari or user-provided .lottie ZIP files.

Add `--composite` to the command when FFmpeg and ffprobe are available. It
composites 30 translucent PNG frames onto each of two synthetic MP4 plates with
the [FFmpeg overlay filter](https://ffmpeg.org/ffmpeg-filters.html#overlay).
The lab checks the exact frame span (10–39, zero-based) across all 48 output
frames, background preservation, visible motion and unchanged AAC bytes.
The output is temporary and removed after verification. This compositing proof does not yet accept a production scene.

To export a reviewed local vector as transparent PNG frames, use:

```sh
HYPERFRAMES_BROWSER_PATH=/path/to/chromium node scripts/lottielab.js /path/to/package/dist --export overlay.json new-overlay-frames
```

Export is deliberately narrow: plain JSON with 2D shape layers, no linked or
embedded assets, precomps, fonts, or expressions; 30 fps from frame zero for
up to 60 frames at 540×960 or 960×540. Supported shape types are ellipses,
rectangles, paths, fills, strokes, groups and transforms. It writes numbered
PNG files plus a `frames.json` manifest to a new directory; no files are
overwritten. Use assets you have reviewed and have rights to use. For the export
regression check run `node scripts/lottieexporttest.js /path/to/package/dist`
with the same Chromium variable and FFmpeg available.


### Add the exported overlay to a rendered video

```sh
guflix scene overlay-frames original.mp4 new-overlay-frames/frames.json with-overlay.mp4 --start-frame 12
```

The optional post-render command composites the local RGBA sequence onto a
matching 540×960 or 960×540 square-pixel MP4 at constant 30 fps. The start is
zero-based (default 0); sequences cannot extend past the source. The command
re-encodes picture, copies audio and MP4 text subtitles, and leaves the source
and existing output files untouched. It rejects rotation metadata, unsupported
streams and timestamp discontinuities. Portrait and landscape regression
fixtures check the exact on/off frames, copied AAC and unchanged subtitle timing.
This works on rendered MP4s; there is no overlay field in the scene schema yet.


### Make a short 2.5D motion plate offline

```sh
guflix scene parallax background.png foreground.png motion.mp4 --portrait --frames 60
```

Prepare an opaque 8-bit RGB backdrop with 16 pixels of overscan on each
side, plus an 8-bit RGBA foreground on the exact frame canvas with at
least 24 pixels of clearance on either side of content you want to keep
visible. For portrait use 572×960 and 540×960; for landscape (omit
`--portrait`) use 992×540 and 960×540. It pans the two layers together
at different speeds, with eased starts and ends. Use `--reverse` to
reverse the direction. The command exports 30–150 frames at 30 fps,
does not extract or generate depth from a photo, and never overwrites
the originals or an existing output. Review the silent MP4 and import
it as a scene animation if approved.

### Hand off an editable cut-level timeline

After a successful scene render, run `guflix scene export-timeline BUILD_DIR
[NEW.otio]`. The default is `edit.otio` inside the build folder. Keep that
file beside `video0.mp4` and the other numbered picture plates,
`mix.wav`, and `film.srt` (or `preview.srt` for a single scene).
There is no rerender, media copy, or source modification. The importer may
need a relink to the build folder. Leave the SRT separate and import it as
subtitles in the target editor.

The exporter writes hard cuts and one audible mix. Every baked plate starts
at its own frame zero, even when the source had a trim or the shot came
from the middle of a film. It does not export animation layers, pre-mix stems,
editable titles or overlays applied after scene render. It checks build
metadata and declared stream timing, not media identity. Tested with the
official OTIO 0.18.1 parser; Kdenlive and other editors and relinking are not
yet verified.

### Reuse picture plates in a new render

`guflix scene render PROJECT_DIR --reuse-picture build-XXXXXX` reads a prior
successful build created by this version inside the same local project.
It copies matching picture-only plates after checking their digests. It
rebuilds narration, effects, music, mix, subtitles and the final container
every time. General scene, motion or title caches are not enabled. Use
`--scene ID` or `--portrait` as usual. The report lists reused scene IDs.
A missing reuse manifest means the old build predates this feature; choose a
newer build or omit the option. Do not share a reuse manifest as a build import.

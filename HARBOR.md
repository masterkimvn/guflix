# Two Lights · offline acceptance demo

A boat approaches two lights in the rain. A note tells the narrator which one to follow. This 27-second fictional exercise checks whether the source checkout can turn a local note, a scratch read and original moving illustrations into two reviewable edits. It uses no photographs, voice samples from people, external asset packs or network lookups.

## From a clean checkout

Use Git, Node.js 22+ and matching FFmpeg and ffprobe binaries on PATH. Use a build with Flite voice `slt`, libx264, AAC and Ogg Vorbis decoding. This example uses Node built-ins and the repository CLI directly. No npm install, browser, account or API key is required for this example. The earlier 1.0.0 tag predates the scene commands.

```sh
git clone --branch main https://github.com/masterkimvn/guflix.git guflix-harbor
cd guflix-harbor
git rev-parse HEAD
node -v
ffmpeg -version
ffprobe -version
node scripts/harbor.js preflight
node scripts/harbor.js prepare local/harbor
```

Record the SHA. To replay the same revision in another clean clone, run `git switch --detach SHA` with that recorded value before preparing. Use a new lowercase directory directly under local for each run. The script refuses to overwrite an existing project.

### Check the tools before creating a project

Run `node scripts/harbor.js preflight` on its own first. It prints the resolved executable paths, inspects the bundled rain cue with ffprobe, decodes a short Vorbis segment, synthesizes “ready” with Flite slt, encodes one H.264 frame and encodes 0.1 seconds of silence to AAC. Output goes to memory. It needs no project folder, network, telemetry, installation or demo render. Each operation has a ten-second timeout. Preparation repeats these checks before creating directories.

Stop on a nonzero exit. Check the printed paths and first failed operation. Restore a missing or damaged `docs/media/sfx/rain-window.ogg` from the same checkout. For decoding, check the Ogg demuxer, Vorbis decoder and PCM output. For speech, check the Flite filter and slt voice. For encoding, check libx264 and the H.264 muxer, or the native AAC encoder and ADTS muxer. Select a compatible local tool pair on PATH and retry. There is no fallback voice.

Tested on Debian 13 Linux x86-64 with Node 24.22.3 and FFmpeg/ffprobe 7.1.5. Other operating systems are untested. A pass covers these small operations only. The full build also needs working filters, MP4 muxing and writable project storage.

## Review before binding

Read [the generator](scripts/harbor.js) and the generated log.md and draft.json. Check the three silent clips alongside their matching WAVs in order (lost, count, home). Only use the next command for the untouched fixture after review. The flag authorizes binding the generated local files.

```sh
node scripts/harbor.js build local/harbor --approved
node scripts/cli.js scene review local/harbor
```

For a local JSON receipt, **replace** the build command above on a fresh prepared project. Inspect the file only after a successful exit.

```sh
node scripts/harbor.js build local/harbor --approved --json > local/receipt.json && cat local/receipt.json
```

Only a successful pair of renders prints a receipt. Shell redirection can leave an empty file on failure. The receipt lists the mechanical checks, measured outputs, numeric tool versions and elapsed milliseconds from binding through QA (excluding preparation and version probes). Git reports checkout HEAD and tracked changes at build start, ignoring untracked files and submodules. Unknown metadata is null, including when running an archive outside a checkout or with unsupported Git options. A modified checkout cannot be reproduced from HEAD alone.

No telemetry or upload occurs. Inspect the JSON before copying it. Record listening and device observations separately. The receipt cannot establish intelligibility or independent reproduction. To exercise both output modes and failure handling from the checkout, run `node scripts/harbortest.js --build` with the same prerequisites.

The helper runs [scene commands](SCENES.md) for compilation, approval binding, review and both renders. It prints both film paths and the elapsed seconds for each invocation. In local/harbor, open review.json and both build-*/film.mp4 files. Load the adjacent film.srt as external subtitles. Each build also contains timeline.json, credits.json, separate WAV stems and qa.json. Keep these local. After a failed run, inspect the error and start in a fresh directory.

| Time | Check by eye and ear |
| --- | --- |
| 0–9 s | Both towers are visible. Listen for the question and the rain entering at 7 s. |
| 9–18 s | Rain should continue after the cut. Look for one flash on the left and two on the right. |
| 18–27 s | The boat approaches the right pier. The bell should be audible under the final line. |

The three local anchors locate passages in the fictional log. They cannot establish real events. Every visual is an original 2D animation drawn in code and classified as illustrative. The square canvas is padded in both orientations to keep both towers visible. For a documentary photo, independently check rights and subject, place and event as described in [the photo review rules](SCENES.md#two-independent-editorial-checks). A context photo cannot prove an event.

The scratch narration uses the local Flite slt voice. Bundled CC0 effects are [rain by SignatureSoundsOrg](https://freesound.org/people/SignatureSoundsOrg/sounds/869851/) and [bell by Kenney](https://kenney.nl/assets/impact-sounds). The renderer checks the bundled hashes in [the catalog](sound-effects.json). The notes, script and illustrations are first-party material under the [repository license](LICENSE). Review local codec and voice terms for your own distribution.

## One observed run · 2026-12-18 UTC

An isolated Git index export with no project dependencies installed ran on Debian 13 x86-64, AMD EPYC 9V74, four CPU equivalents by container quota, Node v24.22.3 and FFmpeg/ffprobe 7.1.5-0+deb13u1. Elapsed wall time inside the two commands was **3.43 s** for preparation and **17.58 s** for binding, review, two sequential encodes and checks. This excludes checkout, tool installation and human review. These are single-run observations. Other machines and codec builds can produce different times or bytes.

| Output | Decode | Duration | Program peak |
| --- | --- | --- | --- |
| Landscape 960×540 | 810 frames at 30 fps | 27 s | −2.9 dBFS |
| Portrait 540×960 | 810 frames at 30 fps | 27 s | −2.9 dBFS |

Both passed full CLI decode and aspect checks. All three SRT blocks matched the review windows. Decoded dialogue and environment stems matched across formats. The receiving rain cue had a 96,000-sample offset at 48 kHz and measurable signal after the cut. The helper checks these properties. Separate [carry tests](scripts/carrytest.js) check precise continuity with a synthetic sweep.

The landscape mix was heard and frames sampled from both formats. Speech is synthetic and the captions can be long. No physical phone, other operating system or independent listener was tested in this run. Signal levels alone cannot establish intelligibility. See [maintenance and external tryout notes](MAINTENANCE.md).

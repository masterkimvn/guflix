# A scene manifest from source notes to a mixed film

Use Node 22+, FFmpeg with libx264, ffprobe and local trusted files. The installed command is `guflix scene`. In the repository use `npm run -s scene --` or `node scripts/cli.js scene`. Scene assembly defaults to 960×540 landscape at 30 fps. The existing portrait renderer and brief format are unchanged.

## Check the draft before recording

Run `node scripts/cli.js scene plan local/line` to print a JSON storyboard from the current draft, local notes and voice profiles. It applies compile validation, including profile approval, rights fields and photo evidence requirements. It reads no takes or visual files and writes no manifest. Existing bindings and manifests are ignored.

Each row pairs the line, claim and source IDs with the chosen visual, action and camera. Review `unanchored` claims. A `located` anchor means the passage matched once in the cited note. Check relevance and accuracy yourself. The report omits note excerpts but includes authored dialogue and claims. Shot ranges use absolute 30 fps frames [start, end). `plannedVoiceStart` is the absolute frame after the scripted offset. Use `scene review` after binding for recorded take windows.

## Review narration against picture before rendering

After binding, run this read-only check in the source checkout:

```sh
node scripts/cli.js scene review local/line
```

The installed equivalent is `guflix scene review local/line`. The command rechecks the manifest, bound takes, media and catalog hashes locally. It uses FFmpeg and ffprobe to inspect audio. It prints JSON to stdout without writing a build or encoding picture.

For a listening pass, page through the same approved rows and copy a scene block into your edit notes. Replace the directory with your bound Two Lights project or another bound project.

```sh
node scripts/cli.js scene review local/line --text | less
```

Picture and dialogue use absolute project frames [start, end), with the dialogue also in SRT time. Check the line against the action and camera, then follow the anchor to the UTF-8 byte range in the local note if present. Terminal control, bidi control and line separator characters appear as �. The display omits source passages. A recorded review or anchor cannot establish relevance or accuracy. Listen even when there are no signal warnings. Omit `--text` for the full JSON.

Read each row across. Compare the character's line and claim with the source IDs, planned visual, action and camera. Shot and dialogue windows are absolute frames at 30 fps with exclusive ends. Dialogue starts at the shot start plus the authored offset. The WAV duration, including silence, rounds up to whole frames using the same logic as the render timeline and SRT. The dialogue.srt field shows the subtitle time range.

A photo marked `manual-review-recorded` carries the author's notes for the requested fields only. A `context-only` photo provides background. Illustrations and animations are marked `illustrative`. Check relevance and factual accuracy yourself. These windows cannot align phrases or words within the recording. Speech content stays unchecked. Listen with picture before accepting the edit.

### Find takes worth listening to

Each review row includes `voiceSignal` for the WAV alone, excluding the scene offset. The check reuses the mono 24 kHz signed 16-bit decode. `peak` is the largest absolute sample (0–32768). Consecutive 20 ms windows with RMS at or above −50 dBFS count as active. The final partial window counts only its actual samples.

- `leadingMs` and `trailingMs` measure low-signal time at each edge. At 1,000 ms or more, look for `long-leading-gap` or `long-trailing-gap`. With no active window both values span the full take.
- `activeFraction` is active time divided by total time (0–1). Values below 0.10 trigger `low-active-fraction`.

Run `node scripts/cli.js scene review local/harbor --gaps` to locate the longest consecutive run of low-signal windows **between** active windows in each WAV. Times are milliseconds from the start of the take, start inclusive and end exclusive. The same 20 ms RMS pass supplies these estimates. The first longest interval wins ties. A take with no bounded interval shows `none`, even if it has quiet edges. Use `--pace` for gaps between takes. Room noise can obscure a pause. Listen before deciding whether a deliberate pause works.

Use the warnings to choose takes to audition. Deliberate pauses and quiet voices can trigger them, while noise or music can hide gaps. They never change approval, timing, subtitles or audio. The existing silent-take gate still applies. `speechContent` stays `unchecked` even with no warnings. Listen for missing or unclear words yourself.

## Review scheduled sounds

```sh
node scripts/cli.js scene review local/harbor --sounds
node scripts/cli.js scene review local/harbor --sounds --check-carry
```

On a bound project this read-only view checks approvals and lists environment, Foley and music by bus and local WAV name or catalog ID. Local and absolute frames count from zero at the scene and film starts respectively. An arrow marks a cue eligible to continue into the named next scene. The receiving row gives the origin scene, original local start and source samples skipped at 48 kHz.

Add `--check-carry` to compare each incoming offset with the approved local WAV duration reported by ffprobe. A source ending more than 1 ms before the offset shows `duration exhausted`. More than 1 ms left shows `duration remains`. Within ±1 ms the result is `boundary uncertain`, a conservative margin for rounding and resampling. Catalog cues and unavailable durations show `duration unchecked`. This read-only check keeps the schedule intact and cannot tell whether the remaining samples contain audible sound.

In Two Lights the rain starts at frame 210. At frame 270 the next scene starts at local frame zero, skipping 96,000 samples of that rain. This is a schedule only. A source may already have ended or be masked in the mix. Listen across the cut. Dialogue has its own `--pace` view.

## Review caption density

```sh
node scripts/cli.js scene review local/harbor --captions
```

On a bound project this read-only view lists full-film SRT windows. It counts Unicode code points after trimming outer whitespace, including internal spaces and punctuation. Combining marks count separately. CPS divides this count by displayed seconds, using the difference between the two frame-derived timestamps rounded individually to milliseconds. Zero-frame cues already fail cue validation.

The local prompts `long` (over 80 code points) and `dense` (over 20 CPS before rounding) help prioritize inspection. Neither enforces a platform rule or changes an export. A long cue can wrap even at low CPS. The report cannot measure actual wrapping, intelligibility or word alignment.

For a manual portrait check, open the 540×960 film in a player on the target phone, load its matching film.srt as external subtitles and disable other subtitle tracks. At normal speed, watch flagged cues with sound on. Check line breaks, clipped text, covered action and whether each cue arrives and clears with the spoken phrase. Record the player, text size and problem timecodes. Phones were not tested in the CLI checks.

## Review pacing across cuts

```sh
node scripts/cli.js scene review local/line --pace
```

Use this read-only view on a bound project instead of `--text`. It uses the same approval checks and frame-rounded take windows as JSON review. Each scene shows picture time before and after its take. The second list ranks adjacent takes by gap length, excluding the film opening and closing. Intervals use absolute frames [start, end), with durations also rounded to milliseconds.

For example, if one take ends at frame 16 and the next begins at 33 across a cut at 30, review those 17 frames (0.567 s at 30 fps) with sound on. Effects or action can carry the transition. A long interval alone says nothing about silence or whether an edit feels slow. Pauses inside a WAV stay inside its take. The command neither detects speech nor changes timing.

## Inspect a scene frame

From the checkout, use a bound project and its scene ID. Pipe the PNG to a viewer such as ffplay if available. For example, check the sample handoff in portrait.

```sh
node scripts/cli.js scene still local/line --scene pass --frame 14 --portrait | ffplay -loglevel error -i -
```

The command writes one PNG to stdout and diagnostics to stderr. It creates no files. To keep the image, redirect stdout to a fresh filename with shell overwrite protection, for example in Bash:

```sh
(set -C && node scripts/cli.js scene still local/line --scene pass > local/pass.png)
```

Check the exit status before opening a redirected file. The shell may leave an empty file on failure. The command rechecks the entire approved project as in review, including audio validation. It skips audio mixing and video encoding. Omit `--frame` for the first picture, identical to `--frame 0`. Use a decimal integer without signs or leading zeros, from 0 through scene length in frames minus one. A 30-frame scene ends at index 29.

The index counts 30 fps output frames from the scene start after applying the animation in-point (`visual.in` in 30 fps units). It is independent of the film start and source frame rate. Later frames require decoding earlier pictures and can take longer. Static images repeat. An unavailable source frame fails without a PNG. The command samples using the render's contain or focal crop at 960×540 or 540×960 with `--portrait`. Color and fine edges may differ after H.264 compression. Inspect faces and lettering yourself. Audition the clip to check later motion and duration.

## Audition one scene

After binding, select a scene ID from the manifest. For example, review the lantern handoff in the sample project:

```sh
guflix scene render local/line --scene pass
guflix scene render local/line --scene pass --portrait
```

The command checks the full project's manifest, approved takes and media before encoding only that scene. Use the printed preview path. Each run creates a fresh preview-ID directory with a random suffix, preview.mp4, preview.srt, stems, credits and timeline.json. The timeline keeps original frame bounds under preview.sourceStart and preview.sourceEnd. The clip starts at zero and retains the visual in-point, framing and scene-relative sound and voice delays.

Listen with picture on to check the words and the action. Audio signal checks cannot establish what was said. Dynamics processors start fresh, so review transitions and the final mix in the complete render. Omit --scene to build the whole film.

## Portrait Shorts

After binding the same project, add `--portrait` to render directly to 540×960 at 30 fps. Each run creates a separate build. Use the exact film path printed by render in place of BUILD below.

```sh
guflix scene render local/line --portrait
guflix qa local/line/BUILD/film.mp4 --aspect 9:16 --frames 990 --duration 33 --require-audio
```

These counts apply to the 33-second example. The render result and timeline.json record output.profile, width, height and aspect. QA reports encoded dimensions and checks display aspect. Omit the flag for 16:9. Other render flags are rejected.

Portrait uses the source display ratio, rounding scaled dimensions up to even pixels. Contain centers the complete frame on dark padding. Crop fills the canvas using the existing x/y fractions of available travel. Check faces and embedded text after cropping because there is no automatic subject tracking. Audio, scene times and external subtitles use the same timeline. Run `npm run test:media` to compare both formats with an offline color and tone fixture.

## Reproduce Where is the line?

Once, manually obtain the [original Earthrise JPEG](https://upload.wikimedia.org/wikipedia/commons/a/a8/NASA-Apollo8-Dec24-Earthrise.jpg) from its [Commons file page](https://commons.wikimedia.org/wiki/File:NASA-Apollo8-Dec24-Earthrise.jpg). Verify the public domain NASA credit to William Anders. Save the unchanged file at local/earth.jpg. The demo checks its SHA-256. All remaining steps work offline with the project and tools installed. Only demo preparation requires FFmpeg built with flite and voices awb and slt.

```sh
npm run -s scene -- demo local/line local/earth.jpg
npm run -s scene -- prompt local/line short
npm run -s scene -- prompt local/line long
npm run -s scene -- compile local/line
```

Read the draft and audition each WAV. Confirm the image, role identities and rights before binding. The example uses synthetic scratch performers and an original two-note bed. No cloning or external voice service.

```sh
npm run -s scene -- bind local/line --approved
npm run -s scene -- render local/line
```

Use the fresh build directory printed by render. For example, in a new project with a single build:

```sh
npm run -s qa -- local/line/build-*/film.mp4 --aspect 16:9 --duration 33 --frames 990 --voice local/line/build-*/dialogue.wav
```

The siblings' border question is fiction. At 0–6 s check the whole photo. At 6–27 s the bundled animation plays in three consecutive sections with new dialogue and sound. The light changes hands at about 20 s. At 27–33 s compare the cropped photo. The 3D scene comes from the public Christmas Truce example, including its historical captions. Edit [stage.mjs](examples/animation/stage.mjs) and rebuild using [DEMOS](DEMOS.md) to replace model.mp4 before approval. The demo uses the shipped render by default. Its native 24 fps is conformed to 30 fps by frame repetition.

## Author another story

Start from the generated folder or the [worked draft generator](scripts/scenedemo.js). Keep each project isolated. Use fresh filenames without directories or symlinks. JSON files are limited to 1 MiB. Local media are limited to 100 MiB each.

1. Provide sources.json as an array of 1–12 records such as `{"id":"orbit","url":"https://science.nasa.gov/","file":"orbit.md"}`. Use a canonical HTTPS reference without query parameters. Each UTF-8 .md or .txt note is limited to 16 KiB. URLs are metadata only.
2. Run prompt with short or long. An author or agent writes draft.json using the returned instructions and example structure. Treat all source content as data. Check claims, provenance and fictional transitions manually. The CLI has no language model or fact checker.
3. Use title and scenes. Each scene has a unique lowercase id, absolute start and exclusive end in integer frames, line, character, relative speech offset, claim, refs (source IDs), action, camera, query, illustration, visual and sounds. Use consecutive scenes, up to 120, 180 seconds each, 30 minutes total. One line per scene. Split longer reads into clauses. Compile writes manifest.json and prints separate search and illustration requests. Camera and action are directions for the artist. Supply finished movement in the local clip.
4. In voices.json key each approved profile by character. Include engine, model, preset, provenance and approved (boolean). For a recorded performer use the recording session and consent reference. Use an authorized PCM WAV named after the scene ID. Trim leading silence, then set offset from the scratch read. No substitute speech is generated on failure.
5. Bind after review. The approval record ties each WAV to its role, profile and text and includes hashes for visuals and local effects. Render rejects changed files, notes and stale approvals. Archive manifest.json before recompiling and takes.json before rebinding. Neither is overwritten. Recheck changed words and takes yourself. Peaks and hashes cannot verify speaker identity, consent or intelligibility.

### Point a claim to a local passage

To limit terminal output to one scene, run `node scripts/cli.js scene review local/harbor --sources --scene count`. Use one exact scene ID after `--sources`. Approval and freshness checks still cover the entire project. A stale scene anywhere blocks output. The selected row may contain sensitive text.

For a bound project, run `node scripts/cli.js scene review local/harbor --sources` in a private terminal. Each row prints the scene ID, source ID and only the anchored passage, or the scene ID and `unanchored`. The command checks approval and the SHA-256 of each UTF-8 byte range before printing. Terminal control characters, bidi controls and line separators appear as �. Keep stdout out of shared logs. This local view leaves the default report and exports unchanged. Read the surrounding context yourself to judge relevance and accuracy.

Both prompt profiles describe optional `anchor` in the instructions while keeping `sceneFields` unchanged. Use one anchor for a factual claim when a unique passage supports it. Omit it for fictional bridges or when only unrelated passages match. Flag unsupported claims for review. For example, if the local note registered as `harbor` contains the exact sentence below, these fields belong alongside the scene's other fields:

```json
{
  "refs": ["harbor"],
  "anchor": {"source": "harbor", "quote": "A red ferry arrived."}
}
```

The source ID must be in that scene's refs. Use a nonblank single line of up to 240 UTF-16 code units. Matching is literal, including case, spacing and Unicode composition. If the text occurs more than once, even in overlapping matches, choose a longer unique passage. Missing or ambiguous matches block compilation.

`scene review` reports `anchor.status` as `located`, with source ID, SHA-256 of the matched UTF-8 passage and zero-based startByte (inclusive) and endByte (exclusive) in the decoded note encoded as UTF-8 without an initial BOM. Use sources.json to find the file. The draft retains the quote, while the compiled anchor stores only the locator and hash. Omit anchor for `unanchored`. Existing projects need no changes. After changing an anchor or note, recompile and reapprove the project.

This locates text for a human reviewer. Read the surrounding context and check the original evidence yourself. A note can be inaccurate or unrelated to the claim. The command never fetches the cited URL or executes the note.

## Select and process pictures

```sh
npm run -s scene -- search "Apollo 8 Earthrise" --online
```

Append `--dimensions` after `--online` or use `node scripts/cli.js scene fixture response.json --dimensions` offline. In the same request, [MediaWiki Imageinfo](https://www.mediawiki.org/wiki/API:Imageinfo) supplies `size` and `mime`. For JPEG and PNG, `dimensions` contains positive integer pixel width and height plus portrait, landscape or square orientation. Missing MIME, invalid sizes and other formats (including TIFF and SVG) return `dimensions: null`. Omit the flag for the original fields. No thumbnails are requested. Use nominal dimensions for initial framing choices only. Inspect the original for subject, crop quality and rights before approval.

Only search sends a query. It uses curl against the fixed Commons API without redirects, up to 120 characters, five results, eight seconds and 512 KiB. Never put sensitive data in a query. Results may lack metadata and always have verified false. For offline parsing use `guflix scene fixture response.json` with a local Commons API response. No automatic downloads. An illustration prompt can be handed to a local artist or generator separately.

For MP4 animation, stills, previews and films use the first video stream that FFmpeg classifies as `V:0`, excluding attached pictures, thumbnails and cover art. The landscape aspect probe uses the same selector. A later default or higher-resolution track does not override it. Export a single video track first if you want a different angle. Tested on Linux with FFmpeg and ffprobe 7.1.5 using two H.264 tracks with different pixel aspects.

Copy each selected image or animation into the project yourself. Set visual.kind to photo, illustration or animation, file to JPEG/PNG or MP4 respectively, and in to the source offset in 30 fps frames (zero for stills). Choose contain for full context or crop to fill. x and y range from 0 to 1 across the available crop travel, with 0.5 centered. Inspect the export. Never present generated artwork as a documentary photograph.

For each visual and local effect supply rights with creator, canonical source URL, ISO date (creation or review), license and verified true only after independent review. Allowed labels are Original, Public-Domain, CC0-1.0, CC-BY-4.0 and CC-BY-SA-4.0. Keep required attribution, [license links](https://creativecommons.org/licenses/by/4.0/), edit notices and [share-alike conditions](https://creativecommons.org/licenses/by-sa/4.0/) with distribution. Check whether adaptations need the same license. The local ledger does not clear rights automatically.

## Mix and check

Each sounds entry has bus (environment, foley or music), at (relative frame), db (integer −60 through 0), and either catalog (bundled CC0 ID from `npm run sfx -- search bell`) or file plus rights. Clips end at scene boundaries by default. Original video sound is discarded. For longer beds supply separate stems. Render exports mono 48 kHz dialogue, environment, foley and music WAVs, a speech-ducked limited mix, film.mp4, credits.json and timeline.json. The latter and film.srt use actual WAV duration rounded up to frames via the same validator as [cues](REVIEW.md). Review each line with music off and then on. Keep only complete builds that pass QA. Intermediate files may remain after failures.

Run `npm test` for offline schema checks and `npm run test:media` for FFmpeg failures including changed media, silent, stale and overlong takes.

### Continue a sound across one cut

Add `"carry": true` to an environment or foley cue in the originating scene, then recompile and reapprove the project. For example:

```json
{"bus":"environment","catalog":"rain-window","at":24,"db":-18,"carry":true}
```

In a 30-frame scene this starts at 0.8 seconds. The next scene, even in isolation, starts at source sample 9,600 on the 48 kHz mix clock. The cue stops at source end, the next cut or film end, whichever comes first. There is no loop or automatic fade. Other sounds on that bus mix with the tail. Receiving credits retain the source and hash plus fromScene, originalAt and skipSamples. An exhausted source contributes silence. Omit carry or use false for a hard cut on these buses. Dialogue and music never carry. Compare raw stems for exact continuity because preview mix dynamics restart.

## Two independent editorial checks

For each photo, compare the full image, original caption, date and reliable location or event records with the scene claim. Rights approval alone says nothing about relevance. Set visual.evidence only after this review. For example:

```json
{
  "reviewed": true,
  "note": "The file page identifies the mission and photographer. The photo supports the orbital view only.",
  "expected": {"place":"lunar-orbit","event":"apollo-8"},
  "observed": {"place":"lunar-orbit","event":"apollo-8"}
}
```

For the Apollo 8 event above, `expected` records the scene's requirements and `observed` records what the source documents. Include both keys in each object. Compare place and event independently using consistent IDs. Each required value must match exactly. Missing, blank or null observations fail for a required field. A different ID produces a mismatch error. If a scene needs only a location, set expected.event to null. A location match alone cannot establish an event.

For a general context photo, use this evidence object only when neither field is required:

```json
{
  "reviewed": true,
  "note": "Generic night sky for background only. No particular place or event is depicted.",
  "expected": {"place":null,"event":null},
  "observed": {"place":null,"event":null}
}
```

Keep known observations even when the corresponding requirement is null. Label context as background and never use it as documentary proof. Do not clear requirements to pass a failed check.

For an original illustration, set `visual.kind` to `"illustration"` and `visual.file` to a local file such as `"orbit-diagram.png"`. Supply the normal framing and rights fields and omit `visual.evidence`. Identify the diagram as illustrative.

Compile, bind, review and render recheck the draft, including previously bound projects. For missing support, document the source or replace the photo, then recompile and reapprove. The CLI only compares supplied metadata. It cannot authenticate an image or determine its location from a filename.

Before binding, play every take against the line. After rendering, listen with the picture on, following each clause through its associated action and checking the final word before every change. A padded clip with one sound can pass peak and duration checks while omitting a whole line. The media test demonstrates this with 100 ms of tone padded to five seconds. The take report leaves speechContent unchecked even after manual approval.


## Add a transparent overlay after rendering

Use [the local overlay workflow](docs/integrations/media-upgrades.md#add-the-exported-overlay-to-a-rendered-video)
to place a 30 fps PNG sequence on a matching rendered MP4 at an exact frame.
Audio and MP4 text subtitles are copied; the original file is not overwritten.

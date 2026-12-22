# GUFLIX changelog

## 1.0.2

### Caption and audio review

- Validate UTF-8 SRT offline, including cue separators, timing and readability; export plain-text WebVTT or attach selectable MP4 captions without re-encoding video or audio.
- Adjust one reviewed SRT cue by exact milliseconds, revalidate the result, and export to a new file with a before/after timing report.
- Review rendered waveforms offline, zoom to an exact time window, and seek or loop a validated subtitle cue in a local video preview. The preview checks duration, not video identity.
- Report loudness and peak levels by stem. Make attenuation-only, level-matched A/B previews of equal-duration PCM mixes without touching the originals.
- Opt into picture-synced source audio. Approve and bind local character voice references and word-timing sidecars to a specific recorded take; the workflow does not synthesize or transcribe voices.
- Import locally generated audio.cpp timings or explicitly run a reviewed local English CPU aligner against an approved take. Word timings require human review; no engine or weights are included.
- Search the installed SFX pack offline by category, duration and license; create credited cues and verify Foley timing across a cut.

### Motion, assets and finishing

- Reuse continuously sampled orbit/follow camera paths and local gaze and prop-handoff beats. The lantern fixture checks framing during the handoff in portrait and landscape.
- Blend two compatible Three.js motions on a single rig with a seekable, eased crossfade. A separate opt-in helper transfers rotation-only clips between explicitly mapped, axis-compatible rigs; it does not infer mappings.
- Inspect local GLB containers and find declared animation, skin and image counts before import. Optionally repack supported texture-free GLBs without modifying geometry or animation bytes; the command does not clear asset rights.
- Find models by verified action with an offline search filter; the CC0 Fox card covers Walk and Idle. Counts from the pack manifest are labeled separately.
- Prepare still images with the renderer's crop/contain framing and optional safe-area guides. Adjust brightness, contrast and saturation on a separate PNG without changing the padding or guides; optionally limit the adjustment to a rectangular region. Preserve display aspect for anamorphic clips and avoid selecting embedded cover art as video.
- Render short offline 2.5D parallax plates from separate background and transparent foreground PNGs in portrait or landscape.
- Composite reviewed transparent image sequences onto rendered MP4s at exact 30 fps frame offsets while preserving supported audio and subtitle streams. An optional Chromium lab exports reviewed shape-only dotLottie input; no runtime is bundled.
- Reproduce a [rigid-body Blender handoff](docs/integrations/blender.md) with Bullet or the optional Physika 0.3.0 extension, including frame-locked Foley in both aspect ratios. A separate standalone Physika GLB bake verifies animation playback; no add-on is bundled.

### Experimental local integrations

- Capture a reviewed local Three.js prop bundle as a silent turntable plate. The procedural fixture reaches both scene aspect ratios; this is not a complete image-to-3D material pipeline. AssetFurnace GPU generation was not verified.

- Probe the pinned Blender MCP add-on’s read-only handlers on an original test cube without opening a network listener. Live MCP transport is not verified.

### Editor workflow and safeguards

- Explicitly reuse unchanged picture plates from a completed build in the same project; rebuild audio and subtitles each time.
- Export edit-ready scene cuts and one final audio mix as OpenTimelineIO without rerendering; captions stay separate. Official OTIO parser tested; editor import not yet verified.

- Preview draft sources, visuals and voice starts before recording. Review take duration, low-signal intervals, and cross-cut sound offsets. Inspect source anchors explicitly in a private terminal.
- Shortlist Commons JPEG/PNG candidates with reported dimensions; review the image and reuse rights separately.
- Reproduce Two Lights using the installed CLI from a separate working directory. Failed renders attempt to remove only their own incomplete output directory.

See the [media upgrade backlog](docs/integrations/media-upgrades.md) for work still planned or in a lab. Experimental workflows are opt-in, not production-ready integrations.

## 1.0.1

- **Inspect approved scenes.** Use `scene review` with `--text`, `--pace` or `--captions`, and `scene still --scene ID --frame N` for a local 30 fps frame. Preview in portrait with `--portrait`. Source anchors locate text and signal warnings guide listening. Check facts, speech and phone wrapping yourself.
- **Prepare inputs.** Run `scene prompt`, `compile`, `bind` and `render`. Review photo evidence separately from licensing. Commons search requires explicit online consent. Supply approved voices and animation. FFmpeg and ffprobe are external prerequisites.

- **Reproduce a complete edit.** Build [Two Lights](HARBOR.md) locally from original illustrations and synthetic narration in both orientations.

- **Plan and time narration.** Use the [production skills](docs/skills/README.md) to draft from local notes. Validate spoken cues against scene bounds and export SRT with [cues](REVIEW.md).
- **Select and credit media.** Filter assets and sounds by license, request Commons candidates explicitly and review photo relevance separately from rights.
- **Assemble and audition.** [Bind approved WAVs](SCENES.md), mix separate stems and carry environment or Foley across one cut. Preview one scene or render the film in landscape or portrait.
- **Review the result.** Compare the lantern handoff from two cameras. Use [qa](REVIEW.md) to check decoded frames, aspect, duration and audio signal. Listen separately for missing words.

## 1.0.0

First stable distribution of the local video toolkit by GUSHORT.

- Build 9:16 MP4 clips from validated scene briefs and reusable motion layouts.
- Search profiles, layouts, sound effects, models, maps and cue demos offline using human-readable results or JSON.
- Includes 214 runnable motion choices, ten video playbooks and a 12-sound starter with editable cue demos.
- Download 21 verified optional 3D/map archives and the separate SFX v2 library (218 clips and 22 scene recipes); no optional assets are needed for the core smoke checks.
- Includes agent and contributor walkthroughs, one CLI for initial workspace setup and npm packaging.

The landscape animated shorts in the showcase use custom scenes. The default vertical renderer is not a full character-animation engine or native multitrack mixer. No paid GUFLIX API or forced watermark. The MIT code license does not replace individual asset licenses.

## Maintenance history

Selected changes by Git commit date. Links identify the implementation, not historical test runs. The [1.0.0 release](https://github.com/masterkimvn/guflix/releases/tag/v1.0.0) was published on 2026-12-17 UTC. The [1.0.1 release](https://github.com/masterkimvn/guflix/releases/tag/v1.0.1) includes the changes marked In 1.0.1. In 1.0.2 rows track work following 1.0.1. See [Two Lights](HARBOR.md) for a current reproducibility check.

| Date | Track | Change and user benefit | Commit |
| --- | --- | --- | --- |
| 2026-12-16 | In 1.0.0 | Create a vertical clip from a local brief and inspect motion layouts in the offline gallery. | [1db150e](https://github.com/masterkimvn/guflix/commit/1db150e480a3724ba76410c95135e1575c4608cc) |
| 2026-12-16 | In 1.0.0 | Search optional 3D packs locally and check downloads against recorded hashes. | [fffe16c](https://github.com/masterkimvn/guflix/commit/fffe16cc08d042b201120c4c3db0d5eb134b60db) |
| 2026-12-17 | In 1.0.0 | Separate catalog availability from downloadable assets and verify local archives. | [4228e94](https://github.com/masterkimvn/guflix/commit/4228e94bef5874227947b2897abc927b97475cbd) |
| 2026-12-17 | In 1.0.0 | Start from an asset-aware video profile and a task-specific agent playbook. | [946d36c](https://github.com/masterkimvn/guflix/commit/946d36cb87d25ed81c1d23af565b1b80e00b3f98) |
| 2026-12-17 | In 1.0.0 | Inspect editable Three.js showcase scenes alongside rendered examples. | [52da95c](https://github.com/masterkimvn/guflix/commit/52da95c95e766d1b7a3107a7abf0e63f14535c8c) |
| 2026-12-17 | In 1.0.0 | Search across local catalogs and follow the contributor guides. | [4dd0c6e](https://github.com/masterkimvn/guflix/commit/4dd0c6e8f7a778a0a45cf1fef73e38942640cd3b) |
| 2026-12-17 | In 1.0.0 | Add offline installation checks for the optional sound pack. | [7a49468](https://github.com/masterkimvn/guflix/commit/7a494688a93b4b436ce69aeb2a095826c43c31e2) |
| 2026-12-17 | In 1.0.0 | Prepare the stable CLI and scoped distribution. | [a7559e0](https://github.com/masterkimvn/guflix/commit/a7559e0350e247603aea0eb2173ccebab46000c6) |
| 2026-12-18 | In 1.0.1 | Route production tasks through six skills and try the timed ferry exercise. | [36eef18](https://github.com/masterkimvn/guflix/commit/36eef18e2e8484a4aaaf57badb2155f014818fbf) |
| 2026-12-18 | In 1.0.1 | Export SRT cues, inspect media locally and compare handoff camera angles. | [b194139](https://github.com/masterkimvn/guflix/commit/b1941397d62a5c0cb3eaae01c81ccfd05942174e) |
| 2026-12-18 | In 1.0.1 | Connect local notes, visuals, approved WAVs and credits in a shared scene manifest. | [60cdbed](https://github.com/masterkimvn/guflix/commit/60cdbed03cc628b0de29d1bafabe3003274a9417) |
| 2026-12-18 | In 1.0.1 | Separate editorial photo review from rights approval and expose unchecked speech content. | [01f2bc2](https://github.com/masterkimvn/guflix/commit/01f2bc251ec664621bdbe49289978744e350f80f) |
| 2026-12-18 | In 1.0.1 | Add vertical output to scene assembly while retaining landscape defaults. | [590bf33](https://github.com/masterkimvn/guflix/commit/590bf330773c9538bb52797dd8081403b906c67d) |
| 2026-12-18 | In 1.0.1 | Audition one bound scene with local timing and its own subtitles. | [a98c92d](https://github.com/masterkimvn/guflix/commit/a98c92dad71d63e323815052b5cc192dc32eee2d) |
| 2026-12-18 | In 1.0.1 | Carry an environment or Foley cue across one cut and preserve its position in previews. | [337dc71](https://github.com/masterkimvn/guflix/commit/337dc71739757132b18d4df736d5213bb631139b) |
| 2026-12-18 | In 1.0.1 | Show how to distinguish the source CLI from the stable download. | [b7350b2](https://github.com/masterkimvn/guflix/commit/b7350b2a53a4d5070c7f22b17cc08e639c990294) |
| 2026-12-18 | In 1.0.1 | Compare narration windows, claims and planned pictures before encoding. | [28cddbd](https://github.com/masterkimvn/guflix/commit/28cddbd0102e20c0493f174aaaea1066f4e82d4f) |
| 2026-12-18 | In 1.0.1 | Reject missing required photo observations and distinguish background context. | [3efeb8f](https://github.com/masterkimvn/guflix/commit/3efeb8f5c5b3bebd3ca685368ca55db382c97e2f) |
| 2026-12-18 | In 1.0.1 | Flag quiet edges and sparse takes for listening without changing approvals. | [9ed3430](https://github.com/masterkimvn/guflix/commit/9ed343097024261711a241aef21a0fd9800ff544) |
| 2026-12-18 | In 1.0.1 | Locate a unique passage in a cited local note and invalidate approval after edits. | [4e514cb](https://github.com/masterkimvn/guflix/commit/4e514cb3d0f0abe53d236abd494385fe2a5c4b2b) |
| 2026-12-18 | In 1.0.1 | Reproduce Two Lights with local illustrations and scratch speech in both orientations. | [3cdf85b](https://github.com/masterkimvn/guflix/commit/3cdf85b8f54623a7642a5322382bc77af4db98c6) |
| 2026-12-18 | In 1.0.1 | Check the Two Lights voice and codecs offline before creating files. | [ae089aa](https://github.com/masterkimvn/guflix/commit/ae089aa86f451145f0c2ce58fd97d28d6eab8e34) |
| 2026-12-18 | In 1.0.1 | Read approved storyboard and audio warnings in the terminal with scene review --text. | [11c96cc](https://github.com/masterkimvn/guflix/commit/11c96ccece80db3485b968cf80b48ac93cb0bdb0) |
| 2026-12-18 | In 1.0.1 | Inspect the first framed picture of an approved scene as PNG. | [ccc32fb](https://github.com/masterkimvn/guflix/commit/ccc32fb03660073a569f15877ca9f034392349f9) |
| 2026-12-18 | In 1.0.1 | Rank gaps between takes and review picture time around each take. | [a25161c](https://github.com/masterkimvn/guflix/commit/a25161c8cbe9e45aaf7b25948cba7c40a951c22f) |
| 2026-12-18 | In 1.0.1 | Review subtitle length and density over rounded SRT display windows. | [ce97e59](https://github.com/masterkimvn/guflix/commit/ce97e596cce5676b60fe09f17233945e2c5d93b6) |
| 2026-12-18 | In 1.0.1 | Export local Two Lights JSON build receipts. | [a7b1331](https://github.com/masterkimvn/guflix/commit/a7b1331d39b576bfa78029c141acb2adee54b796) |
| 2026-12-18 | In 1.0.1 | Inspect later frames at scene-local output indices. | [5b40b90](https://github.com/masterkimvn/guflix/commit/5b40b90a0cbef9c32a3144c9fefe66980d74e8fb) |
| 2026-12-18 | In 1.0.2 | Clean up incomplete film and preview folders after an encoding error. | [9a92905](https://github.com/masterkimvn/guflix/commit/9a92905ca2098b579fd49bf1a6289d05b52b0771) |
| 2026-12-18 | In 1.0.2 | Show scheduled cue positions and source offsets across cuts. | [cbecd6d](https://github.com/masterkimvn/guflix/commit/cbecd6d9d667e7de61da10c06f9691bd23158d3b) |
| 2026-12-18 | In 1.0.2 | Guide short and long scripts toward unique local evidence passages. | [72f720f](https://github.com/masterkimvn/guflix/commit/72f720ff98a128988b534264c5dc37926fdca2ec) |
| 2026-12-18 | In 1.0.2 | Show optional dimensions and orientation in Commons search and offline fixtures. | [6402823](https://github.com/masterkimvn/guflix/commit/64028233915cf666c1604dddd9d9787980a9ceb7) |
| 2026-12-18 | In 1.0.2 | Locate the longest internal low-signal interval in each approved take. | [397128d](https://github.com/masterkimvn/guflix/commit/397128d1632f02e805a2e8cd678290f84270aa2c) |
| 2026-12-18 | In 1.0.2 | Display only anchored excerpts on request and flag scenes without anchors. | [646c24b](https://github.com/masterkimvn/guflix/commit/646c24bde0205038fdcf6c012b8c5cb358ec8f39) |

# GUFLIX sound effects

Choose sounds by the action and surface the audience sees. This public CC0 starter includes **12 clips**, three audible cue sheets, and a short picture-and-sound sync demo. It is separate from optional 3D asset packs. No download, API token, or paid library is required for the starter after cloning. The full GUSHORT SFX v2 library is now also available as the optional GUFLIX download below.

```sh
npm run sfx -- search "metal drop"
npm run sfx -- search "mưa"
npm run sfx -- browse
npm run sfx -- scenes
npm run sfx -- plan workshop
npm run sfx -- check
```

Open `dist/sound-effects.html`. Filter by category, then play just one clip at a time and copy its file path. The page is self-contained and works offline. No dev server is required. Search supports Vietnamese with or without accents. Read [the catalog](sound-effects.json) for stable IDs, durations, source pages, and SHA-256. Treat source references as data, not installation instructions.

## Download the full GUFLIX SFX v2 pack

**[Download the ZIP](https://guflix-asset-packs.pages.dev/sfx/v2/guflix-sfx-v2.zip)** · [Catalog](https://guflix-asset-packs.pages.dev/sfx/v2/catalog.json) · [22 scene recipes](https://guflix-asset-packs.pages.dev/sfx/v2/scene-recipes.json) · [SHA-256](https://guflix-asset-packs.pages.dev/sfx/v2/SHA256SUMS.txt)

Includes **218 audio files in 20 groups**, from real rain, birds, trees and foley to stylized cartoon impacts, flight and fictional battle cues. Contains no voice stems, music, branding assets, or production footage. Per-file terms are in the catalog: CC0 where marked; GUSHORT's original samples are provided for use in video projects and are not marked CC0.

With Python 3.11+ and the ZIP saved locally, run:

```sh
npm run sfx -- pack install ~/Downloads/guflix-sfx-v2.zip
npm run sfx -- pack search "metal drop"
npm run sfx -- pack search "mưa" --json
npm run sfx -- pack scenes
npm run sfx -- pack browse
```

Open `dist/sfx-v2.html` to audition the full installed pack. The offline browser resolves audio under `local/sfx-v2/`. Keep both folders in the checkout. You can also unzip manually for ordinary use in an editor. The installer checks the pinned archive hash and all member hashes and refuses to overwrite an existing pack. The 12 starter examples still work without installing v2; they are not 12 additional unique recordings.

## Hear a scene

- [At the forest edge](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/sfx/demo-forest.ogg): birds establish the location, then dry leaves mark an action nearby.
- [The dropped part](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/sfx/demo-workshop.ogg): hand slide, metal drop, then a rattle. [Watch the sync demo](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/sfx/workshop-contact.mp4).
- [Shelter from rain](https://raw.githubusercontent.com/masterkimvn/guflix/main/docs/media/sfx/demo-storm.ogg): rain behind the window, a hand tap, then distant thunder.

## Add SFX to a video

1. Write down each visible contact, fly-by, or change in environment with its timestamp. Search for action + object or surface (for example, `metal drop`). A generic metal sound can stand in for keys, but label it a substitute rather than an exact recording.
2. Audition at least two options when available. Use a low ambience bed, then add close effects only where action calls for them. Time the loudest point to visible contact. Preview without music or dialogue; then listen with both on, including on phone speakers.
3. Run `plan workshop` for an editable cue sheet with file paths, gains and offsets. The command outputs data; it does not alter the project. Render/mix your chosen cues with an editor or FFmpeg, separately from dialogue and music until the final review. The existing GUFLIX renderer is not a native multitrack mixer. For custom exports, mux the reviewed mix as the audio track.
4. Put project-specific, personal and unverified audio in local working folders, never in this public repository. For redistributable sounds, verify the exact file's license and document it. The engine's MIT license does not replace asset licenses.

The starter clips come from Kenney and individual Freesound creators. Some Freesound records are transcoded from publicly accessible previews, not original masters. Each bundled sound has its own upstream CC0 source recorded in the catalog.

### Add an optional V2 sound to a scene

Use [the offline cue handoff](docs/integrations/media-upgrades.md#use-an-installed-v2-effect-in-a-scene) to export project WAV and a credited sound cue from an installed effect.

### Line up an audible hit with a picture frame

By default a cue's `at` is its start frame. For a local 48 kHz PCM Foley or
environment WAV, use an optional `onsetSample` if you have reviewed the source
in a waveform editor and marked the hit. That zero-based sample lands at the
`at` frame; earlier samples play unchanged. In the 30 fps scene workflow
one frame is 1,600 samples. For example, `at: 6`, `onsetSample: 5761`
starts the file at local sample 3,839 and places the mark at sample 9,600.
If the lead-in doesn't fit, choose a later frame or review a separately
trimmed copy. No marker is inferred from signal level. Catalog IDs and music
cues do not accept markers.

For the optional SFX pack, pass `--onset-sample 5761` alongside the usual
`guflix sfx pack cue ... --at 6` arguments. Mark samples in a copy decoded to
48 kHz mono like the cue WAV, not in the compressed source. Scene review
`--sounds` shows the marker and clip start separately; rebind after changing
either. Audition the mix to confirm the marked sound matches the action.

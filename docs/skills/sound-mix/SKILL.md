---
name: sound-mix
description: Time narration, music and Foley to picture when dialogue gets buried or effects miss contact.
---

# Mix a scene for the ear

Start with the dry voice and a [cue sheet](../narrator-first/cues.json). Listen for names, numbers and clipped sentence tails. A scratch recording is useful for timing but needs sign-off before release. For a silent film decide whether any effects belong at all.

```sh
npm run sfx -- search "metal drop"
npm run sfx -- plan workshop
npm run sfx -- browse
```

Open `dist/sound-effects.html` to audition the bundled options. The optional full pack has a separate [search workflow](../../../SOUND_EFFECTS.md). Record the chosen ID, license, trim, gain and purpose. A metal drop would mislead in the ferry example unless the viewer sees a corresponding impact.

1. Find the first contact frame. At 30 fps frame 72 is 2.4 seconds, or sample 115200 at 48 kHz. Align the audible transient, allowing for leading silence. Check one frame early and late.
2. Solo effects for joins and perspective. Add a cleared bed last. Reduce its gain under consonants and let it recover across pauses. Use brief fades to avoid clicks. For sensitive material review the actual premix for intrusions.
3. Supply one finished track. GUFLIX uses `VOICE_PATH` in place of generated tones. A quiet flag cannot remove music already mixed into that file. Search and scene recipes do not insert effects automatically.

With a local six-second or shorter track, run the following checks.

```sh
ffprobe -v error -show_entries format=duration local/scratch.wav
VOICE_PATH=local/scratch.wav npm run studio -- preview docs/skills/narrator-first/brief.json
ffmpeg -hide_banner -i dist/episode.mp4 -vn -af volumedetect -f null -
```

## Accept when

- [ ] The final file plays at normal speed in mono without lost words, distracting pumping or a truncated last syllable. Compare with the dry read.
- [ ] Contact sounds and credits match the chosen assets. Log untested listening conditions. Peak level alone cannot establish intelligibility.

See [FFmpeg audio filters](https://ffmpeg.org/ffmpeg-filters.html#sidechaincompress) and [delivery review](../delivery-review/SKILL.md).

## Bind the approved performance

Use [scene stems](../../../SCENES.md) for separate takes. Compare each WAV with its role, preset and words before approval. Place effects relative to scene starts, then listen for a pumping bed or an effect covering consonants.

```sh
npm run -s scene -- bind local/line --approved
npm run -s scene -- render local/line
```

- [ ] Recheck takes after edits. Compare dialogue.wav against film.mp4 at each scene boundary and check credits.json.

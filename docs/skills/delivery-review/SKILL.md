---
name: delivery-review
description: Verify a final render, subtitle timing, speech clarity and phone legibility, separating playback evidence from technical checks.
---

# Review the delivered file

For the standard vertical renderer, preview the [fictional ferry](../narrator-first/brief.json) or use your own validated brief. Preserve previous outputs first. This default example intentionally has no narration. Follow [sound mix](../sound-mix/SKILL.md) to supply a recorded track.

```sh
CHECK_SEEK=1 npm run studio -- preview docs/skills/narrator-first/brief.json
npm run verify
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration dist/episode.mp4
ffmpeg -v error -xerror -i dist/episode.mp4 -map 0:v:0 -map '0:a?' -f null -
mkdir -p local/review
ffmpeg -n -v error -i dist/episode.mp4 -vf "select='between(n,88,91)',scale=270:480,tile=4x1" -frames:v 1 local/review/cut.png
```

The ferry changes scenes at frame 90. Compare both sides of that cut with the cue sheet. `npm run verify` expects standard GUFLIX outputs and timing metadata. Probe a custom film against its own specification instead. A repeated browser seek and a full file decode test different failure modes.

## Accept when

- [ ] Compare duration, aspect, cadence, codecs and size with the requested delivery. Seek the exported file forwards and backwards. Review difficult contacts and all cuts, including the opening and final hold.
- [ ] Listen at normal speed without looking. Write down the first line, a critical name or number, and the last line. Compare with the approved script. A nonempty SRT, tones or an AAC stream can coexist with missing speech.
- [ ] Mute and follow the action. Load the actual subtitle track separately if provided. Check line breaks, timing, credits and contrast with the target player controls visible. On a phone check portrait framing and small-speaker playback.
- [ ] Report each gate as passed, failed or untested with timestamp, file and device. A scaled strip only approximates a phone. Never infer publication approval from a technical pass.

See [ffprobe options](https://ffmpeg.org/ffprobe.html) and [FFmpeg frame selection](https://ffmpeg.org/ffmpeg-filters.html#select_002c-aselect).

See [local review commands and their limits](../../../REVIEW.md).

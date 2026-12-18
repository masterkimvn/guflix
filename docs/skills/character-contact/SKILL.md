---
name: character-contact
description: Diagnose skating, hand detachment, floating props and stiff weight transfer in custom character animation.
---

# Test a handoff

Use the public fictional [lantern shot](../../media/demos/christmas-truce.mp4) and [scene source](../../../examples/animation/stage.mjs). The bundled video is a diagnostic reference. A template preview cannot generate a rig or automatic lip sync.

```sh
mkdir -p local/contact
ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate docs/media/demos/christmas-truce.mp4
ffmpeg -n -v error -i docs/media/demos/christmas-truce.mp4 -vf "select='between(t,13.60,14.40)',scale=320:-2,tile=5x4" -frames:v 1 local/contact/transfer.png
```

At 24 fps inspect frames 327–345 inclusive. The final tile is empty. In the source, the lantern position blends between world anchors over 13.68–14.32 s. Interpolation alone cannot guarantee both hands touch the handle.

1. Block the planted foot and center of mass first. Eyes lead the head, then the shoulder moves, elbow folds and hand closes. Delay the free arm and cloth. Hold the prop long enough to see who controls it.
2. Sample the giver before transfer, both hands around 14.00 and the receiver after transfer. Update world matrices. Convert a copy of each grip point into handle space with `worldToLocal`. Compare against its own intended contact point. For a moving parent convert the desired world pose back to parent space before assigning it.
3. In a custom build check front and side views. Set a tolerance in scene units based on handle thickness. Record the maximum error during each grip and foot drift relative to the support. Seek from 14.40 back to 13.60 and replay. Check release clears the handle. Report unmeasured poses explicitly.

## Accept when

- [ ] No pop, skating or daylight at grip in either view. The recipient takes weight before release.
- [ ] The same frame gives the same result after a reverse seek. A still grid alone cannot establish this.

See [Three.js Object3D](https://threejs.org/docs/pages/Object3D.html#worldToLocal), [custom demo setup](../../../DEMOS.md) and [camera continuity](../camera-continuity/SKILL.md).

See [local review commands and their limits](../../../REVIEW.md).

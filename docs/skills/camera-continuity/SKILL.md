---
name: camera-continuity
description: Block continuous takes and motivated cuts when a moving subject leaves frame or viewers lose geography.
---

# Follow one object

Choose an anchor and a destination before choosing a lens. For a lantern exchange, frame both bodies, follow the handle through contact, then let the second hand lead into a wider view. Keep a fixed landmark behind them to reveal parallax.

```sh
npm run studio -- profiles plan space
mkdir -p local/camera
ffmpeg -n -v error -i docs/media/demos/christmas-truce.mp4 -vf "select='between(t,12,16)',fps=3,scale=256:-2,tile=4x3" -frames:v 1 local/camera/path.png
```

Use the grid to mark the handle position and screen direction over time. It samples the source and cannot prove a continuous take. For a new [custom scene](../../../DEMOS.md), write keys for frame, eye position, target, field of view and hold reason. Keep camera and target curves separate. Start moving after the gaze shifts. Ease into the handoff, drift through the hold and accelerate only when the receiver moves. Update the projection matrix after changing field of view or aspect.

Sample by absolute frame. Check one frame either side of every key and seek backwards across the fastest move. Plot projected handle position against the safe frame. If it jumps, inspect the target curve, parent transforms and near plane before adding smoothing. A change of viewpoint should reveal a relationship. Avoid hiding discontinuities behind wipes.

## Accept when

- [ ] Direction, height and scale remain readable at playback speed and in the delivery aspect.
- [ ] A claimed continuous take has one verified path and no hidden edit, repeated hold frames or unexplained roll. Record any intentional static frames.

The profile command is for planning. Native boards do not take camera splines. Compare [Three.js projection](https://threejs.org/docs/pages/PerspectiveCamera.html) and the [spatial follow example](https://github.com/doorlessai/explainer-video/blob/main/styles/geopolitics-chokepoint/STYLE.md). Use the method with original artwork.

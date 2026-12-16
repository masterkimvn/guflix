# Space and astronomy

Anchor a change of scale or point of view to one recognizable object.

**Evidence.** Use a space agency or observatory source for dimensions and times. Record the reference frame and whether sizes/distances are to scale.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:diptych` | Start close to a familiar planet shape. | `illustrations/planet-earth-globe`, `illustrations/modular-space-station` |
| 2 | `orbit` | Follow one marker; label schematic orbit or cited scale. | None; use the native painting |
| 3 | `board:eclipse` | Move the occluding body, then hold the shadow state. | None; use the native painting |

## Editorial direction

Match the limb of the globe across the cut. Track one marker in an orbit; move from an orbital view to an eclipse only when the question calls for it.

No inferred live position, exact scale, or simulated astronomical image presented as observation.

## Acceptance check

Can a viewer tell a radius from an orbital distance? Reject decorative ellipses presented as observations.

## Start locally

```sh
npm run studio -- profiles plan space
npm run studio -- profiles draft space space-demo
npm run studio -- preview local/space-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

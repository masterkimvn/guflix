# Science and mechanisms

Reveal a hidden mechanism rather than list definitions.

**Evidence.** Start with a textbook, university instrument note or primary literature. Mark extrapolated scale and any omitted layers.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:zoom-inset` | Establish a familiar object; cut on a shared contour. | `food/apple-half`, `food/apple` |
| 2 | `board:layers` | Reveal a cutaway; annotate only the layer being discussed. | None; use the native painting |
| 3 | `board:diffusion` | Only use a mixing diagram if it matches the mechanism. | None; use the native painting |

## Editorial direction

Cut from whole fruit to the same fruit cut open. A cell or diffusion diagram only belongs after the relevant scale is established. Label a custom diagram not to scale if applicable.

A generic orbit/cartoon does not explain a biological mechanism; use a real section or a custom animated diagram.

## Acceptance check

Mute the first three shots. Can someone identify what changed inside the object, without reading a label?

## Start locally

```sh
npm run studio -- profiles plan science
npm run studio -- profiles draft science science-demo
npm run studio -- preview local/science-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

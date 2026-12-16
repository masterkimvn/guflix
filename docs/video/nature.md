# Nature and field guides

Identify an observable trait and connect it to function without inferring behavior from the model.

**Evidence.** Use a field guide, museum specimen record or ecological study. Keep ranges, seasons and species distinctions explicit.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:zoom-inset` | Use a genuine, credited observation for identification when possible. | `animals/deer`, `animals/fox` |
| 2 | `compare` | Remove ambiguity with a second visible trait, not an unsupported label. | None; use the native painting |
| 3 | `board:source-chain` | Give a trustworthy verification cue. | None; use the native painting |

## Editorial direction

Cut from whole-body context to a diagnostic feature such as antler shape or ear position. End with a second independently visible clue.

A posed model is an illustration. Do not use canned motion to claim hunting, habitat, size, range, or population.

## Acceptance check

Can the viewer distinguish wildlife footage from an illustrative 3D pose? A model cannot establish species behavior.

## Start locally

```sh
npm run studio -- profiles plan nature
npm run studio -- profiles draft nature nature-demo
npm run studio -- preview local/nature-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

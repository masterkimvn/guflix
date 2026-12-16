# Comparisons and choices

Compare two alternatives on the same meaningful dimension.

**Evidence.** Collect one comparable source set: identical units, dates and conditions, and note when numbers cannot be compared.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:diptych` | Establish the first subject and the comparison axis; use two true views for production. | `illustrations/vietnamese-tube-house`, `illustrations/dutch-canal-house` |
| 2 | `compare` | Keep same camera angle and units; label unequal scales. | None; use the native painting |
| 3 | `board:fork-choice` | End with the condition that changes the choice, not a generic ranking. | None; use the native painting |

## Editorial direction

Set a decision criterion before the reveal. Align silhouettes, photographic exposure and axis labels. End with two constraints instead of one universal winner.

The stock diptych crops one image; it is not a two-image comparator. To show two sources, assemble a licensed local composite or use separate verified shots.

## Acceptance check

Can the viewer state the trade-off without being told which choice to make? Avoid scale changes between sides.

## Start locally

```sh
npm run studio -- profiles plan compare
npm run studio -- profiles draft compare compare-demo
npm run studio -- preview local/compare-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

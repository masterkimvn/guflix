# Data and charts

Show a meaningful denominator, then explain what the number does not prove.

**Evidence.** Check the original dataset, unit, cohort, date interval and revision. Use exactly 0–100 only for genuine percentage graphics.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:scanner` | Set the subject without presenting a model as evidence. | `hexagon/building-market`, `hexagon/building-port` |
| 2 | `grid` | Use each square only after confirming the denominator. | None; use the native painting |
| 3 | `board:footnote` | End on scope and one important uncertainty. | None; use the native painting |

## Editorial direction

Start with the concrete objects counted. Build one mark per unit or use a labeled share. Pin the denominator while the marks fill, then show what was excluded.

The preset 24/100 is mock data. Replace the figure and source together, or remove the graph. Never submit this as a factual chart.

## Acceptance check

Could someone infer a trend from one sample, or divide by the wrong denominator? Show both checks in the story.

## Start locally

```sh
npm run studio -- profiles plan data
npm run studio -- profiles draft data data-demo
npm run studio -- preview local/data-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

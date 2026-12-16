# Architecture and culture

Connect form to a documented use without turning style into stereotype.

**Evidence.** Use a museum, heritage register, architectural survey or community source. Mark stylized models and distinguish individual sites from types.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:darkroom` | Give the object its own form before comparing it to another. | `illustrations/chinese-temple-pavilion`, `illustrations/japanese-tea-house` |
| 2 | `board:layers` | Use a real section or deliberately schematic view. | None; use the native painting |
| 3 | `board:diptych` | Show one feature in context; use a different subject only with an explicit comparison. | `illustrations/vietnamese-tube-house`, `illustrations/bahay-kubo-nipa-hut` |

## Editorial direction

Start with a recognizable form, then show how one space is used. If two examples have different functions or periods, make the distinction explicit.

Do not present a generic building type as a measured named landmark or as representative of everyone in a region.

## Acceptance check

Is a stylized model labeled as one explanation of form rather than proof of a whole culture?

## Start locally

```sh
npm run studio -- profiles plan culture
npm run studio -- profiles draft culture culture-demo
npm run studio -- preview local/culture-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

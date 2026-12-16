# Process and how it works

Use a change in state, not a static list of steps.

**Evidence.** Check the manufacturer documentation or an authoritative introductory source. Do not imply the mock-up is a real part.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:zoom-inset` | Establish the part and one readable movement axis. | `factory/cog-a`, `factory/box-small` |
| 2 | `board:assembly` | Show approach, contact and a stable resulting state. | None; use the native painting |
| 3 | `board:loop-back` | Use a cycle only if the mechanism actually repeats. | None; use the native painting |

## Editorial direction

Lead with the action, not a title card. Match-cut before contact, show the state change, and pause on the result. Music must not hide the moment of contact.

Board motion is a generic schematic, not a simulation. Use a custom motion shot if alignment, ballistics, or other precise motion would mislead.

## Acceptance check

Do adjacent frames show which part moved and what changed? Do not put two critical actions behind one transition.

## Start locally

```sh
npm run studio -- profiles plan process
npm run studio -- profiles draft process process-demo
npm run studio -- preview local/process-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

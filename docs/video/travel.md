# Travel and geography

Lead viewers through one route or geographic relationship.

**Evidence.** Use the local operator or mapping authority for contemporary route claims. Date-stamp schedules, boundaries and closures.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:postcard` | Set a landmark first and distinguish illustration from footage. | `illustrations/dutch-canal-house`, `illustrations/kyoto-machiya-townhouse` |
| 2 | `board:coast` | Draw the crossing only as a verified or clearly schematic path. | None; use the native painting |
| 3 | `board:inset-map` | Match the endpoint to the opening landmark or explicitly change place. | None; use the native painting |

Map references for a separate, verified illustration: `earth/worldland`,  `earth/coastline`. These are not animation inputs.

## Editorial direction

Introduce a distinct landmark, cross one verified gap, then reveal the arrival in the same orientation. Replace the stock building with the correct credited view if you name a real place.

Do not offer route times or navigation from schematic lines. Use the commissioned or licensed photo where a clip implies an actual location.

## Acceptance check

Can a viewer separate a real route from a schematic? Check orientation and avoid treating a decorative cue as a road.

## Start locally

```sh
npm run studio -- profiles plan travel
npm run studio -- profiles draft travel travel-demo
npm run studio -- preview local/travel-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

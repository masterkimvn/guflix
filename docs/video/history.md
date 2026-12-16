# History and places

Explain how a place or object changed over time.

**Evidence.** Use archive, museum or archaeological sources. Verify each date, identify approximate reconstructions, and never use modern borders as historical ones.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `board:archive-tab` | Open with a dated trace or explicitly labeled reconstruction. | `illustrations/roman-aqueduct`, `illustrations/roman-colosseum` |
| 2 | `timeline` | Put dates in the visual field; mark unknown intervals. | None; use the native painting |
| 3 | `board:inset-map` | Move from region to site without inventing a route. | None; use the native painting |

Map references for a separate, verified illustration: `earth/italy`,  `earth/coastline`. These are not animation inputs.

## Editorial direction

Open on the artifact, then derive the date contrast from the record. Use the regional inset to locate a place, not to illustrate movement that the sources do not establish.

GeoJSON layers are modern, external reference data. The renderer does not ingest them. Draw and credit a separate verified map still if geography is material.

## Acceptance check

Could someone mistake the model for an archaeological scan or the outline for a period border? Label them in the scene.

## Start locally

```sh
npm run studio -- profiles plan history
npm run studio -- profiles draft history history-demo
npm run studio -- preview local/history-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

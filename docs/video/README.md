# Choose a video profile

A profile is a starting sequence, not a finished script. The ten profiles reuse existing render layouts; they do not add new engine animations.

| Profile | When to choose it |
| --- | --- |
| [Science and mechanisms](science.md) | Reveal a hidden mechanism rather than list definitions. |
| [Space and astronomy](space.md) | Anchor a change of scale or point of view to one recognizable object. |
| [History and places](history.md) | Explain how a place or object changed over time. |
| [Travel and geography](travel.md) | Lead viewers through one route or geographic relationship. |
| [Comparisons and choices](compare.md) | Compare two alternatives on the same meaningful dimension. |
| [Nature and field guides](nature.md) | Identify an observable trait and connect it to function without inferring behavior from the model. |
| [Data and charts](data.md) | Show a meaningful denominator, then explain what the number does not prove. |
| [Process and how it works](process.md) | Use a change in state, not a static list of steps. |
| [Architecture and culture](culture.md) | Connect form to a documented use without turning style into stereotype. |
| [Q&A and evidence checks](evidence.md) | Answer one question with a specific artifact, then separate confirmed facts from unknowns. |

## Start without optional assets

```sh
npm run studio -- profiles list
npm run studio -- profiles plan science
npm run studio -- profiles draft science first-scene
npm run studio -- preview local/first-scene/brief.json
```

`plan` reports board IDs, scene purposes, exact model IDs, pack filenames and available licenses. It does not download or render. Drafts are explicitly illustrative, silent, and written under `local/` without replacing an existing project. Check one short scene before rendering a whole episode.

## Start with real model bytes

1. Use `plan` to find the first model listed for each photo layout and download the indicated ZIPs from the [asset mirror](https://guflix-asset-packs.pages.dev/).
2. Verify and install the packs using [ASSETS.md](../../ASSETS.md). Install the optional Three.js renderer as described there.
3. Run `npm run studio -- profiles draft science science-model --posters`. The first model option in each photo slot becomes a separate labeled PNG. The CLI refuses missing or mismatched assets, instead of silently substituting a placeholder. The second option is an editorial alternative; to use it run the [poster command](../../ASSETS.md#try-the-table-pack) on that asset ID and replace the local image and credits in your draft.
4. Read `provenance.json`. Photo layouts consume stills, not raw GLBs. Animated GLBs, custom camera work, real footage and map rendering are separate production steps. Other layouts take text or measured values; downloading extra packs will not change them.

## Production checklist

- Write one answerable promise for the opening; show the key action or evidence in the first three seconds. Do not start with a decorative title card.
- Give each shot a job: establish, explain, compare, prove or resolve. Change visual language where the job changes. Retain one common object, direction or anchor across a cut when continuity matters.
- Replace fictional demo lines and set `demo` to false only after supplying actual public HTTPS evidence for every scene, with source names, dates, media rights and context checked. Keep claimed facts separate from reconstruction and decorative geometry.
- Check previous briefs for repeated topics, answers and layouts. Preview, seek across cuts, watch muted at phone size, then listen by ear for names and excessive music.
- Export privately and report what was not verified. Rendering is not authorization to publish.

Run `npm run studio -- profiles check` when editing the versioned [profile catalog](../../video-profiles.json); run `npm test` and the real gallery before contributing.

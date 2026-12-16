# Q&A and evidence checks

Answer one question with a specific artifact, then separate confirmed facts from unknowns.

**Evidence.** Find the primary notice, document, measurement or authorized still and note when it was issued. Do not present contextual or generated imagery as proof.

## Shot order

| Shot | Layout | What moves or changes | Model options |
| --- | --- | --- | --- |
| 1 | `photo` | Open on a specific verified observation; replace the contextual placeholder. | `city-commercial/building-a`, `city-commercial/building-b` |
| 2 | `underline` | Highlight a claim-sized extract or paraphrase; keep the source visible. | None; use the native painting |
| 3 | `timeline` | End at what the sources support; no sensational embellishment. | None; use the native painting |

## Editorial direction

Open on the observable fact, isolate the strongest evidence, then identify what remains unverified. For sensitive stories keep the sequence photo, underline, and timeline and use quiet mode.

An illustration cannot verify a person, post, or event. No synthetic or unrelated footage presented as original evidence.

## Acceptance check

If the title and source label were hidden, would the sequence still reveal the evidence? Use quiet layouts for sensitive topics.

## Start locally

```sh
npm run studio -- profiles plan evidence
npm run studio -- profiles draft evidence evidence-demo
npm run studio -- preview local/evidence-demo/brief.json
```

The demo is silent and uses a project-owned placeholder illustration. For an optional verified-model still, follow [asset preparation](../../ASSETS.md) and use a new draft name with `--posters`. Replace all illustrative copy, source labels and unauthenticated placeholders before production; see the [production checklist](README.md).

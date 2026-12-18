---
name: asset-research
description: Find, verify and credit real photos, footage, models, maps and sound candidates before including them in a shot.
---

# Separate evidence from illustration

Start with the claim and the exact place, date and subject needed to support it. Search the local catalog by object, then by action or surface.

```sh
npm run discover -- search apple --kind model --limit 4 --json
npm run assets -- search apple
npm run discover -- search --kind map --limit 4
npm run sfx -- search "metal drop"
```

For example, `food/apple` is an optional model in the table pack. A hit does not mean the file exists on disk. Check the [manifest and verification workflow](../../../ASSETS.md) before use. A local effect such as `metal-drop` still needs audition and a rights check. Do not download media just to complete a list.

For real-world evidence go to the original item page. Compare landmarks, date, creator and description with the claim. A similar station on another line cannot establish the scene. When the match is partial, label it as context and specify the difference, or omit it. A news citation alone grants no reuse rights.

Keep one record per item under `local/`. Include shot, asset ID or source URL, original title, creator, capture and access dates, license URL or permission, allowed use, actual edits, local path, verification status, and the exact credit to ship. Check attribution, share-alike obligations and privacy for the intended distribution. If permission is unclear, use an original labeled schematic.

## Accept when

- [ ] Every asset is classified as evidence, context, illustration or substitute and has a reviewable credit.
- [ ] The [brief](../../../TEMPLATES.md) uses supported local image files with context, credit and rights. Raw GLBs, remote URLs and GeoJSON do not go into the image field.
- [ ] Facts have separate dated citations. An illustrative poster is never called live footage.

See [Creative Commons attribution practices](https://wiki.creativecommons.org/wiki/Recommended_practices_for_attribution).

## Source a scene visual

Use the [scene workflow](../../../SCENES.md) when compiling requests. Search only with authorization to send that public query. Keep original photography separate from an illustration request even when the subjects match.

```sh
npm run -s scene -- search "Apollo 8 Earthrise" --online
```

- [ ] Check the file page, attribution and adaptation terms yourself before copying local media. Inspect contain versus crop and keep source context in credits.

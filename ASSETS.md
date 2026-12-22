# Pick a model, then render a shot

Looking for audio rather than models? [Search, audition and choose sound effects](SOUND_EFFECTS.md), or [download the full 218-sound pack](SOUND_EFFECTS.md#download-the-full-guflix-sfx-v2-pack).

The 214 motion choices work without installing any models. The optional catalog is a separate collection of 3,107 GLB files and seven GeoJSON layers. Search on disk with Python 3.11+ from the repository root. The catalog and the ZIP archives are separate. A manifest entry does not mean the ZIP is publicly downloadable or installed. GUFLIX does not download optional packs automatically.

```sh
npm run assets -- packs
npm run assets -- search apple
npm run assets -- search --kind animated --pack animals
npm run assets -- search --license CC0-1.0 --format glb --use establish --page 2
npm run assets -- browse
```

Open `dist/assets.html` locally. The snapshot has 24 results per page, shows verified installation status and paths, and requires no network or thumbnail renderer. Refresh with the same command after installation. The CLI shows 20 results per page. Use exact facet values including case. Other filters include `--tags` and `--author`.

## Find a model by a reviewed action

`guflix discover search fox walk --kind model --action Walk --json` searches
the offline catalog and returns the verified action card for the optional
`animals/fox` GLB. `--action` is an exact, case-insensitive action filter.
The catalog reports the manifest's animated flag and declared clip count
separately: 12 declared clips does not mean 12 tested actions.

Only Walk and Idle have been tested on this exact CC0 Fox member. The card
binds to the pack version and GLB digest, not a local installation check.
After verifying the animals ZIP with the manifest, optionally run
`node scripts/foxplaytest.js FOX.glb LOCAL_THREE_ROOT` with reviewed Three.js
0.187.0. It samples deformed vertices at 61 times per action, checks reverse
seeks, and rejects a frozen same-name clip. It does not test on-screen framing,
retargeting or clipping in a rendered video.

## Download the version 1.0.0 packs

The [GUFLIX downloads mirror](https://guflix-asset-packs.pages.dev/) serves all 21 optional ZIPs without an account. Keep the original filenames. Use the [mirrored SHA-256 list](https://guflix-asset-packs.pages.dev/v1.0.0/SHA256SUMS.txt) for convenience and the version-controlled [pack manifest](packs.json) as the source of truth.

## Check pack availability

From the repository root:

```sh
npm run assets -- release-status
npm run assets -- verify-zips ./downloads
npm run assets -- verify-zips ./downloads --pack table
```

`release-status` makes an explicit, read-only request to the public GitHub Releases API. It reports the best matching published release and distinguishes a matching SHA-256 field from a size-only match. It cannot see drafts or the Pages mirror, download payloads, or confirm installation. If the expected archives are missing or mismatched, it exits nonzero.

`verify-zips` checks local archive sizes and SHA-256 digests without installing anything. It exits nonzero for missing or mismatched archives. The installer still verifies individual members before writing.

## Try the table pack

Download the [table ZIP](https://guflix-asset-packs.pages.dev/v1.0.0/guflix-table-1.0.0.zip) or obtain the same file through an offline handoff. Keep its original filename. The trusted, version-controlled [manifest](packs.json) pins sizes and SHA-256 for the file and its contents. Run in a checkout you control. The installer accepts only local files, checks every member before writing, and stages under `local/packs/1.0.0/`. An existing destination is refused. Do not run concurrent installers in the same checkout. Different pack versions have separate directories.

```sh
npm run assets -- install ./guflix-table-1.0.0.zip
npm run assets -- path food/apple
npm run assets -- browse
```

For a first scene, install core dependencies per [Quick start](README.md#quick-start) and add the optional Three.js renderer once under local/. After setup the following poster step works offline. Use a machine with Chromium WebGL support.

```sh
npm install --prefix local --ignore-scripts --no-audit --no-fund three@0.187.0
shot=$(node scripts/poster.js food/apple)
npm run render -- "$shot"
```

Open `dist/episode.mp4`. This example renders the installed 3D geometry to a PNG and uses the standard photo and timeline layouts. Edit the generated shot.json beside model.png. The second shot explains the workflow. A poster captures a single pose, without animation playback. No new URL, script or 3D input is accepted by the episode schema. Model proportions, orientation and framing vary. Review your crop and credit before distributing.

## Version 1.0.0 inventory

|Pack|Files|Compressed bytes|
|---|---:|---:|
|animals|10|4350396|
|atlas|7|116054|
|build|507|5784721|
|cast|68|2069916|
|china|3|9329841|
|cosmos|3|7267694|
|europe|4|7682534|
|inns|5|11998623|
|japan|4|6978051|
|land|413|3809059|
|mainland|5|11757162|
|orbit|269|3123508|
|play|688|8687386|
|rome|3|7314596|
|rooms|278|3025865|
|southeast|5|12502503|
|streets|302|4648395|
|table|196|2887712|
|travel|196|4717923|
|village|10|14711755|
|works|138|2089711|

All packs except atlas contain GLB 2 models. Atlas holds modern outline and hydrography data. These are illustrations and components, not a claim that each item is a complete building, unique silhouette, historically accurate reconstruction or measured product. 100 models contain animation tracks. 312 known same-shape variants have a variantOf cross-reference. Different hashes do not prove different geometry.

IDs map to `local/packs/<version>/<pack>/<id>.<format>`. The manifest gives exact ZIP names and digests. For Kenney, append source to kenneyBase. The remaining source values are full URLs. original is the SHA-256 before conversion, when supplied. png records embedded source file hashes. Unchanged models retain their input digest. Read [rights and transformations](NOTICE.md#optional-models-and-map-data).

## Verification for maintainers

- Match uploaded ZIPs against the tracked manifest, with exact path sets, size limits and SHA-256. Include NOTICE.txt in each. Keep model payloads outside Git.
- Verify model structure, embedded images and offline references. Check the per-item license, provenance and optional variant link. Exclude executable and unidentified material.
- Run `npm run ci`, `node scripts/assetcheck.js` and `npm run audit:staged`. With all packs installed, use `node scripts/assetcheck.js --all`. Review a real shot as well. The browser test loads the generated HTML bytes into offline Chromium.
- Run `npm run assets -- bench apple` to compare initial index loading and search with 100 repeated queries. Excludes interpreter startup, network, file status checks and printing.
- Tested on Linux. The first batch passed structural validation with 81 warnings across 3,107 models. This does not certify every pose, animation or texture visually.

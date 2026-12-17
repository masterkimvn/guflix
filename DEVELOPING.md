# Develop and extend GUFLIX

GUFLIX is a local toolkit. The default renderer produces vertical 9:16 MP4 from a validated brief. The landscape story demos are custom scenes, not a promise that every profile renders a rigged 3D movie. Keep private materials in `local/`, and make a small test before building the whole video.

## Clone, inspect, and run the smallest checks

```sh
git clone https://github.com/masterkimvn/guflix.git
cd guflix
npm run discover -- check
npm run sfx -- check
npm run sfx -- browse
```

These checks use Node 22+ and the clone only. No browser, models, login, or paid API. Open `dist/sound-effects.html` to try the offline player. For rendering, follow [Quick start](README.md#quick-start) and use the lockfile and the documented Chromium and FFmpeg setup. The Python 3.11+ helper is only needed for optional asset packs. Installation and rendering are separate from catalog discovery. SFX v2 is an optional, checksum-pinned download: `sfx-pack.json` records the release and `scripts/sfxpack.py` installs and reads it. The 12-sound starter remains independent.

| Goal | Start here | How to test it |
| --- | --- | --- |
| Search without installing anything | `scripts/discover.js` merges the existing catalogs at read time | `npm run discover -- check`; assert exact IDs and no-match behavior |
| Add a video profile | `video-profiles.json`, `scripts/profiles.js`, [profiles](docs/video/README.md) | `npm run studio -- profiles check`, then plan and draft one brief |
| Add a reusable layout | [Brief and template contract](TEMPLATES.md), `scripts/brief.js`, `scripts/templates.js`, `catalog.json` | Render boundary cases and backward/forward seeks; then `npm test` and one preview |
| Add optional models/maps | `packs.json`, `scripts/assets.py`, [asset guide](ASSETS.md) | Verify ZIP and member hashes; install a sample; confirm it renders or opens in its consumer |
| Add a sound or cue example | `sound-effects.json`, `scripts/sfx.js`, [sound guide](SOUND_EFFECTS.md) | `npm run sfx -- check`, search/preview it, render a short visible contact |
| Make a custom animation | [example scenes](examples/animation), [demo notes](DEMOS.md) | Reproduce its separate render path, then check motion, framing, codec and credits |

## Example: add one shot to a profile

1. Describe the viewer's question and why the existing sequence does not answer it. Pick an existing native layout before writing painter code.
2. Add the shot under the profile's `shots` array. Include a clear `beat`, a valid `scene`, and optional exact model IDs from discovery. Check the layout's allowed slots and frames. Use a neutral fixture, not client material.
3. Run `npm run studio -- profiles check`, then `npm run studio -- profiles plan science` and `npm run studio -- profiles draft science profile-smoke`. Preview `local/profile-smoke/brief.json` using the documented renderer. Optional model stills do not acquire motion automatically.
4. Inspect the point where the shot comes in, the reveal frame, the stable read, and where it cuts. Add a targeted test if behavior or parsing changes; explain what your test does not cover.

## Example: add a sound asset

1. Use a recording you own or can redistribute under an explicitly compatible license. The bundled starter currently expects CC0; do not split restrictions across unnamed source files. Otherwise store only a source reference in your private project.
2. Choose a stable lowercase ASCII hyphenated ID and a short clip. Preserve the source page, creator, edits, duration, license and file hash. Add natural search tags for action/object/material, e.g. "drop hinge metal". Avoid deceptive labels such as "keys" for a different generic metal recording without noting the substitute.
3. If making a cue scene, reuse exact IDs and set relative seconds/gains in `sound-effects.json`. Add the short Ogg demo and its hash. Do not imply the audio preview is a native multi-track renderer.
4. Test exact ID and a phrase with an accent, open the offline page, check clip duration and trim, and inspect lip-sync or contact alignment if relevant.

## Pull-request finish line

Keep patches small and preserve stable IDs. Add no hidden accounts, credential material, private assets, copyrighted media, bulky raw renders or undeclared setup scripts. Validate first, inspect the actual preview second, then run `npm run ci` on a render-ready environment and `npm run audit:staged` after staging. If render dependencies are unavailable, run the checks you can and list the ones you could not run. Include a single reproducible command, a before/after or 5–15 s demo, provenance, and known limitations in the PR. See [contribution guide](CONTRIBUTING.md).

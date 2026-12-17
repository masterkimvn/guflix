# Contributing to GUFLIX

Follow [the module map and developer walkthrough](DEVELOPING.md). It covers one profile change and one sound contribution from lookup to validation.

Contributions to first-party code and templates use the [MIT license](LICENSE). Only submit work you have permission to license. Reproduce issues with synthetic fixtures using the [report form](.github/ISSUE_TEMPLATE/bug.md).

Start with [the JSON contract](TEMPLATES.md). Browse the [animation demos](DEMOS.md) for camera, character and scene examples. For a custom 3D contribution, include an original or appropriately licensed asset, a pinned local render command, and one short clip showing actual motion. Keep generated bundles and working renders out of Git; only the explicitly curated showcase files belong in the public media folder. See [example PR outlines](SHOWCASE.md#three-useful-pull-request-outlines) and [creator use cases](USE_CASES.md). Propose one editorial purpose, a reason existing layouts fall short, a unique ID and two example briefs. Explain where the visualization would mislead. Keep the inputs declarative and offline. Separate trusted engine patches from user templates.

For a painter, implement deterministic movement against absolute frames. Add a readable hold and honor the safe area. Check the shortest and longest supported labels, percentages at both bounds, forward and reverse seeks, and silent captions. Update tests and catalog counts. Keep generated builds out of Git. Supply provenance for every input.

Run npm run ci and npm start on a clean install. Review actual video on a phone, inspect frames around cuts and note what was tested. In a Git checkout run npm run audit:staged before submitting. Never include private reports, raw credentials or copyrighted sample media.

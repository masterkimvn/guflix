# GUFLIX 1.0.1 distribution

## Core package

Download the TGZ and SHA256SUMS.txt together from [v1.0.1](https://github.com/masterkimvn/guflix/releases/tag/v1.0.1). Run `sha256sum -c SHA256SUMS.txt` in that directory before installation. With authenticated GitHub Packages access, configure the `@masterkimvn` scope for `https://npm.pkg.github.com` and install `@masterkimvn/guflix@1.0.1`. Keep the default registry for public dependencies.

For a 1.0.0 project, initialize a separate folder, copy your briefs and their referenced inputs there, and validate before switching. Keep the original for rollback. For a Linux smoke check run `node scripts/packtest.js PATH_TO_TGZ` from a checkout. It installs the trusted archive with lifecycle scripts disabled in a temporary folder.

For a fresh archive built from main, run `npm_config_offline=true node scripts/packtest.js PATH_TO_TGZ --media` with dependencies already in the npm cache. This Linux check requires Git with `--no-lazy-fetch` and the [Two Lights codecs](HARBOR.md). It runs the packaged demo in a temporary consumer repository, checks both formats and the installed sound review, and verifies that the receipt omits the consumer revision. The default smoke check needs no encoder. The published 1.0.1 archive predates this workflow.

Before a future release, build from the exact candidate tree, record its
commit SHA and archive checksum, and run the installed `--media` check
against that same archive. It includes a short parallax → caption mux →
overlay workflow through the installed CLI, with both output ratios,
checked overlay frames, unchanged AAC and preserved cue timing.
Use `--handoff` for just the short installed workflow. Check the published
Release archive and npm registry artifact against the tested checksum
separately. This is a local release gate; the existing 1.0.1 publisher
workflow remains unchanged.


Node.js 22+ for local lookup; install the render dependencies from [the quick start](README.md#quick-start) for video output. The portable npm archive includes the CLI, renderer, code, documentation, examples, catalogs and starter sound effects. It does **not** include optional 3D or full SFX pack bytes.

```sh
npm exec --package ./masterkimvn-guflix-1.0.1.tgz -- guflix --version
npm exec --package ./masterkimvn-guflix-1.0.1.tgz -- guflix init my-film
cd my-film
npm ci
npm run setup
npm run demo
npm run verify
```

The optional [model and map packs](ASSETS.md) and [SFX v2 ZIP](SOUND_EFFECTS.md#download-the-full-guflix-sfx-v2-pack) are versioned separately. Download without a GitHub Packages login from the [asset hub](https://guflix-asset-packs.pages.dev/).

## Maintainers

The scoped package name is `@masterkimvn/guflix`. This project targets GitHub's npm registry, not npmjs.org. Use the repository's authorized Actions token with only the required permissions. GitHub's [package visibility and authentication](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility) may require a separate owner setting even when the repo is public. Never paste registry credentials into issues, commits, prompts or logs. If using the standalone tarball, the artifact needs no registry login; npm may download declared dependencies during installation.

A versioned GitHub Release and registry publication are separate. Publishing the ZIP on an asset mirror does not create a Git tag, a GitHub Release entry, or a registry package.

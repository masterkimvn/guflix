# GUFLIX 1.0.0 distribution

## Core package

Node.js 22+ for local lookup; install the render dependencies from [the quick start](README.md#quick-start) for video output. The portable npm archive includes the CLI, renderer, code, documentation, examples, catalogs and starter sound effects. It does **not** include optional 3D or full SFX pack bytes.

```sh
npm exec --package ./masterkimvn-guflix-1.0.0.tgz -- guflix --version
npm exec --package ./masterkimvn-guflix-1.0.0.tgz -- guflix init my-film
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

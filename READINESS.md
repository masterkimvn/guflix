# Maintainer checklist

Use this checklist when preparing a source update. A successful render does not establish rights to media or accuracy of a story.

- Confirm provenance of each new asset and permission to license first-party contributions under MIT. Preserve LICENSE, NOTICE.md, adaptation comments and applicable third-party texts.
- Review dependency changes, advisories, integrity hashes, platform variants and license obligations. Never add a browser, codec, font or dependency bundle to the source tree. Review any new editor features and external integrations independently.
- Use a clean checkout. Install pinned dependencies, run npm run ci and CHECK_SEEK=1 npm start. Compare gallery signatures on the same platform. Reproduce both custom authoring and ordered assembly. Inspect timing, annotations, sources, captions, image credit, motion and quiet mode. Record failures and untested platforms.
- Review git diff --cached and run npm run audit:staged. Check the source archive for generated builds, private media, unsafe paths and secrets. Record hashes. Verify links, license scope and accuracy of documented counts.
- Test installation from an unauthenticated clone. Document breaking changes, rollback steps and known issues. Obtain explicit authorization before issuing releases. Avoid claims of adoption or endorsement without evidence.

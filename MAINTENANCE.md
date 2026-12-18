# Maintenance and reproducibility

Use the [dated implementation history](CHANGELOG.md#maintenance-history) to inspect changes and [Two Lights](HARBOR.md) to exercise a current checkout. The tag [v1.0.0](https://github.com/masterkimvn/guflix/releases/tag/v1.0.0) remains the stable baseline. Main includes unreleased commands. Commit dates describe repository activity, not adoption, usage or independent evaluation.

## Proposed public deliverables · January–June 2027

| Month | Deliverable | What reviewers can inspect |
| --- | --- | --- |
| January | Clean setup matrix | Document working Node and codec combinations and reproduce a missing-voice failure. |
| February | CI coverage | Separate lightweight validation from media checks and document how to reproduce failures locally. |
| March | Media quality | Add a repeatable small-screen subtitle and speech review checklist with landscape and portrait fixtures. |
| April | Asset permissions | Publish examples covering permission records, attribution, edits and rejection of unsupported photo claims. |
| May | Contributor workflow | Refresh issue and PR templates with minimal fixtures, expected behavior, test evidence and reviewer steps. |
| June | Stable release candidate | Publish a migration checklist, compatibility results, known gaps and rollback steps. A stable tag depends on readiness review and separate authorization. |

These are targets. Assess progress against linked commits and reproducible checks when work lands.

## Optional independent tryout

No independently reproduced run is documented here yet. No telemetry is required. A tester can keep the following record locally:

1. Record commit SHA, operating system, CPU quota, Node, FFmpeg and ffprobe versions.
2. Follow [the clean demo](HARBOR.md) without prior project files. Use the optional `--json` build receipt in that guide to copy measured results. Add preparation time, failures and manual fixes separately. Share only what you choose after inspecting the file.
3. Check both dimensions, frame counts, anchors, credits, the rain across the cut and SRT timing. Listen on the target device and note any missing words with timecodes.
4. If choosing to contribute, use the [issue form](.github/ISSUE_TEMPLATE/bug.md) for a minimal synthetic reproduction. Follow [CONTRIBUTING](CONTRIBUTING.md) for a focused PR. Include commands, results and untested cases. Remove personal paths, credentials and unlicensed media. Reviewers should reproduce the issue and inspect source rights before accepting a change.

See [release readiness](READINESS.md) for distribution checks.

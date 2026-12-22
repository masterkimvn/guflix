# Optional Blender production workflow

Status: tested rigid-body Blender-to-GUFLIX handoff with Blender’s built-in engine and with the optional Physika 0.3.0 extension. A separate standalone Physika-to-GLB test covers animated transforms. GUFLIX does not bundle or install third-party add-ons. The optional Blender MCP probe below tests selected upstream handlers in-process; it does not test MCP transport. The default offline CLI and dependencies are unchanged.

## Pick the tool by role

| Tool | Role | What comes back to GUFLIX |
| --- | --- | --- |
| [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) | Community Blender bridge for a supervised coding agent to set up a scene, pose a character, position cameras and inspect frames. | A working copy of a Blender project and review images. Export from Blender as a separate step. |
| [Blender Skills](https://github.com/arjun988/blender-skills/blob/main/SKILLS_GUIDE.md) | Optional references for rigging, animation, asset optimization, export and QA. Read only the chosen workflow. Do not load the entire pack or inherit its MCP configuration. | A shot and export checklist. No runtime artifact. |
| [Physika v0.3.0](https://github.com/voyager-so/physika/releases/tag/v0.3.0) | Optional local bake for rigid objects. This release also documents cloth, liquids and preview smoke/fire with separate requirements. | A baked source project and a rendered MP4, or a checked GLB with baked rigid animation for a custom Three.js scene. |

## First shot: a cup drops onto a table

1. Make a new local scene with original primitives, at 30 fps. Have a host look at the cup, release it and follow it with their gaze. Start with the [character-contact](../skills/character-contact/SKILL.md) and [camera-continuity](../skills/camera-continuity/SKILL.md) checklists. Keep the hand action authored; simulate the cup only after release.
2. Save the source before baking. Bake a short rigid take on a working copy. Compare with Blender's built-in rigid-body result if the extension is unavailable or the take looks wrong. Keep the camera moving through contact if that makes the event clearer.
3. Step through release, first visible contact and settling. Verify from two angles if the cup clips through the table or the hand intersects it. If the bake provides impact events, use them as cue candidates and confirm against the visible frame. In GUFLIX at 30 fps, scene-local cue frame 0 is the first frame. Listen to the resulting Foley in isolation and under narration.
4. Export a clean single-video MP4 for the [scene workflow](../../SCENES.md) as an animation visual and place approved audio separately. Scene assembly discards original sound from visual MP4s. Original MP4 audio needed in the final cut must be brought into the sound workflow as a separate approved track. Review one portrait and one landscape export. If the output is for reuse as a model, deliver a separate GLB, inspect its animation and validate playback in the intended Three.js viewer. The standard scene CLI expects MP4 animation, not a GLB directly.
5. Record Blender and add-on versions, source and export provenance, fps, frame range, contact frame, and any sidecar caches needed to reproduce the shot. Keep source, baked files and previews separate. A successful bake is not editorial or license approval.

## Boundaries

- MCP for Blender can execute arbitrary Python in the open Blender process. Use a disposable project under an ordinary local user, bind only to loopback and do not expose the add-on socket. Do not grant unreviewed code or downloaded skills automatic execution. Keep hosted generation and integrations off. Disable telemetry using the upstream controls and confirm that setting before opening any private project. Use manual Blender or a reviewed local script as the fallback.
- Start with rigid objects. Physika v0.3.0's liquid bake requires Metal or Vulkan; smoke and fire are preview features with hardware requirements. Keep cloth/gas/liquid sidecars with the working project; use a rendered MP4 for these effects rather than promising direct animated GLB export. Do not use upstream benchmark ratios as a GUFLIX performance claim.
- The Physika engine is offered under MIT or Apache-2.0 and its Blender add-on under GPL-3.0-or-later. Keep upstream tools as separate optional installations. Review redistribution rights for add-ons, skill text, models, textures and sounds separately. Do not copy private character sources or reference images into a public fixture.


## Reproduce the reference handoff

Run from the GUFLIX checkout, with Blender 4.3.2 (the tested build), Node, and
FFmpeg/ffprobe on your machine. Use an unused output directory. The
[Blender command-line options](https://docs.blender.org/manual/en/4.5/advanced/command_line/arguments.html)
start a fresh local scene and run only GUFLIX’s fixture script.

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 3 \
  --python examples/blender/cup.py -- new-cup-fixture --frames
node scripts/blenderhandofftest.js new-cup-fixture
```

The script builds original primitives, holds the cup, releases it using
Blender's built-in rigid bodies, and keys the resulting poses. It checks for
table penetration and settling, then exports hold/contact/settle stills from
two cameras, 42 main-camera PNG frames and a contact report. Without
`--frames` it only makes the stills and report. It never opens or modifies
an existing .blend. This is a small contact fixture, not a character rig,
MCP session, or Physika benchmark.

The Node check packages those PNGs as an MP4 animation visual, binds a synthetic
take and click, and renders a GUFLIX preview at each aspect ratio. The click
lands at the exact 48 kHz sample for the observed contact frame. The review
uses a threshold near the table surface; verify the audible onset by watching
and listening in actual production. No external model, texture or audio is
required.


## Run a 15-second end-to-end acceptance fixture

After generating the cup frames above, run
`node scripts/pilottest.js new-cup-fixture` with FFmpeg built with Flite.
The test builds an original parallax intro with a separately approved
source tone and a Blender contact shot. It compiles and binds two
synthetic lines, checks a fixture word offset on the film clock, then
renders both aspect ratios with captions and an overlay timed to
contact. It checks 450 frames, source audio stays in the intro, the
Foley impulse lands on the exact sample, and finishing preserves the
encoded AAC and authored SRT cue times. It deletes its temporary outputs.

The fixture exercises the CLI handoff between tools. It is not an
editorial pilot, an automatic speech-alignment test, a native phone
playback test, or an installed Blender MCP/Physika add-on check.
The pause after contact is intentional for the test, not a pacing demo.

## Probe the Blender MCP add-on without opening a server

On Linux, use Blender 4.5.18 and libseccomp in a fresh, disposable workspace.
Obtain and review only this [pinned upstream addon.py](https://github.com/ahujasid/mcp-for-blender/blob/ed60f22a78d1a30e57178622092dcb6bda0fa9e6/addon.py).
Its exact SHA-256 is
`cf957619f04998be726da94d8b6407f6ff0802715b7302b85cfd13b96938c6eb`.
The probe imports this local file; it does not download, register, or
automatically install the extension. Run it only with a verified copy, in
an offline sandbox with writable scratch space and no credentials or
private projects. Do not copy the GPL add-on into GUFLIX.

```sh
blender --background --factory-startup --offline-mode --disable-autoexec \
  --python-exit-code 3 --python examples/blender/mcpreview.py -- /path/to/reviewed/addon.py report.json
```

The probe creates one synthetic cube and exercises the real upstream
`ping`, `get_scene_info`, `get_object_info` and telemetry-consent handlers.
It validates the cube's world-space bounding box and mesh counts, checks
that consent is off, and confirms the small in-process allowlist rejects
execution, export, screenshot and consent changes. It refuses to
overwrite a report and aborts if the file digest does not match. **This
does not run an MCP client, open a socket, or verify an agent session.**
The pinned stock add-on requires a GUI for its listener and exposes
additional capabilities; its server-side execution surface is not
restricted by this offline probe. The virtual display could not start
on the verification host. Keep the GUI/transport workflow unverified.

## Reproduce the Physika Blender extension handoff

Tested on Linux x64 with [Blender 4.5.18 LTS](https://download.blender.org/release/Blender4.5/blender-4.5.18.sha256)
and the [Physika 0.3.0 Blender add-on](https://github.com/voyager-so/physika/releases/tag/v0.3.0).
Verify the Linux extension ZIP's SHA-256
`efd174b1e47b8144572d9670002a4186785bd6a577e06f834851b9ca6997c779`.
This uses original primitives, no paid API and no private project. Install only
the reviewed ZIP into a fresh, isolated Blender configuration; the example
looks for repository `user_default`. Keep the sandbox offline and do not load
an untrusted .blend, a separate add-on, or auto-run scripts.

```sh
export XDG_CONFIG_HOME=/absolute/path/to/empty/config
blender --offline-mode --command extension install-file -r user_default -e /path/to/physika-0.3.0-linux-x64.zip
blender --offline-mode --background --disable-autoexec --python-exit-code 3 \
  --python examples/blender/cup.py -- new-physika-cup --physika --frames
node scripts/blenderhandofftest.js new-physika-cup
```

The opt-in fixture saves an unbaked authored .blend in the new output folder,
uses the installed extension to bake the rigid cup, and verifies hold,
contact and settle. It converts the sampled transforms into render keys and
checks all 42 poses in reverse order. The final CLI fixture encodes the image
sequence, renders 9:16 and 16:9, and verifies Foley at the observed contact
sample. The tested contact was Blender frame 23, GUFLIX frame 22, sample
35,200 at 48 kHz. These checks do not benchmark speed or cover cloth, liquid,
smoke/fire, MCP, or add-on installation on other platforms. The separate
Blender MCP workflow remains an optional, untested integration.

## Reproduce the independent Physika GLB handoff

Use a reviewed local Python environment with [Physika 0.3.0](https://pypi.org/project/physika/0.3.0/)
and its NumPy dependency. GUFLIX does not install them. The tested Linux x86-64
wheel was the manylinux glibc 2.28 build, SHA-256
`6df042ef1cd05c40285b8fb4f7f58a1601efcf411557513f46f676483db82fb4`.
Use the matching upstream checksum for a different platform.

```sh
python -I examples/blender/rigiddrop.py new-rigid-fixture
node scripts/cli.js scene asset-inspect new-rigid-fixture/ball.glb
blender --background --factory-startup --disable-autoexec --python-exit-code 3 \
  --python examples/blender/rigidreview.py -- new-rigid-fixture
node scripts/glbplaytest.js new-rigid-fixture /path/to/reviewed/three
```

The first step bakes an original sphere falling onto a fixed table at 30 fps,
checks that it settles, and exports an animated GLB and contact-clock report.
The GUFLIX CLI check inspects the GLB structure only. The Blender step imports the
GLB into a disposable Blender scene and compares its height to the Physika
trace over all 42 frames and reverse seeks. Tick zero maps to GUFLIX frame
zero. The tested build reported its first contact candidate at frame 15.
This sphere starts falling immediately, so it is not a performance comparison
with the held cup above.

The verified path is standalone Python → GLB → GUFLIX inspection and Blender
4.3.2 playback. The last command optionally checks Three.js 0.187.0
GLTFLoader and AnimationMixer playback at the same 42 ticks, including reverse
seeks and contact. This is a transform check, not a pixel render. The separate [Physika Blender extension manifest](https://github.com/voyager-so/physika/blob/v0.3.0/blender/physika/blender_manifest.toml)
requires Blender 4.5 or newer and is exercised separately above. GUFLIX's default
scene renderer still accepts a rendered MP4, not a GLB. No cloth, liquids,
smoke or MCP action was tested here.

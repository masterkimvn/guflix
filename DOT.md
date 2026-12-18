# Make a GUFLIX video with your dot

**Start with an idea and one link.** Ask your dot to read this public repo and write a script. If it has a ready render computer, it can turn a short scene into a local MP4 for you to review. If not, it can still hand you the script and the render-ready brief.

GUFLIX is free, MIT-licensed software. It has no GUFLIX subscription, paid API requirement or forced export watermark. The optional model packs are free to download and carry their own licenses. Access to a dot, its computer and any usage limits are separate from GUFLIX. Read [OpenAI's computer and app guide](https://learn.chatgpt.com/docs/dots/computers-and-apps) for access and setup.

Start with the [complete AI agent playbook](AGENT_PLAYBOOK.md) for production routes, asset search, and review gates.

For narrated scenes, run the [main checkout check](README.md#new-on-main--not-in-stable-100) first. Follow [the scene workflow](SCENES.md) to draft from local notes. Review claims, media rights, photo relevance and voice takes before binding. Preview one approved scene with sound before rendering the film.

## Copy this into your dot chat

```text
Read https://github.com/masterkimvn/guflix, starting with README.md, DOT.md
and AGENTS.md. Make a 20–30 second GUFLIX video about [your topic]
for [your audience], in [your language]. Use [paste a factual source
or say “fictional”].

Start with a character doing something familiar. Let a question arise
from an action, then use two or three shots to show the answer.
Pick a matching profile from docs/video/README.md. List the local
assets needed and label models and diagrams as illustrations.
Read SOUND_EFFECTS.md. For each visible contact or change of setting,
search for a short effect and include its ID and time in the shot list.

Give me a short script and a shot list first. Check if you can render
on an available Linux computer. If you can, show me one 5–10 second
test shot before rendering the rest. If not, give me the local JSON
brief and exact render command, and say that no MP4 was made.
Do not publish or upload anywhere public.
```

### Add one line to change the result

| What you want | Add to your prompt |
| --- | --- |
| Learn the basics | “Use the built-in placeholder first; don't download any optional packs.” |
| Use a 3D model | “For one photo scene, choose a catalog GLB, tell me which ZIP it needs, and make a labeled still with the optional renderer.” |
| Animate a character in 3D | “Design a **separate** 5–10 second rigged 3D test shot. Say which renderer, model and motion are needed. Don’t reuse a static GLB poster and call it 3D animation.” |
| Use my own voice | “Use my cleared local narration through VOICE_PATH. Fit timing to the recording; don't clone a voice or use a paid service.” |
| Prepare only | “Give me script, shot list and valid JSON. Don’t render yet.” |

## Want real 3D movement?

Ask for a small custom shot rather than a whole film on the first pass. For example: “Use an openly licensed GLB apple and a simple Three.js stage to make a five-second 16:9 shot. Turn the apple to expose the cut side, then move the camera in; use the catalog for model provenance, and preview the result before making more. Keep the lighting, camera and timeline editable. Use local tools only and name any missing dependency.” This is an example brief for an agent with a suitable computer, not an out-of-the-box GUFLIX CLI command. The ready-to-use GUFLIX scene path below uses stills.

## What runs where

1. **On a computer with access:** the dot uses a local checkout of GUFLIX. The bundled workflow is tested on Linux with Node/npm, Chromium and FFmpeg/ffprobe; see [Quick start](README.md#quick-start). Reading the GitHub URL alone does not provide terminal or browser access.
2. **Make the rough cut:** use an existing profile to get a local starter and replace placeholder dialogue, visuals and sources.
3. **Render and verify:** run the preview command, then open the MP4 and review frames, timing, audio and credits. Copy outputs elsewhere before the next preview replaces them. If any step fails, report it rather than handing back an unverified file.

```sh
npm run studio -- profiles list
npm run studio -- profiles plan science
npm run studio -- profiles draft science first-scene
npm run studio -- preview local/first-scene/brief.json
```

For an optional 3D asset path, get the `guflix-table-1.0.0.zip` from the [download mirror](https://guflix-asset-packs.pages.dev/) and [verify/install](ASSETS.md#try-the-table-pack) it, then set up the documented optional Three.js dependency and run the following in the same checkout.

```sh
npm run studio -- profiles draft science fruit-model --posters
npm run studio -- preview local/fruit-model/brief.json
```

The built-in output is **vertical 9:16**. Photo slots animate the placement or reveal of a **PNG rendered from the 3D model**, not the underlying 3D character. A full 3D animation, lip sync, 16:9 film or long-form pipeline is custom work and is not a one-prompt feature of the bundled renderer. Set those expectations before spending time on a full render.

Watch the [animation showcase](DEMOS.md) to see what the custom 3D examples actually produce before asking for a full film. See [copyable use cases](USE_CASES.md) and [how to share or contribute a demo](SHOWCASE.md).

# Video production skills

For one shared manifest follow [source to film](../../SCENES.md) through narrator-first, asset research and sound mix.

Pick the first decision that needs work. Open the linked SKILL.md and follow its checklist. These are portable instructions for a human or agent in a GUFLIX checkout or initialized project. They require no service, plugin or automatic skill discovery. Run examples from the project root after [setup](../../README.md#quick-start). Keep drafts under `local/` and save any earlier `dist/` outputs before previewing.

| Request | Start with | Bring to the next step |
| --- | --- | --- |
| “My explanation sounds like a list.” | [Narrator-first storyboard](narrator-first/SKILL.md) | Timed clauses and a dry read |
| “The hand lets go too early.” | [Character contact](character-contact/SKILL.md) | Contact window and two views |
| “Stay with the object in one shot.” | [Camera continuity](camera-continuity/SKILL.md) | Path, screen anchors and seek frames |
| “Find a usable image or model.” | [Asset research](asset-research/SKILL.md) | Availability and rights ledger |
| “I lose the words under the effects.” | [Sound mix](sound-mix/SKILL.md) | Timed stems and a listening report |
| “Can this go to review?” | [Delivery review](delivery-review/SKILL.md) | Decode, viewing and listening results |

## Optional Blender tools

For an external Blender handoff, see [Blender MCP, skills and Physika](../integrations/blender.md). These are opt-in authoring and baking tools, not default GUFLIX dependencies. See the [media production upgrades](../integrations/media-upgrades.md) for the planned renderer, audio, animation and editorial changes.

## Try a route

For “Explain how a courier missed the last ferry,” open narrator-first, then sound-mix, then delivery-review. The [six-second brief](narrator-first/brief.json) renders without downloads of optional assets. The [cue sheet](narrator-first/cues.json) is a companion for production, separate from renderer input. Check the sample and index with `npm run skills:check`.

For “Move the lantern handoff into a single take,” use character-contact and camera-continuity before sound-mix and delivery-review. Use the public clip for diagnosis. A new performance requires custom animation. See the [playbook](../../AGENT_PLAYBOOK.md) and [profile chooser](../video/README.md) for other routes.

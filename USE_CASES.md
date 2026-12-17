# GUFLIX use cases for your dot

Pick an example, replace the bracketed details, and paste it after the [starter prompt](DOT.md#copy-this-into-your-dot-chat). Profile matches and asset IDs below point to the public [video profile catalog](video-profiles.json). The examples are starting points, not pre-rendered videos.

| Use case | Find the profile | Example brief | Preview checkpoint |
| --- | --- | --- | --- |
| Classroom science | [science](docs/video/science.md) | “Show why the inside of an apple looks different after a cut. Use the optional `food/apple-half` model still, then highlight the cut surface.” | A viewer sees the change with audio muted. |
| Astronomy | [space](docs/video/space.md) | “Explain a transit using one shadow and one brightness trace. Start with a question and label the orbit schematic. Use `illustrations/planet-earth-globe` only as context, not evidence.” | The light dip follows the crossing. |
| Museum or local history | [history](docs/video/history.md) | “Introduce [artifact] through a close-up, one turning point, and a regional map. If using the `illustrations/roman-aqueduct` model, label it a modern illustration.” | Photos, models, dates and map boundaries aren't confused. |
| Travel or geography | [travel](docs/video/travel.md) | “Show [verified crossing] from landmark to arrival. Use public route information, then animate a clearly schematic map.” | Viewers can identify both endpoints and don't mistake the schematic for navigation. |
| Product or tool comparison | [compare](docs/video/compare.md) | “Compare [A] and [B] under the same constraints. End with when each option is the better fit, not a blanket winner.” | Both axes and favorable conditions match. |
| Wildlife ID | [nature](docs/video/nature.md) | “Use `animals/deer` as a clearly labeled illustration and seek cleared reference imagery for two visible identification clues.” | The 3D model isn't mistaken for animal footage. |
| Data story | [data](docs/video/data.md) | “Show [verified percentage] with its denominator, units and source date, then point out one major limitation.” | A viewer can identify what the percentage does and doesn't count. |
| How it works | [process](docs/video/process.md) | “Use `factory/cog-a` as context, then animate the moment two pieces engage. Hold the result long enough to see what moved.” | The contact point and result are both visible. |
| Culture or architecture | [culture](docs/video/culture.md) | “Show how one feature of [building type] is used. A catalog model is a stylized example, not a measured landmark.” | One visible feature drives the explanation instead of a broad cultural claim. |
| Q&A or myth check | [evidence](docs/video/evidence.md) | “Start with the claim [short question]. Show what the primary source verifies, then what it leaves unanswered. Don’t use decorative footage as proof.” | Confirmed and unverified details are plainly separated. |

## Two workflows you can reuse

**Local mini-series.** Ask for three draft briefs in different profiles, one pilot scene first, and only then the rest. Keep recurring colors and a recurring character if you have rights to it; change the central action and framing per episode. Check the first draft against the next before rendering multiple cuts to the same output path.

**Character-led animation.** Start in ordinary life: a character notices something puzzling, tries a plausible explanation and discovers why it fails. Use 30 seconds and 2–3 shots to prove the story. GUFLIX can render animated layouts and 3D-model stills; for a character that walks, turns or handles objects using a rig, ask for a separate custom shot and an explicit renderer test. Save reusable assets separately and record their rights.

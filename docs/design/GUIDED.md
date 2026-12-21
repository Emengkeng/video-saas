# Guided story setup

On Home, paste a screenplay and choose **Start story**. In the blank New story editor, use **Set up my story**. Try this short example.

```text
Day 2
EXT. Market
Mira: The letter is gone.
Eli: Look under the lamp.
Day 1
INT. Kitchen
Mira opens the letter.
```

The result has three scenes and two locations. Playback starts in the market while story order starts in the kitchen. The summary counts planned seconds, including dialogue shots. Each shot starts at four seconds, six for more than eight words and eight for more than fourteen. Check long lines manually.

The guide uses local rules. A one-sentence idea may give one scene. No provider expands it automatically. Unclear roles and places can receive generic names. The suggested Cinematic style is editable. Rename a speaker to update their label and generated speaking cue. The original prose and dialogue remain intact, so review names in those too. Confirming saves the cast and locations. Save scenes keeps the script and scene list. Review and approve the resulting board before making media. Each paid action still uses a separate server quote.

## Screen review

| Dark Chromium simulation | Desktop | Phone |
| --- | --- | --- |
| Earlier editor | [1440](world/world1440.png) | [390](world/world390.png) |
| Guided review | [1440](guided/guide1440.png) | [390](guided/guide390.png) |

The fictional team fixture uses the existing Studio type, controls and violet action. Review fields sit beside the outline on desktop and stack on phones. The test restores earlier choices, edits an accented name and style, and checks dialogue after saving the setup. A broad dialogue selector matched a speaker menu. Limiting it to the dialogue textbox fixed the check. Layout, sampled text contrast (4.5 to 1), borders (3 to 1) and 44px targets passed at 320, 390, 768 and 1440 CSS pixels. Physical phone, full keyboard and screen reader testing, 200% zoom, all brand palettes and live media quality remain open.

## Simulation

The local integration test sends a second chapter through the authenticated storyboard API and worker with the original cast revision after a newer revision exists. It tests two episode exports using simulated media. The first runs four seconds. The second reuses that chapter and appends a silent scene. An unapproved board, stale price, insufficient limit and mismatched clip are rejected. When the price moves from 8 to 12 test credits, only the new confirmation succeeds. Repeating confirmation debits once. A second service instance finishes the interrupted export and FFmpeg verifies eight seconds. This exercises chapter assembly and billing boundaries. The timeline still evaluates one chapter at a time.

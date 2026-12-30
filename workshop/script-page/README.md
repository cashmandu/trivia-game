# The script page

**Every edit of Lot 13's script goes through this page,** whoever makes it: Cashus asked for that on 30 December 2026. It shows every line and action with its length in seconds, and has buttons to change it, take it out, or put a new line or action below it. It is one file that needs nothing else, [`docs/story/mission-1/edit-the-script.html`](../../docs/story/mission-1/edit-the-script.html), and this folder is what it is made from.

| File | Is |
| --- | --- |
| `lot-13.txt` | The script, one line of the mission on each line. **Change this one and nothing else** |
| `lot-13-times.json` | How long each line and action takes in the game, measured. `script_page.py times` writes it |
| `lot-13-done.json` | Which new lines have been put into the script already, so that nobody's page shows them as new again. `script_page.py marks` writes it |
| `lot-13.md` | What stands at the top of the document on GitHub, and partly of the page |
| `page.html` | How the page looks and works |
| `script_page.py` | Makes the page and the document, and puts changes into the script. It explains itself, and how `lot-13.txt` is written, in its first lines |

## When your person wants to edit the script

"Open the script", "change what the guard says", "add a line": it all starts here.

- **Get the newest `main` first,** and look whether an open pull request changes `lot-13.txt`.
- **Working on their computer?** Open `docs/story/mission-1/edit-the-script.html` in their browser. The changes stay in that browser until they press "Copy my changes" and paste them to you.
- **Working in the cloud?** Tell them how to open it: [how to](../../docs/story/mission-1/edit-the-lines.md#how-to-open-it). Or put the file up as a private artifact of theirs that declares `db`. Then marks save by themselves, in the collection `marks`. That is how Cashus has it.
- **They may also just tell you a change.** Then write it into `lot-13.txt` yourself, and go on with step 3.

## When the changes are done

Cashus says "save my changes", the others paste them.

1. Save them all in a file, one JSON object with `id` and `data` a line. If your person named only some sections, leave the others out: `where` says where each one belongs.
2. `python3 workshop/script-page/script_page.py marks lot-13 marks.jsonl` takes the removed lines out, writes the new ones in where they belong, and lists what is left to write.
3. Write that in `lot-13.txt`. A note says what is wanted, often in the very words. Without one, write a better line in the same voice. Look at the lines around a removed one too, because an answer may have lost its question.
4. `… make lot-13` makes the page and [the document](../../docs/story/mission-1/carter-script.md). `tests/script-page.test.js` finds out when somebody forgot.
5. A pull request with only these files. **Cashus wants the script merged after every change, without being asked** (29 December 2026). That goes for the script, not for the game.
6. If your person has the page as an artifact, put the new one in its place, at the same address, and delete the marks that are done. In a browser they go by themselves.
7. **Put the same changes into the game, always.** Cashus: "When I make changes to the script, put them into the game" (29 December 2026). Only what stands between `% draft` and `% game` in `lot-13.txt` waits: Cashus is still writing it, and says when to build it. Take those two lines out when it is built. `node workshop/tools/lines.mjs lot-13` lists every line that the two don't have in common, and `npm run ready` finds lines that were changed only in the game.
8. **Build the actions, don't write them out.** Use the moves in [`moves/`](../../moves/README.md). For a whisper, one `look` turns Carter's view about 35 degrees to the side and down, to an empty spot about 1.2 m up. It stays there while he whispers and turns back when he talks out loud. The scene "the admirer" shows how. Add no sound for a laugh or a sigh unless someone supplies a recording.
9. **What was taken out takes its seconds with it.** Cashus: "redo timing so that every eliminated action or line of dialogue does shorten the timing". A walk, a ride or a pause that was as long as the talk over it gets shorter too. `node workshop/tools/quiet.mjs lot-13 --save times.json` shows every stretch in which nobody talks any more.
10. `… times lot-13 times.json` puts the new lengths on the page. It also names every line that the game doesn't say where the script has it. Then steps 4 to 6 again.
11. The two scripts in prose, [the whole script](../../docs/story/mission-1/script.md) and `scenarios/lot-13/script.md`, tell the same story. Bring them up to date with the game.

**A conflict in the page, the document or the times?** They are made by the tool, so take either side, settle `lot-13.txt`, and run `… make lot-13` again. In `lot-13.txt` itself, keep both people's lines if they are different ones. If both changed the same line, ask.

**Another mission** gets a page the same way: write its `<name>.txt` and `<name>.md` here, and add its folder to `PAGES` in `script_page.py`.

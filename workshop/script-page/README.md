# The script page

Cashus goes through a script on a private page in Claude: every line has its length in seconds and two buttons, "Needs editing" and "Remove". This folder is what the page is made from.

| File | Is |
| --- | --- |
| `lot-13.txt` | The script, one line of the mission on each line. **Change this one and nothing else** |
| `lot-13-times.json` | How long each line and action takes in the game, measured. `script_page.py times` writes it |
| `lot-13.md` | What stands at the top of the page on GitHub |
| `page.html` | How the private page looks and works |
| `script_page.py` | Makes both pages, and puts marks into the script. It explains itself, and how `lot-13.txt` is written, in its first lines |

**When Cashus says that the marks should be saved:**

1. Save all marks of the private page in a file: the collection `marks`, one JSON object a line.
2. `python3 workshop/script-page/script_page.py marks lot-13 marks.jsonl` takes the removed lines out and lists the ones to write.
3. Write those in `lot-13.txt`. A note says what is wanted. Without one, write a better line in the same voice. Look at the lines around a removed one too, because an answer may have lost its question.
4. `… build lot-13 page.html`, and put that page in place of the old one, at the same address. Then delete the marks that are done, or the same words would be marked again.
5. `… text lot-13 docs/story/mission-1/carter-script.md` and `… columns lot-13 docs/story/mission-1/edit-the-lines.md`, which leaves drafts out, then a pull request with only these files. **Cashus wants the script merged after every change, without being asked** (29 December 2026). That goes for the script, not for the game.
6. Put the same changes into the game, always. Only what stands between `% draft` and `% game` in `lot-13.txt` waits: Cashus is still writing it, and says when to build it. Take those two lines out when it is built. Cashus: "When I make changes to the script, put them into the game" (29 December 2026). `… game lot-13` lists every line that the two don't have in common.
7. **What was taken out takes its seconds with it.** Cashus: "redo timing so that every eliminated action or line of dialogue does shorten the timing". A walk, a ride or a pause that was as long as the talk over it gets shorter too. `node workshop/tools/quiet.mjs lot-13 --save times.json` shows every stretch in which nobody talks any more.
8. `… times lot-13 times.json` puts the new lengths on the page. It also names every line that the game doesn't say where the script has it. Then steps 4 and 5 again.

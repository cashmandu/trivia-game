# Lot 13: edit the lines

**Every edit of Lot 13's script goes through one place: [the script page](edit-the-script.html).** That goes for Cashus, Garret and Granite, and for all three Claudes. It has every line and every action, scene by scene, with buttons to change it, take it out, or put a new line or action below it.

## How to open it

Tell your Claude **"open the script"**. Or do it yourself: get the newest version of the game, then open the file `docs/story/mission-1/edit-the-script.html` from the game's folder in your browser. If the game is running, it is also at `http://localhost:8080/docs/story/mission-1/edit-the-script.html`. GitHub itself only shows the page's code. [Carter from the Bronx](carter-script.md) has the same lines to read there, without buttons.

## How to edit

1. **Needs editing** marks a line. Write next to it what you want, or the new words themselves. Without a note, your Claude writes a better line in the same voice.
2. **Remove** takes a line or an action out. Click again to take that back.
3. **+ Line** and **+ Action** put something new right below. At the head of a scene or an answer they put it first.
4. When you are done, press **Copy my changes** and paste that to your Claude. Until then everything stays in your browser. Your Claude puts it into the script, into the game, and on this page.

Cashus has the same page in Claude, where marks save by themselves, and only has to say "save my changes".

## What the brackets mean

Nobody says out loud what is inside a bracket.

| On the page | Means | Examples |
| --- | --- | --- |
| **(whispers)** | Carter whispers to the Director through his microphone. He always looks down and away while he does. | (whispers) That wasn’t Spanish. |
| **(anything else)** | How a line is said. It is never spoken and never in the subtitles. | (grumbles), (stutters), (through his teeth), (with his mouth full) |
| **A row in slanted letters** | An action, which gets built into the scene. | *He tosses the keys to the valet.* |
| **A city or a greeting from far away** | One example. The game fills in one of ten, different each time. | Ljubljana, “Noswaith dda, syr.” |

Until 30 December 2026 this document had two columns, "Original" and "Your version". There, [square brackets] were actions or words the game fills in, and {curly ones} were how a line is said. Nobody had written anything into the right column that isn't in the game, so nothing got lost. If you have a copy with changes of your own, give it to your Claude, who puts them on the page.

**Every wrong answer has two endings,** because Carter has three hearts: [the rules](../../decisions.md#three-hearts-in-lot-13). With a heart to spare he gets away with a dressing-down, which stands under the answer itself. "His last heart" is how he dies of it. When time runs out it is the same, with words of its own.

## For the Claude who helps with this

[How the page works, and what to do with the changes](../../../workshop/script-page/README.md). Never change a line only in `scenario.json`: the next time somebody saves the page, it would be lost or built twice.

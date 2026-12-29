# trivia-game

A dark comedy trivia game in pixel art. You sit at a desk advising someone on a live feed. They do exactly what you say, so a wrong answer is a disaster, and the disasters are the fun part.

## Play it

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing else to install.

```
npm start
```

Then open http://localhost:8080 and choose a mission. Click to answer, or press A to D. Space picks up the phone and opens letters. Escape, or the Menu button in the corner, pauses and lists the checkpoints: every scene and question, to start again from. "Deaths" up there lists every wrong answer, and the hearts say with how many to start.

| Command | What it does |
| --- | --- |
| `npm start` | Runs the game, and the scene previewer at http://localhost:8080/tools/preview.html |
| `npm run check` | Finds mistakes in every scenario and plays all their routes |
| `npm test` | Tests the engine, the moves and the checker |
| `npm run new-scenario -- moon-heist` | Starts a new scenario from the template |

**Want to understand or build something? Start with [`docs/README.md`](docs/README.md).** The story, how everything works, how it is animated, what is built, and one page of rules that all our work follows.

## What is here

- `scenarios/gala/`: "The Last Lot", the first mission. Playable from start to end.
- `scenarios/lot-13/`: "Lot 13", the newest version of the first mission. Playable up to the chase after the auction, still without voices.
- `scenarios/README.md`: how to write a scenario.
- `CLAUDE.md`: the rules everyone's Claude follows.
- `workshop/`: tools for filming, timing and pictures, and the original pictures. The game itself doesn't use it.

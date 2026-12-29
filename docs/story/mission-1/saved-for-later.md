# Saved questions and dropped scenes

Everything that was written or built for the first mission and is not in its [newest script](script.md). The largest piece has its own page: [After the chase](after-the-chase.md), all that came after the buyer runs out of view, cut on 25 December 2026. Nothing here is lost, and nothing here should go back in unless Cashus asks for it.

## Questions to write in later

Cashus wants to keep every question of the first version. All but three are still in Lot 13. Two went out with [the end of the story](after-the-chase.md) and are there with every line and disaster: **"Which country is Oslo in?"** and **"What does “¡No subas al coche!” mean?"** Both are still played in the original. This is the third.

### The concierge, first version

*The concierge stops Carter at the door with the guest list in his hand.*

**Concierge:** Qanoq ateqarpit?

**What does "Qanoq ateqarpit?" mean?** No timer. The clue is the list in his hand. The phrase is Greenlandic.

After every wrong answer he takes what Carter says for her name, looks it up, pulls out his pistol and shoots her. Then he looks back at his list. Concierge: "Next, please."

- **A. Are you armed?** Director: "He asked if you're armed."
  - Carter: "Always."
  - Concierge: "Hmm… no way that's a real name."
- **B. What's your name?** (correct). Director: "He asked what your name was."
- **C. Shall we dance?** Director: "He asked you to dance."
  - Carter: "Only if I lead."
  - Concierge: "Miss Only-If-I-Lead. You are not on the list."
- **D. Do you like dogs?** Director: "He asked if you like dogs."
  - Carter: "Just the big ones."
  - Concierge: "Miss Big-Ones. Also not on the list."

**Punchline:** It is Greenlandic for "What's your name?" In our defense, he was only holding a list of them.

A newer question replaced it in `scenarios/gala` too, on 24 December 2026. Its scenes stay in Git: `git show 1bf944f:scenarios/gala/scenario.json`, under `the guest list`, `armed`, `the dance`, `the dogs` and `the pistol`.

## Dropped from Lot 13

Before the tanning bed, Lot 13 was a small locked brass case with a gold makeup compact in it. That version was finished, but it never came into this repository. These parts of it are not in the newest script.

### Which flag flies over Oslo?

*In the cloakroom four identical brass cases stand on a luggage bench, each beside a small flag, with a delegation behind it.*

**Carter:** Okay, he had one case. Now there's four.

**Captain:** The museum gave every delegation the same one. One of these is yours.

**Buyer:** What case? I've never seen a case in my life.

**Captain:** Three of them belong to diplomats. You get one pick.

**Carter:** Director, be a doll and pick one.

- **A. Red, blue cross** (correct). Director: "The red one with the blue cross."
- **B. Blue, yellow cross.** Director: "The blue one with the yellow cross."
  - Carter: "Ooh, it's heavy."
  - Swedish delegate: "Careful. It assembles itself."
  - The case springs open and builds a wardrobe around her, bang by bang. Carter: "Oh my God, a walk-in closet!"
  - Swedish delegate, outside: "There is one screw left over."
  - The wardrobe folds itself flat again, with Carter in it.
- **C. White, blue cross.** Director: "The white one with the blue cross."
  - Carter: "Aw, it's warm."
  - Finnish delegate: "It is a travel sauna. Do not turn it up."
  - It whistles like a kettle and takes off with Carter on the handle, out through the skylight. Carter: "Ooh, cute view." The steam runs out.
- **D. Red, white cross.** Director: "The red one with the white cross."
  - Danish delegate: "Gently. They are sorted by color."
  - The case bursts, and thousands of toy bricks pour across the floor. Danish delegate: "Nobody move."
  - Carter: "It's fine. I'll just take my heels off." One step. One small crunch.
  - The captain takes off his cap. Captain: "Barefoot. What a way to go."

**Punchline:** Oslo is in Norway, and Norway's flag is red with a blue cross. It was also on the sash of everyone standing behind it.

*It went out because the first version's question, "Which country is Oslo in?", came back. The self-building wardrobe, the travel sauna and the toy bricks were all built, but they are not in this repository. Ask Cashus for them if another mission needs them.*

### The alley

*Carter drops the keys. The driver's window goes down, and the Curator is at the wheel.*

**Curator:** The case, darling.

**Carter:** Um, no? I, like, won it.

**Director:** Run.

**Carter:** AGAIN?

*She runs into a narrow alley. The SUV comes in after her, faster and faster, and jams between two guard stones in a shower of sparks. The Curator tries the door. It opens as far as the wall.*

**Carter:** You should've got, like, a compact.

### The courtyard and the gold compact

*An old courtyard with orange trees and a well. Carter rests the case on its rim.*

**Director:** Good. Do not open the case.

**Carter:** I'm just, like, resting it. *(Two latches click.)* It was, like, barely locked.

*On dark red velvet lies a gold makeup compact with a sunburst on it.*

**Carter:** Oh my God. It's a little mirror.

**Director:** Put it down.

**Carter:** One sec. I look like I've been running.

*She fixes her lipstick. The mirror fills with a small round picture of a snowy forest. The courtyard bends, twists and is pulled into it.*

**Carter:** Is it supposed to—

### Smaller lines that went with the case

- **Carter:** What's in it? **Auctioneer:** The house did not ask.
- **Carter:** Is it jewelry? **Director:** Pay grade, Carter.
- **Buyer:** Wait! You don't even know what's in there! **Carter:** Do you? **Buyer:** …No.
- **Director:** Good. Don't open it. Don't shake it. *(Something rattles.)* **Carter:** I would never.
- After the dog: **Carter:** Aw. He has, like, really good taste. *(No answer.)* Director? You there? **Director:** …Fine. Carry on.

## Changed since the first version

- **The concierge at the front door.** Until 25 December 2026 Lot 13 began like the original: he stood beside the front door with the guest list on a clipboard, and behind the door was the museum hall. After a wrong answer Carter walked past him, and he shot her on the steps or inside. After the right one he glanced at his list and motioned her in. Carter: "Bye! Love the jacket." The dry line was: "In our defense, he was only holding a list of them." Now he stands behind a counter in a lobby, downstairs from the hall. The original, `scenarios/gala`, still plays a scene at the front door. Lot 13's own, where he stays beside the door, is in Git: `git show ef56dd3:scenarios/lot-13/scenario.json`, under `the guest list`, `welcome in`, `feeling great`, `watching her step`, `a private event`, `a private event inside`, `on the list` and `arrival`. His clipboard, the glove on it and the two takes of the shot are in that commit too.
- **The alarm at the reception.** For a few hours on 26 December 2026 the concierge raised his palm after a wrong answer, lowered it to a button behind the counter, and a bell rang and a red lamp flashed on the wall before he shot. Cashus took it out "for now". It is in Git: `git show cf9695d:scenarios/lot-13/scenario.json`, under `not on the list`, with `alarm` and `alarm light` in `stage.json` and `audio/alarm.mp3`.
- **Goal.** "The Last Lot" was about a person: identify the buyer and stop a weapons shipment. Lot 13 is about an object that nobody explains.
- **The cloakroom ticket.** The buyer used to drop one by the side door, and Carter followed it. Now she runs after him.
- **The director's jokes between questions.** Six were written and taken out again. She jokes rarely, and mostly while giving orders.
- **Wrong answers to the concierge.** In the original she walks off past him before he shoots. Lot 13 had the same three until 26 December 2026, "Welcome in", "How are you tonight" and "Watch your step", after which she set off for the elevator and he said "Whoa, whoa. This is a private event." Now only "How are you tonight" is left of them, and she stays at the counter. They are in Git: `git show 173809d:scenarios/lot-13/scenario.json`, under `welcome in`, `watching her step`, `a private event` and `a private event after all`.

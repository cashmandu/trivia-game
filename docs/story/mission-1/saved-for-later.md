# Saved questions and dropped scenes

Everything that was written or built for the first mission and is not in its [newest script](script.md). The largest piece has its own page: [After the chase](after-the-chase.md), all that came after the buyer runs out of view, cut on 25 December 2026. Nothing here is lost, and nothing here should go back in unless Cashus asks for it.

## Questions to write in later

Cashus wants to keep every question of the first version. All but four are still in Lot 13. Two went out with [the end of the story](after-the-chase.md) and are there with every line and disaster: **"Which country is Oslo in?"** and **"What does “¡No subas al coche!” mean?"** Both are still played in the original. The other two come first here. After them is one that was built and never got into the game.

### Who painted the melting clocks?

*Lot 13 had it until 29 December 2026, when Granite took [every choice of a door](../../decisions.md#the-dalí-doors-in-lot-13) out. The original still plays it. Four doors in a white gallery, a painter's name on each. The informant had called: "I couldn’t find parking. Four rooms, four painters. The invitation tells you which door. Got to go." On the invitation is a picture of a melting clock over a branch, and "It waits behind the artist’s door. One of four. Come alone."*

**Director:** Carter, look at the doors.

**Carter:** Gotta go! Love your money!

**Baron** *(as she leaves)*: Charming girl. Obviously a spy.

*She stops at a sculpture of balanced pebbles.* **Director:** No, the doors. *(She keeps looking at the pebbles.)* Carter. Doors.

**Carter:** Okay, so many doors. Which room do I take, babe?

No timer. The room freezes.

- **A. Pablo Picasso**. Director: "Picasso. First door."
  - A marble cubist head stands on a pedestal. Carter: "Oh my God, both his eyes are on me."
  - She looks round at the painting, the vase and a red button. Carter: "I think it’s interactive."
  - She presses the button and steps back. The head wobbles. Carter: "Aw, he’s falling for me."
  - A spring under the head launches it straight at Carter.
  - **With a heart to spare:** It knocks her down and lands on the floor in front of her, the right way up and nose to nose. *She loses a heart.* Carter: "Okay. Let’s just be friends."
  - **Her last heart:** It shatters on her and knocks her flat.
- **B. Vincent van Gogh**. Director: "Van Gogh. Second door."
  - The walls glow with sunflowers. A brass STAND HERE sign points to a circle of light in front of a giant mechanical sunflower, so Carter stands there: "Oh my God, you got me flowers?"
  - It spins and folds out its petals one by one. Carter: "Loves me. Loves me not. Loves…"
  - The petals are a saw blade, and one of them falls off.
  - **With a heart to spare:** Carter: "Ooh, you dropped one." She bends down for the petal just as the blade flies over her, and a lock of blonde hair sinks to the floor. *She loses a heart.* Carter: "Did I just get bangs?"
  - **Her last heart:** The blade drops, bounces off the floor and flies flat at Carter. Her upper body slides aside, tips over and lands facing her own legs, still standing.
- **C. Salvador Dalí** (correct). Director: "Dalí. Third door."
- **D. Claude Monet**. Director: "Monet. Last door."
  - Carter walks onto a wooden bridge over a dark pond, under the wisteria. Carter: "Whoaaa, those are real fish!"
  - She looks closer. Carter: "Are those piranhas?"
  - The bridge drops a little, holds, then breaks apart under her, and the piranhas swarm.
  - **With a heart to spare:** Carter, up to her neck in the pond: "Not my blowout!" *She loses a heart.* She has never swum faster. On the shore, one piranha still hangs on her glove. Carter: "It’s not going to work out." She throws it back.
  - **Her last heart:** Carter, coming up for a moment as the water turns red: "Not my blowout!" They pull her back under.

After any of the three, if she is still alive, she walks back into the room with the doors. Director: "Third door, Carter. The melting ones." The question isn’t asked again.

**Punchline:** Salvador Dalí painted the melting watches in The Persistence of Memory. She trusted you. She also trusts horoscopes.

The endings with a heart to spare were only in Lot 13. Its scenes, rooms and models stay in Git: `git show 27fe4a1:scenarios/lot-13/scenario.json`, under `the third door`, `bust`, `nose to nose`, `sunflower`, `bangs`, `lilies`, `clingy`, `third door, Carter` and `doors`, with everything they need in `stage.json`, `models/` and `art/` of the same commit.

### Who has more bones?

*Cashus's idea of 29 December 2026: "a question with 2 choices but its a fast question, and one of the room looks like a normal room, but the lights flicker and enough turn off to make it super dark and scary, and then something absolutely terrifying happens to carter resulting in death." It was built for the Dalí doors, never merged, and taken out the same day, because Cashus wanted that place the way Granite made it. It fits any two doors.*

*Two pairs of the same doors stand open. A board hangs in each, ADULT and BABY, and a guard stands exactly between them, so nothing gives the answer away. On the invitation: "Take the door with more bones. Come alone."*

**Carter:** This has to be it. It’s got, like, a security detail.

**Director:** It’s got two doors, Carter.

**Carter:** Which room do I take, babe?

5 seconds. A bell rings, and all four doors swing slowly shut. They go on closing while the Director answers.

- **A. A baby** (correct). Director: "Baby."
  - Carter: "Aw. Babe." She slips through as the doors close behind her.
- **B. An adult**. Director: "Adult."
  - Carter: "Ooh. Adults only." She slips through as the doors close behind her. It is an ordinary reading room: a bench, a water cooler, a coat stand with a grey coat and a hat, and five round lamps in a row. The latch clicks.
  - The lamp at the far end flickers and goes out. Then the next one, and the next, towards her. By the last one the coat stand has long been out of sight.
  - One lamp comes on for a moment, at the far end. Someone very tall and thin in a grey suit stands under it with their back to her. Dark. The lamp in the middle comes on, and they are halfway. Dark.
  - The lamp over her comes on, and the face is right in front of hers. It speaks with the Director’s voice: "That’s why I’m in your ear."
  - It comes closer. Dark. **This takes all her hearts,** however many she has left.
- **Time runs out:** The doors slam. The whole wall shakes, and so does everything that hangs from the ceiling. Carter looks up.
  - **With a heart to spare:** One lamp comes loose and knocks her down. *She loses a heart.* The BABY doors open again, and a guard looks out to see what that was. Director: "It was the baby, Carter. Go."
  - **Her last heart:** The whole chandelier comes down on her.

**Punchline:** A baby has more bones. Many fuse as we grow. In this case, more was better.

**To build it again:** all of it is in Git, in commit `108d04c`: the scenes `two doors`, `aw, babe`, `adults only`, `the bell` and `one lamp` in `git show 108d04c:scenarios/lot-13/scenario.json`, the reading room in `stage.json`, and its models and eight sounds. The same commit has three things the engine can't do now: `evenly` on `open` for a door that closes at one speed, `waiting` that goes on during the reply, and `again` for a chat that starts over. What it taught:

- A room whose `ambient` is `#000000` is truly black once its last lamp is gone, so what must not be seen needs no hiding. Put a bright and a dark model of each lamp in the same place, and let the light belong to the bright one.
- Half a second for each glimpse, and never more than two changes a second, because faster flashes can bring on seizures.
- Answers that are places must be the same in everything but their name: the same model, the same distance from her, and nobody nearer to one of them.
- The figure in the grey suit was only two plain boxes. It needs four pictures: from behind, the same with the head turned round, the face close with the mouth half open, and the face with the mouth much too wide.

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
- **Three ways to die, one day old.** Until 29 December 2026 the last heart ended differently in three places. All of it is in Git: `git show a646248:scenarios/lot-13/scenario.json`, under the names in brackets.
  - **The admirer: an elevator that isn't there** (`empty shaft`). Carter: "Oh my God. I could, like, die." She backs away from him into the elevator, whose doors open on an empty shaft. Carter: "Lobby, please." She falls to the ground floor. Director: "That was quick."
  - **The banana: the guard's bulls** (`philistine`). Guard: "They're early." Three bulls charge down the hallway. Carter: "Aw, cows!" There never was a picture of a bull, only boxes with a label.
  - **The couple: hung on their wall** (`all four ways`). Baroness: "We'll take her." Carter: "Take me where?" She hangs on a wall like the Pollock, and they turn her by a quarter again and again. Baron: "Hm." Baroness: "No." Baron: "No." Carter: "I'm, like, super dizzy." Baroness: "It's no help."
- **A second painting on the way to the banana.** Carter stopped there too: "Ooh. This one's bigger." She walks past it now.
- **Goal.** "The Last Lot" was about a person: identify the buyer and stop a weapons shipment. Lot 13 is about an object that nobody explains.
- **The cloakroom ticket.** The buyer used to drop one by the side door, and Carter followed it. Now she runs after him.
- **The director's jokes between questions.** Six were written and taken out again. She jokes rarely, and mostly while giving orders.
- **Wrong answers to the concierge.** In the original she walks off past him before he shoots. Lot 13 had the same three until 26 December 2026, "Welcome in", "How are you tonight" and "Watch your step", after which she set off for the elevator and he said "Whoa, whoa. This is a private event." Now only "How are you tonight" is left of them, and she stays at the counter. They are in Git: `git show 173809d:scenarios/lot-13/scenario.json`, under `welcome in`, `watching her step`, `a private event` and `a private event after all`.

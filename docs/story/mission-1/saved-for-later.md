# Saved questions and dropped scenes

Everything that was written or built for the first mission and is not in its [newest script](script.md). Two large pieces have pages of their own: [After the chase](after-the-chase.md), all that came after the buyer runs out of view, cut on 25 December 2026, and [Before the New Yorker](before-the-new-yorker.md), everything the old Carter said from the key card on. Nothing here is lost, and nothing here should go back in unless Cashus asks for it.

## Questions to write in later

Cashus wants to keep every question of the first version. All but four are still in Lot 13. Two went out with [the end of the story](after-the-chase.md) and are there with every line and disaster: **"Which country is Oslo in?"** and **"What does “¡No subas al coche!” mean?"** Both are still played in the original. The other two come here, with one that Lot 13 had for a day and one that was built and never got into the game.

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

### What does that light mean?

*The first question of Lot 13 until 29 December 2026, together with everything else up to the key card as it was before Carter became a New Yorker. Cashus’s new script asks what a cornucopia is on the way there, and nobody has an accident any more who only loses a heart. The lamp fits any scene in a car.*

*Night. Carter is driving already, fast, down a city street with lit shops and parked cars. She races past a small car coming the other way, into the golden Gothic street of the museum, brakes hard and parks the long black and tan sedan at the south curb.*

**Carter:** So what am I picking up?

**Director:** Lot 13.

**Carter:** Ooh. What is it?

**Director:** That’s above your pay grade.

**Carter:** What’s my pay grade?

**Director:** Exactly.

*She parks. A little orange lamp comes on in the dashboard, and she looks down at it.*

**Carter:** Director? There’s, like, a little horseshoe on my dashboard. With an exclamation mark.

No timer. The room freezes. The clue is the lamp itself, which stays lit on the dashboard. Nobody can die here, because she has three hearts. After every answer she gets out of the car.

- **A. Good luck**. Director: "It means good luck."
  - Carter: "Aw. Thanks, car."
  - A tire bursts, the front of the car drops, and her forehead lands on the horn. *She loses a heart.*
  - Director: "That was low tire pressure, Carter. Now it’s no tire pressure."
  - Carter: "So, not lucky."
- **B. The heated seat is on**. Director: "That’s your heated seat."
  - Carter: "Ooh. I love a warm seat." Steam rises around her. "Hot. Hot hot HOT!"
  - She jumps up and hits her head on the roof. *She loses a heart.*
  - Director: "It’s for low tire pressure, Carter. Your seat was on eleven."
- **C. Low tire pressure** (correct). Director: "Your tire pressure is low."
  - Carter: "Aw. It’s tired."
- **D. The brakes are hot**. Director: "Your brakes are hot."
  - Carter: "I should, like, check them."
  - She stamps on the pedal, the car takes it for an accident, and the airbag hits her in the face. *She loses a heart.*
  - Carter: "Mmf."
  - Director: "The brakes are fine, Carter. It’s low tire pressure."
  - Carter: "Okay, but it has, like, a pillow."

**Punchline:** It’s a tire, cut through the middle. It has never once been a horseshoe. *(The game needs one, but never shows it, because no answer here ends the story.)*

**To build it again,** this and all of the rest: `git show d55ce1b:scenarios/lot-13/scenario.json`, from `the curb` to `with a V`. The lamp, the airbag and all else they need are still in `stage.json`.

### The first way through the lobby

**The valet.** *A valet in an orange jacket has come out of the museum and waits at the end of the red carpet. Carter takes the key out of the ignition, climbs out, shuts the door and looks up at the museum once, all six golden floors of it, with red banners and a night full of stars above. Then she walks up to him.*

**Carter:** Hi! Good evening.

**Valet:** Buenas noches, señora.

*She holds up the car keys. He holds out his hand.*

**Carter:** Careful, it pulls a little to the left. Or maybe that’s me.

*She drops them into his hand, and he closes it around them.*

**Valet:** Gracias, señora.

*Carter is already walking, up the red carpet and in through the open front door.*

**The lobby.** *The ground floor of the museum is a very fancy lobby: honey-coloured stone, walnut, brass and green marble, vases in lit niches, and a spiral of glass globes that hangs from the ceiling. A few guests sit in the two lounges or stand around talking. At the far end is the reception, a counter with a computer on it. The concierge stands behind it and types. To the left of it are two elevators. Carter strolls in, towards the compass in the middle of the floor. The Director starts to talk as she comes through the front door.*

**Director:** That was you.

*She looks up at the globes.*

**Director:** The gala is upstairs. Your invite was under “Cornucopia Vanderschnoot.”

*She stops on the compass, under the globes.*

**Carter:** Cute. What’s a cornucopia?

**What is a cornucopia?** No timer. The room freezes. Nobody can die here either. After every answer she walks on to the counter.

- **A. A horn full of fruit and flowers** (correct). Director: "It’s a horn full of fruit and flowers."
  - Carter: "So I’m, like, a snack."
- **B. A ballroom dance**. Director: "It’s a ballroom dance."
  - Carter: "Ooh, I can totally do that one."
  - She waltzes once round the compass, on a floor that has just been polished: "And turn, and turn, and…" Her feet slip away and she lands on her back. *She loses a heart.*
  - Carter: "I need, like, a partner."
  - Director: "It’s a horn full of fruit, Carter."
- **C. A skin rash**. Director: "It’s a skin rash."
  - Carter: "Ew. Do I have it?"
  - She holds up her hand in its black glove: "Oh my God. I’m turning into LEATHER." She faints. *She loses a heart.*
  - Director: "Those are gloves, Carter. And it’s a horn full of fruit."
- **D. A small trumpet**. Director: "It’s a small trumpet."
  - Carter: "Like, toot toot?" Then, louder: "Toot toot TOOOOOT!"
  - One of the glass globes over her starts to ring and swing. Carter: "Ooh, it’s clapping."
  - It drops on her. *She loses a heart.*
  - Carter: "Was I flat?"
  - Director: "It’s a horn full of fruit, Carter."

**Punchline:** The horn of plenty: fruit, flowers, all of it falling out. The Greeks say a goat started it. *(The game needs one, but never shows it, because no answer here ends the story.)*

**To the counter.** *She walks on, with her eyes on the concierge.*

**Director:** Talk to the receptionist.

**Carter:** Roger roger.

**Director:** And be careful. They’ve heard there’s a spy coming tonight.

*Still walking, she looks round at three guests who stand behind the lamp.*

**Carter:** *(whispering)* Ooh. Who?

**Director:** Obviously you, idiot.

*She turns back to the concierge and reaches the counter. He types with his eyes down. She only sees the black back of his computer, and one of his arms that goes behind it to the keys. Everything up to “Obviously you, idiot.” is said before she gets there.*

**Carter:** Hi! I’m here for the private party. The one upstairs.

*He looks up.*

**Concierge** (in a language picked at random each time): Good evening madam, what is your name?

**Carter:** Um… *(looking at his computer)*

**Carter:** *(whispering to the Director, looking down and away)* What did he say? Was that Spanish?

**What does the greeting mean?** The same question as now, with “madam” and other things to say:

- **A. Hello, madam. What is the secret password?** Director: "He asked for the secret password."
  - Carter (carefully): "Umm… “password”?"
  - Concierge (typing it into the guest list): "Miss Password…"
- **B. Good evening madam, what is your name?** (correct). Director: "He asked what your name was."
- **C. How are you tonight, madam?** Director: "He asked how you are tonight."
  - Carter (bubbly): "I’m great!"
  - Concierge (typing it into the guest list): "Miss Great…"
- **D. How old are you, madam?** Director: "He asked how old you are."
  - Carter: "Rude. I’m twenty-nine, I know I look a lot younger."
  - Concierge (typing it into the guest list): "Miss Looks Twenty-Nine…"

*He asked for her name, so he takes every wrong answer for it. He looks up at her. Only his head moves: his body stays as it is, and his hands stay at the computer.* Concierge: "Wait, you’re not on the list." *He looks quickly back at the computer and grabs the mouse, looks up at her, looks at the computer again, and up at her once more.* Concierge (shouting): "A spy!" *At once he whips a Desert Eagle out from behind his hip and aims it at her over the counter. Her hands shoot up.*

- **With a heart to spare:** She stumbles back until she stands under the glass globes. He fires and misses, and she goes over backwards.
  - Carter: "He missed."
  - One of the globes, which he did hit, drops on her. *She loses a heart.*
  - Concierge, at his computer again: "Ah. Vanderschnoot, with a V. My apologies, madam."
  - Carter, back on her feet: "It happens, like, all the time."
  - He gives her the key card, as after the right answer.
- **Her last heart:** He fires, and it all happens at once: the bright muzzle flash, her blood and the breaking glass on the lens, and her head is thrown back. She goes over backwards and lands on her back, looking up at the ceiling of the lobby. Concierge: "Next, please."

### How much did they spend in total?

*Lot 13 had it until 30 December 2026, when Cashus wanted "a completely different question" for the baron and the baroness. It is the Titanic now. The original still asks it, with other words. Everything it had is in Git: `git show 4a952fc:scenarios/lot-13/scenario.json`, under `the couple`, with `their frame` in `stage.json` and `takes/the-other-way-up.json`.*

**Baroness:** Forty million for the Rothko. It’s two rectangles, so that’s twenty each.

**Baron:** Thirty for the Pollock. We’ve hung it all four ways. It’s no help.

**Baroness:** And half a million for the frames. *(to Carter)* You, dear. Add that up.

**Carter:** *(whispering to the Director)* What am I, a cash register? Director. Go.

**How much did they spend in total?** 15 seconds. With a heart left, the story goes on whatever the answer.

- **A. $70.5 million** (correct). Director: "Seventy and a half million."
  - Carter: "Seventy and a half. Did it in my head."
  - Director: "In whose head?"
  - Baroness: "The half is for the frames. They’re the only part we understand."
- **B. $70 million**. Director: "Seventy million."
  - Carter: "Seventy million. Who’s next?"
  - **With a heart to spare:** Baroness: "Seventy and a HALF, dear." *That costs a heart.* "How sweet. It almost counted."
    - Baron: "Give it a cracker, darling." Carter: "I’ll give YOU a cracker!" Baron: "Look. It repeats things."
    - Carter, to the Director: "You forgot the FRAMES! Who’s the idiot here, me or you?" Director: "Yes."
- **C. $75 million**. Director: "Seventy-five million."
  - Carter: "Seventy-five million. Easy."
  - **With a heart to spare:** Baron: "Seventy and a half. He’s lost, darling. Speak slowly." *That costs a heart.*
    - Baroness: "WHERE. ARE. YOU. FROM?" Carter: "THE BRONX!" Baroness: "Oh, you poor thing."
    - Carter: "What’d she say about the Bronx?" Director: "Let it go." Carter: "I’m not lettin’ it go. I’m savin’ it."
- **D. $120 million**. Director: "A hundred and twenty million."
  - Carter: "Hundred and twenty million."
  - **With a heart to spare:** Baron: "It was seventy and a half. Darling, sell him something. Quickly." *That costs a heart.*
    - Carter: "Excuse me one second." *He turns away from them, and says sweetly:* "Hi. How’s your night? You comfortable? You got a good chair?" Director: "Carter…" Carter: "FIFTY MILLION OFF?!" *He turns back.* "Sorry. My mother."
- **Time runs out, with a heart to spare.** Carter: "Okay. Carry the one…" *He counts on his fingers.*
  - Baron: "He has run out of fingers, darling." *That costs a heart.* Baroness: "Seventy and a half, dear. Would you like to sit down?"
  - Carter: "I’m countin’ on my FINGERS in front of a BARON! You got a calculator over there?" Director: "I do." Carter: "So USE it!"
- **The last heart, after a wrong total.** Baroness: "He must be very rich. You have to see what half a million gets you. Stand there."
  - Carter steps up into the empty gold frame, which is the front of a box of red velvet, and looks out of it like a portrait. Its clamps close, and the frame turns with him by a quarter.
  - Baron, his head on one side: "Hm." Another quarter, and Carter is upside down. Baron: "No. Still no help."
  - Carter: "All the blood’s goin’ to my head. Oh. OH. Seventy and a HALF!" *One more turn.*
- **The last heart, when time runs out.** Carter: "Carry the one… carry the… ow." *His hand goes to his chest, and he goes down. The two of them lean over him.*
  - Carter: "…Seventy… and a half." Baroness: "There we are, dear." Baron: "Numbers, darling. They get everyone in the end."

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

## Taken out by Cashus while editing the New Yorker

Cashus goes through the new script line by line. These came out on 29 December 2026, and the time they took went with them.

- **On the drive.** **Director:** Upstairs, you’re a guest. Out back, a restorer. They quiz people to catch spies. **Carter:** Like school? They threw me outta school. **Director:** That’s why I’m in your ear.
- **After a wrong answer in the car.** **Carter:** You’re takin’ years off my life, you know that?
- **With the valet.** *(holding on to the keys)* **Carter:** What’s my limit? **Director:** Whatever it takes. It isn’t your money. **Carter:** Now we’re talkin’. *(The keys drop into the valet’s hand.)* **Carter:** One scratch, I’m comin’ to find you.
- **In the lobby.** **Director:** Try to look bored by it. **Carter:** I’m from New York. That’s just my face. **Director:** They’ve heard a spy’s coming. *(Carter turns to three guests, one with a mustache.)* **Carter:** It’s the guy with the mustache. **Director:** It’s you, Carter.

- **From the key card to the elevator.** **Concierge:** If you see anyone suspicious, do let us know. **Carter:** Guy with the mustache. I’m tellin’ you. **Director:** You’re old money now. Never ask what anything costs. **Carter:** How much you think this elevator cost? **Director:** Carter. **Carter:** I’m just askin’. And on the way up: **Director:** Buy Lot 13 before somebody worse does. **Carter:** Worse than ME? **Director:** Barely.
- **The man in the purple suit.** **Guest:** Sir, you look absolutely ravishing tonight. **Carter:** It’s a rental. What do you want? And after the wrong answers: **Carter:** Yeah? I mistook you for a grape. **Guest:** The staff entrance is downstairs. **Carter:** I just got thrown out by a GRAPE! **Director:** Keep your voice down. You’re undercover. **Carter:** As what, a moron? **Director:** And nobody suspects a thing. Or: **Carter:** You hear this guy? That’s what it sounds like when a person opened a BOOK once. **Director:** He insulted you. **Carter:** He insulted YOU. I just said it out loud. Or: **Carter:** *(quietly)* I liked him. We had somethin’. And you ruined it.

And on 30 December 2026, up to the couple:

- **With the valet.** *(a finger in front of his nose, standing still)* Carter stops for nobody now. The valet wore an orange jacket.
- **At the reception.** After "I asked for your NAME, sir.": "Most of our guests know that one." After "Carter, the name.": **Carter:** You hear somethin’? I don’t hear nothin’. When time ran out: **Concierge:** Your name, sir. It is usually the easy one.
- **The man in the purple suit.** **Carter:** My cousin got thrown outta there twice. After the right country: **Carter:** How much? **Director:** Carter. **Carter:** Just askin’. When time ran out: **Guest:** Ljubljana is in Slovenia. How is your villa in there? Cozy? Both deaths ended against the elevator: the bell rang, and the elevator said "Going down." In the one after a wrong country Carter went on: *(That country.)* It was right THERE, you son of a… In the other: **Guest:** Sir? I would move, sir. **Carter:** Not NOW. **Director:** Slovenia.
- **At the banana.** **Director:** You ate it before you asked me. **Carter:** I was HUNGRY! And: **Carter:** Five. Final offer. When time ran out: **Guard:** That is six point two MILLION dollars, and you are FINISHING it! **Carter:** You see? You see what happens when you don’t talk to me?
- **The peel and the brass post,** the death at the banana for one day. *Carter walks off, right onto the banana peel, and grabs the brass post of the velvet rope to steady himself. For a moment it holds. Then it comes along.* He lay on his back, and the post leaned over him. **Carter:** Director. Tell my mother it was a shark. *It came down, with its heavy foot first.* In the other death there he asked "How… much?", and "Six point two million." did it.

And on 2 January 2027, when Cashus sent the script with seven lines changed:

- **The drive.** **Carter:** Blinker! It’s the stick next to the wheel! … Okay, talk to me. What am I pickin’ up? **Director:** Lot 13. The Curator’s selling it. If you meet her, we’re in trouble. *(a look in the mirror, for the Curator)* After the right answer: **Carter:** Like on my aunt Rosalie’s table at Thanksgiving. **Director:** Yep. **Carter:** Wacky.
- **At the reception.** The first answer began with "Hello, sir." After "I am not a doctor.": **Carter:** *(whispers)* You just made me tell a stranger about my feet.

Those up to the concierge were in the game: `git show 1bed82d:scenarios/lot-13/scenario.json`, under `his cover name`, `a crown, huh`, `whatever it takes`, `the lobby` and `reception`. The others of the first day only ever stood in the script: `git show ba9a47e:workshop/script-page/lot-13.txt`. Those of 30 December were all in the game: `git show 4a952fc:scenarios/lot-13/scenario.json`. So were those of 2 January: `git show 447c834:scenarios/lot-13/scenario.json`.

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

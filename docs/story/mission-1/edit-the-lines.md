# Lot 13: edit the lines

From Granite, for Garret and Cashus. Every spoken line of Lot 13, scene by scene, as the game says it on 29 December 2026.

- **Left, "Original":** what the game says now. Leave it alone, so that the two can be compared.
- **Right, "Your version":** the same words to start with, and yours to change.

You don't have to type in this file yourself. Tell your Claude "open the script" and then things like "in the banana scene, make the guard say …". Say when you are done, and your Claude puts the changes into the game.

## What the brackets mean

Nobody says what is inside a bracket out loud, except the words the game fills in, such as [city].

| Bracket | Means | Examples |
| --- | --- | --- |
| **[square]**, naming a thing | Words the game fills in, different each time. Leave these as they are. | [city], [country], [greeting in a random language] |
| **[square]**, saying what someone does | An action, which gets built into the scene. It has a row of its own. You can add your own. | [He tosses the keys to the valet.] |
| **{curly}** | How a line is said. It is never spoken and never in the subtitles. | {grumbles}, {stutters}, {through his teeth}, {with his mouth full} |
| **(whispers)** | Carter whispers to the Director through his microphone. He always looks down and away while he does. | (whispers) That wasn’t Spanish. |
| **(right)** and **(wrong)**, in the headings | Which answer is correct. | Answer B: $6.2 million (right) |

**Carter is a New Yorker with a temper,** a man, since 29 December 2026. Cashus goes through the lines section by section on a page of his own, and what is saved there is in [Carter from the Bronx](carter-script.md). The sections have the same numbers here. So look there first, and if a line differs, that page is newer.

**Every wrong answer has two endings,** because Carter has three hearts: [the rules](../../decisions.md#three-hearts-in-lot-13). With a heart to spare he gets away with a dressing-down, which stands under the answer itself. "His last heart" is how he dies of it. When time runs out it is the same, with words of its own.

## For the Claude who helps with this

1. **Before the first edit,** look at the open pull requests, because others edit this file too. If one changes the same line, tell your person and ask which to keep. Then compare the left column with `scenarios/lot-13/scenario.json` on the latest `main`. If a line has changed since, update both columns, except where someone has already edited the right one.
2. **Write what your person says into the right column only.** To take a line out, empty its right side. For a new line, add a row with an empty left side.
3. **When they are done,** the rows where the two sides differ are the changes. Put them into `scenario.json`, `scenarios/lot-13/script.md` and [the whole script](script.md). They are for Lot 13 only. Put them into `workshop/script-page/lot-13.txt` as well, and run what [its README](../../../workshop/script-page/README.md) says, so that Cashus's page and [Carter from the Bronx](carter-script.md) have them too. When a line or an action goes, the time it took goes with it: `node workshop/tools/quiet.mjs lot-13` finds the gaps it leaves.
4. **Build the actions, don't write them out.** Use the moves in [`moves/`](../../../moves/README.md). For a whisper, one `look` turns Carter's view about 35 degrees to the side and down, to an empty spot about 1.2 m up. It stays there while he whispers and turns back when he talks out loud. The scene "the admirer" shows how. One line is in `scenario.json` twice, once for each ending: "Five more minutes." in "over his head" and "the last one". Change both. Add no sound for a {laugh} or a {sigh} unless someone supplies a recording.
5. **Show your person the scenes before anything is merged.** In the same pull request, copy the right column to the left, so that the next edit starts from what the game says.

## 1. From the start to the cornucopia

### 1.1 The drive

| Original | Your version |
| --- | --- |
| [The text on black at the very start.] | [The text on black at the very start.] |
| [Already moving. A small car cuts in front of him. He leans on the horn.] | [Already moving. A small car cuts in front of him. He leans on the horn.] |
| **CARTER:** Blinker! It’s the stick next to the wheel! | **CARTER:** Blinker! It’s the stick next to the wheel! |
| **CARTER:** Okay, talk to me. What am I pickin’ up? | **CARTER:** Okay, talk to me. What am I pickin’ up? |
| **DIRECTOR:** Lot 13. The Curator’s selling it. If you meet her, we’re in trouble. | **DIRECTOR:** Lot 13. The Curator’s selling it. If you meet her, we’re in trouble. |
| **CARTER:** What is it? | **CARTER:** What is it? |
| **DIRECTOR:** Above your pay grade. | **DIRECTOR:** Above your pay grade. |
| **CARTER:** What’s my pay grade? | **CARTER:** What’s my pay grade? |
| **DIRECTOR:** Exactly. | **DIRECTOR:** Exactly. |
| **DIRECTOR:** Your name tonight is Cornucopia Vanderschnoot. | **DIRECTOR:** Your name tonight is Cornucopia Vanderschnoot. |
| **DIRECTOR:** It’s on the guest list. | **DIRECTOR:** It’s on the guest list. |
| **CARTER:** Cor-ni-co-pi-a. The hell is that? | **CARTER:** Cor-ni-co-pi-a. The hell is that? |

## 2. Question: What is a cornucopia?

### Answer A: A horn full of fruit and flowers (right)

| Original | Your version |
| --- | --- |
| **CARTER:** Like on my aunt Rosalie’s table at Thanksgiving. | **CARTER:** Like on my aunt Rosalie’s table at Thanksgiving. |
| **DIRECTOR:** Yep. | **DIRECTOR:** Yep. |
| **CARTER:** Weird. | **CARTER:** Weird. |

### Answer B: A crown of fruit and flowers (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** A crown, huh. | **CARTER:** A crown, huh. |
| [He drives on for a moment.] | [He drives on for a moment.] |
| **CARTER:** My aunt Rosalie would put one on the table for Thanksgiving. | **CARTER:** My aunt Rosalie would put one on the table for Thanksgiving. |
| **CARTER:** That was a HORN. With fruit comin’ out. | **CARTER:** That was a HORN. With fruit comin’ out. |
| **CARTER:** Dumbass. How am I supposed to trust you? | **CARTER:** Dumbass. How am I supposed to trust you? |

### Answer C: A crown of wheat and poppies (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Wheat and poppies. That’s a bagel, jackass. | **CARTER:** Wheat and poppies. That’s a bagel, jackass. |
| [Paper rustles in his ear.] | [Paper rustles in his ear.] |
| **DIRECTOR:** Ahh, sorry, it’s a horn full of fruit and flowers. I had the wrong page. | **DIRECTOR:** Ahh, sorry, it’s a horn full of fruit and flowers. I had the wrong page. |
| **CARTER:** The wrong PAGE? I’m a dead man. | **CARTER:** The wrong PAGE? I’m a dead man. |

### Answer D: A horn full of wine and spices (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Wine? We made those in second grade. | **CARTER:** Wine? We made those in second grade. |
| **CARTER:** Sister Margaret used fruit and flowers. | **CARTER:** Sister Margaret used fruit and flowers. |
| **DIRECTOR:** You sure you’re remembering right? | **DIRECTOR:** You sure you’re remembering right? |
| **CARTER:** Either the nun lied to me, or you did. | **CARTER:** Either the nun lied to me, or you did. |

### Time runs out

| Original | Your version |
| --- | --- |
| [Nothing but the sound of the engine.] | [Nothing but the sound of the engine.] |
| **CARTER:** Hello? | **CARTER:** Hello? |
| **CARTER:** One question and the whole CIA goes to lunch. | **CARTER:** One question and the whole CIA goes to lunch. |

## 3. From the cornucopia to the concierge

### 3.1 Parking

| Original | Your version |
| --- | --- |
| [He turns right into the gala’s street and pulls up in front of the museum.] | [He turns right into the gala’s street and pulls up in front of the museum.] |
| **CARTER:** Look at this, a spot right in front. | **CARTER:** Look at this, a spot right in front. |
| **CARTER:** Back home I’d be circlin’ till Thursday. | **CARTER:** Back home I’d be circlin’ till Thursday. |
| [He climbs out and walks toward the door. The valet holds out his hand.] | [He climbs out and walks toward the door. The valet holds out his hand.] |
| [He tosses the keys to the valet without stopping, and walks right past him.] | [He tosses the keys to the valet without stopping, and walks right past him.] |
| **CARTER:** Scratch it and your whole family’s gonna get it. | **CARTER:** Scratch it and your whole family’s gonna get it. |

### 3.2 The lobby

| Original | Your version |
| --- | --- |
| [Marble, brass, a spiral of glass globes overhead. He looks up on his way to the reception.] | [Marble, brass, a spiral of glass globes overhead. He looks up on his way to the reception.] |
| **CARTER:** Nice place. | **CARTER:** Nice place. |

### 3.3 Reception

| Original | Your version |
| --- | --- |
| [The concierge types without looking up.] | [The concierge types without looking up.] |
| [The concierge looks up and speaks in one of ten languages.] | [The concierge looks up and speaks in one of ten languages.] |
| **CONCIERGE:** [greeting in a random language] | **CONCIERGE:** [greeting in a random language] |
| **CARTER:** (whispers) Was that Spanish? What he say to me? | **CARTER:** (whispers) Was that Spanish? What he say to me? |

## 4. Question: What does “[greeting in a random language]” mean?

### Answer A: Hello, sir. What is the secret password? (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** …Meatball? | **CARTER:** …Meatball? |
| [The concierge types.] | [The concierge types.] |
| **CONCIERGE:** Mr. Meatball… | **CONCIERGE:** Mr. Meatball… |
| **CONCIERGE:** I have no Mr. Meatball. | **CONCIERGE:** I have no Mr. Meatball. |
| **CONCIERGE:** I asked for your NAME, sir. | **CONCIERGE:** I asked for your NAME, sir. |
| **CARTER:** (whispers) Password, you said! I just told the man my name’s Meatball! | **CARTER:** (whispers) Password, you said! I just told the man my name’s Meatball! |
| **DIRECTOR:** You picked Meatball. | **DIRECTOR:** You picked Meatball. |
| **CARTER:** {grumbles} | **CARTER:** {grumbles} |

### Answer B: Good evening sir, what is your name? (right)

| Original | Your version |
| --- | --- |
| **CARTER:** Agent Car… nucopia. Vanderschnoot. | **CARTER:** Agent Car… nucopia. Vanderschnoot. |
| **CARTER:** What, you never met one? | **CARTER:** What, you never met one? |

### Answer C: How are you tonight, sir? (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** My feet are killin’ me. Thanks for askin’. | **CARTER:** My feet are killin’ me. Thanks for askin’. |
| **CONCIERGE:** I asked for your name, sir. | **CONCIERGE:** I asked for your name, sir. |
| **CONCIERGE:** I am not a doctor. | **CONCIERGE:** I am not a doctor. |
| **CARTER:** (whispers) You just made me tell a stranger about my feet. | **CARTER:** (whispers) You just made me tell a stranger about my feet. |

### Answer D: How old are you, sir? (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** No, you tell me. How old do I look? | **CARTER:** No, you tell me. How old do I look? |
| [A long look.] | [A long look.] |
| **CONCIERGE:** Fifty-four. | **CONCIERGE:** Fifty-four. |
| **CONCIERGE:** And I asked for your name, sir. | **CONCIERGE:** And I asked for your name, sir. |
| **CARTER:** FIFTY-FOUR? | **CARTER:** FIFTY-FOUR? |
| **DIRECTOR:** Carter. | **DIRECTOR:** Carter. |
| **CARTER:** Yea nah he’s wylin’ | **CARTER:** Yea nah he’s wylin’ |
| **DIRECTOR:** Carter, the name. | **DIRECTOR:** Carter, the name. |

### Time runs out

| Original | Your version |
| --- | --- |
| [The concierge waits. Carter drums his fingers on the counter.] | [The concierge waits. Carter drums his fingers on the counter.] |
| **CARTER:** {through his teeth} Any time. | **CARTER:** {through his teeth} Any time. |
| **CONCIERGE:** Your name, sir. Surely you know it. | **CONCIERGE:** Your name, sir. Surely you know it. |
| **CARTER:** (whispers) You hear that? I’m standin’ here like I forgot my own NAME! | **CARTER:** (whispers) You hear that? I’m standin’ here like I forgot my own NAME! |
| **DIRECTOR:** Did you? | **DIRECTOR:** Did you? |
| **CARTER:** {mumbles} dumb ass | **CARTER:** {mumbles} dumb ass |

### After any of these

| Original | Your version |
| --- | --- |
| **CARTER:** Vanderschnoot. Cornucopia. | **CARTER:** Vanderschnoot. Cornucopia. |

### His last heart

| Original | Your version |
| --- | --- |
| **CONCIERGE:** I asked for your name, sir. | **CONCIERGE:** I asked for your name, sir. |
| **CONCIERGE:** A spy! | **CONCIERGE:** A spy! |
| [He pulls the Desert Eagle from behind his hip.] | [He pulls the Desert Eagle from behind his hip.] |
| **CARTER:** My NAME! He wanted my NAME, you fuckin’… | **CARTER:** My NAME! He wanted my NAME, you fuckin’… |
| [Bang. He lies on his back and looks at the ceiling.] | [Bang. He lies on his back and looks at the ceiling.] |
| **CONCIERGE:** Next, please. | **CONCIERGE:** Next, please. |

### Time runs out on his last heart

| Original | Your version |
| --- | --- |
| [The concierge waits. Carter drums his fingers on the counter. The concierge’s eyes narrow.] | [The concierge waits. Carter drums his fingers on the counter. The concierge’s eyes narrow.] |
| **CONCIERGE:** A guest should not have to think about his name. | **CONCIERGE:** A guest should not have to think about his name. |
| **CONCIERGE:** A spy! | **CONCIERGE:** A spy! |
| [Out comes the Desert Eagle.] | [Out comes the Desert Eagle.] |
| **CARTER:** Wait, wait! It’s… | **CARTER:** Wait, wait! It’s… |
| [Bang.] | [Bang.] |
| **CONCIERGE:** Next, please. | **CONCIERGE:** Next, please. |

## 5. From the concierge to the purple suit

### 5.1 The key card

| Original | Your version |
| --- | --- |
| **CONCIERGE:** You’re on the list. Top floor, Mr. Vanderschnoot. | **CONCIERGE:** You’re on the list. Top floor, Mr. Vanderschnoot. |
| **CONCIERGE:** Your elevator key. | **CONCIERGE:** Your elevator key. |

### 5.2 To the elevator

| Original | Your version |
| --- | --- |
| [He walks to the card reader.] | [He walks to the card reader.] |
| **CARTER:** (whispers) That wasn’t Spanish. | **CARTER:** (whispers) That wasn’t Spanish. |
| **DIRECTOR:** Every guest gets a different language tonight. They’re trying to catch spies. | **DIRECTOR:** Every guest gets a different language tonight. They’re trying to catch spies. |
| [Green light. The elevator opens.] | [Green light. The elevator opens.] |
| **CARTER:** (whispers) How’s that workin’ out? | **CARTER:** (whispers) How’s that workin’ out? |
| **DIRECTOR:** You’re in the elevator. | **DIRECTOR:** You’re in the elevator. |
| [He presses the top button. The doors close.] | [He presses the top button. The doors close.] |

### 5.3 Going up

| Original | Your version |
| --- | --- |
| [The city drops away behind the glass.] | [The city drops away behind the glass.] |
| **CARTER:** Why me for this mission, anyway? You got a whole building fulla guys in suits. | **CARTER:** Why me for this mission, anyway? You got a whole building fulla guys in suits. |
| **DIRECTOR:** They all look like agents. You look like you came to fix the elevator. | **DIRECTOR:** They all look like agents. You look like you came to fix the elevator. |
| [He looks up and listens to it.] | [He looks up and listens to it.] |
| **CARTER:** Somebody should. | **CARTER:** Somebody should. |
| **DIRECTOR:** From here on, you’ve never heard of me. | **DIRECTOR:** From here on, you’ve never heard of me. |
| **CARTER:** {grumbling} God, I wish. | **CARTER:** {grumbling} God, I wish. |

### 5.4 The man in the purple suit

| Original | Your version |
| --- | --- |
| [Ding. The great hall. A white-haired guest in a purple suit stands all by himself next to a heavy marble globe on wheels. He bows.] | [Ding. The great hall. A white-haired guest in a purple suit stands all by himself next to a heavy marble globe on wheels. He bows.] |
| **GUEST:** My good sir, I absolutely love your outfit. Pray tell, who are you wearing? | **GUEST:** My good sir, I absolutely love your outfit. Pray tell, who are you wearing? |
| **CARTER:** Who am I WEARIN’? Nobody. It’s a rental. | **CARTER:** Who am I WEARIN’? Nobody. It’s a rental. |
| **GUEST:** Interesting… | **GUEST:** Interesting… |
| **GUEST:** Anyways, I’ve recently returned from holiday in [city]. Charming little place to own a villa. | **GUEST:** Anyways, I’ve recently returned from holiday in [city]. Charming little place to own a villa. |
| **CARTER:** (whispers) The hell is that? | **CARTER:** (whispers) The hell is that? |

## 6. Question: Where is [city]?

### Whatever you answer

| Original | Your version |
| --- | --- |
| **CARTER:** [city], sure. [the country you said]. | **CARTER:** [city], sure. [the country you said]. |

### Answer A: The first wrong country (wrong)

| Original | Your version |
| --- | --- |
| **GUEST:** [first wrong country]! It is in [country]. | **GUEST:** [first wrong country]! It is in [country]. |
| **GUEST:** Hah! I mistook you for a man who could read a map. | **GUEST:** Hah! I mistook you for a man who could read a map. |
| [The guest turns his back on him, and Carter walks off.] | [The guest turns his back on him, and Carter walks off.] |
| **CARTER:** You idiot! Made me look like I don’t know geography! | **CARTER:** You idiot! Made me look like I don’t know geography! |
| **DIRECTOR:** Pretty sure you don’t, I learned you never finished 10th grade. | **DIRECTOR:** Pretty sure you don’t, I learned you never finished 10th grade. |
| **CARTER:** Shut your pie hole. | **CARTER:** Shut your pie hole. |

### Answer B: The second wrong country (wrong)

| Original | Your version |
| --- | --- |
| **GUEST:** [second wrong country]? It is in [country], my friend. | **GUEST:** [second wrong country]? It is in [country], my friend. |
| **GUEST:** Don’t worry. Somebody has to carry the luggage. | **GUEST:** Don’t worry. Somebody has to carry the luggage. |
| **CARTER:** {stutters} Yeah? Well, you… you’re a… your whole… shut up! | **CARTER:** {stutters} Yeah? Well, you… you’re a… your whole… shut up! |
| [He walks off.] | [He walks off.] |
| **CARTER:** That fucker. I want to hurt him. And you. | **CARTER:** That fucker. I want to hurt him. And you. |
| **DIRECTOR:** You need me. | **DIRECTOR:** You need me. |
| **CARTER:** Who really knows. | **CARTER:** Who really knows. |

### Answer C: The third wrong country (wrong)

| Original | Your version |
| --- | --- |
| **GUEST:** There, there. You did your best. | **GUEST:** There, there. You did your best. |
| **GUEST:** It is in [country]. Did you come here by bus? | **GUEST:** It is in [country]. Did you come here by bus? |
| [He leaves Carter standing there.] | [He leaves Carter standing there.] |
| **CARTER:** {quietly} Little out of touch, but nice guy. | **CARTER:** {quietly} Little out of touch, but nice guy. |
| **DIRECTOR:** You knew him for nine seconds. | **DIRECTOR:** You knew him for nine seconds. |
| **CARTER:** How much you think he’d pay me to blow him? | **CARTER:** How much you think he’d pay me to blow him? |

### Answer D: The right country (right)

| Original | Your version |
| --- | --- |
| **GUEST:** Educated and stylish! Allow me to show you my yacht. My wife prefers the other one. | **GUEST:** Educated and stylish! Allow me to show you my yacht. My wife prefers the other one. |
| **CARTER:** Uh, I, uh, get seasick. | **CARTER:** Uh, I, uh, get seasick. |
| [He walks away.] | [He walks away.] |
| **GUEST:** Wait, wait! I can pay! | **GUEST:** Wait, wait! I can pay! |
| [Carter stops.] | [Carter stops.] |
| **DIRECTOR:** Carter. | **DIRECTOR:** Carter. |
| **CARTER:** {grumbles} As if you pay me enough. Was he hitting on me? | **CARTER:** {grumbles} As if you pay me enough. Was he hitting on me? |

### Time runs out

| Original | Your version |
| --- | --- |
| **CARTER:** [city]! Sure. It’s right… over there. | **CARTER:** [city]! Sure. It’s right… over there. |
| [He turns round and points.] | [He turns round and points.] |
| **GUEST:** That is the elevator. A true half wit, I see. | **GUEST:** That is the elevator. A true half wit, I see. |
| **CARTER:** Where WERE you? | **CARTER:** Where WERE you? |
| **DIRECTOR:** I’m here. | **DIRECTOR:** I’m here. |
| **CARTER:** NOW you’re here. Whaddya, get off on me looking stupid or somethin’?? | **CARTER:** NOW you’re here. Whaddya, get off on me looking stupid or somethin’?? |

### His last heart

| Original | Your version |
| --- | --- |
| **GUEST:** Darling, show me. | **GUEST:** Darling, show me. |
| [He rolls the globe over. Carter spins it, and it rolls out of its stand, rolls right over him and pins him against the floor, with his nose on Europe.] | [He rolls the globe over. Carter spins it, and it rolls out of its stand, rolls right over him and pins him against the floor, with his nose on Europe.] |
| **CARTER:** Oh, THERE it is. | **CARTER:** Oh, THERE it is. |

### Time runs out on his last heart

| Original | Your version |
| --- | --- |
| **GUEST:** Perhaps this helps. | **GUEST:** Perhaps this helps. |
| [He gives the globe a push. Carter doesn’t look. He puts a finger to his ear.] | [He gives the globe a push. Carter doesn’t look. He puts a finger to his ear.] |
| **CARTER:** One second. I’m waitin’ on somebody. | **CARTER:** One second. I’m waitin’ on somebody. |
| [The globe jumps out of its stand.] | [The globe jumps out of its stand.] |
| [It rolls right over him.] | [It rolls right over him.] |

## 7. From the purple suit to the banana

### 7.1 Some art

| Original | Your version |
| --- | --- |
| [He walks down the hallway with the paintings.] | [He walks down the hallway with the paintings.] |
| **DIRECTOR:** Go look at some art, Carter, before somebody asks what you’re doing here. | **DIRECTOR:** Go look at some art, Carter, before somebody asks what you’re doing here. |
| **CARTER:** My kid nephew could do that. | **CARTER:** My kid nephew could do that. |
| [The next painting.] | [The next painting.] |
| **CARTER:** I think he did that one. | **CARTER:** I think he did that one. |

### 7.2 The banana

| Original | Your version |
| --- | --- |
| [Halfway down the hallway a banana is taped to a white canvas.] | [Halfway down the hallway a banana is taped to a white canvas.] |
| **CARTER:** Finally. I’m starvin’. | **CARTER:** Finally. I’m starvin’. |
| [Rip. Two quick peels. One bite. The guard rushes over.] | [Rip. Two quick peels. One bite. The guard rushes over.] |
| **GUARD:** Sir! That is a work of art! Do you have ANY idea what it’s worth? | **GUARD:** Sir! That is a work of art! Do you have ANY idea what it’s worth? |
| **CARTER:** {chewing} What’s he cryin’ about? How much is a banana? | **CARTER:** {chewing} What’s he cryin’ about? How much is a banana? |

## 8. Question: What did a banana taped to a wall sell for at auction in 2024?

### Answer A: Less than $1 (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Prolly less than a buck. Relax. | **CARTER:** Prolly less than a buck. Relax. |
| **GUARD:** Six point two MILLION! I had forty schoolchildren in here today, with sticky hands. THEY knew! | **GUARD:** Six point two MILLION! I had forty schoolchildren in here today, with sticky hands. THEY knew! |
| **CARTER:** So put up a SIGN! | **CARTER:** So put up a SIGN! |
| **GUARD:** There IS a sign! | **GUARD:** There IS a sign! |
| [There is a sign.] | [There is a sign.] |
| **CARTER:** Whatever. | **CARTER:** Whatever. |

### Answer B: $6.2 million (right)

| Original | Your version |
| --- | --- |
| **CARTER:** Six point two million. And I’m still hungry. | **CARTER:** Six point two million. And I’m still hungry. |
| **GUARD:** At last! Someone who understands art! Six million dollars, and you didn’t even hesitate! How bold! How brave! How was it?! | **GUARD:** At last! Someone who understands art! Six million dollars, and you didn’t even hesitate! How bold! How brave! How was it?! |
| **CARTER:** Mushy. Five outta eight. | **CARTER:** Mushy. Five outta eight. |
| **GUARD:** Fair. It was Thursday’s. | **GUARD:** Fair. It was Thursday’s. |

### Answer C: $120,000 (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Hundred and twenty grand. That’s a parkin’ spot. | **CARTER:** Hundred and twenty grand. That’s a parkin’ spot. |
| **GUARD:** Six point two MILLION. The TAPE makes more than you do. | **GUARD:** Six point two MILLION. The TAPE makes more than you do. |
| **CARTER:** What do I make? | **CARTER:** What do I make? |
| **DIRECTOR:** Less than the tape. | **DIRECTOR:** Less than the tape. |
| **CARTER:** We’re gonna have a talk, you and me. | **CARTER:** We’re gonna have a talk, you and me. |

### Answer D: $4.2 million (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Four point two million. | **CARTER:** Four point two million. |
| **GUARD:** SIX point two! | **GUARD:** SIX point two! |
| **CARTER:** Four and a half. | **CARTER:** Four and a half. |
| **GUARD:** This is not a flea market, you dullard. You are not a customer. You are a RACCOON. | **GUARD:** This is not a flea market, you dullard. You are not a customer. You are a RACCOON. |
| [He turns away.] | [He turns away.] |
| **CARTER:** You gotta walk away. They always call you back. | **CARTER:** You gotta walk away. They always call you back. |
| [Nobody calls.] | [Nobody calls.] |
| **CARTER:** He’s not callin’ me back. | **CARTER:** He’s not callin’ me back. |
| **DIRECTOR:** No. | **DIRECTOR:** No. |

### Time runs out

| Original | Your version |
| --- | --- |
| [Nobody says anything. He takes another bite.] | [Nobody says anything. He takes another bite.] |
| **GUARD:** STOP EATING! | **GUARD:** STOP EATING! |
| **CARTER:** {with his mouth full} I’m nervous! | **CARTER:** {with his mouth full} I’m nervous! |
| **GUARD:** {sighs} | **GUARD:** {sighs} |

### After any of these

| Original | Your version |
| --- | --- |
| [The guard takes a fresh banana from inside his own jacket and tapes it up. He has done this before.] | [The guard takes a fresh banana from inside his own jacket and tapes it up. He has done this before.] |

### His last heart

| Original | Your version |
| --- | --- |
| **GUARD:** Six point two MILLION. I was supposed to guard it with my LIFE. | **GUARD:** Six point two MILLION. I was supposed to guard it with my LIFE. |
| **CARTER:** Alright, alright. I’m goin’. | **CARTER:** Alright, alright. I’m goin’. |
| **GUARD:** That’s it! I’ve had it with you Americans! | **GUARD:** That’s it! I’ve had it with you Americans! |
| [He pulls out a katana and slices Carter’s head off. For a moment nothing happens.] | [He pulls out a katana and slices Carter’s head off. For a moment nothing happens.] |
| **CARTER:** Director. Tell my mother I put up a fight. | **CARTER:** Director. Tell my mother I put up a fight. |
| [Carter’s head falls to the floor, and everything goes black.] | [Carter’s head falls to the floor, and everything goes black.] |

### Time runs out on his last heart

| Original | Your version |
| --- | --- |
| [He takes bigger and bigger bites while he waits. Then he stops chewing.] | [He takes bigger and bigger bites while he waits. Then he stops chewing.] |
| **GUARD:** Do NOT swallow, sir. We can still restore it. | **GUARD:** Do NOT swallow, sir. We can still restore it. |
| **CARTER:** {choking} Oh… good. | **CARTER:** {choking} Oh… good. |
| [That does it. He goes over backwards.] | [That does it. He goes over backwards.] |

## 9. From the banana to the couple

### 9.1 Blend in

| Original | Your version |
| --- | --- |
| [He walks into the big room with the four doors.] | [He walks into the big room with the four doors.] |
| **DIRECTOR:** My informant hasn’t called, rat bastard is running late. Blend in until he does. | **DIRECTOR:** My informant hasn’t called, rat bastard is running late. Blend in until he does. |
| **CARTER:** On it. | **CARTER:** On it. |
| **DIRECTOR:** No fighting. No telling people you’re a spy. No eating anything off the walls. | **DIRECTOR:** No fighting. No telling people you’re a spy. No eating anything off the walls. |
| **CARTER:** That was ONE time. | **CARTER:** That was ONE time. |
| **DIRECTOR:** That was less than a minute ago. | **DIRECTOR:** That was less than a minute ago. |

### 9.2 The couple

| Original | Your version |
| --- | --- |
| [He stops next to a baron and a baroness. On the table beside them, over a bed of shrimp, stands the Titanic, carved out of ice.] | [He stops next to a baron and a baroness. On the table beside them, over a bed of shrimp, stands the Titanic, carved out of ice.] |
| **CARTER:** Is that the Titanic? Made outta ICE? | **CARTER:** Is that the Titanic? Made outta ICE? |
| **BARON:** We thought it was only fair. | **BARON:** We thought it was only fair. |
| **BARONESS:** This necklace was on the real one. We went back for it. | **BARONESS:** This necklace was on the real one. We went back for it. |
| **BARON:** Grandfather, we left. | **BARON:** Grandfather, we left. |
| **BARONESS:** What year was it again, dear? | **BARONESS:** What year was it again, dear? |
| **CARTER:** (whispers) I only seen the movie. Director. Go. | **CARTER:** (whispers) I only seen the movie. Director. Go. |

## 10. Question: In what year did the Titanic sink?

### Answer A: 1898 (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Eighteen ninety-eight. Easy. | **CARTER:** Eighteen ninety-eight. Easy. |
| **BARONESS:** Nineteen twelve, dear. He sank it before they built it. | **BARONESS:** Nineteen twelve, dear. He sank it before they built it. |
| **BARON:** Efficient. Is he with the catering? | **BARON:** Efficient. Is he with the catering? |
| **CARTER:** (whispers) They didn’t even have the BOAT yet! | **CARTER:** (whispers) They didn’t even have the BOAT yet! |
| **DIRECTOR:** It was a guess. | **DIRECTOR:** It was a guess. |
| **CARTER:** I got a whole agency behind me, and I’m gettin’ GUESSES? | **CARTER:** I got a whole agency behind me, and I’m gettin’ GUESSES? |

### Answer B: 1905 (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Nineteen oh five. | **CARTER:** Nineteen oh five. |
| **BARON:** Nineteen TWELVE. You just drowned grandfather seven years early. | **BARON:** Nineteen TWELVE. You just drowned grandfather seven years early. |
| **BARONESS:** Before your father was born. You don’t exist, darling. | **BARONESS:** Before your father was born. You don’t exist, darling. |
| **BARON:** I did feel a draft. | **BARON:** I did feel a draft. |
| **CARTER:** (whispers) You see this? I just erased a guy. With a NUMBER. | **CARTER:** (whispers) You see this? I just erased a guy. With a NUMBER. |
| **DIRECTOR:** He’s still talking. | **DIRECTOR:** He’s still talking. |
| **CARTER:** So was I, till I listened to you. | **CARTER:** So was I, till I listened to you. |

### Answer C: 1912 (right)

| Original | Your version |
| --- | --- |
| **CARTER:** Nineteen twelve. April. It was cold. | **CARTER:** Nineteen twelve. April. It was cold. |
| **BARONESS:** You knew grandfather? | **BARONESS:** You knew grandfather? |
| **BARON:** He would have had you thrown off the ship. | **BARON:** He would have had you thrown off the ship. |
| **CARTER:** Then I’d’ve made it. | **CARTER:** Then I’d’ve made it. |

### Answer D: 1915 (wrong)

| Original | Your version |
| --- | --- |
| **CARTER:** Nineteen fifteen. | **CARTER:** Nineteen fifteen. |
| **BARONESS:** That was the Lusitania, dear. The Titanic was nineteen twelve. | **BARONESS:** That was the Lusitania, dear. The Titanic was nineteen twelve. |
| **BARON:** Other grandfather. | **BARON:** Other grandfather. |
| **CARTER:** You lost TWO? | **CARTER:** You lost TWO? |
| **BARONESS:** We don’t do boats any more. | **BARONESS:** We don’t do boats any more. |
| **CARTER:** (whispers) You gave me the wrong BOAT! | **CARTER:** (whispers) You gave me the wrong BOAT! |
| **DIRECTOR:** It did sink. | **DIRECTOR:** It did sink. |
| **CARTER:** They ALL sink! That’s why I’m askin’! | **CARTER:** They ALL sink! That’s why I’m askin’! |

### Time runs out

| Original | Your version |
| --- | --- |
| **CARTER:** So, uh… big boat. | **CARTER:** So, uh… big boat. |
| **BARON:** That is not a year. | **BARON:** That is not a year. |
| **BARONESS:** Nineteen twelve, dear. It’s engraved on the necklace. | **BARONESS:** Nineteen twelve, dear. It’s engraved on the necklace. |
| [He looks. It is.] | [He looks. It is.] |
| **CARTER:** It’s on the NECKLACE! It was right in front of my face! | **CARTER:** It’s on the NECKLACE! It was right in front of my face! |
| **DIRECTOR:** I can’t read that from here. | **DIRECTOR:** I can’t read that from here. |
| **CARTER:** You can’t read? THAT’S what’s goin’ on? | **CARTER:** You can’t read? THAT’S what’s goin’ on? |

### His last heart

| Original | Your version |
| --- | --- |
| **BARON:** No. Have a shrimp. | **BARON:** No. Have a shrimp. |
| [He takes one from under the bow. Something creaks. The whole ship tips off the table and comes down on him, bow first.] | [He takes one from under the bow. Something creaks. The whole ship tips off the table and comes down on him, bow first.] |
| **BARONESS:** Nineteen twelve, dear. | **BARONESS:** Nineteen twelve, dear. |
| **BARON:** Twice, now. | **BARON:** Twice, now. |
| **CARTER:** A BOAT. In a MUSEUM. | **CARTER:** A BOAT. In a MUSEUM. |

### Time runs out on his last heart

| Original | Your version |
| --- | --- |
| [The ice ship drips. Carter waits with a finger to his ear.] | [The ice ship drips. Carter waits with a finger to his ear.] |
| **CARTER:** One second. He’s usually very quick. | **CARTER:** One second. He’s usually very quick. |
| **BARONESS:** Should we tell him about the ice, darling? | **BARONESS:** Should we tell him about the ice, darling? |
| **BARON:** Nobody told grandfather. | **BARON:** Nobody told grandfather. |
| [He steps back into the puddle, his feet go out from under him, and the ship comes down after him.] | [He steps back into the puddle, his feet go out from under him, and the ship comes down after him.] |

## 11. From the couple to the Dalí question

### 11.1 The chat, until you pick up the phone

| Original | Your version |
| --- | --- |
| **CARTER:** So what’d you two buy? | **CARTER:** So what’d you two buy? |
| **BARON:** The Rothko. It’s the quiet one. | **BARON:** The Rothko. It’s the quiet one. |
| **BARONESS:** It goes beautifully with the butler. | **BARONESS:** It goes beautifully with the butler. |
| **CARTER:** That’s it? One? | **CARTER:** That’s it? One? |
| **BARON:** And a Pollock. It is back in its vault in Geneva. | **BARON:** And a Pollock. It is back in its vault in Geneva. |
| **BARONESS:** Someone might LOOK at it. | **BARONESS:** Someone might LOOK at it. |
| **CARTER:** God forbid. | **CARTER:** God forbid. |

### 11.2 The rest is only heard if you let it ring

| Original | Your version |
| --- | --- |
| **CARTER:** I got a Yankees poster. | **CARTER:** I got a Yankees poster. |
| **BARONESS:** Framed? | **BARONESS:** Framed? |
| **CARTER:** Taped. | **CARTER:** Taped. |
| **BARON:** Taped? How daring. Nine million. | **BARON:** Taped? How daring. Nine million. |
| **BARONESS:** We lost a zero this year, you know. | **BARONESS:** We lost a zero this year, you know. |
| **CARTER:** You check the couch? | **CARTER:** You check the couch? |
| **BARON:** It was a dark time. We flew with people. | **BARON:** It was a dark time. We flew with people. |
| **BARONESS:** Our son is entirely self-made. We gave him one small country. | **BARONESS:** Our son is entirely self-made. We gave him one small country. |
| **CARTER:** And? | **CARTER:** And? |
| **BARON:** He made it smaller. | **BARON:** He made it smaller. |
| **CARTER:** Kids. | **CARTER:** Kids. |

### 11.3 The phone, and the doors

| Original | Your version |
| --- | --- |
| **DIRECTOR:** You’re late. | **DIRECTOR:** You’re late. |
| **INFORMANT:** I couldn’t find parking. It’s behind the Dalí. Big doors, you can’t miss them. Got to go. | **INFORMANT:** I couldn’t find parking. It’s behind the Dalí. Big doors, you can’t miss them. Got to go. |
| **DIRECTOR:** Carter, look at the doors. | **DIRECTOR:** Carter, look at the doors. |
| **CARTER:** I gotta go. Say hi to the money. | **CARTER:** I gotta go. Say hi to the money. |
| **BARON:** Charming fellow. Obviously a spy. | **BARON:** Charming fellow. Obviously a spy. |
| [He stops at a sculpture of balanced pebbles and stares at it.] | [He stops at a sculpture of balanced pebbles and stares at it.] |
| **DIRECTOR:** No, the doors. | **DIRECTOR:** No, the doors. |
| **DIRECTOR:** Carter. Doors. | **DIRECTOR:** Carter. Doors. |
| [There they are, with a guard in front of them.] | [There they are, with a guard in front of them.] |
| **CARTER:** This has gotta be it. Only door with a bouncer. | **CARTER:** This has gotta be it. Only door with a bouncer. |
| **DIRECTOR:** It’s the only door, Carter. | **DIRECTOR:** It’s the only door, Carter. |
| **CARTER:** How you doin’. I’m the restorer. I, uh… restore. | **CARTER:** How you doin’. I’m the restorer. I, uh… restore. |
| **GUARD:** Dubious. | **GUARD:** Dubious. |

### 11.4 The Dalí gallery

| Original | Your version |
| --- | --- |
| [The guard opens up. Melting watches, and a sculpture of a woman with drawers in her.] | [The guard opens up. Melting watches, and a sculpture of a woman with drawers in her.] |
| **CARTER:** What is that, a dresser? Who keeps their socks in a lady? | **CARTER:** What is that, a dresser? Who keeps their socks in a lady? |
| [The guard wipes the door handle.] | [The guard wipes the door handle.] |
| **CARTER:** Look at this guy. He’s dustin’ the door for fingerprints. They’re HIS fingerprints. | **CARTER:** Look at this guy. He’s dustin’ the door for fingerprints. They’re HIS fingerprints. |
| **DEALER:** A restorer, are you? Then tell me. What gave Dalí the idea for these melting watches? | **DEALER:** A restorer, are you? Then tell me. What gave Dalí the idea for these melting watches? |

## 12. Question: What gave Dalí the idea for melting watches?

### Answer A: A wet bedsheet (wrong)

| Original | Your version |
| --- | --- |
| **DEALER:** A bedsheet. Let us tuck you in. | **DEALER:** A bedsheet. Let us tuck you in. |
| [Two rolls of canvas wrap him up.] | [Two rolls of canvas wrap him up.] |
| **CARTER:** What am I, a CANNOLI? | **CARTER:** What am I, a CANNOLI? |
| [He hangs over the fireplace.] | [He hangs over the fireplace.] |
| **CARTER:** How much am I goin’ for? | **CARTER:** How much am I goin’ for? |
| [The nail gives way.] | [The nail gives way.] |
| **DEALER:** Too heavy. And it was Camembert. | **DEALER:** Too heavy. And it was Camembert. |
| **CARTER:** It’s the JACKET. It’s a heavy jacket. | **CARTER:** It’s the JACKET. It’s a heavy jacket. |
| **CARTER:** Cheese. It was CHEESE! | **CARTER:** Cheese. It was CHEESE! |

### Answer B: Camembert cheese (right)

| Original | Your version |
| --- | --- |
| **CARTER:** Camembert. Who doesn’t know that? And move your paintin’, it’s too close to the lamp. | **CARTER:** Camembert. Who doesn’t know that? And move your paintin’, it’s too close to the lamp. |

### Answer C: A trouser press (wrong)

| Original | Your version |
| --- | --- |
| **DEALER:** A press. Mind your sleeves. | **DEALER:** A press. Mind your sleeves. |
| **CARTER:** What’s this thing do? | **CARTER:** What’s this thing do? |
| [It does it.] | [It does it.] |
| **CARTER:** I NEED those! | **CARTER:** I NEED those! |
| [He comes out as strips of paper.] | [He comes out as strips of paper.] |
| **DEALER:** Paper tears, sir. Camembert runs. | **DEALER:** Paper tears, sir. Camembert runs. |
| **CARTER:** So does my cousin. Mostly from cops. | **CARTER:** So does my cousin. Mostly from cops. |

### Answer D: A long nap (wrong)

| Original | Your version |
| --- | --- |
| **DEALER:** A nap. That nearly put me to sleep. Permit me to return the favour. | **DEALER:** A nap. That nearly put me to sleep. Permit me to return the favour. |
| [Somebody pulls a plastic bag over his head.] | [Somebody pulls a plastic bag over his head.] |
| **CARTER:** PLASTIC? New York BANNED these! | **CARTER:** PLASTIC? New York BANNED these! |
| [Everything goes dark.] | [Everything goes dark.] |
| **CARTER:** Five more minutes. | **CARTER:** Five more minutes. |
| **DEALER:** Camembert. The last one never woke up. | **DEALER:** Camembert. The last one never woke up. |
| **CARTER:** First day on the job, and I’m NAPPIN’. | **CARTER:** First day on the job, and I’m NAPPIN’. |

### Time runs out

| Original | Your version |
| --- | --- |
| **CARTER:** What gave him the idea. That’s, uh… that’s a good one. | **CARTER:** What gave him the idea. That’s, uh… that’s a good one. |
| **DEALER:** It was Camembert. A restorer would know. | **DEALER:** It was Camembert. A restorer would know. |
| **CARTER:** There’s clocks all over that wall, and you’re LATE! | **CARTER:** There’s clocks all over that wall, and you’re LATE! |

### His last heart

| Original | Your version |
| --- | --- |
| [A: he stays on the wall. C: he stays in strips. D: “Five more minutes.”] | [A: he stays on the wall. C: he stays in strips. D: “Five more minutes.”] |

### Time runs out on his last heart

| Original | Your version |
| --- | --- |
| **DEALER:** Quiet. I like that in a restorer. Let us keep it that way. | **DEALER:** Quiet. I like that in a restorer. Let us keep it that way. |
| [The plastic bag.] | [The plastic bag.] |
| **CARTER:** Why’s this bag smell like CHEESE? | **CARTER:** Why’s this bag smell like CHEESE? |
| **DEALER:** Ah. There it is. | **DEALER:** Ah. There it is. |
| [He keels over.] | [He keels over.] |

## 13. From the Dalí question to lot XLIV

### 13.1 To the sale

| Original | Your version |
| --- | --- |
| [A red curtain opens behind the dealer.] | [A red curtain opens behind the dealer.] |
| **DEALER:** You’re hired. | **DEALER:** You’re hired. |
| **CARTER:** I get dental with that? | **CARTER:** I get dental with that? |
| **DEALER:** Naturally. | **DEALER:** Naturally. |
| [A secret sale room, full of rich people.] | [A secret sale room, full of rich people.] |
| **CARTER:** How you doin’. How you doin’. Nice tux. How you doin’. | **CARTER:** How you doin’. How you doin’. Nice tux. How you doin’. |

### 13.2 The handbag

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Lot twelve. A handbag. The only one ever made. | **AUCTIONEER:** Lot twelve. A handbag. The only one ever made. |
| **CARTER:** Nice bag. I seen ten of ’em on Canal Street. | **CARTER:** Nice bag. I seen ten of ’em on Canal Street. |
| **DIRECTOR:** It’s not what we’re here for. | **DIRECTOR:** It’s not what we’re here for. |
| [The baroness’s Great Dane steals it.] | [The baroness’s Great Dane steals it.] |
| **BARONESS:** Dividend! Down! | **BARONESS:** Dividend! Down! |
| **BARONESS:** Dividend! Drop it! | **BARONESS:** Dividend! Drop it! |
| **BARONESS:** Dividend! | **BARONESS:** Dividend! |
| **AUCTIONEER:** Sold. To the dog. | **AUCTIONEER:** Sold. To the dog. |

### 13.3 The last four lots

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** And now, the last four lots. | **AUCTIONEER:** And now, the last four lots. |
| **AUCTIONEER:** A piano. | **AUCTIONEER:** A piano. |
| **AUCTIONEER:** A clock. | **AUCTIONEER:** A clock. |
| **AUCTIONEER:** A crocodile, stuffed. | **AUCTIONEER:** A crocodile, stuffed. |
| **AUCTIONEER:** And a tanning bed. Offered by the Curator. | **AUCTIONEER:** And a tanning bed. Offered by the Curator. |
| **CARTER:** That thing work? | **CARTER:** That thing work? |
| **AUCTIONEER:** The house did not ask. | **AUCTIONEER:** The house did not ask. |
| **AUCTIONEER:** One of these is lot thir… We do not say the number here. It’s bad luck. | **AUCTIONEER:** One of these is lot thir… We do not say the number here. It’s bad luck. |
| **AUCTIONEER:** Ten million. Fifteen. | **AUCTIONEER:** Ten million. Fifteen. |
| **BUYER:** Thirty million. | **BUYER:** Thirty million. |
| **CARTER:** (whispers) Which one’s ours? | **CARTER:** (whispers) Which one’s ours? |
| **DIRECTOR:** Pay grade, Carter. | **DIRECTOR:** Pay grade, Carter. |
| [A page from the catalogue lands on your desk.] | [A page from the catalogue lands on your desk.] |
| **AUCTIONEER:** Write the lot number on your paddle. Bids close at the bell. | **AUCTIONEER:** Write the lot number on your paddle. Bids close at the bell. |
| **DIRECTOR:** Carter. This is the one that counts. | **DIRECTOR:** Carter. This is the one that counts. |
| **CARTER:** Yeah, no pressure. Which lot am I biddin’ on? | **CARTER:** Yeah, no pressure. Which lot am I biddin’ on? |

## 14. Question: Which lot is XLIV?

### Answer A: Lot 46 (wrong)

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Do come up. | **AUCTIONEER:** Do come up. |
| **CARTER:** What, I won? | **CARTER:** What, I won? |
| **AUCTIONEER:** Delivery included. | **AUCTIONEER:** Delivery included. |
| [He looks up. The piano hangs right over him.] | [He looks up. The piano hangs right over him.] |
| **CARTER:** I’m on the fifth floor. There’s no elevator. | **CARTER:** I’m on the fifth floor. There’s no elevator. |
| [There doesn’t need to be.] | [There doesn’t need to be.] |

### Answer B: Lot 54 (wrong)

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Think quick. | **AUCTIONEER:** Think quick. |
| [He throws him the clock. It is ticking.] | [He throws him the clock. It is ticking.] |
| **CARTER:** A clock? I got a PHONE. | **CARTER:** A clock? I got a PHONE. |
| **CARTER:** Oh Fuuuuuuu | **CARTER:** Oh Fuuuuuuu |
| [Boom. He lies on his back and looks at the chandelier.] | [Boom. He lies on his back and looks at the chandelier.] |
| **CARTER:** Anybody got the time? | **CARTER:** Anybody got the time? |

### Answer C: Lot 64 (wrong)

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** He’s usually asleep. | **AUCTIONEER:** He’s usually asleep. |
| [The crocodile looks at him.] | [The crocodile looks at him.] |
| **CARTER:** Hey. Another nice bag. | **CARTER:** Hey. Another nice bag. |
| [It jumps.] | [It jumps.] |
| **CARTER:** Okay. Not a bag. | **CARTER:** Okay. Not a bag. |

### Answer D: Lot 44 (right)

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Sold! To the gentleman in black. | **AUCTIONEER:** Sold! To the gentleman in black. |
| **CARTER:** HA! I never win nothin’! | **CARTER:** HA! I never win nothin’! |
| [The other bidder pushes the bed right out of the room.] | [The other bidder pushes the bed right out of the room.] |
| **CARTER:** Hey! HEY! I PAID for that! | **CARTER:** Hey! HEY! I PAID for that! |

### Time runs out

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Going, going… gone. | **AUCTIONEER:** Going, going… gone. |
| [A hand with a big ring lands on his shoulder.] | [A hand with a big ring lands on his shoulder.] |
| **CARTER:** Nice ring. What’d that run you? | **CARTER:** Nice ring. What’d that run you? |

## 15. From lot XLIV to the Moon

### 15.1 The chase

| Original | Your version |
| --- | --- |
| [The bed rolls off down the hallway.] | [The bed rolls off down the hallway.] |
| **DIRECTOR:** He’s running, Carter. That’s your cue. | **DIRECTOR:** He’s running, Carter. That’s your cue. |
| **CARTER:** I just ATE! | **CARTER:** I just ATE! |
| [He runs after it.] | [He runs after it.] |
| **GUARD:** No running in the museum! | **GUARD:** No running in the museum! |
| **CARTER:** Tell HIM! | **CARTER:** Tell HIM! |

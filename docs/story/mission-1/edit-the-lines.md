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
| **[square]**, saying what someone does | An action, which gets built into the scene. You can add your own. | [takes a banana out of her purse and tapes it to the wall] |
| **{curly}** | Timing, or a small sound such as a laugh. It is never spoken and never in the subtitles. | {laughs}, {sighs}, {scoffs}, {continues on to next line} |
| **(whispers)** | Carter whispers to the Director through her microphone. She always looks down and away while she does. | (whispers) Okay, we’re in. |
| **(normal)** | From here on she talks out loud again. | (whispers) Haha no way. (normal) A hundred and twenty thousand? |
| **(right)** and **(wrong)**, in the headings | Which answer is correct. | Answer B: $6.2 million (right) |

**In the New York version,** from the drive to the concierge’s question, Carter is a man with a temper, because Cashus rewrote that part on 29 December 2026. From the key card on the lines are still the old ones. The new ones are in [Carter from the Bronx](carter-script.md), and are being built.

**Nearly every wrong answer has two endings** since 29 December 2026, because Carter has three hearts: [the rules](../../decisions.md#three-hearts-in-lot-13). "With a heart to spare" is what happens while she has one left: she gets away with it, and the story goes on. "Her last heart" is how she dies. What stands above the two is said in both.

## For the Claude who helps with this

1. **Before the first edit,** look at the open pull requests, because others edit this file too. If one changes the same line, tell your person and ask which to keep. Then compare the left column with `scenarios/lot-13/scenario.json` on the latest `main`. If a line has changed since, update both columns, except where someone has already edited the right one.
2. **Write what your person says into the right column only.** To take a line out, empty its right side. For a new line, add a row with an empty left side.
3. **When they are done,** the rows where the two sides differ are the changes. Put them into `scenario.json`, `scenarios/lot-13/script.md` and [the whole script](script.md). They are for Lot 13 only.
4. **Build the actions, don't write them out.** Use the moves in [`moves/`](../../../moves/README.md). For a whisper, one `look` turns Carter's view about 35 degrees to the side and down, to an empty spot about 1.2 m up. It stays there while she whispers and turns back when she talks out loud. The scene "the admirer" shows how. One line is in `scenario.json` twice, "Go look at some art, Carter, …", in "charmed" and in "on to the doors", because the Director says it while Carter walks away from the guest. One more is there twice, once for each ending: "Five more minutes." in "sleeping cloth" and "the last one". Change both. Add no sound for a {laugh} or a {sigh} unless someone supplies a recording.
5. **Show your person the scenes before anything is merged.** In the same pull request, copy the right column to the left, so that the next edit starts from what the game says.

## 1. The drive

| Original | Your version |
| --- | --- |
| **CARTER:** [a small car overtakes on the wrong side and cuts in; honks twice] Blinker! It’s the stick next to the wheel! | **CARTER:** [a small car overtakes on the wrong side and cuts in; honks twice] Blinker! It’s the stick next to the wheel! |
| **CARTER:** Okay, talk to me. What am I pickin’ up? | **CARTER:** Okay, talk to me. What am I pickin’ up? |
| **DIRECTOR:** Lot 13. The Curator’s selling it. If you meet her, we’re in trouble. | **DIRECTOR:** Lot 13. The Curator’s selling it. If you meet her, we’re in trouble. |
| **CARTER:** What is it? | **CARTER:** What is it? |
| **DIRECTOR:** Above your pay grade. | **DIRECTOR:** Above your pay grade. |
| **CARTER:** What’s my pay grade? [rubs two fingers together] | **CARTER:** What’s my pay grade? [rubs two fingers together] |
| **DIRECTOR:** Exactly. Upstairs, you’re a guest. Out back, a restorer. They quiz people to catch spies. | **DIRECTOR:** Exactly. Upstairs, you’re a guest. Out back, a restorer. They quiz people to catch spies. |
| **CARTER:** Like school? They threw me outta school. | **CARTER:** Like school? They threw me outta school. |
| **DIRECTOR:** That’s why I’m in your ear. | **DIRECTOR:** That’s why I’m in your ear. |
| **DIRECTOR:** Your name tonight is Cornucopia Vanderschnoot. | **DIRECTOR:** Your name tonight is Cornucopia Vanderschnoot. |
| **DIRECTOR:** It’s on the guest list. | **DIRECTOR:** It’s on the guest list. |
| **CARTER:** The hell is that? | **CARTER:** The hell is that? |

**Question:** What is a cornucopia?

### Answer B: A crown of fruit and flowers (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a crown of fruit and flowers. | **DIRECTOR:** It’s a crown of fruit and flowers. |
| **CARTER:** A crown, huh. | **CARTER:** A crown, huh. |
| **CARTER:** Hold on. My aunt Rosalie had one on the table every Thanksgiving. | **CARTER:** Hold on. My aunt Rosalie had one on the table every Thanksgiving. |
| **CARTER:** That was a HORN. With the fruit comin’ out. | **CARTER:** That was a HORN. With the fruit comin’ out. |
| **CARTER:** Dumbass. How am I supposed to trust you? | **CARTER:** Dumbass. How am I supposed to trust you? |

### Answer C: A crown of wheat and poppies (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a crown of wheat and poppies. | **DIRECTOR:** It’s a crown of wheat and poppies. |
| **CARTER:** Wheat and poppies. That’s a bagel, jackass. | **CARTER:** Wheat and poppies. That’s a bagel, jackass. |
| **DIRECTOR:** [paper rustles] Wait. It’s a horn, full of fruit and flowers. I had the wrong page. | **DIRECTOR:** [paper rustles] Wait. It’s a horn, full of fruit and flowers. I had the wrong page. |
| **CARTER:** The wrong PAGE? I’m a dead man. | **CARTER:** The wrong PAGE? I’m a dead man. |

### Answer D: A horn full of wine and spices (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a horn full of wine and spices. | **DIRECTOR:** It’s a horn full of wine and spices. |
| **CARTER:** Wine? We made those in second grade. | **CARTER:** Wine? We made those in second grade. |
| **CARTER:** Sister Margaret said fruit and flowers. | **CARTER:** Sister Margaret said fruit and flowers. |
| **DIRECTOR:** That was a long time ago. | **DIRECTOR:** That was a long time ago. |
| **CARTER:** Either the nun lied to me, or you did. | **CARTER:** Either the nun lied to me, or you did. |

### Time runs out

| Original | Your version |
| --- | --- |
| **CARTER:** Hello? [nobody says anything] | **CARTER:** Hello? [nobody says anything] |
| **CARTER:** I ask one question, the whole CIA goes to lunch. | **CARTER:** I ask one question, the whole CIA goes to lunch. |

### Answer A: A horn full of fruit and flowers (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a horn full of fruit and flowers. | **DIRECTOR:** It’s a horn full of fruit and flowers. |
| **CARTER:** Like on my aunt Rosalie’s table at Thanksgiving. | **CARTER:** Like on my aunt Rosalie’s table at Thanksgiving. |
| **DIRECTOR:** Exactly like that. | **DIRECTOR:** Exactly like that. |
| **CARTER:** Weird. | **CARTER:** Weird. |

### After any wrong answer, and after none

| Original | Your version |
| --- | --- |
| **CARTER:** You’re takin’ years off my life, you know that? | **CARTER:** You’re takin’ years off my life, you know that? |

### The valet, after any answer

| Original | Your version |
| --- | --- |
| **CARTER:** [pulls in at the curb] Look at this. A spot. Right in front. | **CARTER:** [pulls in at the curb] Look at this. A spot. Right in front. |
| **CARTER:** Back home I’d be circlin’ till Thursday. | **CARTER:** Back home I’d be circlin’ till Thursday. |
| **CARTER:** What’s my limit? | **CARTER:** What’s my limit? |
| **DIRECTOR:** Whatever it takes. It isn’t your money. | **DIRECTOR:** Whatever it takes. It isn’t your money. |
| **CARTER:** Now we’re talkin’. [drops the keys into the valet’s hand] | **CARTER:** Now we’re talkin’. [drops the keys into the valet’s hand] |
| **CARTER:** [one finger up] One scratch, I’m comin’ to find you. | **CARTER:** [one finger up] One scratch, I’m comin’ to find you. |

## 2. The lobby

| Original | Your version |
| --- | --- |
| **CARTER:** [looks up at the glass globes] Nice place. | **CARTER:** [looks up at the glass globes] Nice place. |
| **DIRECTOR:** Try to look bored by it. | **DIRECTOR:** Try to look bored by it. |
| **CARTER:** I’m from New York. That’s just my face. | **CARTER:** I’m from New York. That’s just my face. |
| **DIRECTOR:** They’ve heard a spy’s coming. | **DIRECTOR:** They’ve heard a spy’s coming. |
| **CARTER:** (whispers) It’s the guy with the mustache. | **CARTER:** (whispers) It’s the guy with the mustache. |
| **DIRECTOR:** It’s you, Carter. | **DIRECTOR:** It’s you, Carter. |

## 3. The concierge

| Original | Your version |
| --- | --- |
| **CONCIERGE:** [greeting in a random language] | **CONCIERGE:** [greeting in a random language] |
| **CARTER:** (whispers) Was that Spanish? What he say to me? | **CARTER:** (whispers) Was that Spanish? What he say to me? |

**Question:** What does “[greeting in a random language]” mean?

### Answer A: Hello, sir. What is the secret password? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked for the secret password. | **DIRECTOR:** He asked for the secret password. |
| **CARTER:** …Meatball? | **CARTER:** …Meatball? |
| **CONCIERGE:** [types it into the guest list] Mr. Meatball… | **CONCIERGE:** [types it into the guest list] Mr. Meatball… |
| **CONCIERGE:** I have no Mr. Meatball. | **CONCIERGE:** I have no Mr. Meatball. |

**With a heart to spare:** nobody shoots.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** I asked for your NAME, sir. | **CONCIERGE:** I asked for your NAME, sir. |
| **CONCIERGE:** Most of our guests know that one. | **CONCIERGE:** Most of our guests know that one. |
| **CARTER:** (whispers) Password, you said! I just told the man my name’s Meatball! | **CARTER:** (whispers) Password, you said! I just told the man my name’s Meatball! |
| **DIRECTOR:** You picked Meatball. | **DIRECTOR:** You picked Meatball. |
| **CARTER:** {grumbles} | **CARTER:** {grumbles} |

### Answer C: How are you tonight, sir? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked how you are tonight. | **DIRECTOR:** He asked how you are tonight. |
| **CARTER:** My feet are killin’ me. Thanks for askin’. | **CARTER:** My feet are killin’ me. Thanks for askin’. |

**With a heart to spare:** nobody shoots.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** I asked for your name, sir. | **CONCIERGE:** I asked for your name, sir. |
| **CONCIERGE:** I am not a doctor. | **CONCIERGE:** I am not a doctor. |
| **CARTER:** (whispers) You just made me tell a stranger about my feet. | **CARTER:** (whispers) You just made me tell a stranger about my feet. |

### Answer D: How old are you, sir? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked how old you are. | **DIRECTOR:** He asked how old you are. |
| **CARTER:** No, you tell me. How old do I look? | **CARTER:** No, you tell me. How old do I look? |

**With a heart to spare:** nobody shoots.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** [takes a good look] Fifty-four. | **CONCIERGE:** [takes a good look] Fifty-four. |
| **CONCIERGE:** And I asked for your name, sir. | **CONCIERGE:** And I asked for your name, sir. |
| **CARTER:** FIFTY-FOUR? | **CARTER:** FIFTY-FOUR? |
| **DIRECTOR:** Carter. | **DIRECTOR:** Carter. |
| **CARTER:** Yea nah he’s wylin’ | **CARTER:** Yea nah he’s wylin’ |
| **DIRECTOR:** Carter, the name. | **DIRECTOR:** Carter, the name. |
| **CARTER:** You hear somethin’? I don’t hear nothin’. | **CARTER:** You hear somethin’? I don’t hear nothin’. |

### Time runs out

| Original | Your version |
| --- | --- |
| **CARTER:** [drums on the counter] (through his teeth) Any time. | **CARTER:** [drums on the counter] (through his teeth) Any time. |

**With a heart to spare:** nobody shoots.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** Your name, sir. | **CONCIERGE:** Your name, sir. |
| **CONCIERGE:** It is usually the easy one. | **CONCIERGE:** It is usually the easy one. |
| **CARTER:** (whispers) You hear that? I’m standin’ here like I forgot my own NAME! | **CARTER:** (whispers) You hear that? I’m standin’ here like I forgot my own NAME! |
| **DIRECTOR:** Did you? | **DIRECTOR:** Did you? |
| **CARTER:** (mumbles) dumb ass | **CARTER:** (mumbles) dumb ass |

**The last heart:** he shoots.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** A guest does not have to think about his name. | **CONCIERGE:** A guest does not have to think about his name. |
| **CONCIERGE:** [looks at the computer, at Carter, at the computer] A spy! [draws his pistol] | **CONCIERGE:** [looks at the computer, at Carter, at the computer] A spy! [draws his pistol] |
| **CARTER:** Wait, wait, I know this one! It’s… | **CARTER:** Wait, wait, I know this one! It’s… |
| **CONCIERGE:** [fires] Next, please. | **CONCIERGE:** [fires] Next, please. |

### After any of the four, with a heart to spare

| Original | Your version |
| --- | --- |
| **CARTER:** Vanderschnoot. Cornucopia. | **CARTER:** Vanderschnoot. Cornucopia. |

### After any wrong answer, on the last heart: he shoots

| Original | Your version |
| --- | --- |
| **CONCIERGE:** I asked for your name, sir. | **CONCIERGE:** I asked for your name, sir. |
| **CONCIERGE:** [looks at the computer, at Carter, at the computer] A spy! [draws his pistol] | **CONCIERGE:** [looks at the computer, at Carter, at the computer] A spy! [draws his pistol] |
| **CARTER:** My NAME! He wanted my NAME, you fuckin’… | **CARTER:** My NAME! He wanted my NAME, you fuckin’… |
| **CONCIERGE:** [fires] Next, please. | **CONCIERGE:** [fires] Next, please. |

### Answer B: Good evening sir, what is your name? (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked what your name was. | **DIRECTOR:** He asked what your name was. |
| **CARTER:** Agent Car… nucopia. Vanderschnoot. | **CARTER:** Agent Car… nucopia. Vanderschnoot. |
| **CARTER:** What, you never met one? | **CARTER:** What, you never met one? |

## 4. The key card

| Original | Your version |
| --- | --- |
| **CONCIERGE:** Your key for the elevator. If you see anyone suspicious, do let us know. | **CONCIERGE:** Your key for the elevator. If you see anyone suspicious, do let us know. |
| **CARTER:** Ooh, it matches my gloves! Thanks. Love the jacket. | **CARTER:** Ooh, it matches my gloves! Thanks. Love the jacket. |
| **CARTER:** (whispers) Okay, we’re in. | **CARTER:** (whispers) Okay, we’re in. |
| **CARTER:** (whispers) Why was he talking like that? | **CARTER:** (whispers) Why was he talking like that? |
| **DIRECTOR:** Every guest gets a different language tonight. They’re trying to catch spies. | **DIRECTOR:** Every guest gets a different language tonight. They’re trying to catch spies. |
| **CARTER:** (whispers) Does that really work? {then she holds the key card to the reader, and the doors open} | **CARTER:** (whispers) Does that really work? {then she holds the key card to the reader, and the doors open} |
| **DIRECTOR:** Apparently not. | **DIRECTOR:** Apparently not. |

## 5. The elevator ride

| Original | Your version |
| --- | --- |
| **CARTER:** Okay, quick question. Who is Cornucopia Vanderschnoot? | **CARTER:** Okay, quick question. Who is Cornucopia Vanderschnoot? |
| **DIRECTOR:** Old money. She never asks what anything costs. | **DIRECTOR:** Old money. She never asks what anything costs. |
| **CARTER:** And when I’m not her? | **CARTER:** And when I’m not her? |
| **DIRECTOR:** Agent Carter, CIA. You almost told reception. | **DIRECTOR:** Agent Carter, CIA. You almost told reception. |
| **CARTER:** Ooh, pretty. | **CARTER:** Ooh, pretty. |
| **DIRECTOR:** Focus. There’s an auction up there that doesn’t officially exist. You’re buying Lot 13 before somebody worse does. | **DIRECTOR:** Focus. There’s an auction up there that doesn’t officially exist. You’re buying Lot 13 before somebody worse does. |
| **CARTER:** Is it shoes? | **CARTER:** Is it shoes? |
| **DIRECTOR:** It’s not shoes. | **DIRECTOR:** It’s not shoes. |
| **CARTER:** Why’d you pick me, anyway? You have, like, a whole building of agents. | **CARTER:** Why’d you pick me, anyway? You have, like, a whole building of agents. |
| **DIRECTOR:** They all look like agents. You look lost. | **DIRECTOR:** They all look like agents. You look lost. |
| **CARTER:** Aw. Thank you. | **CARTER:** Aw. Thank you. |
| **DIRECTOR:** I see and hear everything you do. If you don’t know something, ask me. | **DIRECTOR:** I see and hear everything you do. If you don’t know something, ask me. |
| **CARTER:** And if you don’t know? | **CARTER:** And if you don’t know? |
| **DIRECTOR:** Then I guess, and we find out. | **DIRECTOR:** Then I guess, and we find out. |
| **CARTER:** We? | **CARTER:** We? |
| **DIRECTOR:** You. | **DIRECTOR:** You. |
| **DIRECTOR:** Top floor. From here on, you’ve never heard of me. | **DIRECTOR:** Top floor. From here on, you’ve never heard of me. |
| **CARTER:** Never heard of who? | **CARTER:** Never heard of who? |
| **DIRECTOR:** Perfect. | **DIRECTOR:** Perfect. |

## 6. The guest in the hall

| Original | Your version |
| --- | --- |
| **GUEST:** Madam, you look absolutely ravishing tonight. | **GUEST:** Madam, you look absolutely ravishing tonight. |
| **CARTER:** Me? Wow! And I’m not even wearing that much makeup. | **CARTER:** Me? Wow! And I’m not even wearing that much makeup. |
| **GUEST:** Interesting… | **GUEST:** Interesting… |
| **GUEST:** Anyways, I’ve recently returned from holiday in [city]. Charming little place to own a villa. | **GUEST:** Anyways, I’ve recently returned from holiday in [city]. Charming little place to own a villa. |
| **CARTER:** (whispers) I have no idea where that is. | **CARTER:** (whispers) I have no idea where that is. |

**Question:** Where is [city]?

### Any wrong answer

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s in [country]. | **DIRECTOR:** It’s in [country]. |
| **CARTER:** Oh my God, I love that city! In [country], right? | **CARTER:** Oh my God, I love that city! In [country], right? |
| **GUEST:** {sighs} I mistook you for a woman who could read a map. | **GUEST:** {sighs} I mistook you for a woman who could read a map. |

**With a heart to spare:**

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Weird. Anyways… {continues on to next line} | **DIRECTOR:** Weird. Anyways… {continues on to next line} |

**Her last heart:** he doesn’t say that, but has her show him the country on a big marble globe, which falls on her.

| Original | Your version |
| --- | --- |
| **GUEST:** Darling, show me. [rolls a big globe up to her, she spins it, and it falls on her] | **GUEST:** Darling, show me. [rolls a big globe up to her, she spins it, and it falls on her] |
| **ELEVATOR:** Going down. | **ELEVATOR:** Going down. |

### The right answer

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s in [country]. | **DIRECTOR:** It’s in [country]. |
| **CARTER:** Oh my God, I love that city! In [country], right? | **CARTER:** Oh my God, I love that city! In [country], right? |
| **GUEST:** Educated and dashing! Allow me to show you my yacht. My wife prefers the other one. | **GUEST:** Educated and dashing! Allow me to show you my yacht. My wife prefers the other one. |
| **CARTER:** Ew. | **CARTER:** Ew. |
| **GUEST:** Wait, wait! I can pay! | **GUEST:** Wait, wait! I can pay! |
| **DIRECTOR:** {scoffs} Men. | **DIRECTOR:** {scoffs} Men. |

## 7. The banana

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Go look at some art, Carter, before somebody asks what you’re doing here. | **DIRECTOR:** Go look at some art, Carter, before somebody asks what you’re doing here. |
| **CARTER:** Mm. Very… framed. | **CARTER:** Mm. Very… framed. |
| **CARTER:** {laughs} Who left a snack here? | **CARTER:** {laughs} Who left a snack here? |
| **GUARD:** Madam! That is a work of art! Do you have ANY idea what it’s worth? | **GUARD:** Madam! That is a work of art! Do you have ANY idea what it’s worth? |
| **CARTER:** (whispers) Oops, how much was that banana? | **CARTER:** (whispers) Oops, how much was that banana? |

**Question:** What did a banana taped to a wall sell for at auction in 2024?

### Answer A: Less than $1 (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Less than a dollar. | **DIRECTOR:** Less than a dollar. |
| **CARTER:** Less than a dollar? It’s just a banana. | **CARTER:** Less than a dollar? It’s just a banana. |

### Answer C: $120,000 (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** A hundred and twenty thousand dollars. | **DIRECTOR:** A hundred and twenty thousand dollars. |
| **CARTER:** (whispers) Haha no way. (normal) A hundred and twenty thousand? | **CARTER:** (whispers) Haha no way. (normal) A hundred and twenty thousand? |

### Answer D: $4.2 million (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Four point two million dollars. | **DIRECTOR:** Four point two million dollars. |
| **CARTER:** (whispers) What the fuck. (normal) Four point two million? | **CARTER:** (whispers) What the fuck. (normal) Four point two million? |

### After any wrong answer

| Original | Your version |
| --- | --- |
| **GUARD:** Six point two MILLION. I was supposed to guard it with my fucking LIFE. | **GUARD:** Six point two MILLION. I was supposed to guard it with my fucking LIFE. |
| **CARTER:** Oh my God. | **CARTER:** Oh my God. |
| **CARTER:** [takes a banana out of her purse and tapes it to the wall] There’s no way anyone would notice. | **CARTER:** [takes a banana out of her purse and tapes it to the wall] There’s no way anyone would notice. |
| **GUARD:** [puts his face in his hands] I’ll be dragged through the streets by bulls after they kill my family. | **GUARD:** [puts his face in his hands] I’ll be dragged through the streets by bulls after they kill my family. |

**With a heart to spare:**

| Original | Your version |
| --- | --- |
| **CARTER:** The old one was mushy anyways. [slips on the peel of the first banana] | **CARTER:** The old one was mushy anyways. [slips on the peel of the first banana] |
| **CARTER:** Ow. Who left THAT there? | **CARTER:** Ow. Who left THAT there? |
| **GUARD:** Madam. That was YOU. | **GUARD:** Madam. That was YOU. |

**Her last heart:** she grabs the brass post of the velvet rope as she slips, and it comes down on her.

| Original | Your version |
| --- | --- |
| **CARTER:** The old one was mushy anyways. [slips on the peel, holds on to a post of the rope, and it comes along] | **CARTER:** The old one was mushy anyways. [slips on the peel, holds on to a post of the rope, and it comes along] |

### Answer B: $6.2 million (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Six point two million dollars. | **DIRECTOR:** Six point two million dollars. |
| **CARTER:** (whispers) I know you just made that up. (normal) Six point two million dollars? | **CARTER:** (whispers) I know you just made that up. (normal) Six point two million dollars? |
| **GUARD:** At last! Someone who understands art! Six million dollars, and you didn’t even hesitate! How bold! How brave! How was it?! | **GUARD:** At last! Someone who understands art! Six million dollars, and you didn’t even hesitate! How bold! How brave! How was it?! |
| **CARTER:** Mushy. Five out of eight. Here. [takes a banana out of her purse and hands it to the guard, who tapes it to the wall] | **CARTER:** Mushy. Five out of eight. Here. [takes a banana out of her purse and hands it to the guard, who tapes it to the wall] |

## 8. The baron and baroness

| Original | Your version |
| --- | --- |
| **DIRECTOR:** My informant hasn’t called, slimy fuck is running late. Blend in until he does. | **DIRECTOR:** My informant hasn’t called, slimy fuck is running late. Blend in until he does. |
| **CARTER:** On it. | **CARTER:** On it. |
| **DIRECTOR:** No flirting. No touching the art. No telling people you’re a spy. | **DIRECTOR:** No flirting. No touching the art. No telling people you’re a spy. |
| **CARTER:** That was ONE time. | **CARTER:** That was ONE time. |
| **BARONESS:** Forty million for the Rothko. It’s two rectangles, so that’s twenty each. | **BARONESS:** Forty million for the Rothko. It’s two rectangles, so that’s twenty each. |
| **BARON:** Thirty for the Pollock. We’ve hung it all four ways. It’s no help. | **BARON:** Thirty for the Pollock. We’ve hung it all four ways. It’s no help. |
| **BARONESS:** And half a million for the frames. | **BARONESS:** And half a million for the frames. |
| **BARONESS:** You, dear. Add that up. | **BARONESS:** You, dear. Add that up. |
| **CARTER:** (whispers) Director. It’s math. | **CARTER:** (whispers) Director. It’s math. |

**Question:** How much did they spend in total?

### Answer B: $70 million (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Seventy million. | **DIRECTOR:** Seventy million. |
| **CARTER:** Seventy million. Boom. | **CARTER:** Seventy million. Boom. |

### Answer C: $75 million (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Seventy-five million. | **DIRECTOR:** Seventy-five million. |
| **CARTER:** Seventy-five million. Give or take. | **CARTER:** Seventy-five million. Give or take. |

### Answer D: $120 million (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** A hundred and twenty million. | **DIRECTOR:** A hundred and twenty million. |
| **CARTER:** A hundred and twenty million. Math is, like, my thing. | **CARTER:** A hundred and twenty million. Math is, like, my thing. |

### After any wrong answer

| Original | Your version |
| --- | --- |
| **BARONESS:** She must be very rich. | **BARONESS:** She must be very rich. |

**With a heart to spare:** they go on with the small talk below.

| Original | Your version |
| --- | --- |
| **BARON:** Or just thick, darling. | **BARON:** Or just thick, darling. |

**Her last heart:** they try her in a picture frame that turns, all four ways, like the Pollock.

| Original | Your version |
| --- | --- |
| **BARONESS:** You have to see what half a million gets you. Stand there. [Carter steps into the frame] | **BARONESS:** You have to see what half a million gets you. Stand there. [Carter steps into the frame] |
| **BARON:** Hm. [the frame turns her on her side] | **BARON:** Hm. [the frame turns her on her side] |
| **BARON:** No. Still no help. [upside down] | **BARON:** No. Still no help. [upside down] |

### Answer A: $70.5 million (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Seventy and a half million. | **DIRECTOR:** Seventy and a half million. |
| **CARTER:** Seventy and a half million. I did that in my head. | **CARTER:** Seventy and a half million. I did that in my head. |
| **BARONESS:** The half is for the frames. They’re the only part we understand. | **BARONESS:** The half is for the frames. They’re the only part we understand. |

### Small talk, until the phone is answered

| Original | Your version |
| --- | --- |
| **CARTER:** So, like, which one’s the Rothko? | **CARTER:** So, like, which one’s the Rothko? |
| **BARON:** The quiet one. | **BARON:** The quiet one. |
| **BARONESS:** It goes beautifully with the butler. | **BARONESS:** It goes beautifully with the butler. |
| **CARTER:** And where’s the Pollock? | **CARTER:** And where’s the Pollock? |
| **BARON:** Back in its vault in Geneva. | **BARON:** Back in its vault in Geneva. |
| **BARONESS:** Someone might LOOK at it. | **BARONESS:** Someone might LOOK at it. |
| **CARTER:** I have a poster of a cat. | **CARTER:** I have a poster of a cat. |
| **BARONESS:** Framed? | **BARONESS:** Framed? |
| **CARTER:** It’s, like, taped up. | **CARTER:** It’s, like, taped up. |
| **BARON:** Taped? How daring. Nine million. | **BARON:** Taped? How daring. Nine million. |
| **BARONESS:** We lost a zero this year, you know. | **BARONESS:** We lost a zero this year, you know. |
| **CARTER:** Oh no. Was it a dog? | **CARTER:** Oh no. Was it a dog? |
| **BARON:** It was a dark time. We flew with people. | **BARON:** It was a dark time. We flew with people. |
| **BARONESS:** Our son is entirely self-made. We gave him one small country. | **BARONESS:** Our son is entirely self-made. We gave him one small country. |
| **CARTER:** And? | **CARTER:** And? |
| **BARON:** He made it smaller. | **BARON:** He made it smaller. |

### The phone call, and on to the doors

| Original | Your version |
| --- | --- |
| **DIRECTOR:** You’re late. | **DIRECTOR:** You’re late. |
| **INFORMANT:** I couldn’t find parking. It’s behind the Dalí. Big doors, you can’t miss them. Got to go. | **INFORMANT:** I couldn’t find parking. It’s behind the Dalí. Big doors, you can’t miss them. Got to go. |
| **DIRECTOR:** Carter, look at the doors. | **DIRECTOR:** Carter, look at the doors. |
| **CARTER:** Gotta go! Love your money! | **CARTER:** Gotta go! Love your money! |
| **BARON:** Charming girl. Obviously a spy. | **BARON:** Charming girl. Obviously a spy. |
| **DIRECTOR:** No, the doors. | **DIRECTOR:** No, the doors. |
| **DIRECTOR:** Carter. Doors. | **DIRECTOR:** Carter. Doors. |

## 9. The Dalí doors

There is no question here.

| Original | Your version |
| --- | --- |
| **CARTER:** This has to be it. It’s, like, the only door with a security detail. | **CARTER:** This has to be it. It’s, like, the only door with a security detail. |
| **DIRECTOR:** It’s the only door, Carter. | **DIRECTOR:** It’s the only door, Carter. |
| **CARTER:** Hi! I’m the restorer? I, like, restore stuff? | **CARTER:** Hi! I’m the restorer? I, like, restore stuff? |
| **GUARD:** Dubious. | **GUARD:** Dubious. |

## 10. The dealer’s room

| Original | Your version |
| --- | --- |
| **CARTER:** Ooh, she’s got drawers! So, like, a dresser? | **CARTER:** Ooh, she’s got drawers! So, like, a dresser? |
| **CARTER:** He’s checking the door for, like, fingerprints. His own, I think. Cute, though. | **CARTER:** He’s checking the door for, like, fingerprints. His own, I think. Cute, though. |
| **DEALER:** A restorer, are you? Then tell me. What gave Dalí the idea for these melting watches? | **DEALER:** A restorer, are you? Then tell me. What gave Dalí the idea for these melting watches? |

**Question:** What gave Dalí the idea for melting watches?

### Answer A: A wet bedsheet (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** A wet bedsheet. | **DIRECTOR:** A wet bedsheet. |
| **DEALER:** A bedsheet. Let us tuck you in. | **DEALER:** A bedsheet. Let us tuck you in. |
| **CARTER:** Okay, this is, like, super slimming. | **CARTER:** Okay, this is, like, super slimming. |
| **CARTER:** Do I at least look expensive? | **CARTER:** Do I at least look expensive? |

**With a heart to spare:** the nail gives way.

| Original | Your version |
| --- | --- |
| **DEALER:** Too heavy. And it was Camembert. | **DEALER:** Too heavy. And it was Camembert. |
| **CARTER:** I’m, like, a hundred and ten pounds. | **CARTER:** I’m, like, a hundred and ten pounds. |

### Answer C: A trouser press (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** A trouser press. | **DIRECTOR:** A trouser press. |
| **DEALER:** A press. Mind your sleeves. | **DEALER:** A press. Mind your sleeves. |
| **CARTER:** Ooh, what’s this do? | **CARTER:** Ooh, what’s this do? |
| **CARTER:** I just got my nails done! | **CARTER:** I just got my nails done! |

**With a heart to spare:**

| Original | Your version |
| --- | --- |
| **DEALER:** Paper tears, madam. Camembert runs. | **DEALER:** Paper tears, madam. Camembert runs. |
| **CARTER:** So does my manicurist. | **CARTER:** So does my manicurist. |

### Answer D: A long nap (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** A long nap. | **DIRECTOR:** A long nap. |
| **DEALER:** A nap. That nearly put me to sleep. Permit me to return the favour. | **DEALER:** A nap. That nearly put me to sleep. Permit me to return the favour. |
| **CARTER:** Um, I, like, brought my own bag. | **CARTER:** Um, I, like, brought my own bag. |
| **CARTER:** Five more minutes. | **CARTER:** Five more minutes. |

**With a heart to spare:** she wakes up on the floor.

| Original | Your version |
| --- | --- |
| **DEALER:** Camembert. The last one never woke up. | **DEALER:** Camembert. The last one never woke up. |

### Answer B: Camembert cheese (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Camembert cheese. | **DIRECTOR:** Camembert cheese. |
| **CARTER:** Camembert, obviously. And your painting is, like, way too close to the lamp. | **CARTER:** Camembert, obviously. And your painting is, like, way too close to the lamp. |

### Hired, after the right answer or with a heart to spare

| Original | Your version |
| --- | --- |
| **DEALER:** You’re hired. | **DEALER:** You’re hired. |
| **CARTER:** Oh my God, do I get dental? | **CARTER:** Oh my God, do I get dental? |
| **DEALER:** Naturally. [one heart comes back, if one is missing] | **DEALER:** Naturally. [one heart comes back, if one is missing] |

## 11. The handbag sale

| Original | Your version |
| --- | --- |
| **CARTER:** Hi. Hi. Loving the tux. Hi. | **CARTER:** Hi. Hi. Loving the tux. Hi. |
| **AUCTIONEER:** Lot twelve. A handbag. The only one ever made. | **AUCTIONEER:** Lot twelve. A handbag. The only one ever made. |
| **CARTER:** Oh my God, cute bag. | **CARTER:** Oh my God, cute bag. |
| **DIRECTOR:** It’s not what we’re here for. | **DIRECTOR:** It’s not what we’re here for. |
| **BARONESS:** Dividend! Down! | **BARONESS:** Dividend! Down! |
| **BARONESS:** Dividend! Drop it! | **BARONESS:** Dividend! Drop it! |
| **BARONESS:** Dividend! | **BARONESS:** Dividend! |
| **AUCTIONEER:** Sold. To the dog. | **AUCTIONEER:** Sold. To the dog. |

## 12. The last four lots

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** And now, the last four lots. | **AUCTIONEER:** And now, the last four lots. |
| **AUCTIONEER:** A piano. | **AUCTIONEER:** A piano. |
| **AUCTIONEER:** A clock. | **AUCTIONEER:** A clock. |
| **AUCTIONEER:** A crocodile, stuffed. | **AUCTIONEER:** A crocodile, stuffed. |
| **AUCTIONEER:** And a tanning bed. Offered by the Curator. | **AUCTIONEER:** And a tanning bed. Offered by the Curator. |
| **CARTER:** Does it work? | **CARTER:** Does it work? |
| **AUCTIONEER:** The house did not ask. | **AUCTIONEER:** The house did not ask. |
| **AUCTIONEER:** One of these is lot thir… We do not say the number here. It’s bad luck. | **AUCTIONEER:** One of these is lot thir… We do not say the number here. It’s bad luck. |
| **AUCTIONEER:** Ten million. Fifteen. | **AUCTIONEER:** Ten million. Fifteen. |
| **BUYER:** Thirty million. | **BUYER:** Thirty million. |
| **CARTER:** (whispers) So which one is ours? | **CARTER:** (whispers) So which one is ours? |
| **DIRECTOR:** Pay grade, Carter. | **DIRECTOR:** Pay grade, Carter. |
| **AUCTIONEER:** Write the lot number on your paddle. Bids close at the bell. | **AUCTIONEER:** Write the lot number on your paddle. Bids close at the bell. |
| **DIRECTOR:** Carter. This is the one that counts. [from here on, all her hearts are at stake] | **DIRECTOR:** Carter. This is the one that counts. [from here on, all her hearts are at stake] |
| **CARTER:** Ooh, I get a paddle. Which lot do I bid on? | **CARTER:** Ooh, I get a paddle. Which lot do I bid on? |

**Question:** Which lot is XLIV?

### Answer A: Lot 46 (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Forty-six. | **DIRECTOR:** Forty-six. |
| **AUCTIONEER:** Do come up. | **AUCTIONEER:** Do come up. |
| **CARTER:** Oh my God, did I win? | **CARTER:** Oh my God, did I win? |
| **AUCTIONEER:** Delivery included. | **AUCTIONEER:** Delivery included. |
| **CARTER:** Aw, I don’t even play. | **CARTER:** Aw, I don’t even play. |

### Answer B: Lot 54 (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Fifty-four. | **DIRECTOR:** Fifty-four. |
| **AUCTIONEER:** Think quick. | **AUCTIONEER:** Think quick. |
| **CARTER:** Quick? I can, like, barely think slow. | **CARTER:** Quick? I can, like, barely think slow. |
| **CARTER:** Oh Fuuuuuuu | **CARTER:** Oh Fuuuuuuu |
| **CARTER:** Is my eyeliner okay? | **CARTER:** Is my eyeliner okay? |

### Answer C: Lot 64 (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Sixty-four. | **DIRECTOR:** Sixty-four. |
| **AUCTIONEER:** He’s usually asleep. | **AUCTIONEER:** He’s usually asleep. |
| **CARTER:** Ooh, another cute bag! | **CARTER:** Ooh, another cute bag! |
| **CARTER:** Okay, not a bag. | **CARTER:** Okay, not a bag. |

### Time runs out

| Original | Your version |
| --- | --- |
| **AUCTIONEER:** Going, going… gone. | **AUCTIONEER:** Going, going… gone. |
| **CARTER:** Ooh, nice ring. You single? | **CARTER:** Ooh, nice ring. You single? |

### Answer D: Lot 44 (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Forty-four. Raise it. | **DIRECTOR:** Forty-four. Raise it. |
| **AUCTIONEER:** Sold! To the lady in black. | **AUCTIONEER:** Sold! To the lady in black. |
| **CARTER:** Oh my God, I never win anything! | **CARTER:** Oh my God, I never win anything! |
| **CARTER:** Um, excuse me? I won that! | **CARTER:** Um, excuse me? I won that! |

## 13. The chase

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He’s running, Carter. That’s your cue. | **DIRECTOR:** He’s running, Carter. That’s your cue. |
| **CARTER:** In THESE? | **CARTER:** In THESE? |
| **GUARD:** No running in the museum! | **GUARD:** No running in the museum! |

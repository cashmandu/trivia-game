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

**Nearly every wrong answer has two endings** since 29 December 2026, because Carter has three hearts: [the rules](../../decisions.md#three-hearts-in-lot-13). "With a heart to spare" is what happens while she has one left: she gets away with it, and the story goes on. "Her last heart" is how she dies. What stands above the two is said in both.

## For the Claude who helps with this

1. **Before the first edit,** look at the open pull requests, because others edit this file too. If one changes the same line, tell your person and ask which to keep. Then compare the left column with `scenarios/lot-13/scenario.json` on the latest `main`. If a line has changed since, update both columns, except where someone has already edited the right one.
2. **Write what your person says into the right column only.** To take a line out, empty its right side. For a new line, add a row with an empty left side.
3. **When they are done,** the rows where the two sides differ are the changes. Put them into `scenario.json`, `scenarios/lot-13/script.md` and [the whole script](script.md). They are for Lot 13 only.
4. **Build the actions, don't write them out.** Use the moves in [`moves/`](../../../moves/README.md). For a whisper, one `look` turns Carter's view about 35 degrees to the side and down, to an empty spot about 1.2 m up. It stays there while she whispers and turns back when she talks out loud. The scene "the admirer" shows how. One line is in `scenario.json` twice, "Go look at some art, Carter, …", in "charmed" and in "on to the doors", because the Director says it while Carter walks away from the guest. Two more are there twice, once for each ending: "Not my blowout!" in "lilies" and "clingy", and "Five more minutes." in "sleeping cloth" and "the last one". Change both. Add no sound for a {laugh} or a {sigh} unless someone supplies a recording.
5. **Show your person the scenes before anything is merged.** In the same pull request, copy the right column to the left, so that the next edit starts from what the game says.

## 1. Outside the museum

| Original | Your version |
| --- | --- |
| **CARTER:** So what am I picking up? | **CARTER:** So what am I picking up? |
| **DIRECTOR:** Lot 13. | **DIRECTOR:** Lot 13. |
| **CARTER:** Ooh. What is it? | **CARTER:** Ooh. What is it? |
| **DIRECTOR:** That’s above your pay grade. | **DIRECTOR:** That’s above your pay grade. |
| **CARTER:** What’s my pay grade? | **CARTER:** What’s my pay grade? |
| **DIRECTOR:** Exactly. | **DIRECTOR:** Exactly. |
| **CARTER:** Director? There’s, like, a little horseshoe on my dashboard. With an exclamation mark. | **CARTER:** Director? There’s, like, a little horseshoe on my dashboard. With an exclamation mark. |

**Question:** What does that light mean?

### Answer A: Good luck (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It means good luck. | **DIRECTOR:** It means good luck. |
| **CARTER:** Aw. Thanks, car. [a tire bursts, and her forehead lands on the horn] | **CARTER:** Aw. Thanks, car. [a tire bursts, and her forehead lands on the horn] |
| **DIRECTOR:** That was low tire pressure, Carter. Now it’s no tire pressure. | **DIRECTOR:** That was low tire pressure, Carter. Now it’s no tire pressure. |
| **CARTER:** So, not lucky. | **CARTER:** So, not lucky. |

### Answer B: The heated seat is on (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** That’s your heated seat. | **DIRECTOR:** That’s your heated seat. |
| **CARTER:** Ooh. I love a warm seat. | **CARTER:** Ooh. I love a warm seat. |
| **CARTER:** Hot. Hot hot HOT! [jumps up and hits her head on the roof] | **CARTER:** Hot. Hot hot HOT! [jumps up and hits her head on the roof] |
| **DIRECTOR:** It’s for low tire pressure, Carter. Your seat was on eleven. | **DIRECTOR:** It’s for low tire pressure, Carter. Your seat was on eleven. |

### Answer D: The brakes are hot (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Your brakes are hot. | **DIRECTOR:** Your brakes are hot. |
| **CARTER:** I should, like, check them. [stamps on the pedal, and the airbag hits her in the face] | **CARTER:** I should, like, check them. [stamps on the pedal, and the airbag hits her in the face] |
| **CARTER:** Mmf. | **CARTER:** Mmf. |
| **DIRECTOR:** The brakes are fine, Carter. It’s low tire pressure. | **DIRECTOR:** The brakes are fine, Carter. It’s low tire pressure. |
| **CARTER:** Okay, but it has, like, a pillow. | **CARTER:** Okay, but it has, like, a pillow. |

### Answer C: Low tire pressure (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Your tire pressure is low. | **DIRECTOR:** Your tire pressure is low. |
| **CARTER:** Aw. It’s tired. | **CARTER:** Aw. It’s tired. |

### The valet, after any answer

| Original | Your version |
| --- | --- |
| **CARTER:** Hi! Good evening. | **CARTER:** Hi! Good evening. |
| **VALET:** Buenas noches, señora. | **VALET:** Buenas noches, señora. |
| **CARTER:** Careful, it pulls a little to the left. Or maybe that’s me. | **CARTER:** Careful, it pulls a little to the left. Or maybe that’s me. |
| **VALET:** Gracias, señora. | **VALET:** Gracias, señora. |

## 2. The lobby and the reception

| Original | Your version |
| --- | --- |
| **DIRECTOR:** That was you. | **DIRECTOR:** That was you. |
| **DIRECTOR:** The gala is upstairs. Your invite was under “Cornucopia Vanderschnoot.” | **DIRECTOR:** The gala is upstairs. Your invite was under “Cornucopia Vanderschnoot.” |
| **CARTER:** Cute. What’s a cornucopia? | **CARTER:** Cute. What’s a cornucopia? |

**Question:** What is a cornucopia?

### Answer B: A ballroom dance (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a ballroom dance. | **DIRECTOR:** It’s a ballroom dance. |
| **CARTER:** Ooh, I can totally do that one. [waltzes once round on the polished floor] | **CARTER:** Ooh, I can totally do that one. [waltzes once round on the polished floor] |
| **CARTER:** And turn, and turn, and… [slips and falls] | **CARTER:** And turn, and turn, and… [slips and falls] |
| **CARTER:** I need, like, a partner. | **CARTER:** I need, like, a partner. |
| **DIRECTOR:** It’s a horn full of fruit, Carter. | **DIRECTOR:** It’s a horn full of fruit, Carter. |

### Answer C: A skin rash (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a skin rash. | **DIRECTOR:** It’s a skin rash. |
| **CARTER:** Ew. Do I have it? | **CARTER:** Ew. Do I have it? |
| **CARTER:** [looks at her glove] Oh my God. I’m turning into LEATHER. [faints] | **CARTER:** [looks at her glove] Oh my God. I’m turning into LEATHER. [faints] |
| **DIRECTOR:** Those are gloves, Carter. And it’s a horn full of fruit. | **DIRECTOR:** Those are gloves, Carter. And it’s a horn full of fruit. |

### Answer D: A small trumpet (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a small trumpet. | **DIRECTOR:** It’s a small trumpet. |
| **CARTER:** Like, toot toot? | **CARTER:** Like, toot toot? |
| **CARTER:** Toot toot TOOOOOT! [one of the glass globes over her starts to ring and swing] | **CARTER:** Toot toot TOOOOOT! [one of the glass globes over her starts to ring and swing] |
| **CARTER:** Ooh, it’s clapping. [it drops on her] | **CARTER:** Ooh, it’s clapping. [it drops on her] |
| **CARTER:** Was I flat? | **CARTER:** Was I flat? |
| **DIRECTOR:** It’s a horn full of fruit, Carter. | **DIRECTOR:** It’s a horn full of fruit, Carter. |

### Answer A: A horn full of fruit and flowers (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** It’s a horn full of fruit and flowers. | **DIRECTOR:** It’s a horn full of fruit and flowers. |
| **CARTER:** So I’m, like, a snack. | **CARTER:** So I’m, like, a snack. |

### On to the counter, after any answer

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Talk to the receptionist. | **DIRECTOR:** Talk to the receptionist. |
| **CARTER:** Roger roger. | **CARTER:** Roger roger. |
| **DIRECTOR:** And be careful. They’ve heard there’s a spy coming tonight. | **DIRECTOR:** And be careful. They’ve heard there’s a spy coming tonight. |
| **CARTER:** (whispers) [looks round at the guests] Ooh. Who? | **CARTER:** (whispers) [looks round at the guests] Ooh. Who? |
| **DIRECTOR:** Obviously you, idiot. | **DIRECTOR:** Obviously you, idiot. |
| **CARTER:** Hi! I’m here for the private party. The one upstairs. | **CARTER:** Hi! I’m here for the private party. The one upstairs. |

## 3. The concierge

| Original | Your version |
| --- | --- |
| **CONCIERGE:** [greeting in a random language] | **CONCIERGE:** [greeting in a random language] |
| **CARTER:** Um… | **CARTER:** Um… |
| **CARTER:** (whispers) What did he say? Was that Spanish? | **CARTER:** (whispers) What did he say? Was that Spanish? |

**Question:** What does “[greeting in a random language]” mean?

### Answer A: Hello, madam. What is the secret password? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked for the secret password. | **DIRECTOR:** He asked for the secret password. |
| **CARTER:** Umm… “password”? | **CARTER:** Umm… “password”? |
| **CONCIERGE:** [types it into the guest list] Miss Password… | **CONCIERGE:** [types it into the guest list] Miss Password… |

### Answer C: How are you tonight, madam? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked how you are tonight. | **DIRECTOR:** He asked how you are tonight. |
| **CARTER:** I’m great! | **CARTER:** I’m great! |
| **CONCIERGE:** [types it into the guest list] Miss Great… | **CONCIERGE:** [types it into the guest list] Miss Great… |

### Answer D: How old are you, madam? (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked how old you are. | **DIRECTOR:** He asked how old you are. |
| **CARTER:** Rude. I’m twenty-nine, I know I look a lot younger. | **CARTER:** Rude. I’m twenty-nine, I know I look a lot younger. |
| **CONCIERGE:** [types it into the guest list] Miss Looks Twenty-Nine… | **CONCIERGE:** [types it into the guest list] Miss Looks Twenty-Nine… |

### After any wrong answer

| Original | Your version |
| --- | --- |
| **CONCIERGE:** Wait, you’re not on the list. [looks at the computer and grabs the mouse, looks at her, at the computer, at her] A spy! | **CONCIERGE:** Wait, you’re not on the list. [looks at the computer and grabs the mouse, looks at her, at the computer, at her] A spy! |

**With a heart to spare:** he misses, and she gets the key card after all.

| Original | Your version |
| --- | --- |
| **CARTER:** He missed. [one of the glass globes drops on her] | **CARTER:** He missed. [one of the glass globes drops on her] |
| **CONCIERGE:** Ah. Vanderschnoot, with a V. My apologies, madam. | **CONCIERGE:** Ah. Vanderschnoot, with a V. My apologies, madam. |
| **CARTER:** It happens, like, all the time. | **CARTER:** It happens, like, all the time. |

**Her last heart:** he doesn’t miss.

| Original | Your version |
| --- | --- |
| **CONCIERGE:** Next, please. | **CONCIERGE:** Next, please. |

### Answer B: Good evening madam, what is your name? (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** He asked what your name was. | **DIRECTOR:** He asked what your name was. |
| **CARTER:** Agent C-… I mean, I’m Cornucopia Vanderschnoot. | **CARTER:** Agent C-… I mean, I’m Cornucopia Vanderschnoot. |

## 4. The key card

| Original | Your version |
| --- | --- |
| **CONCIERGE:** You’re on the list. Top floor, Miss Vanderschnoot. | **CONCIERGE:** You’re on the list. Top floor, Miss Vanderschnoot. |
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

**Her last heart:** the elevator doors open behind her, but the elevator isn’t there.

| Original | Your version |
| --- | --- |
| **CARTER:** Oh my God. I could, like, die. [backs away to the elevator with her eyes on him] | **CARTER:** Oh my God. I could, like, die. [backs away to the elevator with her eyes on him] |
| **CARTER:** Lobby, please. [falls down the empty shaft] | **CARTER:** Lobby, please. [falls down the empty shaft] |
| **DIRECTOR:** That was quick. | **DIRECTOR:** That was quick. |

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
| **CARTER:** Ooh. This one’s bigger. | **CARTER:** Ooh. This one’s bigger. |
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

**Her last heart:** three bulls charge down the hallway.

| Original | Your version |
| --- | --- |
| **GUARD:** They’re early. | **GUARD:** They’re early. |
| **CARTER:** Aw, cows! | **CARTER:** Aw, cows! |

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
| **BARON:** Or just thick, darling. | **BARON:** Or just thick, darling. |

**With a heart to spare:** they go on with the small talk below.

**Her last heart:** they hang her on the wall and turn her all four ways, like the Pollock.

| Original | Your version |
| --- | --- |
| **BARONESS:** We’ll take her. | **BARONESS:** We’ll take her. |
| **CARTER:** Take me where? | **CARTER:** Take me where? |
| **BARON:** Hm. | **BARON:** Hm. |
| **BARONESS:** No. | **BARONESS:** No. |
| **BARON:** No. | **BARON:** No. |
| **CARTER:** I’m, like, super dizzy. | **CARTER:** I’m, like, super dizzy. |
| **BARONESS:** It’s no help. | **BARONESS:** It’s no help. |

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
| **INFORMANT:** I couldn’t find parking. Four rooms, four painters. The invitation tells you which door. Got to go. | **INFORMANT:** I couldn’t find parking. Four rooms, four painters. The invitation tells you which door. Got to go. |
| **DIRECTOR:** Carter, look at the doors. | **DIRECTOR:** Carter, look at the doors. |
| **CARTER:** Gotta go! Love your money! | **CARTER:** Gotta go! Love your money! |
| **BARON:** Charming girl. Obviously a spy. | **BARON:** Charming girl. Obviously a spy. |
| **DIRECTOR:** No, the doors. | **DIRECTOR:** No, the doors. |
| **DIRECTOR:** Carter. Doors. | **DIRECTOR:** Carter. Doors. |

## 9. The four doors

| Original | Your version |
| --- | --- |
| **CARTER:** Okay, so many doors. Which room do I take, babe? | **CARTER:** Okay, so many doors. Which room do I take, babe? |

**Question:** Who painted the melting clocks?

### Answer A: Pablo Picasso (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Picasso. First door. | **DIRECTOR:** Picasso. First door. |
| **CARTER:** Oh my God, both his eyes are on me. | **CARTER:** Oh my God, both his eyes are on me. |
| **CARTER:** I think it’s interactive. | **CARTER:** I think it’s interactive. |
| **CARTER:** Aw, he’s falling for me. | **CARTER:** Aw, he’s falling for me. |

**With a heart to spare:** the head knocks her down and lands in front of her, nose to nose. On her last heart nobody says anything.

| Original | Your version |
| --- | --- |
| **CARTER:** Okay. Let’s just be friends. | **CARTER:** Okay. Let’s just be friends. |

### Answer B: Vincent van Gogh (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Van Gogh. Second door. | **DIRECTOR:** Van Gogh. Second door. |
| **CARTER:** Oh my God, you got me flowers? | **CARTER:** Oh my God, you got me flowers? |
| **CARTER:** Loves me. Loves me not. Loves… | **CARTER:** Loves me. Loves me not. Loves… |

**With a heart to spare:** a petal falls off, and she bends down for it just as the blade flies over her. On her last heart nobody says anything.

| Original | Your version |
| --- | --- |
| **CARTER:** Ooh, you dropped one. | **CARTER:** Ooh, you dropped one. |
| **CARTER:** Did I just get bangs? | **CARTER:** Did I just get bangs? |

### Answer D: Claude Monet (wrong)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Monet. Last door. | **DIRECTOR:** Monet. Last door. |
| **CARTER:** Whoaaa, those are real fish! | **CARTER:** Whoaaa, those are real fish! |
| **CARTER:** Are those piranhas? | **CARTER:** Are those piranhas? |
| **CARTER:** Not my blowout! | **CARTER:** Not my blowout! |

**With a heart to spare:** she swims out, and one piranha still hangs on her glove.

| Original | Your version |
| --- | --- |
| **CARTER:** It’s not going to work out. [throws it back] | **CARTER:** It’s not going to work out. [throws it back] |

### After any wrong answer, with a heart to spare

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Third door, Carter. The melting ones. | **DIRECTOR:** Third door, Carter. The melting ones. |

### Answer C: Salvador Dalí (right)

| Original | Your version |
| --- | --- |
| **DIRECTOR:** Dalí. Third door. | **DIRECTOR:** Dalí. Third door. |

## 10. The dealer’s room

| Original | Your version |
| --- | --- |
| **CARTER:** Hi! I’m the restorer? I, like, restore stuff? | **CARTER:** Hi! I’m the restorer? I, like, restore stuff? |
| **GUARD:** Dubious. | **GUARD:** Dubious. |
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

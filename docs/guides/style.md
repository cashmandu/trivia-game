# Style guide

What the game looks like today, and how to make the same game in a different style. The first part can all change. The second part never does, because it is what makes it this game.

## Today's look

Realistic painted people and places, turned into crisp pixels, in a warm and glamorous night. Bright, never gloomy. Think of a glossy spy film on a small screen.

### Pixels

| | Value | Where |
| --- | --- | --- |
| Whole screen | 480 x 270, made larger by whole numbers | `engine/config.js` |
| The live feed | 320 x 180, in the middle of it | `engine/config.js` |
| Smoothing | Only the feed: drawn at 640 x 360, each pixel is the average of four. It stops thin lines from flickering | `engine/smooth.js` |
| Smoothed less | Whoever talks to Carter in Lot 13 (`"crisp": true`). A little over half of each pixel comes from a copy of the picture that fits the pixels of the feed. Same picture, colours and outline | `engine/crisp.js`, `shrink.js` |
| Never smoothed | The desk, small lettering, things held up to the lens, damage on the lens | |
| Someone who is 1.8 m tall | 150 pixels, so 83 pixels to a metre | [pictures.md](pictures.md) |
| Colours for one person | 28, plus up to 6 for small bright details | |
| Edges | Solid. A pixel is there or not, never half clear | |
| Pictures a second | 12 | `engine/config.js` |

### Colours

| | Colours |
| --- | --- |
| Museum | ivory `#EAE1C6`, limestone `#AA9885`, walnut `#815F46`, bronze `#BB7B44` |
| People | navy `#0B2848`, near-black dinner jackets `#0B0B12`, vermilion `#E84122`, crimson `#8A081C` |
| Desk and panels | ink `#071128`, panel `#0B2848`, paper `#FFF1CC`, cyan `#48F9DC`, amber `#FFC532`, red `#FF5353` |

Crimson and vermilion belong to danger and to the Curator's side. Nobody in a crowd competes with the main characters' colours. Every speaker has a caption colour of their own, listed in [the character sheets](../characters/README.md).

### Light

- Light comes only from lamps that can be seen, or through a window. A room without lamps is black.
- Smooth falloff. No dithering, no visible steps.
- Crisp shadows from the main spotlights, a soft dark patch under every foot and prop, and a thin line of light on the side of people that faces a lamp.
- A lamp near the floor behind a step or a stage cuts a hard line across people in front of it. Where a room is not `cinematic`, give it `"bounce": 0`, and let a light in `lights`, higher up, be what comes back off the wall. In a `cinematic` room that happens by itself.
- A strong lamp near an open door or an arch lights the walls of the next room too. Give it `within`, the area it stays in.
- A room starts with a few wide lamps that point at the ceiling and fill it softly. Then narrow spots pick out what matters.
- In Lot 13 the light of a film goes over all that (`cinematic`). It deepens what the lamps do and adds none of its own, so set the lamps first, with it on. Lamps there shine as real ones do: only the way they point, from the bulb, weaker the further away, and back off what they hit. A picture lamp is brightest at the top of its painting and leaves the wall above it alone.
- If the edge of a high ceiling stays grey or almost black although the room is bright, set small lamps in the floor along the walls, one in each corner and one every 6 or 7 metres between them, half a metre from the wall: `"aim": "up"`, `"spread": 115`, `"bounce": 0`, with a `strength` of 2.5 in the corners and 1.7 between them under a ceiling at 5.75 m. Lamps up under the ceiling only make a hot spot there. Lot 13's lobby has eight (`models/lobby-floor-uplight.json`). Then film a slow look round the room and look at every edge of the ceiling.
- A white wall must not fade to black at its foot or beside a door. When it does, aim the spot over it lower (at 2.4 m, about eye height) and give it a `spread` of 100, instead of hanging one more lamp. `bounce` doesn't help there when the wall has an open arch: the beam goes through it and lights the next room.
- The side of a doorway stays black when no lamp stands on the other side of its middle. Let one of the spots over it shine across the opening: the third one over the Dalí doors in Lot 13 aims 60 cm past itself, with a `spread` of 80, and lights the doors and the guard's face too. Don't use `bounce` for that: light off the floor of a hall reaches everything in it, and one more made that scene 37 ms slower.
- A frame round a doorway needs its inner side too, from its front to a little into the wall (5 cm). Without it you look into a gap from the side.
- A narrow hallway with a ceiling panel every 8 metres needs a `strength` of about 1.1 for each. With 0.5 the stretches between them were almost black.
- Bright enough to see every face. "Too gloomy" was the first complaint, and a fair one. Whoever speaks, and whoever stands within 2.5 metres, shows at least 55% of the colours of their face, also in a black room. `tuning.mjs` measures it. A lamp behind or straight above somebody doesn't light their face: let one from the front reach a bit further instead of adding another. Nothing stands between Carter and whoever speaks either, not even glass: the tool names what does for a second or more. It goes by the box a thing fits in, so look at the picture before you move anything.

The numbers are at the top of `engine/lighting.js` and `engine/shading.js`.

### People and things

- **People and animals are flat painted figures.** They look chunky from far away and get detailed up close.
- **Everything else is a 3D model**: cars, statues, doors, furniture, food. Paintings, signs and patterns are flat pictures on 3D surfaces.
- Statues and rooms are inspired by real ones, never copies.
- Interesting, not realistic: bold clear poses, taken from painted sheets, not from video.

### Rooms

- Real sizes, in metres. Doors are about 1 m wide and 2.2 m high, a hall is 6 m high.
- Where something falls on Carter, the ceiling is high enough to see it coming.
- Rooms have a colour of their own, so that nobody wonders where they are: the grey hall with pale oak, the mustard Picasso room, the dark Van Gogh room with projected sunflowers, the Monet room with a pond and wisteria, the white Dalí room. Lot 13 has all four painters in white (Granite), and there the paintings, the pond and the big golden sunflower say where one is.

### Sound and words

- Subtitles for everything that is said. No narrator.
- Real recorded effects, played close and dry. Heels are in time with the steps.
- One font, in capitals and small letters, 7 pixels high. Fancy lettering only on signs in the world.

## What never changes, in any style

These are the game. Keep them whether the pictures are pixels, ink drawings, paper cut-outs or clay.

1. **You sit at a desk and only see what the headset camera sees.** Desk, a large feed, two side monitors, a phone and papers.
2. **First person.** Never the face or the body of the person on the feed, not in a mirror either. Hands and arms are fine.
3. **A camera with a body.** It moves only as the head of a real person would: a walk bobs slightly, stopping has weight, a bang nearby jolts. No shake for effect, no zoom, no change of lens, and falling over is the one time the view tips far.
4. **Real sizes and places.** Everything is in metres and stays where it is from scene to scene. The street is the same street when you come back.
5. **Real weight.** All of [the movement rules](../../moves/README.md): two walking speeds, round corners, gravity, sudden impacts.
6. **Calm people.** All of [the animation rules](animation.md): only what acts changes, one person keeps one face and one outfit, few poses, held.
7. **A question freezes the room or it has a visible timer.** The panel and the subtitles share one place at the bottom.
8. **Nothing gives an answer away.** Same voice, same confidence, right or wrong.
9. **Every wrong answer has a disaster of its own**, seen from its cause to its end, and then one dry line. In a mission with hearts it costs one of them, and only the last one ends the run.
10. **Light has a source.**
11. **Clues are on the desk.**
12. **It runs smoothly** on an ordinary laptop, without installing anything.

## The same game in another style

Style lives in the pictures, the models' colours, the light and a few numbers. Story, timing, moves and rooms stay. So:

1. **Pick the look on one scene.** Use the marble bust: it has a room, a hand, a prop, a fall and damage on the lens. Copy `scenarios/gala` to `scenarios/_style-<name>`. A folder that starts with `_` isn't offered as a mission, but `npm run check` checks it like any other. Open it with `/?scenario=_style-<name>`.
2. **Write the new values down** in a table like the one above: size of a person in pixels, colours, edges, light, pictures a second.
3. **Make new pictures under the same names and sizes.** The list, with the size of each, is in [`scenarios/gala/art/README.md`](../../scenarios/gala/art/README.md). Everything finds its picture by name, so no scene has to change. Until a picture is there, the game shows a labelled box.
4. **Use the same poses.** The descriptions in [`workshop/pictures/descriptions.md`](../../workshop/pictures/descriptions.md) say what each figure does. Change only the sentences about style, such as "realistic painted illustration, soft light from the upper left", and keep the ones about poses, hands, order and height.
5. **Recolour the models.** Each part of a model has its own `color`.
6. **Set the light** of each room again, lamp by lamp.
7. **Change the numbers** if the style needs it, all in one go:

| To change | Change |
| --- | --- |
| Bigger or smaller pixels | `SCREEN` and `FEED` in `engine/config.js`, then the places of everything in `interface/draw.js`. The pictures have to be made again at the new size |
| No pixels at all, smooth pictures | Same, with a large `FEED`. The game draws in plain JavaScript, so four times as many pixels take about four times as long. Measure first |
| Hard edges on the feed | Use `Renderer` instead of `SmoothRenderer` in `engine/painter.js`. Thin lines will flicker |
| Speakers clearer or softer | `SHARE` in `engine/crisp.js`: 0 is as soft as the rest, 256 has no softness left |
| Flat light, as in a cartoon | `BOUNCE` up, `RIM` and `DARKEST` down, or a room with `ambient` and no lamps |
| Desk colours | `desk.colors` in `scenario.json` |
| Pictures a second | `FRAMES_PER_SECOND`. The timing of all movement is in seconds, so it stays right. Strips have their own `framesPerSecond` |

8. **Film the scene in both styles** with `workshop/tools/film.mjs` and put them next to each other. The same thing has to happen in the same frame.
9. Then do the rest of the mission, room by room.

If `engine/config.js` changes, everybody's work changes with it. Agree on it first.

# Map of Lot 13

![Floor plan of the gala, with Carter's route and every question and disaster](map.png)

This shows the rooms as they are in `stage.json`, drawn to scale in the same metres, with north at the top. The story plays on two floors, so there are two plans: the top floor with all the rooms of the gala, and under it the ground floor with the street and the lobby.

- **Red line:** Carter's route when every answer is right. It starts at the car, goes through the lobby to the reception and into the elevator, and goes on upstairs in the museum hall. It ends in the back corridor, where Lot 13 stops for now. The white dots are the way the buyer takes with the bed.
- **Red numbers:** where each question is asked. `−2` is the lamp in the dashboard and `−1` her cover name, the two to warm up. `0` is the one at the reception in the lobby. `½` is the guest in the museum hall, `⅔` is the banana, and `¾` the small talk with the baron and baroness. What goes wrong at these six happens within a few steps of the number, except that her last heart at `½` ends in the elevator shaft.
- **Black markers:** where each wrong answer goes wrong, such as `1B` for answer B to question 1. `T` is running out of time.
- **Elevator:** the white dots between the two plans are the ride, with the talk between Carter and the Director. In `stage.json` the ride is a room of its own, `elevator`, and the lobby is another one, with the street. The elevator stands 3.4 m further west in the lobby than upstairs, where it is in the south wall of the hall, and its doors open to the south below and to the north above. Nobody can tell, because the doors are shut on the way. The second elevator in the lobby, with the cross, never opens, but it looks exactly like the first. In `stage.json` it has the same doors, lamp and card reader, on the thing `other elevator`.
- **Street:** the lighter strip is the sidewalk, and the dark one is the road, 13 cm lower. The curb between them is where the red carpet ends. Carter gets out of the car on the road and steps up. The street goes on for about 390 m each way, which is not on the map.
- **Lobby:** green, cream and brown are the seats of the two lounges, on their rugs. The dotted circle is the artwork that hangs from the ceiling. The black mark on the counter is the computer.
- **Grey squares:** the piers that hold up the vaulted ceiling of the museum hall.
- **Art hallway:** the bars on its walls are the pictures, all still stand-ins with a number, and the white one is the canvas with the banana, in the middle between the entrance and the doorway. The doorway to the four-door room is at x -21.625, further in than in the original, where it is at -13.4. The red line with four dots is the rope barrier. Behind it the hallway goes on into the white Picasso room, where nobody goes for now.
- **The four-door room** has its name from before. In its west wall are three arches of the same size: ADULT, which leads to the reading room, BABY, which leads to the Dalí gallery, and the open one to the Monet room. The first two have the same pair of doors, and the guard stands exactly between them. All that is in front of that wall is as far from one as from the other, so that nothing gives the answer away. Keep it that way.
- **White rooms:** Picasso, Van Gogh, Dalí and Monet. The Van Gogh room is east of the museum hall, and Carter only sees it from the hall. The doors of the Dalí gallery and the reading room open and close by themselves.
- **The back corridor** ends where the buyer runs out of view. What one sees through the door there is the old coatroom, which is a room of its own in `stage.json`, `cloakroom`. On this plan it would lie under the Picasso room, so it isn't drawn.
- **Small dots:** guests and bidders. The dark red one with a white edge in the lobby is the concierge, and the orange one on the red carpet is the valet. **White squares:** sculptures. In the four-door room, the olive bars at the wall are benches, the pale green one is a glass case, and the big dotted circle is the chandelier. The black dot beside the salon's entrance is the gallery guard, once he has let Carter in.

![Ceiling height of every room, and what falls from it](heights.png)

Ceilings are high where something falls, so that Carter sees it from the start. The black shapes are Carter, to scale. What falls is in orange.

`map.svg` and `heights.svg` are the same drawings in a form that can be edited. When a room changes in `stage.json`, change the drawing and save the picture again in the same pull request.

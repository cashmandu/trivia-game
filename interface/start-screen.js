// What the player sees first: the desk, with a button for every mission on the
// big screen. The screens at the sides already show the mission that is chosen.

import { FEED, SCREEN } from '../engine/config.js';
import { textWidth } from '../engine/font.js';
import { drawRoom } from './draw.js';
import { inside } from './question-types/multiple-choice.js';
import { themeFor } from './theme.js';

const [WIDTH, HEIGHT, GAP] = [220, 32, 8];
const HEADING = 26; // from the top of the heading to the first button
const MARGIN = 12; // above the heading and below the last button, at least
const TITLE = 17; // where a title starts, after its number
const TALL = 26; // a button at least this high also has room for the line under the title
const MIDDLE = SCREEN.width / 2;

export const fitsButton = (text) => textWidth(text) <= WIDTH - TITLE - 5;

/** Where the buttons go. They get lower when there are many. */
export function buttonsFor(missions) {
  const pitch = Math.min(HEIGHT + GAP, Math.floor((FEED.height - MARGIN * 2 - HEADING) / missions.length));
  const gap = Math.min(GAP, Math.floor(pitch / 4));
  const top = FEED.y + Math.round((FEED.height - HEADING - pitch * missions.length + gap) / 2) + HEADING;
  return missions.map((mission, i) => ({ mission, x: MIDDLE - WIDTH / 2, y: top + i * pitch, width: WIDTH, height: pitch - gap }));
}

/** Which button is under a point, or -1. */
export const buttonAt = (missions, point) => buttonsFor(missions).findIndex((area) => inside(point, area));

/** missions are { scenario, art }, and chosen is the number of one of them. */
export function drawStartScreen(surface, { missions, chosen, loading }) {
  const { scenario, art } = missions[chosen];
  const colors = themeFor(scenario);
  surface.fill('#000000');
  drawRoom(surface, scenario, art, { colors, time: 0 });
  if (loading) {
    surface.textCentered(scenario.title, MIDDLE, 104, colors.paper);
    surface.textCentered('Loading', MIDDLE, 120, colors.accent);
    return surface;
  }
  const buttons = buttonsFor(missions);
  surface.textCentered(missions.length > 1 ? 'Choose a mission' : 'Your mission', MIDDLE, buttons[0].y - HEADING, colors.paper);
  buttons.forEach(({ mission, x, y, width, height }, i) => {
    const { title, about } = mission.scenario;
    const hot = i === chosen;
    const roomy = Boolean(about) && height >= TALL;
    const row = y + Math.floor((height - (roomy ? 19 : 7)) / 2);
    surface.rect(x - 1, y - 1, width + 2, height + 2, colors.ink);
    surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
    surface.text(String(i + 1), x + 6, row, hot ? colors.ink : colors.accent);
    surface.text(title, x + TITLE, row, hot ? colors.ink : colors.paper);
    if (roomy) surface.text(about, x + TITLE, row + 12, hot ? colors.panel : colors.paper);
  });
  return surface;
}

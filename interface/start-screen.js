// What the player sees first: the desk, with a button for every mission on the
// big screen, and one for its checkpoints under it. The screens at the sides
// already show the mission that is chosen.

import { FEED, SCREEN } from '../engine/config.js';
import { checkpointsOf } from '../engine/checkpoints.js';
import { textWidth } from '../engine/font.js';
import { CheckpointMenu, menuFor } from './checkpoint-menu.js';
import { drawRoom } from './draw.js';
import { inside } from './question-types/multiple-choice.js';
import { themeFor } from './theme.js';

const [WIDTH, HEIGHT, GAP] = [220, 32, 8];
const HEADING = 26; // from the top of the heading to the first button
const MARGIN = 12; // above the heading and below the last button, at least
const TITLE = 17; // where a title starts, after its number
const TALL = 26; // a button at least this high also has room for the line under the title
const LOW = 11; // how high a button is at least
const UNDER = { label: 'Start from a checkpoint', height: 13 };
const BESIDE = { label: 'Checkpoints', width: 72 }; // where there are too many missions for one under each
const SEAM = 1; // between a mission and its checkpoints
const MIDDLE = SCREEN.width / 2;

export const fitsButton = (text) => textWidth(text) <= WIDTH - TITLE - 5;

/**
 * Where the buttons go: for each mission one that starts it, and one that
 * lists its checkpoints. They get lower when there are many.
 */
export function buttonsFor(missions) {
  const most = Math.floor((FEED.height - MARGIN * 2 - HEADING) / missions.length);
  const gap = Math.min(GAP, Math.floor(most / 4));
  const under = most - gap - SEAM - UNDER.height >= LOW;
  const pitch = Math.min(HEIGHT + gap + (under ? SEAM + UNDER.height : 0), most);
  const top = FEED.y + Math.round((FEED.height - HEADING - pitch * missions.length + gap) / 2) + HEADING;
  const x = MIDDLE - (under ? WIDTH : WIDTH + SEAM + BESIDE.width) / 2;
  const height = pitch - gap - (under ? SEAM + UNDER.height : 0);
  return missions.flatMap(({ scenario }, mission) => {
    const y = top + mission * pitch;
    const start = { mission, x, y, width: WIDTH, height };
    if (!checkpointsOf(scenario).length) return [start]; // it has a mistake in it
    const listing = under
      ? { label: UNDER.label, x, y: y + height + SEAM, width: WIDTH, height: UNDER.height }
      : { label: BESIDE.label, x: x + WIDTH + SEAM, y, width: BESIDE.width, height };
    return [start, { mission, lists: true, ...listing }];
  });
}

export class StartScreen {
  /** missions are { scenario, art }. */
  constructor(missions) {
    this.missions = missions;
    this.buttons = buttonsFor(missions);
    this.chosen = this.buttons[0];
    this.menu = null; // the checkpoints of the chosen mission, once they are asked for
    this.settings = {}; // what was picked at the top of that
    this.loading = false;
  }

  /** The mission that is chosen. */
  get mission() {
    return this.missions[this.chosen.mission];
  }

  /** The pointer moved. Is there something to click under it? */
  point(point) {
    if (this.menu) return this.menu.point(point);
    const button = this.buttons.find((area) => inside(point, area));
    if (button) this.chosen = button;
    return Boolean(button);
  }

  /** What to start, as { mission } or { mission, checkpoint, hearts }, once the player has picked that. */
  click(point) {
    if (this.menu) return this.leaveMenu(this.menu.click(point));
    return this.pick(this.buttons.find((area) => inside(point, area)));
  }

  key(key) {
    if (this.menu) return this.leaveMenu(this.menu.key(key));
    if (this.missions[key - 1]) return this.pick(this.buttons.find(({ mission }) => mission === key - 1));
    if (key === ' ' || key === 'Enter') return this.pick(this.chosen);
    const step = { ArrowDown: 1, ArrowUp: -1 }[key] ?? 0;
    this.chosen = this.buttons[this.buttons.indexOf(this.chosen) + step] ?? this.chosen;
    return undefined;
  }

  pick(button) {
    if (!button) return undefined;
    this.chosen = button;
    if (!button.lists) return this.start();
    const { scenario } = this.mission;
    this.menu = new CheckpointMenu({
      ...menuFor(scenario),
      title: scenario.title,
      settings: this.settings,
      leave: 'Back',
      leaving: 'Back to the missions',
    });
    return undefined;
  }

  leaveMenu(picked) {
    if (!picked) return undefined;
    this.menu = null;
    return picked.checkpoint && this.start(picked.checkpoint.id, picked.hearts);
  }

  start(checkpoint, hearts) {
    this.loading = true;
    return { mission: this.mission, checkpoint, hearts };
  }

  draw(surface) {
    const { missions, buttons, chosen, menu, loading } = this;
    const { scenario, art } = this.mission;
    const colors = themeFor(scenario);
    surface.fill('#000000');
    drawRoom(surface, scenario, art, { colors, time: 0 });
    if (loading) {
      surface.textCentered(scenario.title, MIDDLE, 104, colors.paper);
      surface.textCentered('Loading', MIDDLE, 120, colors.accent);
      return surface;
    }
    if (menu) return menu.draw(surface, { colors });
    surface.textCentered(missions.length > 1 ? 'Choose a mission' : 'Your mission', MIDDLE, buttons[0].y - HEADING, colors.paper);
    for (const button of buttons) (button.lists ? drawListing : drawMission)(surface, button, { missions, colors, hot: button === chosen });
    return surface;
  }
}

function drawMission(surface, { mission, x, y, width, height }, { missions, colors, hot }) {
  const { title, about } = missions[mission].scenario;
  const roomy = Boolean(about) && height >= TALL;
  const row = y + Math.floor((height - (roomy ? 19 : 7)) / 2);
  drawBack(surface, { x, y, width, height }, { colors, hot });
  surface.text(String(mission + 1), x + 6, row, hot ? colors.ink : colors.accent);
  surface.text(title, x + TITLE, row, hot ? colors.ink : colors.paper);
  if (roomy) surface.text(about, x + TITLE, row + 12, hot ? colors.panel : colors.paper);
}

function drawListing(surface, button, { colors, hot }) {
  const { label, x, y, height } = button;
  drawBack(surface, button, { colors, hot });
  surface.text(label, x + (height === UNDER.height ? TITLE : 5), y + Math.floor((height - 7) / 2), hot ? colors.ink : colors.accent);
}

function drawBack(surface, { x, y, width, height }, { colors, hot }) {
  surface.rect(x - 1, y - 1, width + 2, height + 2, colors.ink);
  surface.rect(x, y, width, height, hot ? colors.accent : colors.panelLight);
}

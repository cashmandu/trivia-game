// The measures that walls and models share, in metres.
export const RAIL = 1.1; // top of the panelling
export const SOFFIT = 5.75; // the lower ceiling along the walls
export const HIGH = 6.4; // the ceiling in the middle
export const NICHE = { width: 1.7, spring: 3.65, deep: 0.44 }; // from the rail up; the round top starts at `spring`
export const FIELD = [-7.2, 1.9, 7.2, 10.1]; // west, south, east, north of the raised ceiling
export const SIDE = { long: 13, niches: [-4.65, -1.55, 1.55, 4.65], pilasters: [-6.2, -3.1, 0, 3.1, 6.2] }; // along an east or west wall, from its middle
export const DESK = { from: -0.6, to: 4.6, high: 4.25 }; // the panel behind the reception
export const LIFTS = { from: -7.5, to: -2.1, high: 3.15, doors: [-6.2, -3.4] }; // and the one around the elevators

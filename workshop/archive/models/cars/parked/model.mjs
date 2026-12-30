// What each parked car is called, says about itself and how large it is.

import * as cars from './cars.mjs';
import { scooters } from './scooters.mjs';
import { r3, tidy } from '../../lot-13/sedan/lib.mjs';

export const ABOUT = {
  hatchback: 'A parked supermini with five doors.',
  estate: 'A parked estate with rails and a box on its roof.',
  crossover: 'A parked tall family car with black plastic round its wheels.',
  van: 'A parked delivery van with a ladder on its roof.',
  coupe: 'A parked low sports car with one long red light across its back.',
  taxi: 'A parked Barcelona taxi: black with yellow doors, and a green light on its roof.',
  saloon: 'A parked square saloon of the seventies with chrome bumpers.',
  microcar: 'A parked city car for two.',
  roadster: 'A parked open two-seater with its cloth top up.',
  camper: 'A parked camper van of the sixties in two colors, with a surfboard on its roof.',
  towncar: 'A parked small round car of the sixties.',
  offroader: 'A parked old four-wheel drive, its spare wheel on the back door.',
  scooters: 'Three parked scooters with their backs to the street, in the place of a car.',
};

const [AHEAD, BEHIND] = ['#fff6de', '#ff3a2a']; // the colors of lamps that are on
const CLEAR = ['#dfe4e6', '#ddd8c4', '#c3c8ca']; // glass that shines white
const RED = ['#8a1014', '#a31812'];

/** What shines once somebody drives the car: the round lamps in front, and what is red behind. */
function withLamps(parts) {
  return parts.map((part) => {
    if (part.ball && ['lamp', 'headlight'].includes(part.name) && CLEAR.includes(part.color)) return { ...part, lit: AHEAD };
    if (['lamp', 'back light', 'light across'].includes(part.name) && RED.includes(part.color)) return { ...part, lit: BEHIND };
    return part;
  });
}

/** A car as a model file, and how large its thing has to be. */
export function modelOf(name) {
  if (name === 'scooters') {
    const { parts, ...rest } = scooters();
    return { about: ABOUT[name], ...rest, parts: withLamps(tidy(parts)) };
  }
  const car = cars[name]();
  const { long, wide } = car.spec;
  const tall = Math.max(...car.spec.roof.map(([, height]) => height)) + 0.05;
  const size = [r3(wide + 0.4), r3(Math.max(tall, { van: 2.14, camper: 2.12, estate: 1.88, taxi: 1.7 }[name] ?? 0)), r3(long + { offroader: 0.5, camper: 0.5 }[name] || long)];
  return { about: ABOUT[name], size, parts: withLamps(tidy(car.parts)), covers: [r3(wide - 0.15), r3(long - 0.3)] };
}

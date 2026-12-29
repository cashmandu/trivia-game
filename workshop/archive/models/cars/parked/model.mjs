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

/** A car as a model file, and how large its thing has to be. */
export function modelOf(name) {
  if (name === 'scooters') {
    const { parts, ...rest } = scooters();
    return { about: ABOUT[name], ...rest, parts: tidy(parts) };
  }
  const car = cars[name]();
  const { long, wide } = car.spec;
  const tall = Math.max(...car.spec.roof.map(([, height]) => height)) + 0.05;
  const size = [r3(wide + 0.4), r3(Math.max(tall, { van: 2.14, camper: 2.12, estate: 1.88, taxi: 1.7 }[name] ?? 0)), r3(long + { offroader: 0.5, camper: 0.5 }[name] || long)];
  return { about: ABOUT[name], size, parts: tidy(car.parts), covers: [r3(wide - 0.15), r3(long - 0.3)] };
}
